"""Rendering and hearing back single words, for clips a child must tell apart (Sound Pairs, Word in the Wall).

One word alone is hard for a speech model, and a model that knows English guesses the more common word ("let" for "lit").
So a clip is judged in three ways, and no single model decides:
  1. free:    three whisper models write down what they hear, nothing suggested;
  2. choice:  each model scores the clip against the word and every word one sound away from it (log probability);
  3. vowel:   the first two formants of the vowel (LPC, in Bark), compared between the two words of a pair.
Voices come from site_voice.py only. Everything runs on this machine.  ~/.venvs/whisper/bin/python
"""
import os, re, wave, hashlib, subprocess
import numpy as np
import site_voice

MODELS = ('tiny.en', 'base.en', 'small.en')
SR = 22050
TARGET_DB = -19.0                  # level of the spoken part of every clip (dB RMS)
# espeak reads the heteronym "live" as in "live music"; the games mean the verb
PHONEMES = {'live': 'lˈɪv'}
SAME = [{'pear', 'pair', 'pare'}, {'bear', 'bare'}, {'pea', 'pee', 'p'}, {'bee', 'be', 'b'}, {'sun', 'son'}, {'heel', 'heal', "he'll"},
        {'they', 'thay'}, {'though', 'tho'}, {'dough', 'doe', 'doh'}, {'day', 'dey'}, {'sink', 'sync'}, {'seat', 'seet'},
        {'feet', 'feat'}, {'cheap', 'cheep'}, {'ten', '10'}, {'three', '3'}, {'peg', 'pegg'}, {'thin', 'thinn'},
        {'men', 'mn'}, {'den', 'denn'}, {'bed', 'bedd'}, {'wet', 'whet'}, {'west', 'wests'}, {'bread', 'bred'},
        {'breed', 'breede'}, {'it', 'itt'}, {'pat', 'patt'}, {'bug', 'bugg'}, {'not', 'knot'}, {'hut', 'hutt'},
        {'meat', 'meet'}, {'read', 'reed'}, {'need', 'knead'}, {'him', 'hymn'}, {'mat', 'matt'}, {'fin', 'finn'}, {'six', '6'}, {'jam', 'jamb'}, {'wig', 'whig'}, {'beach', 'beech'}, {'math', 'maths'}]
_same = {w: g for g in SAME for w in g}


def norm(s):
    s = re.sub(r"[^a-z0-9' ]", '', s.lower().replace('-', ' ')).strip()
    return 'thank' if s == 'thank you' else s          # whisper finishes the phrase by itself


def same_sound(a, b):
    return a == b or b in _same.get(a, ())


# ---------- speaking ----------
_voices = {}


def voice(model):
    from piper import PiperVoice
    if model not in _voices:
        _voices[model] = PiperVoice.load(site_voice.model_path(model))
    return _voices[model]


def phonemes(word, model=site_voice.SITE_VOICE):
    p = PHONEMES.get(word) or ''.join(voice(model).phonemize(word.capitalize() + '.')[0])
    return re.sub('[ˈˌ.]', '', p)


FORMS = ('{C}.', '{C}.', '{w}', '{C}!')      # a point, no point, a call: other takes of the same word


def speak(word, model, speed, noise=None, form='{C}.'):
    """One take as float samples: silence cut off, the spoken part at TARGET_DB."""
    from piper import SynthesisConfig
    text = f'[[ {PHONEMES[word]} ]].' if word in PHONEMES else form.format(C=word.capitalize(), w=word)
    x = np.concatenate([c.audio_float_array for c in voice(model).synthesize(text, SynthesisConfig(length_scale=speed, noise_scale=noise))])
    return level(trim(x))


def envelope(x, sr=SR, win=0.01):
    n = int(sr * win)
    k = len(x) // n
    return np.sqrt((x[:k * n].reshape(k, n) ** 2).mean(1) + 1e-12), n


def trim(x, sr=SR):
    e, n = envelope(x, sr)
    on = np.flatnonzero(e > e.max() * 0.012)
    return x[max(0, on[0] - 2) * n:(on[-1] + 4) * n]


def loudness(x, sr=SR):
    """dB RMS of the frames that carry the word (within 20 dB of the loudest 10 ms)."""
    e, _ = envelope(x, sr)
    return 20 * np.log10(np.sqrt((e[e > e.max() * 0.1] ** 2).mean()))


def level(x):
    x = x * 10 ** ((TARGET_DB - loudness(x)) / 20)
    top = np.abs(x).max()
    return x * (0.97 / top) if top > 0.97 else x


def save_mp3(x, path):
    wav = path + '.tmp.wav'
    with wave.open(wav, 'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-af', site_voice.PAD_FILTER, '-ac', '1', '-ar', str(SR), '-q:a', '7', path], check=True)
    os.remove(wav)


def load(path, sr=16000):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)


# ---------- hearing ----------
_ears = {}


def ear(name):
    from faster_whisper import WhisperModel
    from faster_whisper.tokenizer import Tokenizer
    if name not in _ears:
        m = WhisperModel(name, device='cpu', compute_type='int8', cpu_threads=2, local_files_only=True)
        _ears[name] = (m, Tokenizer(m.hf_tokenizer, False))
    return _ears[name]


def listen(clips, choices, name, frames=3000):
    """clips: 16 kHz arrays; choices: for each clip the words to weigh. -> [(free text, {word: log probability})]
    frames: 3000 = the 30 s window whisper was trained on; 1000 is three times as fast and good enough to sort takes."""
    import ctranslate2
    from faster_whisper.audio import pad_or_trim
    m, tok = ear(name)
    out = []
    for i in range(0, len(clips), 8):
        part = clips[i:i + 8]
        feats = np.stack([pad_or_trim(m.feature_extractor(c), frames) for c in part]).astype(np.float32)
        enc = m.model.encode(ctranslate2.StorageView.from_array(feats), to_cpu=True)
        gen = m.model.generate(enc, [tok.sot_sequence + [tok.no_timestamps]] * len(part), beam_size=5, max_length=24,
                               suppress_blank=True, suppress_tokens=[-1])
        enc = np.array(enc)
        for j in range(len(part)):
            words = choices[i + j]
            spelt = [(w, s) for w in words for s in sorted(_same.get(w, {w}) | {w}) if s.isalpha() and (len(s) > 1 or s == w)]   # "dough" may also be written "doe"
            ids = [tok.encode(f' {s.capitalize()}.') for _, s in spelt]
            rep = ctranslate2.StorageView.from_array(np.ascontiguousarray(np.repeat(enc[j:j + 1], len(spelt), 0)))
            al = m.model.align(rep, tok.sot_sequence, ids, 100)
            score = {}
            for (w, _), a in zip(spelt, al): score[w] = max(score.get(w, -99.0), float(np.log(np.maximum(a.text_token_probs, 1e-9)).sum()))
            out.append((norm(tok.decode(gen[j].sequences_ids[0])), score))
    return out


# ---------- the vowel ----------
def bark(f):
    return 26.81 * f / (1960 + f) - 0.53


def _burg(x, order):
    f, b, a = x[1:].copy(), x[:-1].copy(), np.array([1.0])
    for _ in range(order):
        k = -2 * f.dot(b) / (f.dot(f) + b.dot(b) + 1e-12)
        a = np.append(a, 0) + k * np.append(a, 0)[::-1]
        f, b = (f + k * b)[1:], (b + k * f)[:-1]
    return a


def formants(x16):
    """(F1, F2) in Hz: medians over the loud middle of the vowel; 16 kHz input."""
    n = int(len(x16) * 11000 / 16000)
    spec = np.fft.rfft(x16)[:n // 2 + 1]
    x = np.fft.irfft(spec, n) * (n / len(x16))
    sr = 11000
    e, step = envelope(x, sr, 0.005)
    low = np.convolve(e, np.ones(5) / 5, 'same')
    peak = int(np.argmax(low))
    lo = hi = peak
    while lo > 0 and low[lo - 1] > low[peak] * 0.5: lo -= 1
    while hi < len(low) - 1 and low[hi + 1] > low[peak] * 0.5: hi += 1
    a0, a1 = lo + (hi - lo) * 0.25, lo + (hi - lo) * 0.7
    y = np.append(x[0], x[1:] - 0.96 * x[:-1])
    got = []
    w = int(sr * 0.025)
    for t in range(int(a0), int(a1) + 1):
        c = t * step
        s = y[max(0, c - w // 2):c + w // 2]
        if len(s) < w // 2 * 2: continue
        r = np.roots(_burg(s * np.hamming(len(s)), 10))
        r = r[r.imag > 0]
        fr = np.angle(r) * sr / 2 / np.pi
        bw = -np.log(np.abs(r)) * sr / np.pi
        fr = np.sort(fr[(fr > 200) & (bw < 500)])
        if len(fr) >= 2 and fr[0] < 1250 and fr[1] < 3300: got.append(fr[:2])
    return tuple(np.median(np.array(got), 0)) if got else (0.0, 0.0)


# ---------- many takes of a word, judged ----------
def resample16(x):
    n = int(len(x) * 16000 / SR)
    return (np.fft.irfft(np.fft.rfft(np.pad(x, (4000, 4000)))[:(n + 5804) // 2 + 1], n + 5804) * ((n + 5804) / (len(x) + 8000))).astype(np.float32)


def lexicon(root, extra=()):
    """Every single word the site has a clip for, by its sounds: the rivals a child could mistake a word for."""
    names = {f[:-4] for d in ('', 'cvc', 'pairs') for f in os.listdir(os.path.join(root, 'public/audio', d)) if re.fullmatch(r'[a-z]{2,7}\.mp3', f)}
    return {w: phonemes(w) for w in sorted(names | set(extra))}


def one_apart(a, b):
    """Two sound strings one sound apart (changed, added or left out)."""
    if a == b: return False
    if abs(len(a) - len(b)) > 1: return False
    i = 0
    while i < min(len(a), len(b)) and a[i] == b[i]: i += 1
    return a[i + 1:] == b[i + 1:] or a[i + 1:] == b[i:] or a[i:] == b[i + 1:]


_long = {'iː': 'I', 'ɑː': 'A', 'ɔː': 'O', 'uː': 'U', 'ɜː': 'E', 'tʃ': 'C', 'dʒ': 'J', 'eɪ': '1', 'aɪ': '2', 'əʊ': '3', 'oʊ': '3', 'aʊ': '4', 'eə': '5', 'ɔɪ': '6'}


def units(p):
    for k, v in _long.items(): p = p.replace(k, v)
    return p


def rivals(word, lex, always=()):
    u = units(lex[word])
    near = [w for w, p in lex.items() if w != word and not same_sound(word, w) and units(p) != u and one_apart(u, units(p))]
    return list(dict.fromkeys([*always, *near]))[:16]


# Rude words, as checksums (this repository is public). A soft t at the end ("bit") can turn into one: a take in which ANY model hears
# one of these is never used, however well the others do.
RUDE = set("""003627bdb6 03f2d4e210 25e969ecbe 26e4307bfe 3457cd1ad5 35e39ef64b 3dbf5bdc3d 482a9b0a98 513f025a23 522ea2c208 65585bc025
        719626e4cb 7833a29047 806d960087 83b9f0b503 851bb4d75a 955a523aba 9c7ff8175d a240541d03 afbd86852e b1d5d91720 c682df7a0f
        c9767ff877 cac43f4a4f cb19014b2d cced510fa8 d03f1fbdc1 d1ec6a803f d4ee8b7db0 dac082cda7 f1f693dc2f""".split())


def rude(texts):
    return any(hashlib.sha1(('wall:' + w).encode()).hexdigest()[:10] in RUDE for t in texts for w in norm(t).replace("'", ' ').split())


def margin(score, word):
    """How far the word is ahead of its best rival (log probability); below 0 = something else was heard."""
    rest = [v for k, v in score.items() if k != word]
    return score[word] - max(rest) if rest else 5.0


def audition(words, always, lex, model, speeds, takes, pool, log=print, quick=False):
    """Render `takes` takes of every word at every speed, let tiny + base judge all, small the best two per speed. Resumable:
    quick: only base sorts the takes, finals() decides.
    pool/<voice>/<word>.json + the takes as .npy. -> {word: [take]}, take = {speed, k, file, heard: {model: text}, score: {model: {...}}, f: [F1, F2]}"""
    import json
    d = os.path.join(pool, model); os.makedirs(d, exist_ok=True); out = {}
    for w in words:
        jf = os.path.join(d, w + '.json')
        got = json.load(open(jf)) if os.path.exists(jf) else []
        want = [(s, k) for s in speeds for k in range(takes) if not any(t['speed'] == s and t['k'] == k for t in got)]
        if want:
            ch, new = rivals(w, lex, always.get(w, ())), []
            for s, k in want:
                x = speak(w, model, s, None if k % 2 == 0 else 0.4, FORMS[k // 2 % 4] if k >= 8 else '{C}.')
                f = f'{w}-{s}-{k}.npy'; np.save(os.path.join(d, f), x.astype(np.float32))
                new.append({'speed': s, 'k': k, 'file': f, 'secs': round(len(x) / SR, 2), 'heard': {}, 'score': {}, 'f': [round(v) for v in formants(resample16(x))]})
            clips = [resample16(np.load(os.path.join(d, t['file']))) for t in new]
            few = [w] + ch[:max(6, len(always.get(w, ())))]
            for m in ('base.en',) if quick else ('tiny.en', 'base.en'):
                for t, (txt, sc) in zip(new, listen(clips, [few] * len(clips), m, 1000)): t['heard'][m] = txt; t['score'][m] = sc
            for s in () if quick else speeds:
                best = sorted((t for t in new if t['speed'] == s), key=lambda t: -(margin(t['score']['base.en'], w) + .5 * margin(t['score']['tiny.en'], w)))[:2]
                if not best: continue
                for t, (txt, sc) in zip(best, listen([resample16(np.load(os.path.join(d, t['file']))) for t in best], [[w] + ch] * len(best), 'small.en', 1000)): t['heard']['small.en'] = txt; t['score']['small.en'] = sc
            got += new; json.dump(got, open(jf, 'w')); out[w] = got
            if quick: continue
            b = max((t for t in got if 'small.en' in t['score']), key=lambda t: sum(min(6, margin(t['score'][m], w)) for m in MODELS))
            log(f"{w:9s} {b['speed']} {[b['heard'][m] for m in MODELS]} " + ' '.join(f"{margin(b['score'][m], w):.1f}" for m in MODELS) + f" f={b['f']} rivals={ch}", flush=True)
        out[w] = got
    return out


def finals(word, takes, others, folder, count=5, small=3000):
    """The best `count` takes as the finished mp3, heard once more by all three models with the full window: a take that was the
    luckiest of many in the quick round has to be good again. Judged only once (kept in the take as 'end'). small: window of the slowest model."""
    quick = lambda t: sum(min(5, margin(t['score'][m], word)) for m in ('tiny.en', 'base.en') if m in t['score']) + (min(5, margin(t['score']['small.en'], word)) if 'small.en' in t['score'] else 0)
    best = sorted(takes, key=lambda t: -quick(t))[:count]
    new = [t for t in best if 'end' not in t]
    if new:
        for t in new: save_mp3(np.load(os.path.join(folder, t['file'])), os.path.join(folder, t['file'][:-4] + '.mp3'))
        clips = [load(os.path.join(folder, t['file'][:-4] + '.mp3')) for t in new]
        for t, c in zip(new, clips): t['end'] = {'heard': {}, 'score': {}, 'f': [round(v) for v in formants(c)], 'db': round(float(loudness(c, 16000)), 1), 'speed': t['speed'], 'mp3': t['file'][:-4] + '.mp3'}
        for m in MODELS:
            for t, (txt, sc) in zip(new, listen(clips, [[word] + others] * len(new), m, small if m == 'small.en' else 3000)): t['end']['heard'][m] = txt; t['end']['score'][m] = sc
    clean = [t['end'] for t in best if not rude(t['end']['heard'].values())]
    if not clean: raise SystemExit(f'{word}: every take is heard as a rude word by some model; take the word out')
    return clean

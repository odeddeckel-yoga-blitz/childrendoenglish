#!/usr/bin/env python3
"""Robot Chef clips whose first word is weak: the orders with "pour". Jenny begins a sentence with "pour" so softly that it is heard as "for", "or" or "four";
after "Now," or "OK," and a short pause she says it clearly. So they are recorded as "Now, pour the milk." and cut at the pause.
Same voice (Jenny), same loudness and the same short tail as the other orders (robot-chef-audio.py).
Each take is heard six times (three speech models, two windows each); a take is kept when at least five hearings are the whole
text, or when only the smallest model misses it. The result stands in briefs/voice-provenance/robot-chef-heard.csv (src/__tests__/robotChefHeard.test.js). The three models are one
family: this is evidence, not proof.

  ~/.venvs/whisper/bin/python scripts/robot-chef-orders.py --pool=<dir>    record them (kept takes stay in <dir>, so a run can go on later)
  ... --check                                                          hear the clips in the game again; exit 1 when one fails
"""
import os, re, sys, csv, json, wave, hashlib, subprocess
import numpy as np
import site_voice

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME = os.path.join(ROOT, 'public', 'games', 'robot-chef')
OUT, HEARD = os.path.join(GAME, 'audio'), os.path.join(ROOT, 'briefs/voice-provenance/robot-chef-heard.csv')
SR, EARS = 22050, ('small.en', 'base.en', 'tiny.en')
JOBS = json.loads(subprocess.run(['node', '-e', "global.window={};require(process.argv[1]+'/data.js');require(process.argv[1]+'/core.js');console.log(JSON.stringify(window.RC_CORE.jobs()))", GAME],
                                 capture_output=True, text=True, check=True).stdout)
# every clip that begins with "pour" (orders, two requests, the word on its tile) and two more that were not heard right
WEAK = [j for j in JOBS if re.match('pour\\b', j['text'], re.I) or j['text'] in ('cook a carrot', 'You cannot pour bananas.')]
SPEEDS = (1.15, 1.25, 1.1, 1.35, 1.45)
SAME = {'1': 'one', '2': 'two', 'to': 'two', 'too': 'two', '3': 'three', 'flower': 'flour', 'poor': 'pour', 'pore': 'pour', 'cooky': 'cookie', 'bred': 'bread'}
key = lambda s: ''.join(SAME.get(w, w) for w in re.sub(r'[^a-z0-9 ]', '', s.lower().replace('-', ' ')).split())
_ears, _voice = {}, []


def load(path, sr):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-'], capture_output=True, check=True).stdout, np.float32)


def hear(paths, name, frames):
    import ctranslate2
    from faster_whisper import WhisperModel
    from faster_whisper.audio import pad_or_trim
    from faster_whisper.tokenizer import Tokenizer
    if name not in _ears:
        m = WhisperModel(name, device='cpu', compute_type='int8', cpu_threads=2, local_files_only=True); _ears[name] = (m, Tokenizer(m.hf_tokenizer, False))
    m, tok = _ears[name]; out = []
    for i in range(0, len(paths), 8):
        f = np.stack([pad_or_trim(m.feature_extractor(load(p, 16000)), frames) for p in paths[i:i + 8]]).astype(np.float32)
        out += [tok.decode(g.sequences_ids[0]).strip() for g in m.model.generate(ctranslate2.StorageView.from_array(f), [tok.sot_sequence + [tok.no_timestamps]] * len(f), beam_size=5, max_length=48)]
    return out


def six(paths): return list(zip(*(hear(paths, m, w) for m in EARS for w in (1000, 3000)))) if paths else []
def right(text, heard): return sum(key(h) == key(text) for h in heard)
def clear(text, heard): return right(text, heard) >= 5 or right(text, heard[:4]) == 4      # five of six, or every time by the two larger models
def loud(x):
    n = SR // 100; e = np.sqrt((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1) + 1e-12); return e, 20 * np.log10(np.sqrt((e[e > e.max() * .1] ** 2).mean()))


def record(text, kind, speed, path, level, take=0):
    lead = re.match('(pour|cook)\\b', text, re.I)
    from piper import PiperVoice, SynthesisConfig
    if not _voice: _voice.append(PiperVoice.load(site_voice.model_path(site_voice.SITE_VOICE)))
    say = text.rstrip('.') + '.'
    x = np.concatenate([c.audio_float_array for c in _voice[0].synthesize(('Now, ', 'OK, ')[take % 2] + say[0].lower() + say[1:] if lead else say, SynthesisConfig(length_scale=speed))])
    e, _ = loud(x); n = SR // 100; quiet = e < e.max() * .03
    i = int(np.argmax(~quiet)) + 5 if lead else int(np.argmax(~quiet))
    while lead and i < len(quiet) - 8 and not quiet[i:i + 6].all(): i += 1          # the pause after "Now,"
    while lead and i < len(quiet) and quiet[i]: i += 1
    if lead and i > len(quiet) * .7: return False                                   # no pause where it should be
    last = np.flatnonzero(~quiet)[-1]; x = x[max(0, i - 3) * n:(last + 3) * n]
    x = x * 10 ** ((level - loud(x)[1]) / 20); x = x * min(1, .97 / np.abs(x).max())
    with wave.open(path + '.wav', 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x * 32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', path + '.wav', '-af', 'adelay=280|280,apad=pad_dur=' + ('0.02' if kind == 'order' else '0.28'), '-ac', '1', '-ar', str(SR), '-q:a', '8' if kind == 'order' else '7', path], check=True); os.remove(path + '.wav')
    return True


if __name__ == '__main__':
    opt = {a[2:].split('=')[0]: a.split('=', 1)[1] if '=' in a else '1' for a in sys.argv[1:] if a.startswith('--')}
    if 'check' in opt:
        bad = 0
        for j, h in zip(WEAK, six([os.path.join(OUT, j['file']) for j in WEAK])):
            if not clear(j['text'], h): bad += 1; print('FAIL', j['file'], f"heard right {right(j['text'], h)} of 6")
        print(f'{len(WEAK)} clips, {bad} not heard clearly'); sys.exit(1 if bad else 0)
    pool = opt['pool']; os.makedirs(pool, exist_ok=True); state = os.path.join(pool, 'best.json'); best = json.load(open(state)) if os.path.exists(state) else {}
    level = {}
    for kind in {j['kind'] for j in WEAK}:
        others = [j for j in JOBS if j['kind'] == kind and j not in WEAK]
        level[kind] = float(np.median([loud(load(os.path.join(OUT, j['file']), SR))[1] for j in others[::max(1, len(others) // 60)]]))
    print('level of the other clips', {k: round(v, 1) for k, v in level.items()}, flush=True)
    first_turn = 1 + max([int(f.split('.')[1]) for f in os.listdir(pool) if f.endswith('.mp3')], default=-1)   # never write over a kept take
    for turn in range(first_turn, first_turn + int(opt.get('turns', 12))):
        todo = [j for j in WEAK if j['file'] not in best or not clear(j['text'], best[j['file']]['heard'])]
        if not todo: break
        takes = []
        for j in todo:
            for k in range(2):
                p = os.path.join(pool, f"{j['file'][:-4]}.{turn}.{k}.mp3"); s = SPEEDS[(turn + k) % len(SPEEDS)]
                if record(j['text'], j['kind'], s, p, level[j['kind']], turn // 3): takes.append((j, p, s))
        first = [t for t, h in zip(takes, hear([p for _, p, _ in takes], 'small.en', 1000)) if key(h) == key(t[0]['text'])]
        for (j, p, s), h in zip(first, six([p for _, p, _ in first])):
            n = right(j['text'], h)
            if n > best.get(j['file'], {}).get('right', 0): best[j['file']] = {'right': n, 'take': p, 'speed': s, 'heard': list(h)}
        json.dump(best, open(state, 'w')); print('turn', turn + 1, 'clear', sum(j['file'] in best and clear(j['text'], best[j['file']]['heard']) for j in WEAK), 'of', len(WEAK), flush=True)
    left = [j['file'] for j in WEAK if j['file'] not in best or not clear(j['text'], best[j['file']]['heard'])]
    print('not clear:', left or 'none')
    if not left:
        import shutil
        with open(HEARD, 'w', newline='') as f:
            c = csv.writer(f, lineterminator='\n'); c.writerow(['file', 'text', 'voice', 'sha1', 'right', 'of', 'larger_models_right', 'larger_models_of'])
            for j in sorted(WEAK, key=lambda j: j['file']):
                b, p = best[j['file']], os.path.join(OUT, j['file']); shutil.copy(b['take'], p)
                c.writerow([os.path.relpath(p, ROOT), j['text'], f"{site_voice.SITE_VOICE} @{b['speed']:g}", hashlib.sha1(open(p, 'rb').read()).hexdigest(), b['right'], 6, right(j['text'], b['heard'][:4]), 4])

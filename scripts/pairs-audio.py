#!/usr/bin/env python3
"""Clips for Sound Pairs (public/audio/pairs/): "bed or bad?". The two words of a pair are ALWAYS one voice, one speed and one
loudness, or a child can answer by the speaker instead of the sound (src/__tests__/soundPairsVoice.test.js).

Pairs that share a word (pen/pan and pen/pin) form one family and get one voice. For each family the site voices are tried in
the order of site_voice.py; the first voice wins whose best takes pass for every pair (verdict() below): three speech
models weigh the word against its partner and against every word one sound away, and for a vowel pair the two vowels are
measured too. A family no voice carries is reported; take that pair out of the game.

  ~/.venvs/whisper/bin/python scripts/pairs-audio.py --pool=<dir> [--voices=jenny,kristin,lj] [--takes=8] [--speeds=1.15,1.3]
      render and judge takes (kept in <dir>, resumable), print the choice, write nothing
  ... --write=<k>     also write the mp3s, listen to the finished files once more with the full window, and add
                      briefs/voice-provenance/ship-<k>.csv (then raise CLIPS in game.js and add scripts/audio-cache-bumps/)
  ... --check         listen to the clips that are in the game now
"""
import os, re, sys, csv, json, shutil, hashlib
import numpy as np
import site_voice, word_ear as W

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public/audio/pairs')
opt = {a[2:].split('=')[0]: a.split('=', 1)[1] if '=' in a else '1' for a in sys.argv[1:] if a.startswith('--')}
SPEEDS, TAKES = [float(x) for x in opt.get('speeds', '1.15,1.3').split(',')], int(opt.get('takes', 8))
VOICES = {'jenny': site_voice.SITE_VOICE, 'kristin': site_voice.KRISTIN, 'lj': site_voice.LJSPEECH}

src = open(os.path.join(ROOT, 'public/games/sound-pairs/game.js')).read()
PAIRS = re.findall(r"\['([a-z]+)','([a-z]+)'\]", src) + [tuple(p.split('/')) for g in re.findall(r"pairs:'([^']+)'", src) for p in g.split()]
WORDS = list(dict.fromkeys(w for p in PAIRS for w in p))
PARTNERS = {w: list(dict.fromkeys(b if a == w else a for a, b in PAIRS if w in (a, b))) for w in WORDS}
LEX = W.lexicon(ROOT, WORDS)
EAR = ('pea', 'bee')              # chosen by a person's ear, both one voice and one speed already: never recorded again by this script


def families():
    left, out = [w for w in WORDS if w not in EAR], []
    while left:
        f, todo = [], [left[0]]
        while todo:
            w = todo.pop()
            if w in f: continue
            f.append(w); todo += PARTNERS[w]
        out.append([w for w in WORDS if w in f]); left = [w for w in left if w not in f]
    return out


def vowel_pair(a, b):
    """True when the two words differ in their vowel only."""
    v = 'aeiouæɑɒɔəɛɜɪʊʌIAOUE123456'
    x, y = W.units(LEX[a]), W.units(LEX[b])
    d = [(p, q) for p, q in zip(x, y) if p != q]
    return len(x) == len(y) and len(d) == 1 and d[0][0] in v and d[0][1] in v


def verdict(a, A, b, B):
    """A, B = takes of the words a and b. -> list of what is wrong (empty = a child can tell them apart by the sound)."""
    bad, sure = [], 0
    for m in W.MODELS:
        if m not in A['score'] or m not in B['score']: continue
        x, y = A['score'][m][a] - A['score'][m][b], B['score'][m][b] - B['score'][m][a]
        if x + y < 4: bad.append(f'{m}: the two clips are weighed alike ({x:+.1f} {y:+.1f})')     # a model's taste for the commoner word cancels out in the sum
        sure += x > 0 and y > 0
        for t, w, o in ((A, a, b), (B, b, a)):
            if W.same_sound(o, t['heard'][m]) and m != 'tiny.en': bad.append(f'{m} hears "{t["heard"][m]}" in {w}')
    for w, t in ((a, A), (b, B)):   # and each word is itself, not some third word: "bad" that sounds like "but" helps nobody
        first, wrote = sum(W.margin(t['score'][m], w) > 0 for m in t['score']), sum(W.same_sound(w, t['heard'][m]) for m in t['heard'])
        if first < 2 or not wrote: bad.append(f'{w}: first among its rivals for {first} of 3 models, written down right by {wrote} {list(t["heard"].values())}')
    if sure < 2: bad.append(f'only {sure} of 3 models pick the right word for both clips')
    if abs(A.get('db', 0) - B.get('db', 0)) > 1.5: bad.append(f"loudness {A['db']} against {B['db']} dB")
    if vowel_pair(a, b):
        d = np.hypot(*(W.bark(np.array(A['f'], float)) - W.bark(np.array(B['f'], float))))
        if d < 1.0: bad.append(f'vowels only {d:.1f} Bark apart ({A["f"]} {B["f"]})')
    return bad


def strength(w, t):
    return sum(min(5, W.margin({k: v for k, v in t['score'][m].items() if k == w or k in PARTNERS[w]}, w)) + .3 * min(5, W.margin(t['score'][m], w)) for m in t['score']) \
        + sum(1.0 for m in t['heard'] if W.same_sound(w, t['heard'][m]))


def choose(fam, got, model, speed):
    """The best take of each word so that every pair of the family passes; else the best we have and what is wrong with it."""
    d = os.path.join(opt['pool'], model); full = {}
    for w in fam:
        full[w] = sorted(W.finals(w, [t for t in got[w] if t['speed'] == speed], W.rivals(w, LEX, PARTNERS[w]), d), key=lambda t: -strength(w, t))
        json.dump(got[w], open(os.path.join(d, w + '.json'), 'w'))
    pick = {w: full[w][0] for w in fam}
    pairs = [p for p in PAIRS if p[0] in fam]
    count = lambda pk: sum(len(verdict(a, pk[a], b, pk[b])) for a, b in pairs)
    for _ in range(3):
        for w in fam:
            for t in full[w]:
                if count({**pick, w: t}) < count(pick): pick[w] = t
    return pick, {f'{a}/{b}': v for a, b in pairs if (v := verdict(a, pick[a], b, pick[b]))}


def judge_files(words, folder):
    """Finished mp3s, heard with the full 30 s window by all three models."""
    clips = [W.load(os.path.join(folder, w + '.mp3')) for w in words]
    ch = [[w] + W.rivals(w, LEX, PARTNERS[w]) for w in words]
    out = {w: {'heard': {}, 'score': {}, 'f': [round(v) for v in W.formants(c)], 'db': round(float(W.loudness(c, 16000)), 1)} for w, c in zip(words, clips)}
    for m in W.MODELS:
        for w, (txt, sc) in zip(words, W.listen(clips, ch, m)): out[w]['heard'][m] = txt; out[w]['score'][m] = sc
    return out


def report(judged):
    wrong = 0
    for a, b in PAIRS:
        v = verdict(a, judged[a], b, judged[b])
        wrong += bool(v)
        print(('FAIL ' if v else 'ok   ') + f'{a}/{b}', [judged[a]['heard'][m] for m in W.MODELS], [judged[b]['heard'][m] for m in W.MODELS], '; '.join(v))
    print(f'{len(PAIRS)} pairs, {wrong} not told apart')


if __name__ == '__main__':
    if 'check' in opt: report(judge_files(WORDS, OUT)); sys.exit()
    chosen, lost = {}, {}
    for fam in families():
        tried = {}
        for takes in (TAKES, TAKES * 3):                       # a hard family gets three times as many takes before it is lost
            for name in opt.get('voices', 'jenny,kristin,lj').split(','):
                for speed in SPEEDS:
                    if any(not wrong for _, wrong in tried.values()): break
                    tried[name, speed] = choose(fam, W.audition(fam, PARTNERS, LEX, VOICES[name], [speed], takes, opt['pool']), VOICES[name], speed)
        best = min(tried, key=lambda n: sum(map(len, tried[n][1].values()))); pick, wrong = tried[best]
        print(f"{'ok  ' if not wrong else 'LOST'} {best[0]:8s}{best[1]:<5g} {' '.join(fam)}" + ''.join(f'\n     {n[0]} {n[1]}: {json.dumps(w)}' for n, (_, w) in tried.items() if w), flush=True)
        for w in fam: chosen[w] = (VOICES[best[0]], pick[w])
        lost.update(wrong)
    if 'write' in opt:
        k, rows = opt['write'], []
        old = {}
        prov = os.path.join(ROOT, 'briefs/voice-provenance')
        for f in ['baseline-2026-11-22.csv'] + sorted((f for f in os.listdir(prov) if re.fullmatch(r'ship-\d+\.csv', f) and f != f'ship-{k}.csv'), key=lambda f: int(f[5:-4])):
            for r in csv.DictReader(open(os.path.join(prov, f))): old[r['file']] = r
        for w, (model, t) in chosen.items(): shutil.copy(os.path.join(opt['pool'], model, t['mp3']), os.path.join(OUT, w + '.mp3'))
        now = {w: t for w, (_, t) in chosen.items()}
        report({**now, **{w: judge_files([w], OUT)[w] for w in EAR}})
        lic = {r['voice'].split(' @')[0]: r['licence'] for r in old.values() if r.get('licence')}
        with open(os.path.join(prov, f'ship-{k}.csv'), 'w', newline='') as f:
            c = csv.writer(f, lineterminator='\n'); c.writerow('file,family,voice,licence,gate,sha1,old_voice,old_sha1,evidence'.split(','))
            for w in sorted(chosen):
                rel, (model, t) = f'public/audio/pairs/{w}.mp3', chosen[w]; o = old.get(rel)
                c.writerow([rel, 'pairs (Sound Pairs)', f"{model} @{t['speed']:g}", lic[model], 'pass (one voice per pair)', hashlib.sha1(open(os.path.join(ROOT, rel), 'rb').read()).hexdigest(),
                            o['voice'] if o else 'new clip', o['sha1'] if o else '',
                            f"scripts/pairs-audio.py; partners {' '.join(PARTNERS[w])}; heard {' / '.join(m + ' ' + repr(now[w]['heard'][m]) for m in W.MODELS)}; vowel F1 F2 {now[w]['f'][0]} {now[w]['f'][1]} Hz; level {now[w]['db']} dB"])
    print(f'{len(PAIRS)} pairs, {len(lost)} without a voice:', ' '.join(lost) or 'none')

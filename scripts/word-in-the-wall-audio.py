#!/usr/bin/env python3
"""Clips for Word in the Wall (public/games/word-in-the-wall/audio/): every word of data.js in ONE voice, one speed, one loudness.
The game asks "cat" or "cut"?, so a clip is only good if it is heard apart from EVERY word of the list that is one block away.
Takes are rendered and judged with scripts/word_ear.py (three speech models + the measured vowel). Links between two words that
the clips do not keep apart are printed for CLOSE in data.js (those two never meet in the game); a word that is not heard as
itself, or has too few links left, is printed too: take it out of data.js.

  ~/.venvs/whisper/bin/python scripts/word-in-the-wall-audio.py --pool=<dir> [--voice=kristin] [--takes=8] [--write]
  ... --check    listen to the clips that are in the game now, with the full window
"""
import os, re, sys, csv, json, shutil, hashlib, subprocess
import numpy as np
import site_voice, word_ear as W

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME = os.path.join(ROOT, 'public/games/word-in-the-wall')
OUT = os.path.join(GAME, 'audio')
opt = {a[2:].split('=')[0]: a.split('=', 1)[1] if '=' in a else '1' for a in sys.argv[1:] if a.startswith('--')}
VOICE = {'jenny': site_voice.SITE_VOICE, 'kristin': site_voice.KRISTIN, 'lj': site_voice.LJSPEECH}[opt.get('voice', 'kristin')]
SPEED = float(opt.get('speed', 1.15))
D = json.loads(subprocess.run(['node', '-e', 'global.window={};require(process.argv[1]);console.log(JSON.stringify(window.WITW_DATA))', os.path.join(GAME, 'data.js')],
                              capture_output=True, text=True, check=True).stdout)
WORDS = list(D['WORDS'])
blocks = lambda w: re.findall('sh|ch|th|ee|ea|.', w)
NEAR = {w: [x for x in WORDS if x != w and len(blocks(x)) == 3 and sum(p != q for p, q in zip(blocks(w), blocks(x))) == 1] for w in WORDS}
LEX = {w: W.phonemes(w) for w in WORDS}
VOWEL = lambda a, b: blocks(a)[1] != blocks(b)[1]


def link(a, A, b, B):
    """What is wrong with letting a and b meet: '' or the reason."""
    sure, low = 0, []
    for m in A['score']:
        if m not in B['score'] or b not in A['score'][m] or a not in B['score'][m]: continue
        x, y = A['score'][m][a] - A['score'][m][b], B['score'][m][b] - B['score'][m][a]
        if x + y < 3: low.append(f'{m} {x:+.1f} {y:+.1f}')
        sure += x > 0 and y > 0
    if len(low) > 1 or 'small.en' in ' '.join(low): return 'weighed alike: ' + ', '.join(low)
    if sure < 2: return f'only {sure} models choose right both ways'
    if VOWEL(a, b):
        d = float(np.hypot(*(W.bark(np.array(A['f'], float)) - W.bark(np.array(B['f'], float)))))
        if d < 1: return f'vowels {d:.1f} Bark apart'
    return ''


def heard_right(w, t):
    """At least two of three models put the word first among all its neighbours, and one writes it down unasked."""
    return sum(W.margin(t['score'][m], w) > 0 for m in t['score']) >= 2 and any(W.same_sound(w, h) for h in t['heard'].values())


def verdicts(takes):
    close = {}
    for a in WORDS:
        for b in NEAR[a]:
            if a < b and (why := link(a, takes[a], b, takes[b])): close[f'{a}/{b}'] = why
    left = {w: [x for x in NEAR[w] if '/'.join(sorted((w, x))) not in close] for w in WORDS}
    print('CLOSE:', ' '.join(close)); [print('  ', k, v) for k, v in close.items()]
    print('not heard as itself:', ' '.join(f"{w}({'/'.join(takes[w]['heard'].values())})" for w in WORDS if not heard_right(w, takes[w])) or 'none')
    print('fewer than 3 links:', ' '.join(f'{w}({len(left[w])})' for w in WORDS if len(left[w]) < 3) or 'none')
    return close


def judge_files():
    clips = [W.load(os.path.join(OUT, w + '.mp3')) for w in WORDS]
    out = {w: {'heard': {}, 'score': {}, 'f': [round(v) for v in W.formants(c)], 'db': round(float(W.loudness(c, 16000)), 1)} for w, c in zip(WORDS, clips)}
    for m in ('base.en', 'small.en', 'tiny.en'):
        for w, (txt, sc) in zip(WORDS, W.listen(clips, [[w] + NEAR[w] for w in WORDS], m)): out[w]['heard'][m] = txt; out[w]['score'][m] = sc
    return out


if __name__ == '__main__':
    if 'check' in opt: verdicts(judge_files()); sys.exit()
    full, d, n = {}, os.path.join(opt['pool'], VOICE), int(opt.get('takes', 8))
    score = lambda w, t: sum(min(5, W.margin(t['score'][m], w)) for m in t['score']) + 2 * sum(W.same_sound(w, t['heard'][m]) for m in t['heard'])

    def judge(words, takes, count):   # the finished files, heard again (word_ear.finals)
        got = W.audition(words, NEAR, LEX, VOICE, [SPEED], takes, opt['pool'], quick=True)
        for w in words:
            full[w] = W.finals(w, got[w], NEAR[w], d, count, 1000); json.dump(got[w], open(os.path.join(d, w + '.json'), 'w'))

    def choose():
        pick = {w: max(full[w], key=lambda t: score(w, t)) for w in WORDS}
        for _ in range(2):   # another take when it takes away more bad links
            for w in WORDS:
                bad = lambda t: sum(bool(link(w, t, x, pick[x])) for x in NEAR[w]) + 3 * (not heard_right(w, t))
                pick[w] = min(full[w], key=lambda t: (bad(t), -score(w, t)))
        return pick
    judge(WORDS, n, 3); pick = choose(); close = verdicts(pick)
    hard = [w for w in WORDS if not heard_right(w, pick[w]) or any(w in k.split('/') for k in close)]
    print('--- three times as many takes for', ' '.join(hard), flush=True)
    judge(hard, n * 3, 7); pick = choose(); close = verdicts(pick)
    if 'write' in opt:
        os.makedirs(OUT, exist_ok=True)
        for w in WORDS: shutil.copy(os.path.join(d, pick[w]['mp3']), os.path.join(OUT, w + '.mp3'))
        print('--- the chosen files once more, full window', flush=True); now = judge_files(); verdicts(now)
        with open(os.path.join(ROOT, 'briefs/voice-provenance/word-in-the-wall.csv'), 'w', newline='') as f:
            c = csv.writer(f, lineterminator='\n'); c.writerow('file,voice,sha1,heard_tiny,heard_base,heard_small,f1,f2,level_db'.split(','))
            for w in sorted(WORDS):
                p, n = os.path.join(OUT, w + '.mp3'), now[w]
                c.writerow([os.path.relpath(p, ROOT), f'{VOICE} @{SPEED:g}', hashlib.sha1(open(p, 'rb').read()).hexdigest()] + [n['heard'][m] for m in W.MODELS] + n['f'] + [n['db']])

#!/usr/bin/env python3
"""Record single clips again that are not heard as their own text, and prove the result the same way.

A clip is heard six times: by three speech models, each with a 10 s and with a 30 s window. Only hearings that equal the clip's own
text count (word_ear.same_sound: "sea" and "see" are one sound). Every voice of site_voice.py says the text many times; the voice
the clip already has comes first and is kept when one of its takes is heard right six times out of six. Otherwise the take with
the most right hearings wins, whatever its voice. A clip that does not get at least two more right hearings than the one it would replace is left alone.
The models are one family: six right hearings are evidence, not proof. A person should still listen.

  ~/.venvs/whisper/bin/python scripts/clip-rerecord.py --pool=<dir> [--write=<k>] public/audio/socks.mp3 "public/audio/s/<key>.mp3=The sentence."
      without --write: print old and new, change nothing. With it: write the clips, briefs/voice-provenance/ship-<k>.csv and heard.csv
  ... --use=<json>       take these takes instead of making new ones: [{file, text, voice, speed, take}]; same hearings, same rule
  ... --check [files]    hear the files again (all of heard.csv, or the ones named); exit 1 when one is not heard as its own text
"""
import os, re, sys, csv, json, shutil, hashlib
import numpy as np
import site_voice, word_ear as W

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROV = os.path.join(ROOT, 'briefs/voice-provenance')
HEARD = os.path.join(PROV, 'heard.csv')
opt = {a[2:].split('=')[0]: a.split('=', 1)[1] if '=' in a else '1' for a in sys.argv[1:] if a.startswith('--')}
ITEMS = [(a.split('=', 1)[0], a.split('=', 1)[1] if '=' in a else os.path.basename(a)[:-4].replace('-', ' ')) for a in sys.argv[1:] if not a.startswith('--')]
SPEEDS = [float(x) for x in opt.get('speeds', '1.1,1.0').split(',')]
TAKES, FINAL = int(opt.get('takes', 12)), int(opt.get('final', 5))
# The short o of "sock" comes out like a short u in every voice when the word stands alone. Held a little longer it is an o.
SOUNDS = {'pasta': ['pˈɑːstə', 'pˈɑːstʌ'], 'sock': ['sˈɒːk'], 'socks': ['sˈɒːks']}
sha1 = lambda p: hashlib.sha1(open(p, 'rb').read()).hexdigest()
key = lambda s: ' '.join(re.sub(r"[^a-z0-9' ]", ' ', s.lower()).split())


def right(text, heard):
    a, b = key(text), key(heard)
    return a == b or len(a.split()) == len(b.split()) and all(W.same_sound(x, y) for x, y in zip(a.split(), b.split()))


def hearings(paths):
    clips = [W.load(p) for p in paths]
    out = [[] for _ in paths]
    for m in W.MODELS:
        for frames in (1000, 3000):
            for o, (txt, _) in zip(out, W.listen(clips, [['a']] * len(clips), m, frames)): o.append(txt)
    return out


def last_rows():
    rows = {}
    for f in ['baseline-2026-11-22.csv'] + sorted((f for f in os.listdir(PROV) if re.fullmatch(r'ship-\d+\.csv', f) and f != f"ship-{opt.get('write')}.csv"), key=lambda f: int(f[5:-4])):
        for r in csv.DictReader(open(os.path.join(PROV, f))): rows[r['file']] = r
    return rows


def takes_of(text, model, folder):
    from piper import SynthesisConfig
    os.makedirs(folder, exist_ok=True); jobs = []
    for s in SPEEDS:
        for k in range(TAKES):
            p = os.path.join(folder, f'{s:g}-{k}.mp3'); jobs.append((p, s))
            if os.path.exists(p): continue
            forms = [text] if ' ' in text else [text.capitalize() + '.', text] + [f'[[ {x} ]].' for x in SOUNDS.get(text, ())]
            say = forms[k % len(forms)]
            x = np.concatenate([c.audio_float_array for c in W.voice(model).synthesize(say, SynthesisConfig(length_scale=s, noise_scale=None if k // len(forms) % 2 else .4))])
            W.save_mp3(W.level(W.trim(x)), p)
    quick = W.listen([W.load(p) for p, _ in jobs], [[text.lower()] + ([] if ' ' in text else ['a'])] * len(jobs), 'base.en', 1000)
    order = sorted(range(len(jobs)), key=lambda i: (not right(text, quick[i][0]), -quick[i][1].get(text.lower(), 0)))
    best = [jobs[i] for i in order[:FINAL]]
    return [(p, s, h) for (p, s), h in zip(best, hearings([p for p, _ in best]))]


if __name__ == '__main__':
    if 'check' in opt:
        rows = {r['file']: r['text'] for r in csv.DictReader(open(HEARD))} if os.path.exists(HEARD) else {}
        todo = ITEMS or list(rows.items()); bad = 0
        for (f, text), h in zip(todo, hearings([os.path.join(ROOT, f) for f, _ in todo])):
            n = sum(right(text, x) for x in h); ok = n >= 5; bad += not ok
            print('ok  ' if ok else 'FAIL', f, repr(text), f'heard right {n} of 6')
        sys.exit(1 if bad else 0)
    old, done, USE = last_rows(), [], {}
    if 'use' in opt: USE = {u['file']: u for u in json.load(open(opt['use']))}; ITEMS = [(u['file'], u['text']) for u in USE.values()]
    for f, text in ITEMS:
        o = old.get(f); before = hearings([os.path.join(ROOT, f)])[0]; n0 = sum(right(text, x) for x in before)
        have = o['voice'].split(' @')[0] if o else site_voice.SITE_VOICE
        best = None
        if f in USE:
            u = USE[f]; h = hearings([u['take']])[0]; best = (sum(right(text, x) for x in h), u['voice'], u['speed'], u['take'], h)
        for model in [] if f in USE else sorted(site_voice.MODELS, key=lambda m: m != have):
            for p, s, h in takes_of(text, model, os.path.join(opt['pool'], os.path.basename(f)[:-4] + '-' + os.path.basename(os.path.dirname(f)), model)):
                n = sum(right(text, x) for x in h)
                if best is None or n > best[0]: best = (n, model, s, p, h)
            print(f, f'"{text}"', model, 'best so far', best[0], 'of 6 (old', n0, 'of 6)', flush=True)
            if best[0] == 6: break
        print('  old', before, '\n  new', best[4], best[1], best[2], best[3], flush=True)
        if f not in USE: json.dump({'file': f, 'text': text, 'old': before, 'new': best[4], 'voice': best[1], 'speed': best[2], 'take': best[3]}, open(os.path.join(opt['pool'], os.path.basename(f)[:-4] + '-' + os.path.basename(os.path.dirname(f)) + '.json'), 'w'))
        if best[0] >= n0 + 2: done.append((f, text, best, o))
        else: print('  not clearly better (two more right hearings): the old clip stays', flush=True)
    if 'write' in opt and done:
        lic = {r['voice'].split(' @')[0]: r['licence'] for r in old.values() if r.get('licence')}
        for f, _, b, _ in done: shutil.copy(b[3], os.path.join(ROOT, f))
        with open(os.path.join(PROV, f"ship-{opt['write']}.csv"), 'w', newline='') as fh:
            c = csv.writer(fh, lineterminator='\n'); c.writerow('file,family,voice,licence,gate,sha1,old_voice,old_sha1,evidence'.split(','))
            for f, text, (n, model, s, _, _), o in done:
                o = o or {'voice': 'no record', 'sha1': ''}   # a clip older than the provenance files ("costume")
                c.writerow([f, o.get('family') or 'word', f'{model} @{s:g}', lic[model], f'pass (heard right {n} of 6)', sha1(os.path.join(ROOT, f)), o['voice'], o['sha1'],
                            f"scripts/clip-rerecord.py; unclear recording replaced; text '{text}'; {n} of 6 hearings (tiny.en, base.en, small.en, each with two windows) equal the text"])
        rows = {r['file']: r for r in csv.DictReader(open(HEARD))} if os.path.exists(HEARD) else {}
        for f, text, b, _ in done: rows[f] = {'file': f, 'text': text, 'sha1': sha1(os.path.join(ROOT, f)), 'right': b[0], 'of': 6}
        with open(HEARD, 'w', newline='') as fh:
            c = csv.DictWriter(fh, ['file', 'text', 'sha1', 'right', 'of'], lineterminator='\n'); c.writeheader(); c.writerows(rows[k] for k in sorted(rows))

#!/usr/bin/env python3
"""Clips of the 26 English letter NAMES ("ay", "bee", "see" ...), for the owner to listen to before any game uses them.
Nothing here writes into public/: the clips go to --out, and are copied into a game only after the owner has listened.

A letter alone is hard for a computer voice and for a speech model, so every clip is judged the way scripts/clip-rerecord.py
judges a word: heard six times (tiny.en, base.en, small.en, each with a 10 s and a 30 s window, nothing suggested), and kept
only when at least five of the six hearings are in the letter's ACCEPTED set below. The set was written before any clip was
heard, and it is strict for the letters children mix up (b/d/p/t/e/g/c/v/z, m/n, a/h/j/k, i/y): "dee" is never a B, "see"
is never a Z, "and" is never an N, and only "zed" is the British Z (a plain "z" could be either name).
The speech models are one family and a take is picked from many: five right hearings are evidence, not proof.
Piper adds its own noise to every take, so a new run makes new takes of the same kind, not the same bytes; the takes of a
run stay in --pool and are used again.

Voices (scripts/site_voice.py): Jenny first (the voice of Letter Trail and the newest games); Kristin, then LJ Speech, only
for a letter no Jenny take passes. A letter no voice passes is reported and gets no clip.
Z is the American "zee" (the site teaches American English); z-zed.mp3 is the British "zed" as a second clip.
Pipeline as word_ear.py: Piper -> silence cut -> spoken part at word_ear.TARGET_DB (the word clips' level) -> 280 ms lead-in
and tail -> mono 22.05 kHz mp3.

  ~/.venvs/whisper/bin/python scripts/letter-names-audio.py --out=DIR [--pool=DIR] [b d z-zed ...]
      writes DIR/<letter>.mp3, DIR/z-zed.mp3, DIR/provenance.csv (briefs/voice-provenance format), DIR/hearings.json and
      DIR/index.html, the page the owner listens on (one file, the clips inside it)
  ... --check --out=DIR      hear the clips in DIR again; exit 1 when one is heard right fewer than 5 of 6 times
"""
import os, re, sys, csv, json, base64, hashlib
import numpy as np
import site_voice
import word_ear as W

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROV = os.path.join(ROOT, 'briefs/voice-provenance')
opt = {a[2:].split('=')[0]: a.split('=', 1)[1] if '=' in a else '1' for a in sys.argv[1:] if a.startswith('--')}
only = [a for a in sys.argv[1:] if not a.startswith('--')]

# What a hearing may be, after word_ear.norm (lower case, no full stop). Fixed BEFORE listening.
ACCEPTED = {
    'a': {'a', 'ay'}, 'b': {'b', 'bee', 'be'}, 'c': {'c', 'see', 'sea'}, 'd': {'d', 'dee'}, 'e': {'e', 'ee'},
    'f': {'f', 'ef', 'eff'}, 'g': {'g', 'gee'}, 'h': {'h', 'aitch'}, 'i': {'i', 'eye', 'aye'}, 'j': {'j', 'jay'},
    'k': {'k', 'kay'}, 'l': {'l', 'el', 'ell'}, 'm': {'m', 'em'}, 'n': {'n', 'en'}, 'o': {'o', 'oh', 'owe'},
    'p': {'p', 'pee', 'pea'}, 'q': {'q', 'queue', 'cue'}, 'r': {'r', 'are', 'ar'}, 's': {'s', 'es', 'ess'},
    't': {'t', 'tee', 'tea'}, 'u': {'u', 'you', 'yew', 'ewe'}, 'v': {'v', 'vee'},
    'w': {'w', 'double u', 'double you', 'doubleyou', 'doubleu'}, 'x': {'x', 'ex'}, 'y': {'y', 'why', 'wye'},
    'z': {'z', 'zee'}, 'z-zed': {'zed'},
}
# What the voice is given, in order: the letter with a full stop, the plain letter, a call, then the spelled name
# (espeak reads most of them the same, the takes still differ), and last the sounds themselves.
SPELLED = {'a': ['[[ ˈeɪ ]].'], 'b': ['Bee.'], 'c': ['See.'], 'd': ['Dee.'], 'e': ['Ee.'], 'f': ['Ef.'], 'g': ['Gee.'],
           'h': ['Aitch.'], 'i': ['Eye.'], 'j': ['Jay.'], 'k': ['Kay.'], 'l': ['El.'], 'm': ['Em.'], 'n': ['En.', '[[ ˈɛnn ]].'], 'o': ['Oh.'],
           'p': ['Pee.'], 'q': ['Queue.'], 'r': ['Are.', '[[ ˈɑːɹ ]].'], 's': ['Ess.'], 't': ['Tee.'], 'u': ['You.'],
           'v': ['Vee.'], 'w': ['Double-u.', 'Double you.'], 'x': ['Ex.'], 'y': ['Why.'], 'z': [], 'z-zed': ['Zed.', '[[ zzˈɛd ]].']}


def forms(name):
    if name == 'z': return ['Zee.', 'Zee', 'Zee!', '[[ zˈiː ]].', '[[ zzˈiː ]].']   # espeak says "zed" for a plain Z; zz = a longer buzz
    L = name[0].upper()
    return [f'{L}.', L, f'{L}!'] + SPELLED[name]


NAMES = [c for c in 'abcdefghijklmnopqrstuvwxyz'] + ['z-zed']
SPEEDS = {site_voice.SITE_VOICE: site_voice.JENNY_SPEEDS + (1.2, 1.35), site_voice.KRISTIN: site_voice.KRISTIN_SPEEDS + (1.25,),
          site_voice.LJSPEECH: site_voice.LJ_SPEEDS}   # the added ones are slower: a longer letter is a clearer one
FINAL = int(opt.get('final', 4))                       # takes per voice that get all six hearings
sha1 = lambda p: hashlib.sha1(open(p, 'rb').read()).hexdigest()


def right(name, heard):
    return W.norm(heard).strip() in ACCEPTED[name]


def hearings(paths):
    clips = [W.load(p) for p in paths]
    out = [[] for _ in paths]
    for m in W.MODELS:
        for frames in (1000, 3000):
            for o, (txt, _) in zip(out, W.listen(clips, [['a']] * len(clips), m, frames)):
                o.append({'model': m, 'window_s': frames // 100, 'heard': txt})
    return out


def takes(name, model, folder):
    """Every form at every speed, twice (Piper's own noise and a calmer 0.4): rendered, sorted by two quick hearings
    (tiny.en and base.en, 10 s window; kept in quick.json), the best FINAL get all six."""
    from piper import SynthesisConfig
    os.makedirs(folder, exist_ok=True); jobs = []
    for i, say in enumerate(forms(name)):
        for s in SPEEDS[model]:
            for noise in (None, 0.4):
                p = os.path.join(folder, f'{i}-{s:g}-{"n" if noise is None else "c"}.mp3')
                jobs.append({'file': p, 'said': say, 'speed': s, 'noise': noise})
                if os.path.exists(p): continue
                x = np.concatenate([c.audio_float_array for c in W.voice(model).synthesize(say, SynthesisConfig(length_scale=s, noise_scale=noise))])
                W.save_mp3(W.level(W.trim(x)), p)
    qf = os.path.join(folder, 'quick.json')
    quick = json.load(open(qf)) if os.path.exists(qf) else {}
    new = [j for j in jobs if os.path.basename(j['file']) not in quick]
    if new:
        clips = [W.load(j['file']) for j in new]
        heard = [[txt for txt, _ in W.listen(clips, [['a']] * len(clips), m, 1000)] for m in ('tiny.en', 'base.en')]
        for j, a, b in zip(new, *heard): quick[os.path.basename(j['file'])] = [a, b]
        json.dump(quick, open(qf, 'w'), ensure_ascii=False)
    order = sorted(range(len(jobs)), key=lambda i: (-sum(right(name, h) for h in quick[os.path.basename(jobs[i]['file'])]), i))
    best = [jobs[i] for i in order[:FINAL]]
    for j, h in zip(best, hearings([j['file'] for j in best])):
        j['hearings'] = [dict(x, right=right(name, x['heard'])) for x in h]
        j['right'] = sum(x['right'] for x in j['hearings'])
    return best


def licences():
    rows = {}
    for f in sorted(f for f in os.listdir(PROV) if re.fullmatch(r'ship-\d+\.csv', f)):
        for r in csv.DictReader(open(os.path.join(PROV, f))):
            if r.get('licence'): rows[r['voice'].split(' @')[0]] = r['licence']
    return rows


PAIRS = ['b-d', 'p-b', 'm-n', 'c-z', 'e-i', 'a-h', 'g-j', 'v-b']
WHO = {site_voice.SITE_VOICE: '', site_voice.KRISTIN: 'Kristin', site_voice.LJSPEECH: 'LJ Speech'}
PAGE = """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Letter names: listen</title>
<style>
body{font:18px/1.45 system-ui,sans-serif;margin:0 auto;max-width:960px;padding:16px;background:#fbfaf6;color:#1c2430}
h1{font-size:26px;margin:8px 0}h2{font-size:20px;margin:28px 0 10px}p{margin:8px 0}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:12px}
.row{display:flex;flex-wrap:wrap;gap:12px}
button{font:inherit;min-height:104px;border:2px solid #1c2430;border-radius:14px;background:#fff;color:inherit;cursor:pointer;padding:6px}
button b{display:block;font-size:44px;line-height:1.1}button small{display:block;font-size:13px;min-height:18px;color:#5a4a00}
.row button{min-height:72px;min-width:120px}.row button b{font-size:30px}
button.on{background:#ffe08a}button:disabled{border-style:dashed;color:#8a8f98;cursor:default}
button:focus-visible{outline:4px solid #2a6fdb;outline-offset:2px}
</style></head><body>
<h1>The 26 letter names</h1>
<p>Computer voice (Piper text-to-speech), not a recording of a person. The voice is Jenny (Dioco) unless another voice is
named under the letter. Tap a letter to hear it. Not used in any game yet.</p>
__MISSING__
<div class="grid">__LETTERS__</div>
<h2>Pairs to compare</h2>
<p>Each button plays the two letters one after the other.</p>
<div class="row">__PAIRS__</div>
<h2>British Z</h2>
<div class="row">__ZED__</div>
<script>
var CLIPS = __CLIPS__, now = null, run = 0;
function play(names, btn) {
  var mine = ++run;
  if (now) now.pause();
  document.querySelectorAll('button.on').forEach(function (b) { b.classList.remove('on'); });
  btn.classList.add('on');
  (function next(i) {
    if (mine !== run) return;
    if (i >= names.length) { btn.classList.remove('on'); return; }
    now = new Audio('data:audio/mpeg;base64,' + CLIPS[names[i]]);
    now.onended = function () { setTimeout(function () { next(i + 1); }, 350); };
    now.play();
  })(0);
}
document.querySelectorAll('button[data-play]').forEach(function (b) {
  b.addEventListener('click', function () { play(b.dataset.play.split(' '), b); });
});
</script></body></html>
"""


def page(out, record):
    kept = {n: r['kept'] for n, r in record.items() if r.get('kept') and os.path.exists(os.path.join(out, n + '.mp3'))}
    who = lambda n: WHO[kept[n]['voice']] if n in kept else 'no clip passed'
    def button(names, label, note):
        ok = all(n in kept for n in names)
        return f'<button data-play="{" ".join(names)}"{"" if ok else " disabled"}><b>{label}</b><small>{note}</small></button>' if ok \
            else f'<button disabled><b>{label}</b><small>{note or "no clip passed"}</small></button>'
    letters = ''.join(button([c], c.upper() + ' ' + c, who(c)) for c in NAMES[:26])
    pairs = ''.join(button(p.split('-'), p.replace('-', ' \u2013 '), '' if all(n in kept for n in p.split('-')) else 'a letter has no clip') for p in PAIRS)
    zed = button(['z-zed'], 'zed', who('z-zed'))
    missing = [n for n in NAMES if n not in kept]
    clips = {n: base64.b64encode(open(os.path.join(out, n + '.mp3'), 'rb').read()).decode() for n in kept}
    html = (PAGE.replace('__LETTERS__', letters).replace('__PAIRS__', pairs).replace('__ZED__', zed)
            .replace('__MISSING__', f'<p><strong>No clip passed the hearing check for: {", ".join(missing)}.</strong></p>' if missing else '')
            .replace('__CLIPS__', json.dumps(clips)))
    open(os.path.join(out, 'index.html'), 'w').write(html)


def main():
    if 'out' not in opt: sys.exit(__doc__)
    out = opt['out']; os.makedirs(out, exist_ok=True)
    if 'check' in opt:
        bad = 0
        names = [n for n in NAMES if os.path.exists(os.path.join(out, n + '.mp3'))]
        for n, h in zip(names, hearings([os.path.join(out, n + '.mp3') for n in names])):
            k = sum(right(n, x['heard']) for x in h); bad += k < 5
            print('ok  ' if k >= 5 else 'FAIL', n, f'heard right {k} of 6', [x['heard'] for x in h])
        sys.exit(1 if bad else 0)
    pool = opt.get('pool') or os.path.join(ROOT, '.image-work', 'letter-names-pool')
    hj = os.path.join(out, 'hearings.json')
    record = json.load(open(hj)) if os.path.exists(hj) else {}
    for name in [n for n in NAMES if not only or n in only]:
        tried, keep = [], None
        for model in site_voice.MODELS:
            best = takes(name, model, os.path.join(pool, name, model))
            tried += [dict(t, voice=model, file=os.path.relpath(t['file'], pool)) for t in best]
            top = max(best, key=lambda t: t['right'])        # max() keeps the first of equals: the earlier form and speed
            print(f"{name:6s} {model:26s} best {top['right']} of 6  said {top['said']!r} @{top['speed']:g}  heard {[x['heard'] for x in top['hearings']]}", flush=True)
            if top['right'] >= 5: keep = dict(top, voice=model); break
        mp3 = os.path.join(out, name + '.mp3')
        if keep:
            with open(keep['file'], 'rb') as a, open(mp3, 'wb') as b: b.write(a.read())
        elif os.path.exists(mp3):
            os.remove(mp3)
        record[name] = {'accepted': sorted(ACCEPTED[name]), 'kept': None if not keep else {
            'file': name + '.mp3', 'voice': keep['voice'], 'speed': keep['speed'], 'noise': keep['noise'], 'said': keep['said'],
            'right': keep['right'], 'hearings': keep['hearings'], 'db': round(float(W.loudness(W.load(mp3), 16000)), 1)},
            'tried': tried}
        json.dump(record, open(hj, 'w'), indent=1, ensure_ascii=False)
    lic = licences()
    with open(os.path.join(out, 'provenance.csv'), 'w', newline='') as fh:
        c = csv.writer(fh, lineterminator='\n')
        c.writerow('file,family,voice,licence,gate,sha1,old_voice,old_sha1,evidence'.split(','))
        for name in NAMES:
            k = (record.get(name) or {}).get('kept')
            if not k: continue
            c.writerow([f'letter-names/{name}.mp3', 'letter-name', f"{k['voice']} @{k['speed']:g}", lic[k['voice']],
                        f"pass (heard right {k['right']} of 6)", sha1(os.path.join(out, name + '.mp3')), 'new clip', '',
                        f"scripts/letter-names-audio.py; said {k['said']!r}; accepted {'/'.join(sorted(ACCEPTED[name]))}; {k['right']} of 6 "
                        'hearings (tiny.en, base.en, small.en, each with two windows) in the accepted set; not installed, owner listens first'])
    page(out, record)
    missing = [n for n in NAMES if not (record.get(n) or {}).get('kept')]
    print('kept', len(NAMES) - len(missing), 'of', len(NAMES), '| no passing clip:', ', '.join(missing) or 'none')


if __name__ == '__main__':
    main()

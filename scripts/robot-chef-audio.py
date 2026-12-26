#!/usr/bin/env python3
"""Clips for Robot Chef (public/games/robot-chef/audio/). core.js lists every one of them (RC_CORE.jobs()): the customers'
requests, what the robot says, every order the child can build ("cut two tomatoes" + "in the bowl") and the words whose
clip on the site is another voice. ONE voice only: Jenny (scripts/site_voice.py); a clip no Jenny speed passes is
reported, never replaced by another voice. Pipeline as three-blue-cats-audio.py: Piper -> lead-in + tail -> mono 22.05 kHz mp3
-> heard back by faster-whisper small.en (the expected text is never given to it).
The orders are many (every action with every food), so they are first heard twelve at a time by the lighter base.en, in mixed
order, with silence between them; one that is not heard word for word there is made again more slowly and heard by small.en, in a
group, and if that fails too on its own at every pace.
The two halves of an order meet without a pause: the first has no tail, the second no lead-in.

  ~/.venvs/whisper/bin/python scripts/robot-chef-audio.py [--recheck] [--prune] [--kind=say,line,order,where,word] [--heard=file]
--heard keeps the names that passed, so a long run can be stopped and taken up again.
"""
import os, re, sys, json, wave, random, difflib, subprocess
import numpy as np
import site_voice
from piper import PiperVoice, SynthesisConfig
from faster_whisper import WhisperModel

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME = os.path.join(ROOT, 'public', 'games', 'robot-chef')
OUT = os.path.join(GAME, 'audio')
JOBS = json.loads(subprocess.run(['node', '-e', "global.window={};require(process.argv[1]+'/data.js');require(process.argv[1]+'/core.js');console.log(JSON.stringify(window.RC_CORE.jobs()))", GAME],
                                 capture_output=True, text=True, check=True).stdout)
os.makedirs(OUT, exist_ok=True)
# clips with a weak first word ("pour ...") are recorded and heard by robot-chef-orders.py; this script leaves them alone
OTHER = os.path.join(ROOT, 'briefs/voice-provenance/robot-chef-heard.csv')
ALL = {j['file'] for j in JOBS}
if os.path.exists(OTHER): JOBS = [j for j in JOBS if j['file'] not in {r.split(',')[0].split('/')[-1] for r in open(OTHER)}]
if '--prune' in sys.argv:
    keep = ALL
    for f in sorted(os.listdir(OUT)):
        if f.endswith('.mp3') and f not in keep: os.remove(os.path.join(OUT, f)); print('pruned', f)
only = next((a[7:].split(',') for a in sys.argv if a.startswith('--kind=')), None)

SPEEDS = (1.15, 1.1, 1.0, 1.25, 0.95, 1.35)
SLOW = 1.35   # Jenny's quick "cut" is heard as "put", the one mix-up this game cannot have: every "cut" order is said slowly
pace = lambda text: SLOW if text.startswith('cut ') else SPEEDS[0]
PAD = {'order': 'adelay=280|280,apad=pad_dur=0.02', 'where': 'apad=pad_dur=0.28'}
voice = PiperVoice.load(site_voice.model_path(site_voice.SITE_VOICE))
model = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=2)
# the same sounds written another way: "to eggs", "flower", "a peace of"; joined without spaces, "red fish" = "redfish"
SAME = {'one': '1', 'two': '2', 'to': '2', 'too': '2', 'three': '3', 'flower': 'flour', 'peaces': 'pieces', 'cooky': 'cookie', 'cookies': 'cookies', 'lets': 'lets', 'mm': 'hmm', 'mmm': 'hmm', 'hm': 'hmm', 'hmmm': 'hmm', 'poor': 'pour', 'pore': 'pour', 'an': 'an', 'im': 'im', 'uh': 'a', 'bred': 'bread'}
tokens = lambda s: [SAME.get(w, w) for w in re.sub(r'[^a-z0-9 ]', '', s.lower().replace('-', ' ').replace("'", '').replace('’', '').replace('i am ', 'im ')).split()]
norm = lambda s: ''.join(tokens(s))

def sound(mp3):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', mp3, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'],
                                        capture_output=True, check=True).stdout, np.int16).astype(np.float32) / 32768
def hear(mp3): return listen(sound(mp3), model)
def listen(pcm, model):
    return ' '.join(x.text for x in model.transcribe(pcm, language='en', beam_size=5, vad_filter=False)[0]).strip()

def trim(wav):   # Piper's own silence at both ends goes, so the two halves of an order meet
    with wave.open(wav) as f: par, pcm = f.getparams(), np.frombuffer(f.readframes(f.getnframes()), np.int16)
    loud = np.nonzero(np.abs(pcm.astype(np.int32)) > 250)[0]
    if not len(loud): return
    edge = par.framerate // 40
    with wave.open(wav, 'wb') as f: f.setparams(par); f.writeframes(pcm[max(0, loud[0] - edge):loud[-1] + edge].tobytes())

def render(text, kind, mp3, speed):
    wav = mp3 + '.tmp.wav'
    with wave.open(wav, 'wb') as f: voice.synthesize_wav(text, f, syn_config=SynthesisConfig(length_scale=speed))
    if kind in PAD: trim(wav)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-af', PAD.get(kind, site_voice.PAD_FILTER), '-ac', '1', '-ar', '22050', '-q:a', '8' if kind in PAD else '7', mp3], check=True)
    os.remove(wav)

HEARD = next((a[8:] for a in sys.argv if a.startswith('--heard=')), None)
passed = set(open(HEARD).read().split()) if HEARD and os.path.exists(HEARD) else set()
def keep(files):
    passed.update(files)
    if HEARD: open(HEARD, 'w').write('\n'.join(sorted(passed)))

def together(jobs, name='base.en'):   # -> the files heard word for word among the others
    good = set(); light = WhisperModel(name, device='cpu', compute_type='int8', cpu_threads=2)
    for i in range(0, len(jobs), 12):
        part = jobs[i:i + 12]
        pcm = np.concatenate([np.concatenate([sound(os.path.join(OUT, j['file'])), np.zeros(9600, np.float32)]) for j in part])
        got = tokens(listen(pcm, light)); want = [(t, n) for n, j in enumerate(part) for t in tokens(j['text'])]
        hit = {}
        for a, b, size in difflib.SequenceMatcher(None, [t for t, _ in want], got, autojunk=False).get_matching_blocks():
            for k in range(size): hit[a + k] = b + k
        for n, j in enumerate(part):
            at = [hit.get(k) for k, (_, m) in enumerate(want) if m == n]
            if None not in at and at[-1] - at[0] == len(at) - 1: good.add(j['file'])   # every word, nothing in between
        keep(good); print(i + len(part), 'heard', len(good), 'good', flush=True)
    return good

missed, made, checked = [], 0, 0
JOBS = [j for j in JOBS if (not only or j['kind'] in only) and j['file'] not in passed]
batch = [j for j in JOBS if j['kind'] in ('order', 'line') and (HEARD or '--recheck' in sys.argv or not os.path.exists(os.path.join(OUT, j['file'])))]
if batch:
    random.Random(7).shuffle(batch)
    if '--recheck' not in sys.argv:
        for j in batch:
            if not os.path.exists(os.path.join(OUT, j['file'])): render(j['text'][0].upper() + j['text'][1:].rstrip('.!') + (j['text'][-1] if j['text'][-1] in '.!' else '.'), j['kind'], os.path.join(OUT, j['file']), pace(j['text']))
        made += len(batch); print(made, 'made', flush=True)
    good = together(batch); checked += len(batch)
    again = [j for j in batch if j['file'] not in good]
    for j in again: render(j['text'][0].upper() + j['text'][1:].rstrip('.!') + (j['text'][-1] if j['text'][-1] in '.!' else '.'), j['kind'], os.path.join(OUT, j['file']), SLOW)
    good |= together(again, 'small.en')
    for j in batch:
        if j['file'] not in good: os.remove(os.path.join(OUT, j['file']))   # made and heard again on its own below
    JOBS = [j for j in JOBS if j['file'] not in good]
for j in JOBS:
    text, kind, mp3 = j['text'], j['kind'], os.path.join(OUT, j['file'])
    if os.path.exists(mp3):
        if '--recheck' in sys.argv:
            checked += 1; h = hear(mp3)
            if norm(h) != norm(text): missed.append((text, h))
            else: keep([j['file']])
        continue
    forms = [text.capitalize() + '.', text + '.', text.capitalize() + '!'] if kind in ('word', 'where') else [text.capitalize() + '.', text.capitalize() + '!'] if kind == 'order' else [text]
    heard, ok = [], False
    for form in forms:
        for sp in (SLOW, *SPEEDS[:-1]) if text.startswith('cut') else (*SPEEDS, 1.5, 1.7):
            render(form, kind, mp3, sp); checked += 1; h = hear(mp3)
            if norm(h) == norm(text): ok = True; break
            heard.append(h)
        if ok: break
    made += 1
    if ok: keep([j['file']])
    if not ok:
        render(forms[0], kind, mp3, SPEEDS[0]); missed.append((text, heard[:6]))
    if made % 100 == 0: print(made, 'made', flush=True)
print(f'{len(JOBS)} clips, {made} made, {checked} heard back, {len(missed)} not heard exactly')
for m in missed: print('  ', m)

#!/usr/bin/env python3
"""Clips for Who Is It? (public/games/who-is-it/audio/) from its core.js: every sentence the game can ever say, whole
(questions, answers, true sentences about a child; nothing is glued together from words), and every word tile. ONE voice
only: Jenny (scripts/site_voice.py). A clip no Jenny speed passes is reported, never replaced by another voice.
Piper -> lead-in + tail -> mono 22.05 kHz mp3 -> heard back by faster-whisper small.en (the expected text is never given
to it).

  ~/.venvs/whisper/bin/python scripts/who-is-it-audio.py [--recheck] [--prune] [--only=<slug,slug>]
"""
import os, re, sys, json, wave, subprocess
import numpy as np
import site_voice
from piper import PiperVoice, SynthesisConfig
from faster_whisper import WhisperModel

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME = os.path.join(ROOT, 'public', 'games', 'who-is-it')
OUT = os.path.join(GAME, 'audio')
D = json.loads(subprocess.run(['node', '-e', "const w={};new Function('window',require('fs').readFileSync(process.argv[1],'utf8'))(w);"
                              "const C=w.WI_CORE;console.log(JSON.stringify([...C.clips().map(t=>[t,C.slug(t),0]),...C.TILES.map(t=>[t,'w-'+C.slug(t),1])]))",
                              os.path.join(GAME, 'core.js')], capture_output=True, text=True, check=True).stdout)
only = next((a[7:].split(',') for a in sys.argv if a.startswith('--only=')), None)
jobs = [(t, n, [t.capitalize() + '.', 'Look. ' + t.capitalize() + '.', t + '.', t.capitalize() + '!'] if tile else [t]) for t, n, tile in D if not only or n in only]
os.makedirs(OUT, exist_ok=True)
if '--prune' in sys.argv:
    keep = {n + '.mp3' for _, n, _ in D}
    for f in sorted(os.listdir(OUT)):
        if f.endswith('.mp3') and f not in keep: os.remove(os.path.join(OUT, f)); print('pruned', f)

# (length_scale, noise_scale): the usual speeds first; then other takes, for the few that are not heard right ("a ball" as "a bowl")
TAKES = [(sp, None) for sp in (1.15, 1.1, 1.0, 1.25, 0.95, 1.35)] + [(sp, n) for n in (0.3, 0.5, 0.85) for sp in (1.2, 1.05, 1.4, 1.5)]
voice = PiperVoice.load(site_voice.model_path(site_voice.SITE_VOICE))
model = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=2)
SAME = {'blonde': 'blond', 'read': 'red', 'whos': 'whois', 'its': 'itis', 'thats': 'thatis', 'shes': 'sheis', 'hes': 'heis'}   # the same sounds, or the same words
norm = lambda s: ''.join(SAME.get(w, w) for w in re.sub(r'[^a-z0-9 ]', '', s.lower().replace('-', ' ').replace("'", '')).split())
def hear(mp3):
    pcm = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', mp3, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'],
                                       capture_output=True, check=True).stdout, np.int16).astype(np.float32) / 32768
    return ' '.join(x.text for x in model.transcribe(pcm, language='en', beam_size=5, vad_filter=False)[0]).strip()
def after_pause(wav):
    # a word said right after "Look." is often clearer than the word alone: keep only what follows the longest silence
    with wave.open(wav) as f: par, pcm = f.getparams(), np.frombuffer(f.readframes(f.getnframes()), np.int16)
    step = par.framerate // 200                                    # 5 ms
    loud = [np.abs(pcm[i:i + step].astype(np.int32)).max() > 500 for i in range(0, len(pcm) - step, step)]
    idx = [i for i, x in enumerate(loud) if x]
    gap, start = max(((b - a, b) for a, b in zip(idx, idx[1:])), default=(0, 0))
    if gap < 12: return                                            # no real pause: the whisper check will refuse it
    with wave.open(wav, 'wb') as f: f.setparams(par); f.writeframes(pcm[max(0, start - 6) * step:].tobytes())
def render(text, mp3, speed, noise=None):
    wav = mp3 + '.tmp.wav'
    with wave.open(wav, 'wb') as f: voice.synthesize_wav(text, f, syn_config=SynthesisConfig(length_scale=speed, noise_scale=noise))
    if text.startswith('Look. '): after_pause(wav)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-af', site_voice.PAD_FILTER, '-ac', '1', '-ar', '22050', '-q:a', '7', mp3], check=True)
    os.remove(wav)

missed, made, checked = [], 0, 0
for text, name, forms in jobs:
    mp3 = os.path.join(OUT, name + '.mp3')
    if os.path.exists(mp3):
        if '--recheck' in sys.argv:
            checked += 1; h = hear(mp3)
            if norm(h) != norm(text): missed.append((text, h))
        continue
    heard, ok = [], False
    for form, (sp, noise) in [(f, t) for takes in (TAKES[:6], TAKES[6:]) for f in forms for t in takes]:
        render(form, mp3, sp, noise); checked += 1; h = hear(mp3)
        if norm(h) == norm(text): ok = True; break
        heard.append(h)
    made += 1
    if not ok:
        render(forms[0], mp3, TAKES[0][0]); missed.append((text, heard))
print(f'{len(jobs)} clips, {made} made, {checked} heard back, {len(missed)} not heard exactly')
for m in missed: print('  ', m)

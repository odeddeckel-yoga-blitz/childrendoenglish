#!/usr/bin/env python3
"""Clips for Treasure Map (public/games/treasure-map/audio/): every sentence and every word tile the game can say, from the
list its own core.js makes. ONE voice only: Jenny (scripts/site_voice.py); a clip no Jenny speed passes is reported, never
replaced by another voice. Pipeline as three-blue-cats-audio.py: Piper -> lead-in + tail -> mono 22.05 kHz mp3 -> heard back by
faster-whisper small.en (the expected text is never given to it).

  ~/.venvs/whisper/bin/python scripts/treasure-map-audio.py [--recheck] [--prune]
"""
import os, re, sys, json, wave, subprocess
import numpy as np
import site_voice
from piper import PiperVoice, SynthesisConfig
from faster_whisper import WhisperModel

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME = os.path.join(ROOT, 'public', 'games', 'treasure-map')
OUT = os.path.join(GAME, 'audio')
JS = ("global.window={};require(process.argv[1]+'/data.js');require(process.argv[1]+'/core.js');"
      "console.log(JSON.stringify([window.TM_CORE.sentences(),window.TM_CORE.words()]))")
SENTENCES, WORDS = json.loads(subprocess.run(['node', '-e', JS, GAME], capture_output=True, text=True, check=True).stdout)
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower().replace("'", '')).strip('-')
jobs = [(s, slug(s), [s]) for s in SENTENCES] + [(w, 'w-' + slug(w), [w.capitalize() + '.', w + '.', w.capitalize() + '!', w.capitalize() + ',']) for w in WORDS]
os.makedirs(OUT, exist_ok=True)
if '--prune' in sys.argv:
    keep = {s + '.mp3' for _, s, _ in jobs}
    for f in sorted(os.listdir(OUT)):
        if f.endswith('.mp3') and f not in keep: os.remove(os.path.join(OUT, f)); print('pruned', f)

SPEEDS = (1.15, 1.1, 1.0, 1.25, 0.95, 1.35)
voice = PiperVoice.load(site_voice.model_path(site_voice.SITE_VOICE))
model = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=2)
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())   # joined without spaces: "tea pot" and "teapot" are the same sounds
def hear(mp3):
    pcm = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', mp3, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'],
                                       capture_output=True, check=True).stdout, np.int16).astype(np.float32) / 32768
    return ' '.join(x.text for x in model.transcribe(pcm, language='en', beam_size=5, vad_filter=False)[0]).strip()
def render(text, mp3, speed):
    wav = mp3 + '.tmp.wav'
    with wave.open(wav, 'wb') as f: voice.synthesize_wav(text, f, syn_config=SynthesisConfig(length_scale=speed))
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
    for form in forms:
        for sp in SPEEDS:
            render(form, mp3, sp); checked += 1; h = hear(mp3)
            if norm(h) == norm(text): ok = True; break
            heard.append(h)
        if ok: break
    made += 1
    if not ok:
        render(forms[0], mp3, SPEEDS[0]); missed.append((text, heard[:6]))
print(f'{len(jobs)} clips, {made} made, {checked} heard back, {len(missed)} not heard exactly')
for m in missed: print('  ', m)

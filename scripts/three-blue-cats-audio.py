#!/usr/bin/env python3
"""Clips for Three Blue Cats (public/games/three-blue-cats/audio/) from its data.js: every wish as one recorded sentence, and the
words in TBC_DATA.OWN (the site's clip for them is another voice, was never heard right, or does not exist). ONE voice
only: Jenny (scripts/site_voice.py), so a wish and its words always sound like the same person; a clip no Jenny speed
passes is reported, never replaced by another voice. Pipeline as grammar-audio.py: Piper -> lead-in + tail -> mono
22.05 kHz mp3 -> heard back by faster-whisper small.en (the expected text is never given to it).

  ~/.venvs/whisper/bin/python scripts/three-blue-cats-audio.py [--recheck] [--prune]
"""
import os, re, sys, json, wave, subprocess
import numpy as np
import site_voice
from piper import PiperVoice, SynthesisConfig
from faster_whisper import WhisperModel

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME = os.path.join(ROOT, 'public', 'games', 'three-blue-cats')
OUT = os.path.join(GAME, 'audio')
D = json.loads(subprocess.run(['node', '-e', "global.window={};require(process.argv[1]);console.log(JSON.stringify(window.TBC_DATA))",
                              os.path.join(GAME, 'data.js')], capture_output=True, text=True, check=True).stdout)
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower().replace("'", '')).strip('-')
jobs = [(w['en'], slug(w['en']), [w['en']]) for lv in D['LEVELS'] for w in lv['wishes']]
jobs += [(w, 'w-' + slug(w), [w.capitalize() + '.', w + '.', w.capitalize() + '!'] + ['A ' + w + '.'] * 3) for w in D['OWN']]
os.makedirs(OUT, exist_ok=True)
if '--prune' in sys.argv:
    keep = {s + '.mp3' for _, s, _ in jobs}
    for f in sorted(os.listdir(OUT)):
        if f.endswith('.mp3') and f not in keep: os.remove(os.path.join(OUT, f)); print('pruned', f)

SPEEDS = (1.15, 1.1, 1.0, 1.25, 0.95, 1.35)
voice = PiperVoice.load(site_voice.model_path(site_voice.SITE_VOICE))
model = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=2)
NUM = {'one': '1', 'two': '2', 'three': '3', 'four': '4', 'five': '5', 'ten': '10'}
NUM.update({'b': 'bee', 'be': 'bee'})   # said alone, "bee" is the letter's name
# joined without spaces: "red fish" and "redfish" are the same sounds
norm = lambda s: ''.join(NUM.get(w, w) for w in re.sub(r'[^a-z0-9 ]', '', s.lower().replace('-', ' ').replace("'", '')).split())
def hear(mp3):
    pcm = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', mp3, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'],
                                       capture_output=True, check=True).stdout, np.int16).astype(np.float32) / 32768
    return ' '.join(x.text for x in model.transcribe(pcm, language='en', beam_size=5, vad_filter=False)[0]).strip()
def drop_article(wav):
    # Jenny says "cat" alone as "cash" or "pass" but says it well in "A cat.": cut at the silence in front of the k
    with wave.open(wav) as f: par, pcm = f.getparams(), np.frombuffer(f.readframes(f.getnframes()), np.int16)
    step = par.framerate // 200                                    # 5 ms
    loud = np.array([np.abs(pcm[i:i + step].astype(np.int32)).max() for i in range(0, len(pcm) - step, step)]) > 900
    first = int(np.argmax(loud)); quiet = next((i for i in range(first + 6, len(loud) - 4) if not loud[i:i + 4].any()), None)
    if quiet is None: return
    start = next((i for i in range(quiet, len(loud)) if loud[i]), quiet)
    with wave.open(wav, 'wb') as f: f.setparams(par); f.writeframes(pcm[max(0, start - 2) * step:].tobytes())
def render(text, mp3, speed):
    wav = mp3 + '.tmp.wav'
    with wave.open(wav, 'wb') as f: voice.synthesize_wav(text, f, syn_config=SynthesisConfig(length_scale=speed))
    if text.startswith('A ') and text[2:-1] in D['OWN']: drop_article(wav)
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

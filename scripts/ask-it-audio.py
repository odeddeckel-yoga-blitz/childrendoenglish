#!/usr/bin/env python3
"""The clips of Ask It! (public/games/ask-it/audio/<slug>.mp3): every question and every answer the game can show, one clip
each, and each question word alone. The list is AI_CORE.says() of public/games/ask-it/core.js. ONE voice: Jenny
(scripts/site_voice.py), the site's licensed computer voice; a text that no Jenny speed says clearly is reported, never given to
another voice. Piper -> 280 ms lead-in + tail -> mono 22.05 kHz mp3 -> heard back by faster-whisper small.en, which is never
told the text. The method of scripts/grammar-audio.py, with its own record so the two lists never collide.

scripts/ask-it-audio.json is the record: voice, speed and checksum of each clip, and whether it was heard back word for word.
src/__tests__/askIt.test.js fails when a clip is missing, has other bytes or is not on the record.
A computer voice: never call it anything else.

  ~/.venvs/whisper/bin/python scripts/ask-it-audio.py [--rerender]     makes what is missing (or all), removes clips of no text
"""
import hashlib, json, os, re, subprocess, sys, wave
import numpy as np
import site_voice
from piper import PiperVoice, SynthesisConfig
from faster_whisper import WhisperModel

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RECORD = os.path.join(ROOT, 'scripts', 'ask-it-audio.json')
DIR = os.path.join(ROOT, 'public', 'games', 'ask-it', 'audio')
SPEEDS = (1.1, 1.15, 1.0, 1.2, 0.95, 1.3)
JS = "const vm=require('vm'),fs=require('fs');const b={window:{}};vm.runInNewContext(fs.readFileSync('public/games/ask-it/core.js','utf8'),b);const C=b.window.AI_CORE;process.stdout.write(JSON.stringify(C.says().map(t=>({text:t,slug:C.slug(t)}))))"
SENT = json.loads(subprocess.run(['node', '-e', JS], capture_output=True, text=True, check=True, cwd=ROOT).stdout)
old = json.load(open(RECORD))['clips'] if os.path.exists(RECORD) and '--rerender' not in sys.argv else {}
path = lambda n: os.path.join(DIR, n + '.mp3')
sha = lambda f: hashlib.sha1(open(f, 'rb').read()).hexdigest()

os.makedirs(DIR, exist_ok=True)
keep = {x['slug'] for x in SENT}
assert len(keep) == len(SENT), 'two texts with one file name'
for f in os.listdir(DIR):
    if f.endswith('.mp3') and f[:-4] not in keep: os.remove(os.path.join(DIR, f))

voice = PiperVoice.load(site_voice.model_path(site_voice.SITE_VOICE))
model = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=2)
# the same word written another way by the listener: a figure for a number word, a clock time, another spelling of a name
SAME = {'one': '1', 'two': '2', 'three': '3', 'four': '4', 'five': '5', 'six': '6', 'seven': '7', 'oclock': '', 'for': '4', 'maia': 'maya', 'mya': 'maya', 'danna': 'dana', 'dayna': 'dana'}
def norm(s):
    s = re.sub(r'(\d):00', r'\1', s.lower().replace('-', ' ').replace("'", '').replace('’', ''))
    return ''.join(SAME.get(w, w) for w in re.sub(r'[^a-z0-9 ]', '', s).split())

def render(text, mp3, speed):
    wav = mp3 + '.tmp.wav'
    with wave.open(wav, 'wb') as f: voice.synthesize_wav(text, f, syn_config=SynthesisConfig(length_scale=speed))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-af', site_voice.PAD_FILTER, '-ac', '1', '-ar', '22050', '-q:a', '7', mp3], check=True)
    os.remove(wav)
def hear(mp3):
    pcm = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', mp3, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'], capture_output=True, check=True).stdout, np.int16).astype(np.float32) / 32768
    return ' '.join(x.text for x in model.transcribe(pcm, language='en', beam_size=5, vad_filter=False)[0]).strip()

clips, made = {}, 0
def save(): json.dump({'voice': site_voice.SITE_VOICE, 'clips': clips}, open(RECORD, 'w'), indent=1, ensure_ascii=False)
for x in SENT:
    n, mp3 = x['slug'], path(x['slug'])
    if n in old and os.path.exists(mp3) and old[n]['sha1'] == sha(mp3) and old[n]['heard'] is True: clips[n] = old[n]; continue
    heard = []
    for speed in SPEEDS:
        render(x['text'], mp3, speed); h = hear(mp3); heard.append(h)
        if norm(h) == norm(x['text']): break
    ok = norm(heard[-1]) == norm(x['text']); made += 1
    if not ok: render(x['text'], mp3, SPEEDS[0]); print('NOT HEARD', n, heard, flush=True)
    clips[n] = {'text': x['text'], 'speed': speed if ok else SPEEDS[0], 'sha1': sha(mp3), 'heard': True if ok else heard[:4]}
    if made % 20 == 0: save(); print(made, flush=True)
save()
print(f"{len(SENT)} texts, {made} made, {sum(c['heard'] is not True for c in clips.values())} not heard word for word")

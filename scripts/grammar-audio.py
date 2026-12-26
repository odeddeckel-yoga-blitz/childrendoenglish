#!/usr/bin/env python3
"""The clips of the three grammar games: public/games/<game>/audio/<slug>.mp3, one whole sentence each. The sentences come from
scripts/grammar-sentences.mjs (every sentence a game can say). ONE voice: Jenny (scripts/site_voice.py), so two sentences of a
round always sound like the same person; a sentence that no Jenny speed says clearly is reported, never given to another voice.
Piper -> 280 ms lead-in + tail -> mono 22.05 kHz mp3 -> heard back by faster-whisper small.en, which is never told the sentence.

scripts/grammar-audio.json is the record of where each clip comes from: voice, speed and checksum. The test
(src/__tests__/grammarItems.test.js) fails when a clip is not on it, has other bytes or was not heard back word for word.
A computer voice: never call it anything else.

  ~/.venvs/whisper/bin/python scripts/grammar-audio.py [--rerender]     makes what is missing (or all), removes clips of no sentence
"""
import hashlib, json, os, re, subprocess, sys, wave
import numpy as np
import site_voice
from piper import PiperVoice, SynthesisConfig
from faster_whisper import WhisperModel

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RECORD = os.path.join(ROOT, 'scripts', 'grammar-audio.json')
SPEEDS = (1.1, 1.15, 1.0, 1.2, 0.95, 1.3)
SENT = json.loads(subprocess.run(['node', os.path.join(ROOT, 'scripts', 'grammar-sentences.mjs')], capture_output=True, text=True, check=True, cwd=ROOT).stdout)
old = json.load(open(RECORD))['clips'] if os.path.exists(RECORD) and '--rerender' not in sys.argv else {}
name = lambda x: f"{x['game']}/{x['slug']}"
path = lambda n: os.path.join(ROOT, 'public', 'games', n.split('/')[0], 'audio', n.split('/')[1] + '.mp3')
sha = lambda f: hashlib.sha1(open(f, 'rb').read()).hexdigest()

keep = {name(x) for x in SENT}
for game in sorted({x['game'] for x in SENT}):
    d = os.path.join(ROOT, 'public', 'games', game, 'audio'); os.makedirs(d, exist_ok=True)
    for f in os.listdir(d):
        if f.endswith('.mp3') and f'{game}/{f[:-4]}' not in keep: os.remove(os.path.join(d, f))

voice = PiperVoice.load(site_voice.model_path(site_voice.SITE_VOICE))
model = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=2)
SAME = {'one': '1', 'two': '2', 'three': '3', 'ten': '10', 'lilly': 'lily', 'grandmother': 'grandma', 'mum': 'mom'}
norm = lambda s: ''.join(SAME.get(w, w) for w in re.sub(r'[^a-z0-9 ]', '', s.lower().replace('-', ' ').replace("'", '')).split())   # "book shelf" = "bookshelf"

def after_first(wav):
    # keeps what comes after the first pause: "Yes. The ball is ..." -> "The ball is ..."
    with wave.open(wav) as f: par, pcm = f.getparams(), np.frombuffer(f.readframes(f.getnframes()), np.int16)
    step = par.framerate // 200                                    # 5 ms
    loud = np.array([np.abs(pcm[i:i + step].astype(np.int32)).max() for i in range(0, len(pcm) - step, step)]) > 500
    first = int(np.argmax(loud)); quiet = next((i for i in range(first + 10, len(loud) - 24) if not loud[i:i + 24].any()), None)
    if quiet is None: return False
    start = next((i for i in range(quiet, len(loud)) if loud[i]), quiet)
    with wave.open(wav, 'wb') as f: f.setparams(par); f.writeframes(pcm[max(0, start - 6) * step:].tobytes())
    return True
def render(text, mp3, speed, way=0):
    # way 1: said after a short word that is cut off again (alone, Jenny swallows the first "The"); way 2: a comma after the subject
    said = 'Yes. ' + text if way == 1 else re.sub(r'^((?:The|My|Now the|Yesterday the) \w+) ', r'\1, ', text) if way == 2 else text
    wav = mp3 + '.tmp.wav'
    with wave.open(wav, 'wb') as f: voice.synthesize_wav(said, f, syn_config=SynthesisConfig(length_scale=speed))
    if way == 1: after_first(wav)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-af', site_voice.PAD_FILTER, '-ac', '1', '-ar', '22050', '-q:a', '7', mp3], check=True)
    os.remove(wav)
def hear(mp3):
    pcm = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', mp3, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'], capture_output=True, check=True).stdout, np.int16).astype(np.float32) / 32768
    return ' '.join(x.text for x in model.transcribe(pcm, language='en', beam_size=5, vad_filter=False)[0]).strip()

clips, made = {}, 0
def save(): json.dump({'voice': site_voice.SITE_VOICE, 'clips': clips}, open(RECORD, 'w'), indent=1, ensure_ascii=False)
for x in SENT:
    n, mp3 = name(x), path(name(x))
    if n in old and os.path.exists(mp3) and old[n]['sha1'] == sha(mp3) and old[n]['heard'] is True: clips[n] = old[n]; continue
    heard = []
    for way, speed in [(0, s) for s in SPEEDS[:3]] + [(1, s) for s in SPEEDS] + [(2, s) for s in SPEEDS] + [(0, s) for s in SPEEDS]:
        render(x['text'], mp3, speed, way); h = hear(mp3); heard.append(h)
        if norm(h) == norm(x['text']): break
    ok = norm(heard[-1]) == norm(x['text']); made += 1
    if not ok: render(x['text'], mp3, SPEEDS[0]); print('NOT HEARD', n, heard[:6], flush=True)
    clips[n] = {'speed': speed if ok else SPEEDS[0], **({'way': way} if ok and way else {}), 'sha1': sha(mp3), 'heard': True if ok else heard[:4]}
    if made % 20 == 0: save(); print(made, flush=True)
save()
print(f"{len(SENT)} sentences, {made} made, {sum(c['heard'] is not True for c in clips.values())} not heard word for word")

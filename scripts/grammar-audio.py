#!/usr/bin/env python3
"""Sentence clips for the grammar pilot games (public/games/<game>/audio/<slug>.mp3), the whole-sentence TTS of the
pilot plan. The sentences come from scripts/grammar-sentences.mjs (every sentence a game says). Same pipeline as the
word clips: Piper en_US-amy-medium at 1.15 -> 280 ms lead-in + tail -> mono 22.05 kHz mp3. Then every clip is HEARD BACK
(kit PATTERNS 3b-gate): faster-whisper small.en (never base.en), vad_filter=False, no prompt (the expected text is never
given to it), words compared without punctuation; "cannot" = "can't". Skips clips that already exist; prints every
sentence whisper did not hear exactly and writes them to scripts/grammar-audio-misses.json (empty list = all heard).
The voice is computer TTS: never call it a native speaker.

  ~/.venvs/whisper/bin/python scripts/grammar-audio.py [--recheck] [--prune]
  --recheck: whisper-check existing clips too;  --prune: delete clips no sentence uses any more (an edited item)
"""
import os, re, sys, json, wave, subprocess
import numpy as np
from piper import PiperVoice, SynthesisConfig
from faster_whisper import WhisperModel

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SENT = json.loads(subprocess.run(['node', os.path.join(ROOT, 'scripts', 'grammar-sentences.mjs')],
                                 capture_output=True, text=True, check=True, cwd=ROOT).stdout)
recheck = '--recheck' in sys.argv
if '--prune' in sys.argv:
    keep = {(x['game'], x['slug'] + '.mp3') for x in SENT}
    for game in sorted({x['game'] for x in SENT}):
        d = os.path.join(ROOT, 'public', 'games', game, 'audio')
        for f in sorted(os.listdir(d)) if os.path.isdir(d) else []:
            if f.endswith('.mp3') and (game, f) not in keep:
                os.remove(os.path.join(d, f)); print('pruned', game, f)

voice = PiperVoice.load(os.path.expanduser('~/.venvs/piper-voices/en_US-amy-medium.onnx'))
model = WhisperModel('small.en', device='cpu', compute_type='int8')
EQUIV = {'cannot': 'cant', 'can not': 'cant', 'ok': 'okay', 'one': '1', 'two': '2', 'three': '3', 'four': '4', 'ten': '10', 'lilly': 'lily'}
def norm(s):
    s = s.lower().replace('-', ' ').replace('’', "'")
    for a, b in EQUIV.items(): s = re.sub(r'\b' + a + r'\b', b, s)
    return re.sub(r"[^a-z0-9 ]", '', s.replace("'", '')).split()

missed, made, checked = [], 0, 0
for item in SENT:
    out_dir = os.path.join(ROOT, 'public', 'games', item['game'], 'audio')
    os.makedirs(out_dir, exist_ok=True)
    mp3 = os.path.join(out_dir, item['slug'] + '.mp3')
    exists = os.path.exists(mp3)
    if exists and not recheck: continue
    if not exists:
        wav = os.path.join(out_dir, '_tmp.wav')
        with wave.open(wav, 'wb') as f:
            voice.synthesize_wav(item['text'], f, syn_config=SynthesisConfig(length_scale=1.15))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-af', 'adelay=280|280,apad=pad_dur=0.28', '-ac', '1',
                        '-ar', '22050', '-q:a', '7', mp3], check=True)
        os.remove(wav)
        made += 1
    pcm = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', mp3, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'],
                                       capture_output=True, check=True).stdout, np.int16).astype(np.float32) / 32768
    heard = ' '.join(x.text for x in model.transcribe(pcm, language='en', beam_size=5, vad_filter=False)[0]).strip()
    checked += 1
    if norm(heard) != norm(item['text']): missed.append({'game': item['game'], 'text': item['text'], 'heard': heard})
print(f"{len(SENT)} sentences, {made} rendered, {checked} heard back, {len(missed)} not heard exactly:")
for m in missed: print(f"  [{m['game']}] {m['text']!r} -> {m['heard']!r}")
json.dump(missed, open(os.path.join(ROOT, 'scripts', 'grammar-audio-misses.json'), 'w'), indent=1, ensure_ascii=False)

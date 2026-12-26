#!/usr/bin/env python3
"""Sentence clips for the grammar pilot games (public/games/<game>/audio/<slug>.mp3), the whole-sentence TTS of the
pilot plan. The sentences come from scripts/grammar-sentences.mjs (every sentence a game says). Same pipeline as the
word clips: Piper Jenny (Dioco, scripts/site_voice.py; the next site voice when a clip is not heard right) -> 280 ms lead-in + tail -> mono 22.05 kHz mp3. Then every clip is HEARD BACK
(kit PATTERNS 3b-gate): faster-whisper small.en (never base.en), vad_filter=False, no prompt (the expected text is never
given to it), words compared without punctuation; "cannot" = "can't". Skips clips that already exist; prints every
sentence whisper did not hear exactly and writes them to scripts/grammar-audio-misses.json (empty list = all heard).
The voice is computer TTS: never call it a native speaker.

  ~/.venvs/whisper/bin/python scripts/grammar-audio.py [--recheck] [--prune] [--rerender]
  --recheck: whisper-check existing clips too;  --prune: delete clips no sentence uses any more (an edited item)
  --rerender: make every clip again (a voice change)
"""
import os, re, sys, json, wave, subprocess
import numpy as np
import site_voice  # the site voice + fallback chain (scripts/site_voice.py)
from piper import PiperVoice, SynthesisConfig
from faster_whisper import WhisperModel

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SENT = json.loads(subprocess.run(['node', os.path.join(ROOT, 'scripts', 'grammar-sentences.mjs')],
                                 capture_output=True, text=True, check=True, cwd=ROOT).stdout)
recheck = '--recheck' in sys.argv
rerender = '--rerender' in sys.argv
if '--prune' in sys.argv:
    keep = {(x['game'], x['slug'] + '.mp3') for x in SENT}
    for game in sorted({x['game'] for x in SENT}):
        d = os.path.join(ROOT, 'public', 'games', game, 'audio')
        for f in sorted(os.listdir(d)) if os.path.isdir(d) else []:
            if f.endswith('.mp3') and (game, f) not in keep:
                os.remove(os.path.join(d, f)); print('pruned', game, f)

loaded = {}
model = WhisperModel('small.en', device='cpu', compute_type='int8')
EQUIV = {'cannot': 'cant', 'can not': 'cant', 'ok': 'okay', 'one': '1', 'two': '2', 'three': '3', 'four': '4', 'ten': '10', 'lilly': 'lily'}
def norm(s):
    s = s.lower().replace('-', ' ').replace('’', "'")
    for a, b in EQUIV.items(): s = re.sub(r'\b' + a + r'\b', b, s)
    return re.sub(r"[^a-z0-9 ]", '', s.replace("'", '')).split()

def render(text, mp3, name, speed):
    if name not in loaded: loaded[name] = PiperVoice.load(site_voice.model_path(name))
    wav = mp3 + '.tmp.wav'
    with wave.open(wav, 'wb') as f:
        loaded[name].synthesize_wav(text, f, syn_config=SynthesisConfig(length_scale=speed))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-af', site_voice.PAD_FILTER, '-ac', '1',
                    '-ar', '22050', '-q:a', '7', mp3], check=True)
    os.remove(wav)
def hear(mp3):
    pcm = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', mp3, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'],
                                       capture_output=True, check=True).stdout, np.int16).astype(np.float32) / 32768
    return ' '.join(x.text for x in model.transcribe(pcm, language='en', beam_size=5, vad_filter=False)[0]).strip()

missed, made, checked, by_voice = [], 0, 0, {}
for item in SENT:
    out_dir = os.path.join(ROOT, 'public', 'games', item['game'], 'audio')
    os.makedirs(out_dir, exist_ok=True)
    mp3 = os.path.join(out_dir, item['slug'] + '.mp3')
    new = rerender or not os.path.exists(mp3)
    if not new and not recheck: continue
    checked += 1
    for name, speed in (site_voice.CHAIN if new else [(None, None)]):
        if new: render(item['text'], mp3, name, speed)
        heard = hear(mp3)
        if norm(heard) == norm(item['text']): break
    else:
        missed.append({'game': item['game'], 'text': item['text'], 'heard': heard})
    if new: made += 1; by_voice[f'{name} {speed}'] = by_voice.get(f'{name} {speed}', 0) + 1
print('voices:', by_voice)
print(f"{len(SENT)} sentences, {made} rendered, {checked} heard back, {len(missed)} not heard exactly:")
for m in missed: print(f"  [{m['game']}] {m['text']!r} -> {m['heard']!r}")
json.dump(missed, open(os.path.join(ROOT, 'scripts', 'grammar-audio-misses.json'), 'w'), indent=1, ensure_ascii=False)

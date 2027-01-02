import { isSoundEnabled } from './storage';
import { clipFile } from '../data/clipVersions.js';

let audioCtx = null;
let ttsAvailable = null; // null = unknown, true/false after check

// Initialize TTS
export const initTTS = async () => {
  if (typeof window === 'undefined' || !window.speechSynthesis) {
    ttsAvailable = false;
    return false;
  }

  try {
    // Chrome requires a cancel() call to kick-start the speech engine
    window.speechSynthesis.cancel();

    // Wait for voices to load
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      ttsAvailable = true;
      return true;
    }

    // Some browsers load voices asynchronously — give them up to 3s
    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        ttsAvailable = window.speechSynthesis.getVoices().length > 0;
        resolve(ttsAvailable);
      }, 3000);

      window.speechSynthesis.onvoiceschanged = () => {
        clearTimeout(timeout);
        ttsAvailable = window.speechSynthesis.getVoices().length > 0;
        resolve(ttsAvailable);
      };
    });
  } catch {
    ttsAvailable = false;
    return false;
  }
};

export const isTTSAvailable = () => ttsAvailable;

// Speak a word using Web Speech API
// Pre-rendered word audio (scripts/generate-word-audio.sh): computer-generated
// with Piper in Jenny (Dioco), with Kristin / LJ Speech as the fallback voices
// (scripts/site_voice.py). One consistent, friendly voice on every device
// instead of whatever TTS the OS ships. Falls back to on-device TTS for any text without a file.
const wordAudioUrl = (text) =>
  '/audio/' + clipFile(text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-'));

let currentWordAudio = null;

// iOS Safari only lets a page start sound inside a tap (carried ~1 s through
// timers). A quiz's first word plays after the async image preload, often past
// that window, so it could stay silent and the child sees four pictures and no
// word. Fix: on the first tap anywhere, play a silent clip on ONE shared <audio>
// element (and an empty utterance), which unlocks that element for later
// programmatic play. Every word then plays through the shared element.
let sharedAudio = null;
let unlocked = false;
const unlockAudio = () => {
  if (unlocked) return;
  unlocked = true;
  try {
    sharedAudio = sharedAudio || new Audio();
    sharedAudio.src = '/audio/_unlock.mp3';
    const p = sharedAudio.play();
    if (p && p.catch) p.catch(() => { unlocked = false; });
  } catch { unlocked = false; }
  try {
    if (window.speechSynthesis) window.speechSynthesis.speak(new SpeechSynthesisUtterance(''));
  } catch { /* no TTS */ }
};
export const installAudioUnlock = () => {
  if (typeof window === 'undefined') return;
  for (const ev of ['touchend', 'pointerup', 'click', 'keydown']) {
    window.addEventListener(ev, unlockAudio, { capture: true, passive: true });
  }
};

// A clip that has not started within this window is treated as missing, so the on-device TTS speaks instead
// (audit 11-18: on a stalled classroom network neither onplaying nor onerror fires, and the word stayed silent).
export const WORD_AUDIO_START_MS = 2500;
// Bumped by every new word and by stopWordAudio(): a request that was replaced or stopped settles as null, so
// speakWord() does not fall back to TTS for a word the child has already moved past.
let wordGen = 0;

// Resolves true = the clip started, false = blocked / missing / too slow (use TTS), null = replaced or stopped.
const playWordFile = (text) => new Promise((resolve) => {
  const gen = ++wordGen;
  let settled = false, timer = null;
  const settle = (v) => {
    if (settled) return;
    settled = true; clearTimeout(timer);
    resolve(gen === wordGen ? v : null);
  };
  try {
    if (currentWordAudio) { currentWordAudio.pause(); currentWordAudio = null; }
    const audio = sharedAudio || new Audio();
    audio.onplaying = null; audio.onerror = null;
    audio.src = wordAudioUrl(text);
    // R2C9: 🐢 slow playback (0.75×, pitch kept), a per-device setting
    let slow = false; try { slow = localStorage.getItem('cde_slow') === '1'; } catch { /* storage off */ }
    audio.playbackRate = slow ? 0.75 : 1;
    if (slow) audio.preservesPitch = true;
    currentWordAudio = audio;
    audio.onplaying = () => settle(true);
    audio.onerror = () => settle(false);
    timer = setTimeout(() => {
      if (settled) return;
      // Give up on the clip and stop it, so a late start can't talk over the TTS fallback.
      if (gen === wordGen) {
        try { audio.pause(); } catch { /* gone */ }
        if (currentWordAudio === audio) currentWordAudio = null;
      }
      settle(false);
    }, WORD_AUDIO_START_MS);
    const p = audio.play();
    if (p && p.catch) p.catch(() => settle(false));
  } catch {
    settle(false); // jsdom / blocked autoplay → fall back to TTS
  }
});

// Stop the word now (a card / screen the child moved past must not keep talking over the next one; kit §8g).
export const stopWordAudio = () => {
  wordGen++;
  try { if (currentWordAudio) currentWordAudio.pause(); } catch { /* gone */ }
  try { window.speechSynthesis?.cancel(); } catch { /* no TTS */ }
};

// Calls cb once the word clip (or the TTS fallback) has finished, or after capMs (at once if nothing is playing). The quiz waits on it before moving
// to the next question, so a replayed word never runs into the next one (kit §8g; 11-07 speech-sync: the 600 ms
// feedback replay was still playing at the fixed 1,200 ms advance, ~300 ms over every next question).
export const whenWordAudioDone = (capMs, cb) => {
  const a = currentWordAudio;
  const tts = () => { try { return !!window.speechSynthesis?.speaking; } catch { return false; } };
  const clipOn = a && !a.paused && !a.ended && a.readyState >= 2;
  if (!clipOn && !tts()) { cb(); return; } // nothing (audibly) playing: no wait
  // Wait only for what is LEFT of the clip, and stop waiting if playback stalls: a device with no audio output
  // (CI 11-07) never ends the clip, and each question then waited the whole cap.
  const left = clipOn && Number.isFinite(a.duration) ? Math.max(0, ((a.duration - a.currentTime) / (a.playbackRate || 1)) * 1000 + 120) : capMs; // the slow button: 0.75
  let poll = null, lastT = clipOn ? a.currentTime : -1, still = 0;
  const done = () => {
    clearTimeout(cap); clearInterval(poll);
    if (a) { a.removeEventListener('ended', done); a.removeEventListener('pause', done); }
    cb();
  };
  const cap = setTimeout(done, Math.min(capMs, left));
  if (clipOn) {
    a.addEventListener('ended', done); a.addEventListener('pause', done);
    poll = setInterval(() => { if (a.currentTime === lastT) { if (++still >= 3) done(); } else { still = 0; lastT = a.currentTime; } }, 100);
  } else poll = setInterval(() => { if (!tts()) done(); }, 100);
};

// Resolves true when the word's audio file started playing (false = blocked, missing or
// not started within WORD_AUDIO_START_MS; the on-device TTS fallback below can't report whether
// it spoke; null = a newer word or stopWordAudio() replaced this one, so nothing was spoken).
export const isSlowAudio = () => { try { return localStorage.getItem('cde_slow') === '1'; } catch { return false; } };
export const setSlowAudio = (on) => { try { localStorage.setItem('cde_slow', on ? '1' : '0'); } catch { /* storage off */ } };

export const speakWord = async (text) => {
  if (!isSoundEnabled()) return true;

  const played = await playWordFile(text);
  if (played) return true;
  if (played === null) return null; // replaced by a newer word or stopped: no fallback, nothing to report
  const gen = wordGen;

  // If TTS status unknown, try initializing first
  if (ttsAvailable === null) {
    await initTTS();
    if (gen !== wordGen) return null; // the voices took seconds to load, and the child has moved on
  }
  if (!ttsAvailable) return false;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);

    // Prefer English voice
    const voices = window.speechSynthesis.getVoices();
    const englishVoice = voices.find(v => v.lang.startsWith('en') && v.localService) ||
                         voices.find(v => v.lang.startsWith('en'));
    if (englishVoice) utterance.voice = englishVoice;

    utterance.lang = 'en-US';
    utterance.rate = 0.7; // slower for kids
    utterance.pitch = 1.05;
    window.speechSynthesis.speak(utterance);
  } catch (e) {
    console.warn('TTS failed:', e);
  }
  return false;
};

// Play synthesized sound effects via Web Audio API
export const playSound = (type) => {
  if (!isSoundEnabled()) return;

  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    const now = audioCtx.currentTime;

    if (type === 'correct') {
      // Two-note chime: C6 (1047Hz) -> E6 (1319Hz)
      const notes = [1047, 1319];
      notes.forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, now + i * 0.09);
        gain.gain.linearRampToValueAtTime(0.07, now + i * 0.09 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.25);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.3);
      });
    } else if (type === 'wrong') {
      // Muted buzz
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(180, now + 0.15);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (type === 'complete') {
      // Ascending arpeggio
      const notes = [523, 659, 784, 1047];
      notes.forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, now + i * 0.1);
        gain.gain.linearRampToValueAtTime(0.06, now + i * 0.1 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.3);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + i * 0.1);
        osc.stop(now + i * 0.1 + 0.35);
      });
    } else if (type === 'badge') {
      // Fanfare
      const notes = [523, 659, 784, 1047, 1319];
      notes.forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, now + i * 0.12);
        gain.gain.linearRampToValueAtTime(0.08, now + i * 0.12 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.4);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + i * 0.12);
        osc.stop(now + i * 0.12 + 0.45);
      });
    }
  } catch {
    // Silent fallback
  }
};

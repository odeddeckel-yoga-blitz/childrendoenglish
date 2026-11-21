import { useState, useEffect, useRef, useCallback } from 'react';
import { sendLearn } from '../utils/learnBeacon';

// "Can't hear it? Here's the word" (11-21, owner item #1 of briefs/cde-improvements-2026-11-21.md).
// In a quiz that SPEAKS the word and hides it, a muted device still reports the clip as played, so a
// kid who hears nothing has nothing to go on (audio quizzes finished 67% vs 80% for listen quizzes).
// Reveal the written word for the current question when, and only after, the kid had a fair chance:
//   fail   — the auto-play was refused or errored (played === false)
//   off    — the app's sound is switched off (no word audio plays at all)
//   wait   — the word played but no answer came within REVEAL_WAIT_MS
//   replay — the kid tapped to hear it again twice
// One beacon per revealed question: sfb @ <surface>_<reason> (api/land.js EV_ITEM pins the shape).
export const REVEAL_WAIT_MS = 6000;

export default function useSoundFallback({ qKey, answered, soundOn = true, surface, disabled = false }) {
  const [shown, setShown] = useState({ key: null, reason: null });
  const replays = useRef({ key: null, n: 0 });
  const waitTimer = useRef(null);
  const sentKey = useRef(null);
  const live = useRef({ qKey, answered, disabled });
  useEffect(() => { live.current = { qKey, answered, disabled }; }, [qKey, answered, disabled]);

  const reveal = useCallback((key, reason) => {
    const cur = live.current;
    if (cur.disabled || cur.answered || key !== cur.qKey || sentKey.current === key) return; // once per question
    sentKey.current = key;
    sendLearn('sfb', `${surface}_${reason}`);
    setShown({ key, reason });
  }, [surface]);

  // New question (or sound toggled): drop the old wait.
  useEffect(() => {
    clearTimeout(waitTimer.current);
    return () => clearTimeout(waitTimer.current);
  }, [qKey, soundOn]);

  // Sound switched off = nothing to listen to (re-checked once a reused component clears its answer).
  useEffect(() => { if (!soundOn && !answered) reveal(qKey, 'off'); }, [qKey, soundOn, answered, reveal]);

  // An answer ends the wait.
  useEffect(() => { if (answered) clearTimeout(waitTimer.current); }, [answered]);

  // Call with speakWord()'s result for the auto-played prompt (true | false | null | undefined).
  const onPlayed = useCallback((played) => {
    if (played === null) return; // a newer word or a stop replaced it
    const key = live.current.qKey;
    if (played === false) { reveal(key, 'fail'); return; }
    clearTimeout(waitTimer.current);
    waitTimer.current = setTimeout(() => reveal(key, 'wait'), REVEAL_WAIT_MS);
  }, [reveal]);

  // Call on every "hear it again" tap.
  const onReplay = useCallback(() => {
    const key = live.current.qKey;
    if (replays.current.key !== key) replays.current = { key, n: 0 };
    replays.current.n += 1;
    if (replays.current.n >= 2) reveal(key, 'replay');
  }, [reveal]);

  const reason = !disabled && shown.key === qKey ? shown.reason : null;
  return { revealed: !!reason, reason, onPlayed, onReplay };
}

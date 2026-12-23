/* First-language hint after a repeat miss (brief cde-improvements-2026-11-21 #3b).
 *
 * A word answered wrong for the 2nd time (or later) shows its gloss in the
 * player's interface language next to the right answer: "classroom = כיתה".
 * Evidence: first-language glosses beat English-only glosses (meta-analysis,
 * 42 studies); "classroom" is 60% wrong under the Hebrew UI vs 0% in English.
 *
 * "Misses before this one" = past visits (wordProgress[id].wrong: first tries of
 * earlier quizzes, written at quiz end) + earlier misses of the word in THIS quiz
 * (first try + re-asks). A skip counts as a miss, as it does in wordProgress.
 *
 * Only he/es show a hint. English UI shows nothing extra: the right answer is
 * already highlighted and spoken, the evidence is about first-language glosses,
 * and an English definition is more English for a kid who just missed the word.
 * (ar is scaffolding with no glosses yet.) Scoring is untouched.
 *
 * Read (beacon, aggregate per day/word/lang): l1h @ word = a hint shown;
 * l1n_ok / l1n_no @ word = the first try at the NEXT encounter (a later quiz) of a
 * word that had a repeat miss. The repeat-miss list is kept for every UI language,
 * so en (no hint) is the control group for he/es.
 *
 * The miss card (MissHelp.jsx, for everyone since 12-22, no split: owner) shows the right answer's picture + word after
 * EVERY miss; this gloss becomes its word line on a repeat miss. */

import { gloss } from './i18n';

export const HINT_LANGS = ['he', 'es'];
export const HINT_EXTRA_MS = 1500; // extra feedback time so the hint can be read
const PENDING_KEY = 'cde_l1h_pending';
const PENDING_MAX = 200;

/** True when this miss is at least the 2nd miss of the word. */
export function isRepeatMiss(pastWrong, inQuizMissesBefore) {
  return (Number(pastWrong) || 0) + (Number(inQuizMissesBefore) || 0) >= 1;
}

/** The hint for a word in a UI language, or null (en/ar, or no gloss loaded). */
export function l1HintFor(word, lang) {
  if (!word || !HINT_LANGS.includes(lang)) return null;
  const g = gloss(word, lang);
  return g ? { word: word.word, gloss: g } : null;
}

// Words with a repeat miss whose next encounter is still to come (device-wide).
export function loadPending() {
  try {
    const arr = JSON.parse(localStorage.getItem(PENDING_KEY) || '[]');
    return new Set(Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : []);
  } catch { return new Set(); }
}

function savePending(set) {
  try { localStorage.setItem(PENDING_KEY, JSON.stringify([...set].slice(-PENDING_MAX))); } catch { /* storage unavailable */ }
}

export function markPending(id) {
  const s = loadPending();
  s.delete(id); // re-add at the end so the cap drops the oldest
  s.add(id);
  savePending(s);
}

export function clearPending(id) {
  const s = loadPending();
  if (s.delete(id)) savePending(s);
}

/** Per-quiz tracker (pure: no React). The pending list is snapshotted at the
 * start, so a word missed twice in this quiz is "next" only in a later one. */
export function createL1Tracker(wordProgress, lang) {
  const past = wordProgress || {};
  const pending = loadPending();
  const misses = {};
  const events = [];
  return {
    events,
    /** Record a result; returns the hint to show (or null). */
    onResult(word, correct, { firstTry = true } = {}) {
      if (!word) return null;
      const id = String(word.id);
      if (firstTry && pending.has(id)) {
        pending.delete(id);
        clearPending(id);
        events.push({ e: correct ? 'l1n_ok' : 'l1n_no', i: id });
      }
      if (correct) return null;
      const before = misses[id] || 0;
      misses[id] = before + 1;
      if (!isRepeatMiss(past[id]?.wrong, before)) return null;
      markPending(id);
      const hint = l1HintFor(word, lang);
      if (hint) events.push({ e: 'l1h', i: id });
      return hint;
    },
  };
}

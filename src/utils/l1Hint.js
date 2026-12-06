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
 * Miss help split by device (utils/visitorArm.js, salt 'misshelp', 12-06; from feat/arm-misshelp-1127): arm 1 gets a
 * card after EVERY miss (MissHelp.jsx: the right answer's picture + word; this gloss becomes its second layer). The
 * hint rule above, its extra time, the l1h / l1n events and the cde_l1h_pending list are main's, untouched, in every
 * arm. The arm's read is ADDED beside them, only for a counted device (arm 0 | 1): every miss joins a second list
 * (cde_mh_pending; the card acts on every miss), and l1n_ok / l1n_no @ <word>~a = that word's first try in a later
 * quiz; mhd @ miss~a | next~a is the device funnel (once per device); mhs @ <surface>~1 = a card shown (arm 1). Those go
 * in `read` / `funnel`, never in `events`, so `events` stays main's list byte for byte. An uncounted device sends none
 * of them and writes no second list. */

import { gloss } from './i18n';
import { armFor, tagFor, onceForDevice } from './visitorArm';

export const HINT_LANGS = ['he', 'es'];
export const HINT_EXTRA_MS = 1500; // extra feedback time so the hint can be read
const PENDING_KEY = 'cde_l1h_pending';
const PENDING_MAX = 200;
export const MH_PENDING_KEY = 'cde_mh_pending'; // the misshelp read's list: every missed word, counted devices only
export const MISS_SURFACES = ['image', 'word', 'audio', 'listen', 'review', 'today']; // the quizzes with the miss card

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

// Words with a repeat miss whose next encounter is still to come (device-wide). key = MH_PENDING_KEY: the misshelp
// read's list (every miss), same shape and cap.
export function loadPending(key = PENDING_KEY) {
  try {
    const arr = JSON.parse(localStorage.getItem(key) || '[]');
    return new Set(Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : []);
  } catch { return new Set(); }
}

function savePending(set, key = PENDING_KEY) {
  try { localStorage.setItem(key, JSON.stringify([...set].slice(-PENDING_MAX))); } catch { /* storage unavailable */ }
}

export function markPending(id, key = PENDING_KEY) {
  const s = loadPending(key);
  s.delete(id); // re-add at the end so the cap drops the oldest
  s.add(id);
  savePending(s, key);
}

export function clearPending(id, key = PENDING_KEY) {
  const s = loadPending(key);
  if (s.delete(id)) savePending(s, key);
}

/** Per-quiz tracker (pure: no React). The pending list is snapshotted at the
 * start, so a word missed twice in this quiz is "next" only in a later one. */
export function createL1Tracker(wordProgress, lang, surface = null, { arm = armFor('misshelp') } = {}) {
  const past = wordProgress || {};
  const pending = loadPending();
  const misses = {};
  const events = [];
  // the misshelp read (counted devices only; '' = uncounted: nothing below runs)
  const tag = tagFor('misshelp', arm);
  const mhPending = tag ? loadPending(MH_PENDING_KEY) : new Set();
  const read = []; // l1n_* @ <word>~a, mhs @ <surface>~1
  const funnel = []; // mhd @ miss~a | next~a, the steps this device reached first in this quiz
  const noteRead = (id, correct, firstTry) => {
    if (!tag) return;
    if (firstTry && mhPending.has(id)) {
      mhPending.delete(id);
      clearPending(id, MH_PENDING_KEY);
      read.push({ e: correct ? 'l1n_ok' : 'l1n_no', i: id + tag });
      if (onceForDevice('misshelp', 'next', { arm })) funnel.push({ e: 'mhd', i: 'next' + tag });
    }
    if (correct) return;
    markPending(id, MH_PENDING_KEY);
    if (onceForDevice('misshelp', 'miss', { arm })) funnel.push({ e: 'mhd', i: 'miss' + tag });
    if (arm === 1 && MISS_SURFACES.includes(surface)) read.push({ e: 'mhs', i: surface + tag });
  };
  return {
    events,
    read,
    funnel,
    /** Record a result; returns the hint to show (or null). */
    onResult(word, correct, { firstTry = true } = {}) {
      if (!word) return null;
      const id = String(word.id);
      noteRead(id, correct, firstTry);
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

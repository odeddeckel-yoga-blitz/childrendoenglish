import { treatFor } from './visitorArm';

/** Interval ladder in days: 1 → 3 → 7 → 14 → 30, then doubles up to 60 */
const SR_INTERVALS = [1, 3, 7, 14, 30];
const DAY = 86400000;

/**
 * Sort words by spaced-repetition priority.
 * Priority: overdue (2) > unseen (1) > not-yet-due (0). Ties broken randomly.
 * @param {Array<{id: string}>} words - Word objects to sort
 * @param {Object<string, {lastSeen: number, interval: number}>} wordProgress - Per-word SR state
 * @returns {Array<{id: string}>} Sorted copy (does not mutate input)
 */
export const spacedRepetitionSort = (words, wordProgress) => {
  const now = Date.now();
  return [...words].sort((a, b) => {
    const cardA = wordProgress[a.id];
    const cardB = wordProgress[b.id];
    const scoreA = !cardA ? 1 : ((now - cardA.lastSeen) / DAY >= cardA.interval ? 2 : 0);
    const scoreB = !cardB ? 1 : ((now - cardB.lastSeen) / DAY >= cardB.interval ? 2 : 0);
    if (scoreA !== scoreB) return scoreB - scoreA;
    return Math.random() - 0.5;
  });
};

/** Local calendar day (YYYY-MM-DD) of a timestamp; same as storage.formatLocalDate (kept here: no import cycle). */
export const localDay = (t = Date.now()) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/**
 * Known split by device (utils/visitorArm.js, salt 'known', 11-27): everything below marked `v2` is the TREATMENT (arm 1).
 * The CONTROL (arm 0 / uncounted) keeps today's rule exactly: every right answer steps the interval, "mastered" =
 * interval >= 14, no new card fields, no wpV, no migration. The arm is sticky per device, so a device's cards are only
 * ever written by one rule. Every function takes `v2` (default: the device's arm) so tests inject it.
 *
 * Word state (learning map, owner 11-27): a word is KNOWN once it was right on the FIRST try on
 * two DIFFERENT local days, in any mode. Same-day repeats count once. Known never decays (kit rule:
 * a slip never removes a star); a later miss only resets the review interval.
 * Card fields added by wordProgress v2 (stats.wpV = 2):
 *   rd    the last 2 distinct local days with a first-try right answer, oldest first
 *   known true once rd held two distinct days (or migrated: the card was at interval >= 14)
 *   ud    the local day of the last interval step-up (the interval moves up at most once a day)
 *   li    LEGACY interval: the pre-11-27 rule (every right answer steps up, no day check), kept
 *         only so the old "mastered = interval >= 14" series stays comparable (legacyMasteredCount)
 */
export const WP_V = 2;
export const KNOWN_DAYS = 2;

const nextInterval = (interval) => {
  const idx = SR_INTERVALS.indexOf(interval);
  if (idx >= 0 && idx < SR_INTERVALS.length - 1) return SR_INTERVALS[idx + 1];
  if (interval >= 30) return Math.min(interval * 2, 60);
  return SR_INTERVALS[1]; // 3 days
};

/** A card with one more first-try-right day noted (pure). Turns known at two distinct days. */
export const noteRightDay = (card, day) => {
  const rd = (card.rd || []).filter((d) => d !== day);
  rd.push(day);
  rd.sort();
  const kept = rd.slice(-KNOWN_DAYS);
  return { ...card, rd: kept, ...((card.known || kept.length >= KNOWN_DAYS) ? { known: true } : {}) };
};

/** True when a card counts as known: two first-try-right days, or migrated from interval >= 14.
 *  A card without li was written before v2 and not migrated yet: the migration rule applies to it as is. */
export const isKnownCard = (card, v2 = treatFor('known')) => (!v2 ? !!(card && card.interval >= 14) : !!(card && (card.known
  || (card.rd && new Set(card.rd).size >= KNOWN_DAYS)
  || (card.li === undefined && card.interval >= 14))));

/** Known words in a wordProgress map. */
export const knownCount = (wordProgress, v2 = treatFor('known')) => Object.values(wordProgress || {}).filter((c) => isKnownCard(c, v2)).length;

/** The pre-11-27 "mastered" count (interval >= 14 under the old step-every-right rule), for comparability only. */
export const legacyMasteredCount = (wordProgress) =>
  Object.values(wordProgress || {}).filter((c) => c && (c.li ?? c.interval) >= 14).length;

/**
 * Update a word's SR state after an answer.
 * Correct → advance one interval on the ladder (max 60 days), at most once per local day.
 * Wrong → reset interval to 1 day (known stays known).
 * @param {Object} wordProgress
 * @param {string} wordId
 * @param {boolean} correct - Whether the answer was correct
 * @param {{ now?: number, firstTry?: boolean }} [opts] - firstTry: false for a right answer that is
 *   not a first-try check (a flashcard "I know it", a second spelling try): it still steps the
 *   interval but does not count toward known.
 * @returns {Object} New wordProgress object (immutable update)
 */
export const updateWordSR = (wordProgress, wordId, correct, { now = Date.now(), firstTry = true, v2 = treatFor('known') } = {}) => {
  const card = wordProgress[wordId] || { lastSeen: 0, interval: 1, correct: 0, wrong: 0 };
  if (!v2) return updateWordSRv1(wordProgress, wordId, correct, card, now);
  const day = localDay(now);
  const li = card.li ?? card.interval;

  if (correct) {
    const stepToday = card.ud !== day;
    let next = {
      ...card,
      lastSeen: now,
      interval: stepToday ? nextInterval(card.interval) : card.interval,
      correct: card.correct + 1,
      wrong: card.wrong,
      li: nextInterval(li),
    };
    if (stepToday) next.ud = day;
    if (firstTry) next = noteRightDay(next, day);
    return { ...wordProgress, [wordId]: next };
  }

  // Wrong — reset to 1 day
  return {
    ...wordProgress,
    [wordId]: {
      ...card,
      lastSeen: now,
      interval: 1,
      wrong: card.wrong + 1,
      correct: card.correct,
      li: 1,
    },
  };
};

// The CONTROL rule (main's updateWordSR, unchanged, same fields in the same order): every right answer steps up, a miss
// resets to 1 day. src/__tests__/knownControlParity.test.js pins it against a copy of main's function.
function updateWordSRv1(wordProgress, wordId, correct, card, now) {
  if (correct) {
    return {
      ...wordProgress,
      [wordId]: { ...card, lastSeen: now, interval: nextInterval(card.interval), correct: card.correct + 1, wrong: card.wrong },
    };
  }
  return {
    ...wordProgress,
    [wordId]: { ...card, lastSeen: now, interval: 1, wrong: card.wrong + 1, correct: card.correct },
  };
}

/**
 * One-time migration of a stats blob's wordProgress to v2 (stats.wpV). Keeps every old completion:
 * a card already at interval >= 14 (the old "mastered") becomes known; li records the old interval.
 * Idempotent; returns the same object when nothing changes.
 */
export const migrateWordProgress = (stats, v2 = treatFor('known')) => {
  if (!v2) return stats; // control: main's v1 cards, never migrated
  if (!stats || typeof stats !== 'object' || (stats.wpV || 1) >= WP_V) return stats;
  const wp = {};
  for (const [id, c] of Object.entries(stats.wordProgress || {})) {
    if (!c || typeof c !== 'object') { wp[id] = c; continue; }
    const card = { ...c, li: c.li ?? c.interval };
    if (c.interval >= 14) card.known = true;
    wp[id] = card;
  }
  return { ...stats, wordProgress: wp, wpV: WP_V };
};

/**
 * Select a balanced set of quiz words from a pool.
 * Mix: ~60% due for review, ~20% unseen, ~20% reinforcement.
 * Fills remaining slots from any pool if one is too small.
 * @param {Array<{id: string}>} words - Available word pool
 * @param {Object<string, {lastSeen: number, interval: number}>} wordProgress
 * @param {number} [count=10] - Number of words to select
 * @returns {Array<{id: string}>} Shuffled selection (length ≤ count)
 */
export const selectQuizWords = (words, wordProgress, count = 10) => {
  const now = Date.now();
  const due = [];
  const newWords = [];
  const reinforcement = [];

  for (const word of words) {
    const card = wordProgress[word.id];
    if (!card) {
      newWords.push(word);
    } else if ((now - card.lastSeen) / DAY >= card.interval) {
      due.push(word);
    } else {
      reinforcement.push(word);
    }
  }

  // Shuffle each pool
  const shuffle = (arr) => {
    const s = [...arr];
    for (let i = s.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [s[i], s[j]] = [s[j], s[i]];
    }
    return s;
  };

  const dueCount = Math.min(Math.ceil(count * 0.6), due.length);
  const newCount = Math.min(Math.ceil(count * 0.2), newWords.length);
  const reinforceCount = Math.min(count - dueCount - newCount, reinforcement.length);

  let selected = [
    ...shuffle(due).slice(0, dueCount),
    ...shuffle(newWords).slice(0, newCount),
    ...shuffle(reinforcement).slice(0, reinforceCount),
  ];

  // Fill remaining slots from any pool
  if (selected.length < count) {
    const selectedIds = new Set(selected.map(w => w.id));
    const remaining = words.filter(w => !selectedIds.has(w.id));
    selected = [...selected, ...shuffle(remaining).slice(0, count - selected.length)];
  }

  return shuffle(selected).slice(0, count);
};

/**
 * Check if a word is known (two first-try-right days; see isKnownCard). Was "interval >= 14" until 11-27.
 * @param {Object} wordProgress
 * @param {string} wordId
 * @returns {boolean}
 */
export const isWordMastered = (wordProgress, wordId, v2 = treatFor('known')) => {
  if (!v2) { const card = wordProgress[wordId]; return card && card.interval >= 14; } // control: main's rule
  return isKnownCard(wordProgress[wordId], true);
};

/**
 * Get all words that are due for review based on spaced repetition intervals.
 * Only returns words the user has seen at least once (have an entry in wordProgress).
 * A word is due when Date.now() - lastSeen >= interval * DAY.
 * @param {Array<{id: string}>} allWords - All available word objects
 * @param {Object<string, {lastSeen: number, interval: number}>} wordProgress - Per-word SR state
 * @returns {Array<{id: string}>} Words that are due for review
 */
export const getDueWords = (allWords, wordProgress) => {
  const now = Date.now();
  return allWords.filter(word => {
    const card = wordProgress[word.id];
    if (!card) return false; // never seen — not a review candidate
    return (now - card.lastSeen) / DAY >= card.interval;
  });
};

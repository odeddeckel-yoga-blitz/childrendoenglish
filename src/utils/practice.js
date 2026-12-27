/** @module practice — "Learn words" from the hub: /app?practice=<topic | mix> opens five questions at once (owner 12-25).
 *
 *  No create-player step: a device without a player gets the app's own no-name player (autoName, the same one "Start playing"
 *  without a name makes), so the words are remembered and the name can be added later. The quiz, the word memory and the
 *  result screen are the app's; this module only picks the five words:
 *    1. words missed last time (newest first), at most three, so a round is never only hard words;
 *    2. words whose review day has come;
 *    3. new words, beginner level first;
 *    4. words known already, the longest unseen first.
 */
import { WORDS, CATEGORIES } from '../data/words';

export const PRACTICE_LEN = 5;
export const MISSED_MAX = 3;
const DAY = 86400000;
const LEVELS = ['beginner', 'intermediate', 'advanced'];

/** The topic a hub link asks for: a category, 'mix' (all topics), or null (not a practice link). */
export function practiceTopic(search = window.location.search) {
  const p = new URLSearchParams(search).get('practice');
  return p === 'mix' || CATEGORIES.includes(p) ? p : null;
}

const shuffled = (a, rand) => a.map((x) => [rand(), x]).sort((x, y) => x[0] - y[0]).map(([, x]) => x);

/** Five words for one round. skip = ids of the round just played: they wait for the next one, except the missed ones. */
export function pickPractice(topic, wordProgress = {}, { words = WORDS, n = PRACTICE_LEN, now = Date.now(), rand = Math.random, skip = [] } = {}) {
  const pool = topic === 'mix' ? words : words.filter((w) => w.category === topic);
  const card = (w) => wordProgress[w.id];
  const missed = pool.filter((w) => card(w)?.wrong > 0 && card(w).interval === 1).sort((a, b) => card(b).lastSeen - card(a).lastSeen);
  const isMissed = new Set(missed.map((w) => w.id));
  const later = new Set(skip);
  const rest = pool.filter((w) => !isMissed.has(w.id));
  const due = rest.filter((w) => card(w) && !later.has(w.id) && (now - card(w).lastSeen) / DAY >= card(w).interval).sort((a, b) => card(a).lastSeen - card(b).lastSeen);
  const isDue = new Set(due.map((w) => w.id));
  const fresh = LEVELS.flatMap((l) => shuffled(rest.filter((w) => !card(w) && w.level === l), rand));
  const known = rest.filter((w) => card(w) && !isDue.has(w.id)).sort((a, b) => later.has(a.id) - later.has(b.id) || card(a).lastSeen - card(b).lastSeen);
  const round = [...missed.slice(0, MISSED_MAX), ...due, ...fresh, ...known, ...missed.slice(MISSED_MAX)].slice(0, n);
  // an easy start: a missed word never opens the round when there is another one
  return round.length > 1 && isMissed.has(round[0].id) && round.some((w) => !isMissed.has(w.id))
    ? [round.find((w) => !isMissed.has(w.id)), ...round.filter((w) => w !== round.find((x) => !isMissed.has(x.id)))] : round;
}

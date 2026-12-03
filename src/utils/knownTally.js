/** @module knownTally — the known split's beacons (utils/visitorArm.js, salt 'known', 11-27).
 *
 * 1) Both arms (the comparison), noteKnownAnswers: from the change in wordProgress between two saves,
 *    kna @ ok~a | no~a = a first-try answer to a word this player last answered on an EARLIER local day (the later-day
 *    retention probe; no word id), and the device funnel knd @ ans~a (this device saved an answer) / knd @ ret~a (it
 *    answered again a word met on an earlier day), once per device each.
 * 2) Treatment only (it depends on the two-day rule), noteKnownWords: the "word became known" wkn (learn follow-ups
 *    11-27, from fix/learn-followups-1127 5de618c8), item = bucket~1. The control arm sends no wkn: "known" does not
 *    exist there (main's "mastered" = interval >= 14 is read from the legacy series instead).
 *
 * The "word became known" beacon (learn follow-ups 11-27).
 *
 * When the known rule (first-try right on two different local days, spaced-repetition.js isKnownCard) first marks a
 * word known on this device, one `wkn` event goes out. Once per word per device, whatever the player or the surface
 * (quiz, Today, Daily Review, a game folded in from the word inbox). No word id and no player id is sent: the item
 * is only the bucket of this device's running count of known words (the 1st, 2nd-5th, ... word it got to known),
 * so the daily total = words that became known and the item = how deep those devices are.
 *
 * The device record (WKN_KEY) keeps the counted word ids and the player ids already seen, on the device only.
 * A player seen for the first time is SEEDED silently: words they already knew before this shipped (or before this
 * device saw them) are recorded without an event, so the first load does not report old knowledge as new.
 * Storage blocked: an in-memory copy for the visit (seeded on load the same way), so nothing doubles within it.
 */
import { isKnownCard, localDay } from './spaced-repetition';
import { sendLearnBatch } from './learnBeacon';
import { armFor, tagFor, noteArm } from './visitorArm';

export const WKN_KEY = 'cde-wkn';
export const WKN_EV = 'wkn';

/** The bucket of the n-th word this device got to known. */
export const knownBucket = (n) => (n <= 1 ? 'n1' : n <= 5 ? 'n2-5' : n <= 10 ? 'n6-10' : n <= 25 ? 'n11-25'
  : n <= 50 ? 'n26-50' : n <= 100 ? 'n51-100' : 'n101p');

let mem = null; // the visit's copy when storage is blocked

const defaultStore = () => { try { return window.localStorage; } catch { return null; } };

function readRec(store) {
  try {
    const raw = store?.getItem(WKN_KEY);
    if (raw) {
      const r = JSON.parse(raw);
      if (r && Array.isArray(r.p) && Array.isArray(r.w)) return r;
    }
  } catch { /* blocked or corrupt: fall back to the visit's copy */ }
  return mem ? { p: [...mem.p], w: [...mem.w] } : { p: [], w: [] };
}

function writeRec(store, rec) {
  mem = { p: [...rec.p], w: [...rec.w] };
  try { store?.setItem(WKN_KEY, JSON.stringify(rec)); } catch { /* blocked: the visit's copy holds it */ }
}

/** Note the active player's known words; send one wkn per word this device has not counted before.
 *  Returns the number of events sent. Idempotent (StrictMode runs the calling effect twice). */
export function noteKnownWords(wordProgress, playerId, { store = defaultStore(), send = sendLearnBatch, arm = armFor('known') } = {}) {
  if (arm !== 1 || !playerId || !wordProgress) return 0; // the two-day rule is the treatment's
  const known = Object.keys(wordProgress).filter((id) => isKnownCard(wordProgress[id], true));
  const rec = readRec(store);
  const counted = new Set(rec.w);
  const fresh = known.filter((id) => !counted.has(id));
  if (!rec.p.includes(playerId)) {
    writeRec(store, { p: [...rec.p, playerId], w: [...rec.w, ...fresh] }); // seed: already known, no event
    return 0;
  }
  if (!fresh.length) return 0;
  const before = rec.w.length;
  writeRec(store, { p: rec.p, w: [...rec.w, ...fresh] }); // the record first, then the beacon: never twice
  send(fresh.map((_, k) => ({ e: WKN_EV, i: knownBucket(before + k + 1) + tagFor('known', arm) })));
  return fresh.length;
}

/** Tests only. */
export const _resetKnownTallyMemory = () => { mem = null; };

export const KNA_EV = 'kna';
const KNA_MAX = 20; // per save (a quiz saves 10 words; an inbox fold can bring more): keeps one batch under the server's 30

/** Both arms: the answers saved between two wordProgress snapshots of the SAME player (the caller resets on a player
 *  switch). Sends kna @ ok|no ~a per word answered again on a later local day than its previous answer, and the knd
 *  device funnel (ans, ret). Returns the kna events sent. Uncounted devices send nothing. */
export function noteKnownAnswers(prev, next, { arm = armFor('known'), send = sendLearnBatch, store } = {}) {
  if ((arm !== 0 && arm !== 1) || !prev || !next || prev === next) return [];
  const out = [];
  let answered = false;
  for (const [id, c] of Object.entries(next)) {
    const p = prev[id];
    if (!c || c === p) continue;
    const dOk = (c.correct || 0) - (p?.correct || 0), dNo = (c.wrong || 0) - (p?.wrong || 0);
    if (dOk <= 0 && dNo <= 0) continue;
    answered = true;
    // a later-day re-encounter: the word's previous answer was on an earlier local day, and this answer moved lastSeen
    // forward (an inbox result older than the card is a tally only, not a re-encounter in order)
    if (p && p.lastSeen > 0 && (c.lastSeen || 0) > p.lastSeen && localDay(p.lastSeen) < localDay(c.lastSeen) && out.length < KNA_MAX) {
      out.push({ e: KNA_EV, i: (dNo > 0 ? 'no' : 'ok') + tagFor('known', arm) });
    }
  }
  if (answered) noteArm('known', 'ans', { arm, send, store });
  if (out.length) { noteArm('known', 'ret', { arm, send, store }); send(out); }
  return out;
}

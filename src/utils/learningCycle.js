/** @module learningCycle — the guided learn→practice→advance loop.
 *
 * v3 (owner 11-12, built 11-18): each ~10-word SET climbs a 5-step ladder made
 * only of the steps kids finish — meet → understand → master — and the spelling
 * and sentence steps are an optional BONUS row that never blocks the batch.
 * Why: 1 of 57 batch starts finished the 11-step v2 ladder, and the funnel fell
 * off at the first spelling step (conv 13 → lf1 4, 11-14 read), while
 * listen-and-tap (84 % done), Category Conveyor (best completion) and Word Zapper
 * (most played) held kids. Sets come from four sources: the cycle batch
 * (default, persisted in stats.cycle), chosen letter(s), a surprise draw, or the
 * least-practiced words. SOFT gate throughout: finishing a step advances; true
 * mastery accrues across days via SRS resurfacing.
 *
 * Cycle position lives in per-player stats as stats.cycle = { batch, stage, v },
 * where stage is an index into stepsFor(...). v = CYCLE_V marks the 5-step
 * ladder; an older record (no v) indexes the 11-step LADDER_V1 and is mapped
 * forward by cycleState()/migrateCycle() — always read through cycleState().
 *
 * Split by device (11-27, src/utils/ladderArm.js): v3 and the mixed order are the TREATMENT arm. The control arm
 * keeps main's 11-step ladder (LADDER_V1, PHASES_V1), its { batch, stage } record (no v, never migrated) and the
 * alphabetical order. The switch points take `treat` as their last argument (default: this device's arm).
 */
import { WORDS } from '../data/words';
import { ladderTreat } from './ladderArm';
import { knownCount } from './spaced-repetition';

export const BATCH_SIZE = 10;
const LEVEL_RANK = { beginner: 0, intermediate: 1, advanced: 2 };

/** The canonical ladder. kind: 'flashcards' | 'quiz' | 'letterfix' | 'sentence'
 *  | 'arcade'. needsReading steps are auto-skipped for pre-readers. The order is
 *  a SUBSEQUENCE of LADDER_V1, so an old position maps forward without losing a
 *  finished step (migrateCycle). */
export const LADDER = [
  { key: 'fc',    kind: 'flashcards', labelKey: 'stepFlashcards' },
  { key: 'aud',   kind: 'quiz', mode: 'audio', preReaderMode: 'listen', labelKey: 'stepAudio' },
  { key: 'wq',    kind: 'quiz', mode: 'word',  needsReading: true, labelKey: 'stepWordQuiz' },
  { key: 'conv',  kind: 'arcade', game: 'category-conveyor', needsCategories: 2, labelKey: 'stepConveyor' },
  { key: 'zap',   kind: 'arcade', game: 'word-zapper', labelKey: 'stepZapper' },
];

/** Optional extras: playable from the step map at any time, never part of the
 *  batch position (finishing one is tallied as cyc_stage; skipping costs nothing). */
export const BONUS = [
  { key: 'lf1',   kind: 'letterfix', mode: 'easy', needsReading: true, writing: true, bonus: true, labelKey: 'stepLetterFix1' },
  { key: 'forge', kind: 'arcade', game: 'spelling-forge', needsReading: true, writing: true, bonus: true, labelKey: 'stepForge' },
  { key: 'sent',  kind: 'sentence', needsReading: true, bonus: true, labelKey: 'stepSentence' },
];

/** Every launchable step (core + bonus), for look-ups by key. */
export const ALL_STEPS = [...LADDER, ...BONUS];

/** v2's 11-step ladder (2026-10-07 → 11-18): main's ladder, so the CONTROL arm of the ladder-next split
 *  (src/utils/ladderArm.js) climbs it unchanged, and the one migrateCycle() maps a stored position from. */
export const LADDER_V1 = [
  { key: 'fc',    kind: 'flashcards', labelKey: 'stepFlashcards' },
  { key: 'aud',   kind: 'quiz', mode: 'audio', preReaderMode: 'listen', labelKey: 'stepAudio' },
  { key: 'wq',    kind: 'quiz', mode: 'word',  needsReading: true, labelKey: 'stepWordQuiz' },
  { key: 'iq',    kind: 'quiz', mode: 'image', needsReading: true, labelKey: 'stepImageQuiz' },
  { key: 'conv',  kind: 'arcade', game: 'category-conveyor', needsCategories: 2, labelKey: 'stepConveyor' },
  { key: 'lf1',   kind: 'letterfix', mode: 'easy',   needsReading: true, writing: true, labelKey: 'stepLetterFix1' },
  { key: 'lf2',   kind: 'letterfix', mode: 'double', needsReading: true, writing: true, labelKey: 'stepLetterFix2' },
  { key: 'lf3',   kind: 'letterfix', mode: 'hard',   needsReading: true, writing: true, labelKey: 'stepLetterFix3' },
  { key: 'forge', kind: 'arcade', game: 'spelling-forge', needsReading: true, writing: true, labelKey: 'stepForge' },
  { key: 'sent',  kind: 'sentence', needsReading: true, labelKey: 'stepSentence' },
  { key: 'zap',   kind: 'arcade', game: 'word-zapper', labelKey: 'stepZapper' },
];
export const CYCLE_V = 2;

/** Phases for the step map UI (keys must cover LADDER exactly; BONUS renders apart). */
export const PHASES = [
  { labelKey: 'phaseMeet', steps: ['fc'] },
  { labelKey: 'phaseUnderstand', steps: ['aud', 'wq', 'conv'] },
  { labelKey: 'phaseMaster', steps: ['zap'] },
];
/** main's phases for the 11-step ladder (control arm). */
export const PHASES_V1 = [
  { labelKey: 'phaseMeet', steps: ['fc'] },
  { labelKey: 'phaseUnderstand', steps: ['aud', 'wq', 'iq', 'conv'] },
  { labelKey: 'phaseSpell', steps: ['lf1', 'lf2', 'lf3', 'forge'] },
  { labelKey: 'phaseUse', steps: ['sent'] },
  { labelKey: 'phaseMaster', steps: ['zap'] },
];

// The ladder-next split (ladderArm.js): treat = the 5-step ladder + bonus row, control = main's 11 steps. Each switch
// point takes `treat` as its last argument (default: this device's arm), so tests inject the arm.
/** The core ladder of an arm. */
export const ladderFor = (treat = ladderTreat()) => (treat ? LADDER : LADDER_V1);
/** The step-map phases of an arm. */
export const phasesFor = (treat = ladderTreat()) => (treat ? PHASES : PHASES_V1);
/** A launchable step by key (control: main's 11 steps, none of them a bonus). */
export const findStep = (key, treat = ladderTreat()) => (treat ? ALL_STEPS : LADDER_V1).find((st) => st.key === key);

function filterSteps(list, canRead, setWords) {
  const cats = new Set((setWords || []).map((w) => w.category));
  return list.filter((s) => {
    if (s.needsReading && !canRead) return false;
    if (s.needsCategories && setWords && cats.size < s.needsCategories) return false;
    return true;
  });
}

/** The ladder for a given learner + word set: pre-readers lose needsReading
 *  steps; the conveyor needs the set to span ≥2 categories or its bins starve. */
export function stepsFor(canRead, setWords = null, treat = ladderTreat()) {
  return filterSteps(ladderFor(treat), canRead, setWords);
}

/** The bonus row this learner + set can play (pre-readers get none; the control arm has no bonus row). */
export function bonusFor(canRead, setWords = null, treat = ladderTreat()) {
  return treat ? filterSteps(BONUS, canRead, setWords) : [];
}

/** Map a stored cycle position onto the 5-step ladder. A v1 (11-step) stage
 *  counts every v1 step before it as done; the new stage is the first new step
 *  not done. LADDER is a subsequence of LADDER_V1 and both end on zap, so nothing
 *  a child finished is lost and nobody is sent back before a step they did. The
 *  batch (and with it every word already practiced) is kept as is. */
export function migrateCycle(cycle, canRead = true, setWords = null) {
  const batch = cycle?.batch ?? 0;
  const stage = cycle?.stage ?? 0;
  const ord = cycle?.ord === ORDER_MIX ? { ord: ORDER_MIX } : {};
  if (cycle?.v === CYCLE_V) return { batch, stage, v: CYCLE_V, ...ord };
  const oldSteps = filterSteps(LADDER_V1, canRead, setWords);
  const upTo = Math.max(0, Math.min(stage, oldSteps.length - 1));
  const done = new Set(oldSteps.slice(0, upTo).map((s) => s.key));
  const steps = stepsFor(canRead, setWords, true);
  const idx = steps.findIndex((s) => !done.has(s.key));
  return { batch, stage: idx < 0 ? steps.length - 1 : idx, v: CYCLE_V, ...ord };
}

/** Word order of the cycle (owner D4 via A254, 11-27). 'abc' = level, then alphabetical (2026-10 → 11-27):
 *  kids kept practising A/B words (11-26 engagement review: the 18 A words, 3% of the catalogue, got 24.5% of
 *  all answers; 3 of 190 cycles reached batch 2). 'mix' = level, then every letter's words dealt evenly across
 *  that level (a stride: the i-th of a letter's n words sits at (i + ½)/n), so each batch spans the alphabet and
 *  a letter's share of any stretch is its share of the level. Same order on every device (no seed, nothing
 *  stored), so a batch token b<i> names the same words everywhere.
 *  A player whose stats.cycle was saved before 11-27 (no ord) keeps 'abc', so nobody's current batch changes
 *  under them; a player with no cycle yet (or one marked ord: 'mix') gets 'mix'. Read it with cycleOrder(). */
export const ORDER_ABC = 'abc';
export const ORDER_MIX = 'mix';

export function cycleOrder(stats, treat = ladderTreat()) {
  if (!treat) return ORDER_ABC; // control arm: main's alphabetical order
  const c = stats?.cycle;
  if (!c) return ORDER_MIX;
  return c.ord === ORDER_MIX ? ORDER_MIX : ORDER_ABC;
}

const LETTER_RANK = (w) => 'abcdefghijklmnopqrstuvwxyz'.indexOf(w.word[0].toLowerCase());
const alpha = (a, b) => {
  const aw = a.word.toLowerCase();
  const bw = b.word.toLowerCase();
  return aw < bw ? -1 : aw > bw ? 1 : 0;
};

/** Deal one group (same known-letter partition and level, alphabetical) evenly by first letter. */
function dealByLetter(group) {
  const byLetter = new Map();
  for (const w of group) {
    const k = w.word[0].toLowerCase();
    if (!byLetter.has(k)) byLetter.set(k, []);
    byLetter.get(k).push(w);
  }
  const keyed = [];
  for (const list of byLetter.values()) list.forEach((w, i) => keyed.push({ w, k: (i + 0.5) / list.length }));
  // ties (letters of equal size): a fixed stride through the alphabet (×7 mod 26), not a → z again
  return keyed.sort((x, y) => x.k - y.k || ((LETTER_RANK(x.w) * 7) % 26) - ((LETTER_RANK(y.w) * 7) % 26) || alpha(x.w, y.w))
    .map((x) => x.w);
}

const SEQ_CACHE = new Map();

/** Deterministic full-catalog sequence (same inputs → same order, always). order: ORDER_ABC (default, the
 *  pre-11-27 order) | ORDER_MIX. Call sites pass cycleOrder(stats). */
export function cycleSequence(knownLetters = null, order = ORDER_ABC) {
  const ck = `${order}|${(knownLetters || []).map((l) => l.toLowerCase()).sort().join('')}`;
  if (SEQ_CACHE.has(ck)) return [...SEQ_CACHE.get(ck)];
  const known = knownLetters?.length ? new Set(knownLetters.map((l) => l.toLowerCase())) : null;
  const group = (w) => (known && !known.has(w.word[0].toLowerCase()) ? 3 : 0) + (LEVEL_RANK[w.level] ?? 1);
  const abc = [...WORDS].sort((a, b) => group(a) - group(b) || alpha(a, b));
  let seq = abc;
  if (order === ORDER_MIX) {
    seq = [];
    for (let i = 0; i < abc.length;) {
      let j = i;
      while (j < abc.length && group(abc[j]) === group(abc[i])) j++;
      seq.push(...dealByLetter(abc.slice(i, j)));
      i = j;
    }
  }
  SEQ_CACHE.set(ck, seq);
  return [...seq];
}

export function batchCount(knownLetters = null) {
  return Math.ceil(cycleSequence(knownLetters).length / BATCH_SIZE);
}

/** The words of batch i (clamped; the last batch may be short). */
export function batchWords(batchIdx, knownLetters = null, order = ORDER_ABC) {
  const seq = cycleSequence(knownLetters, order);
  const i = Math.max(0, Math.min(batchIdx, Math.ceil(seq.length / BATCH_SIZE) - 1));
  return seq.slice(i * BATCH_SIZE, (i + 1) * BATCH_SIZE);
}

/** Letter span label for a batch, e.g. "A" or "A–B" — the kid-facing batch name. A mixed batch spans the
 *  alphabet, so it has no letter label ('' → the title without "letter …", cycleBatchTitleNum). */
export function batchLabel(batchIdx, knownLetters = null, order = ORDER_ABC) {
  if (order === ORDER_MIX) return '';
  const words = batchWords(batchIdx, knownLetters);
  if (words.length === 0) return '';
  const first = words[0].word[0].toUpperCase();
  const last = words[words.length - 1].word[0].toUpperCase();
  return first === last ? first : `${first}–${last}`;
}

/** Build a practice set from one of the four sources.
 *  source: 'batch' | 'letters' | 'surprise' | 'fresh'
 *  opts: { stats, knownLetters, letters (for 'letters'), size (default 10),
 *          seed (for 'surprise' — pass a session-stable number) }
 *  Returns { words, token } — token is the beacon batch-token ('b<idx>' | 'adhoc'). */
// R2C4: a brand-new Hebrew-speaking player's first set — English words Hebrew
// already uses (פיצה, בננה, טלפון…), each with a photo and our own gloss that
// sounds like the English. Easiest first. "You already know these!"
export const STARTER_IDS = ['banana', 'pizza', 'phone', 'robot', 'balloon', 'giraffe', 'zebra', 'penguin', 'dolphin', 'chocolate'];

export function buildSet(source, opts = {}) {
  const size = opts.size || BATCH_SIZE;
  if (source === 'batch') {
    const { batch } = cycleState(opts.stats);
    return { words: batchWords(batch, opts.knownLetters, cycleOrder(opts.stats)), token: 'b' + batch };
  }
  if (source === 'starter') {
    const byId = new Map(WORDS.map((w) => [w.id, w]));
    return { words: STARTER_IDS.map((id) => byId.get(id)).filter(Boolean), token: 'starter' };
  }
  if (source === 'letters') {
    const chosen = new Set((opts.letters || []).map((l) => l.toLowerCase()));
    const pool = WORDS.filter((w) => chosen.has(w.word[0].toLowerCase()));
    // Deterministic easy-first inside the chosen letters
    const ordered = cycleSequence().filter((w) => chosen.has(w.word[0].toLowerCase()));
    return { words: ordered.slice(0, Math.max(size, Math.min(pool.length, size))), token: 'adhoc' };
  }
  if (source === 'surprise') {
    // Seeded shuffle (mulberry32) so a session's "surprise" set is stable
    const seed = opts.seed ?? 1;
    let t = seed >>> 0;
    const rand = () => {
      t += 0x6D2B79F5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
    const pool = [...WORDS];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return { words: pool.slice(0, size), token: 'adhoc' };
  }
  if (source === 'fresh') {
    // Least-practiced: fewest recorded attempts; ties broken by cycle order
    const prog = opts.stats?.wordProgress || {};
    const order = cycleSequence(opts.knownLetters, cycleOrder(opts.stats));
    const attempts = (w) => {
      const p = prog[w.id];
      return p ? (p.correct || 0) + (p.wrong || 0) : 0;
    };
    const ranked = order
      .map((w, i) => ({ w, a: attempts(w), i }))
      .sort((x, y) => x.a - y.a || x.i - y.i)
      .map((x) => x.w);
    return { words: ranked.slice(0, size), token: 'adhoc' };
  }
  throw new Error('unknown set source: ' + source);
}

// The title of a set that is not the cycle batch (i18n key, translated where it is shown).
const SET_LABELS = { starter: 'ladderSetStarter', letters: 'ladderSetLetters', surprise: 'ladderSetSurprise', fresh: 'ladderSetFresh' };
const MIN_SET = 4; // a saved set with fewer words left than this (words removed from the app) is dropped

/** A set other than the cycle batch (starter, letters, surprise, fresh) lives in the player's record as
 *  stats.set = { src, ids, done } until another set is picked, so a reload or a game step (a separate page)
 *  resumes it. No `set` = the cycle batch, as in every record saved before 12-22. */
export const packSet = (source, built) => ({ src: source, ids: built.words.map((w) => w.id), done: [] });

/** The saved set as { source, words, token, labelKey, done }, or null (none, malformed, or its words are gone). */
export function savedSet(stats) {
  const s = stats?.set;
  if (!s || !SET_LABELS[s.src] || !Array.isArray(s.ids)) return null;
  const words = s.ids.map((id) => WORDS.find((w) => w.id === id)).filter(Boolean);
  if (words.length < MIN_SET) return null;
  return { source: s.src, words, token: s.src === 'starter' ? 'starter' : 'adhoc', labelKey: SET_LABELS[s.src], done: Array.isArray(s.done) ? s.done : [] };
}

/** The first step of the saved set not done yet, as { set, steps, idx }; null when there is no set or it is finished. */
export function openSet(stats, canRead, treat = ladderTreat()) {
  const set = savedSet(stats);
  if (!set) return null;
  const steps = stepsFor(canRead, set.words, treat);
  const idx = steps.findIndex((s) => !set.done.includes(s.key));
  return idx < 0 ? null : { set, steps, idx };
}

/** Repeat draws for "again with different/more words" on a step.
 *  different → a fresh surprise-style draw of the same size from the source pool;
 *  more → current set + the next `size` words of the source (capped 2×BATCH). */
export function repeatSet(currentWords, source, opts = {}) {
  const kind = opts.kind || 'different';
  if (kind === 'more') {
    const extra = buildSet(source === 'batch' ? 'fresh' : source, { ...opts, size: BATCH_SIZE * 2 });
    const have = new Set(currentWords.map((w) => w.id));
    const added = extra.words.filter((w) => !have.has(w.id));
    return [...currentWords, ...added].slice(0, BATCH_SIZE * 2);
  }
  const seed = (opts.seed ?? 1) + 101;
  return buildSet('surprise', { ...opts, seed, size: currentWords.length }).words;
}

/** Safe read of the per-player cycle position. Older stats lack the key; a v1
 *  record (11-step ladder, no v) is mapped onto the 5-step ladder on the fly —
 *  pass the learner's canRead and the set's words for an exact mapping. The control arm reads the record as main
 *  does (stage = an index into the 11-step ladder). */
export function cycleState(stats, canRead = true, setWords = null, treat = ladderTreat()) {
  const c = stats?.cycle;
  if (!c) return { batch: 0, stage: 0 };
  if (!treat) return { batch: c.batch ?? 0, stage: c.stage ?? 0 };
  if (c.v === CYCLE_V) return { batch: c.batch ?? 0, stage: c.stage ?? 0 };
  const m = migrateCycle(c, canRead, setWords || batchWords(c.batch ?? 0));
  return { batch: m.batch, stage: m.stage };
}

/** Advance after a COMPLETED (not quit/skipped-backward) ladder step. The result
 *  carries v, so writing { batch, stage, v } back as stats.cycle keeps it migrated. The control arm's result has
 *  no v (main's { batch, stage } record on the 11-step ladder). */
export function advanceCycle(stats, canRead, setWords = null, treat = ladderTreat()) {
  const words = setWords || batchWords(stats?.cycle?.batch ?? 0, null, cycleOrder(stats, treat));
  const { batch, stage } = cycleState(stats, canRead, words, treat);
  const ladder = stepsFor(canRead, words, treat);
  const v = treat ? { v: CYCLE_V } : {};
  if (stage + 1 < ladder.length) {
    return { batch, stage: stage + 1, ...v, batchDone: false };
  }
  const last = batchCount() - 1;
  return { batch: Math.min(batch + 1, last + 1), stage: 0, ...v, batchDone: true };
}

/** Back-compat alias used by pre-ladder call sites/tests. */
export const stagesFor = (canRead) =>
  stepsFor(canRead).filter((s) => s.kind === 'quiz').map((s) => (canRead ? s.mode : s.preReaderMode || s.mode));

/** Mastered-words count = KNOWN words (two first-try-right days; same definition the Progress dashboard uses). */
export function masteredCount(stats) {
  return knownCount(stats?.wordProgress);
}

/** Spelling mastery (fed by Letter Fix results): ok − no ≥ 3. */
export function spellMasteredCount(stats) {
  return Object.values(stats?.spelling || {}).filter((s) => (s.ok || 0) - (s.no || 0) >= 3).length;
}

// ---------------------------------------------------------------------------
// Letter Fix planning — which letter(s) to blank, and the 4 options per blank.
// ---------------------------------------------------------------------------

// Patterns whose letters are NOT phonetically obvious (silent/tricky):
// kn-, wr-, -mb, gh, magic-e, doubled letters, soft-c/k ambiguity.
const SILENTISH = [
  { re: /^kn/i, idx: 0 },      // knight → k
  { re: /^wr/i, idx: 0 },      // write → w
  { re: /mb$/i, idxFromEnd: 0 }, // comb → b (the silent final b)
  { re: /gh/i, find: 'gh', pick: 1 }, // night → h
  { re: /e$/i, idxFromEnd: 0, onlyIfLen: 4 }, // magic-e: cake → e (the final e)
];
const CONFUSABLE = {
  b: ['d', 'p', 'q'], d: ['b', 'p', 'q'], p: ['b', 'd', 'q'], q: ['b', 'd', 'p'],
  c: ['k', 's', 'g'], k: ['c', 'g', 'q'], s: ['c', 'z', 'x'], g: ['j', 'c', 'k'],
  m: ['n', 'w', 'u'], n: ['m', 'u', 'h'], u: ['v', 'n', 'w'], v: ['u', 'w', 'y'],
  i: ['e', 'y', 'l'], e: ['i', 'a', 'o'], a: ['e', 'o', 'u'], o: ['a', 'u', 'e'],
  f: ['v', 't', 'ph'.charAt(0)], t: ['d', 'f', 'l'], l: ['i', 'r', 't'], r: ['l', 'n', 'v'],
  h: ['n', 'b', 'k'], j: ['g', 'y', 'i'], w: ['v', 'm', 'u'], x: ['s', 'z', 'k'],
  y: ['i', 'j', 'u'], z: ['s', 'x', 'c'],
};
const ALPHA = 'abcdefghijklmnopqrstuvwxyz';

function silentIndexes(text) {
  const out = new Set();
  for (const p of SILENTISH) {
    if (p.onlyIfLen && text.length < p.onlyIfLen) continue;
    if (!p.re.test(text)) continue;
    if (p.find) {
      const i = text.toLowerCase().indexOf(p.find);
      if (i >= 0) out.add(i + p.pick);
    } else if (p.idxFromEnd !== undefined) out.add(text.length - 1 - p.idxFromEnd);
    else out.add(p.idx);
  }
  return out;
}

function optionsFor(letter) {
  const base = CONFUSABLE[letter.toLowerCase()] || [];
  const opts = [letter.toLowerCase()];
  for (const c of base) if (!opts.includes(c)) opts.push(c);
  let i = 0;
  while (opts.length < 4) {
    const c = ALPHA[(ALPHA.indexOf(letter.toLowerCase()) + 7 * ++i) % 26];
    if (!opts.includes(c)) opts.push(c);
  }
  // Deterministic rotation so the answer isn't always first
  const rot = letter.toLowerCase().charCodeAt(0) % 4;
  return opts.slice(rot).concat(opts.slice(0, rot)).slice(0, 4);
}

/** Plan the blanks for a word: { blanks: [{index, letter, options[4]}] }.
 *  easy: one phonetically obvious letter (never from the silent set, prefer a
 *  mid-word consonant); double: two easy blanks; hard: a silent/tricky letter
 *  (falls back to the word's rarest letter). Multi-word entries blank only
 *  within the first word segment. */
export function letterFixPlan(word, mode) {
  const text = word.word.toLowerCase().replace(/[^a-z].*$/, ''); // first segment
  if (text.length < 3) {
    const idx = Math.min(1, text.length - 1);
    return { blanks: [{ index: idx, letter: text[idx], options: optionsFor(text[idx]) }] };
  }
  const silent = silentIndexes(text);
  const candidates = [];
  for (let i = 0; i < text.length; i++) {
    if (!/[a-z]/.test(text[i])) continue;
    candidates.push(i);
  }
  const easyPool = candidates.filter((i) => !silent.has(i) && i !== 0); // keep the anchor first letter
  const pick = (pool, seedShift) => pool[(text.charCodeAt(0) + seedShift) % pool.length];

  if (mode === 'easy') {
    const i = pick(easyPool.length ? easyPool : candidates, 1);
    return { blanks: [{ index: i, letter: text[i], options: optionsFor(text[i]) }] };
  }
  if (mode === 'double') {
    const pool = easyPool.length >= 2 ? easyPool : candidates;
    const i1 = pick(pool, 1);
    const rest = pool.filter((i) => Math.abs(i - i1) > 1); // non-adjacent blanks
    const i2 = rest.length ? pick(rest, 3) : pool.find((i) => i !== i1) ?? i1;
    const [a, b] = [i1, i2].sort((x, y) => x - y);
    return {
      blanks: [
        { index: a, letter: text[a], options: optionsFor(text[a]) },
        { index: b, letter: text[b], options: optionsFor(text[b]) },
      ],
    };
  }
  // hard: silent/tricky first; else the rarest letter in English frequency terms
  if (silent.size > 0) {
    const i = [...silent][0];
    return { blanks: [{ index: i, letter: text[i], options: optionsFor(text[i]) }] };
  }
  const FREQ = 'etaoinshrdlcumwfgypbvkjxqz';
  const rarest = [...candidates].sort((a, b) => FREQ.indexOf(text[b]) - FREQ.indexOf(text[a]))[0];
  return { blanks: [{ index: rarest, letter: text[rarest], options: optionsFor(text[rarest]) }] };
}

// The ladder's bar to move on (7 of 10), the same bar as level unlocks.
export const PASS_PCT = 70;
/** Has this child reached the bar in any finished quiz? Until then a failed quiz teaches the missed words first. */
export const hasPassedQuiz = (stats) => (stats?.quizHistory || []).some((h) => h.total > 0 && (h.score / h.total) * 100 >= PASS_PCT);

// Batch steps finished out of order, saved as stats.early = { batch, keys } (12-22: kept in memory only, so a new child who
// did the first quiz before the flashcards had to repeat it after a reload). Another batch's list is ignored.
export const outOfOrder = (stats, batch) => (stats?.early?.batch === batch && Array.isArray(stats.early.keys) ? stats.early.keys : []);
export const noteOutOfOrder = (stats, batch, key) => ({ ...stats, early: { batch, keys: [...new Set([...outOfOrder(stats, batch), key])] } });

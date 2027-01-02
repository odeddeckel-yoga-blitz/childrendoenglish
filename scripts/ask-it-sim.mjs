// Ask It! (/games/ask-it/): pretend children play the real rounds of public/games/ask-it/core.js by the real level rule (six
// first-try rights within L.most rounds), and a judge with its OWN word lists says what is right. Used by
// src/__tests__/askIt.test.js; run alone it prints the table of the design notes:
//   node scripts/ask-it-sim.mjs [runs]
// A child is { gap(R), build(R), pick(R) }: what it taps first. After a miss it taps anything else (it does not matter: only
// first tries fill a dot). Seconds are a plain estimate per kind of round, to compare children, not a measurement.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export function loadCore(publicDir = join(ROOT, 'public')) {
  const box = { window: {} };
  vm.runInNewContext(readFileSync(join(publicDir, 'games', 'ask-it', 'core.js'), 'utf8'), box);
  return box.window.AI_CORE;
}
export function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------- the judge: its own lists, nothing read from the game ----------
const NAMES = 'Lily|Ben|Jane|Adam', THINGS = 'pizza|book|apple|hat|cake|car|banana|flower', FURN = 'table|bed|box', PREP = 'on|under|in|next to';
const FEEL = 'happy|sad|tired|angry|surprised', EVENT = 'party|game|picnic', DAY = '(?:Sun|Mon|Tues|Wednes|Thurs|Fri|Satur)day', HOUR = 'two|three|four|five|six', NUM = 'two|three|four|five';
const ANSWER = {
  person: new RegExp(`^(?:(?:${NAMES}) is|It is (?:${NAMES}))\\.$`),
  thing: new RegExp(`^(?:An? (?:(?:red|blue|green) )?|It is an? )(?:${THINGS})\\.$`),
  place: new RegExp(`^(?:(?:On|Under|In|Next to) the (?:${FURN})|In the park|At the beach|At home)\\.$`),
  time: new RegExp(`^(?:On ${DAY}|At (?:${HOUR}) o'clock)\\.$`),
  number: new RegExp(`^(?:(?:Two|Four|Five) (?:${THINGS})s|There are (?:${NUM})(?: (?:${THINGS})s)?)\\.$`),
};
export const ASKS = { Who: 'person', What: 'thing', Where: 'place', When: 'time', 'How many': 'number' };
/** The kinds an answer text can be: exactly one for every answer of the game. */
export const kindsOf = (ans) => Object.keys(ANSWER).filter((k) => ANSWER[k].test(ans));
// a well-formed question of the game's English, lower case, without the question mark → what is asked about: one thing or many
const ONE = `the (?:${THINGS})|(?:${NAMES})|the (?:${EVENT})`;
const FORMS = [
  [new RegExp(`^(who|what) is (?:${PREP}) the (?:${FURN})$`), 'one'],
  [new RegExp(`^(who) is (?:${FEEL})$`), 'one'],
  [new RegExp(`^(who|what|where|when) is (?:${ONE})$`), 'one'],
  [new RegExp(`^(who|what|where|when) are the (?:${THINGS})s$`), 'many'],
  [new RegExp(`^(how many) (?:${THINGS})s are (?:there|(?:${PREP}) the (?:${FURN}))$`), 'many'],
];
/** Is this question (its words in order, as on the tiles) right English AND the question for this answer? */
export function rightQuestion(tokens, ans) {
  const kinds = kindsOf(ans);
  if (kinds.length !== 1) return false;
  for (const [re] of FORMS) { const m = tokens.join(' ').match(re); if (m) return ASKS[m[1].replace(/^./, (c) => c.toUpperCase())] === kinds[0]; }
  return false;
}
/** The words that can stand in the gap of s for this answer. */
export const fitsGap = (s, ans, words) => words.filter((w) => rightQuestion(s.replace('___', w.toLowerCase()).replace(/\?$/, '').split(' '), ans));
/** Every order of k of the tiles that is a right question (the first tile must be a question word, or nothing can follow). */
export function rightOrders(tiles, k, ans) {
  const out = [], used = new Array(tiles.length).fill(false), seq = [];
  const go = () => {
    if (seq.length === k) { if (rightQuestion(seq, ans)) out.push(seq.join(' ')); return; }
    for (let i = 0; i < tiles.length; i++) {
      if (used[i]) continue;
      if (seq.length === 0 && !/^(who|what|where|when|how)$/.test(tiles[i])) continue;
      if (seq.length === 1 && seq[0] === 'how' && tiles[i] !== 'many') continue;
      used[i] = true; seq.push(tiles[i]); go(); seq.pop(); used[i] = false;
    }
  };
  go();
  return out;
}
/** Is an answer true of the room (level 5)? For a place: true of anything in the room. */
export function trueOfRoom(ans, S, C) {
  const cap = (w) => w[0].toUpperCase() + w.slice(1), k = kindsOf(ans)[0];
  if (k === 'person') return ans.includes(C.KIDS[S.kid]);
  if (k === 'thing') return S.n === 1 && new RegExp(` ${S.thing}\\.$`).test(ans) && (!/(red|blue|green)/.test(ans) || (!!S.color && ans.includes(S.color)));
  if (k === 'number') return S.n > 1 && ans.toLowerCase().includes(C.NUM[S.n]) && (!new RegExp(THINGS).test(ans) || ans.includes(S.thing));
  if (k === 'time') return !!S.note && ans === (S.note.day ? `On ${S.note.day}.` : `At ${S.note.hour} o'clock.`);
  return [`${cap(S.prep)} the ${S.furn}.`, `Next to the ${S.furn}.`, S.note && C.SPOTS[S.note.spot]].includes(ans);
}

// ---------- the children ----------
const pickOne = (r, l) => l[Math.floor(r() * l.length)];
const shuffle = (r, l) => { const b = l.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const shownOrder = (R) => R.tiles.slice(0, R.target.length);
const words = (s) => s.split(' ').length;
/** What a child who learned one clue by heart answers: the most frequent right tap for that clue in 30 000 rounds of the level. */
export function byHeart(C, li, clue, seed = 99) {
  const r = seeded(seed), seen = {};
  for (let i = 0; i < 30000; i++) { const R = C.deal(li, r), k = clue(R); (seen[k] ||= {})[R.a] = ((seen[k] ||= {})[R.a] || 0) + 1; }
  return Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, Object.entries(v).sort((x, y) => y[1] - x[1])[0][0]]));
}
export const CLUES = {
  firstWordOfAnswer: (R) => R.ans.split(' ')[0],
  lengthOfAnswer: (R) => String(words(R.ans)),
  picture: (R) => [R.scene.n > 1 ? 'many' : 'one', R.scene.note ? (R.scene.note.day ? 'day' : 'hour') : 'bare', R.scene.furn, R.scene.prep].join(),
  frame: (R) => R.s,
};
export function children(C, r) {
  const know = (level) => ({   // knows the game up to a level (1..5), taps blind above it
    gap: (R) => (ASKS[R.a] && (level >= 2 || ['Who', 'What', 'Where'].includes(R.a)) ? R.a : pickOne(r, R.opts.filter((o) => ['Who', 'What', 'Where'].includes(o)))),
    build: (R) => {
      if (level >= 4 || (level >= 3 && !/^(is|are)$/.test(R.extra))) return R.target;
      if (level >= 3) { const be = pickOne(r, ['is', 'are']); return R.target.map((w) => (/^(is|are)$/.test(w) ? be : w)); }   // the order, but not is / are
      const first = R.target[0] === 'how' ? ['how', 'many'] : [R.target[0]];   // the right question word, then the tiles as they lie
      return first.concat(R.tiles.filter((w) => !first.includes(w))).slice(0, R.target.length);
    },
    pick: (R) => (level >= 5 ? R.a : pickOne(r, [R.a, R.false])),   // the right kind of answer, without looking at the picture
  });
  const blind = { gap: (R) => pickOne(r, R.opts), build: (R) => shuffle(r, R.tiles).slice(0, R.target.length), pick: (R) => pickOne(r, R.opts) };
  const byLen = (sign) => (R) => R.opts.slice().sort((a, b) => sign * (b.length - a.length))[0];
  return {
    knows: know(5),
    'knows, one slip in ten': { gap: (R) => (r() < .9 ? R.a : pickOne(r, R.opts.filter((o) => o !== R.a))), build: (R) => (r() < .9 ? R.target : shownOrder(R)), pick: (R) => (r() < .9 ? R.a : pickOne(r, R.opts.filter((o) => o !== R.a))) },
    'knows levels 1 only': know(1), 'knows levels 1-2': know(2), 'knows levels 1-3': know(3), 'knows levels 1-4': know(4),
    'taps blind': blind,
    'always the first button': { gap: (R) => R.opts[0], build: shownOrder, pick: (R) => R.opts[0] },
    'always the last button': { gap: (R) => R.opts.at(-1), build: (R) => R.tiles.slice(-R.target.length), pick: (R) => R.opts.at(-1) },
    'always "Where"': { gap: () => 'Where', build: (R) => ['where'].concat(R.tiles.filter((w) => w !== 'where')).slice(0, R.target.length), pick: (R) => R.opts.find((o) => kindsOf(o)[0] === 'place') || R.opts[0] },
    'the longest': { gap: byLen(1), build: (R) => R.tiles.slice().sort((a, b) => b.length - a.length).slice(0, R.target.length), pick: byLen(1) },
    'the shortest': { gap: byLen(-1), build: (R) => R.tiles.slice().sort((a, b) => a.length - b.length).slice(0, R.target.length), pick: byLen(-1) },
    'the capital letter first': { gap: blind.gap, build: (R) => R.tiles.filter((w) => /^[A-Z]/.test(w)).concat(R.tiles.filter((w) => !/^[A-Z]/.test(w))).slice(0, R.target.length), pick: blind.pick },
    'any answer true of the picture': { gap: blind.gap, build: blind.build, pick: (R) => pickOne(r, R.opts.filter((o) => trueOfRoom(o, R.scene, C))) },
  };
}
/** The by-heart children of the gap levels (they tap blind elsewhere). */
export function heartChildren(C, r) {
  const out = {};
  for (const [name, clue] of Object.entries(CLUES)) {
    const table = [0, 1].map((li) => byHeart(C, li, clue));
    out[`by heart: ${name}`] = { gap: (R) => table[R.level === 'three' ? 0 : 1][clue(R)] || R.opts[0], build: (R) => shuffle(r, R.tiles).slice(0, R.target.length), pick: (R) => pickOne(r, R.opts) };
  }
  return out;
}

// ---------- one level, by the rule of game.js ----------
const SECONDS = { gap: [9, 8], build: [16, 12], pick: [11, 7], teach: 9 };   // [a round right at once, more for a round with a miss]
export function playLevel(C, li, child, r) {
  const L = C.LEVELS[li]; let asked = 0, good = 0, sec = (L.teach || []).length * SECONDS.teach;
  while (good < C.GOAL && asked < L.most) {
    const R = C.deal(li, r), tap = child[L.mode](R); asked++;
    const ok = L.mode === 'build' ? C.built(R, tap).ok : tap === R.a;
    if (ok) good++;
    sec += SECONDS[L.mode][0] + (ok ? 0 : SECONDS[L.mode][1]);
  }
  return { passed: good >= C.GOAL, rounds: asked, good, sec };
}
/** Over many tries: how often each level is passed, and the rounds and minutes of a try. */
export function study(C, child, r, runs = 2000) {
  return C.LEVELS.map((L, li) => {
    let pass = 0, rounds = 0, sec = 0;
    for (let i = 0; i < runs; i++) { const x = playLevel(C, li, child, r); pass += x.passed; rounds += x.rounds; sec += x.sec; }
    return { level: li + 1, pass: pass / runs, rounds: rounds / runs, minutes: sec / runs / 60 };
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const C = loadCore(), r = seeded(20270102), runs = Number(process.argv[2]) || 2000;
  const all = { ...children(C, r), ...heartChildren(C, r) };
  console.log(`Ask It!: share of tries that pass a level (${runs} tries each), rounds and minutes of one try\n`);
  console.log('child'.padEnd(34) + C.LEVELS.map((L, i) => `L${i + 1}`.padStart(6)).join('') + '   rounds per level           minutes for all five');
  for (const [name, child] of Object.entries(all)) {
    const s = study(C, child, r, runs);
    console.log(name.padEnd(34) + s.map((x) => `${Math.round(x.pass * 100)}%`.padStart(6)).join('') + '   ' + s.map((x) => x.rounds.toFixed(1).padStart(4)).join(' ') + '   ' + s.reduce((a, x) => a + x.minutes, 0).toFixed(1).padStart(5));
  }
}

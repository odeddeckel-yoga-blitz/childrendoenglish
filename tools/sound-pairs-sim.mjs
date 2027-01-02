#!/usr/bin/env node
// Sound Pairs played by made-up children, on the game's own code (public/games/sound-pairs/game.js in a jsdom page, through
// its real buttons, on a clock that is moved by hand). It answers two questions a test of one screen cannot:
//   - what does a child who cannot hear the difference (a coin) get, and what does a child who can: levels, rounds, minutes;
//   - does a rule that needs no ears win: always the same side, always the same word of a pair (which is also "the picture I
//     like"), left-right in turn, "not the word this pair asked twice".
// Use:  node tools/sound-pairs-sim.mjs [--n=200] [--lang=he] [--before=<git ref>]     (--before plays that version beside it)
// The test that keeps the numbers: src/__tests__/soundPairsTeach.test.js.
import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import process from 'node:process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILE = (f) => readFileSync(path.join(ROOT, 'public/games/sound-pairs', f), 'utf8');
export const NOW = () => ({ game: FILE('game.js'), l10n: FILE('l10n.js') });
export const AT = (ref) => ({ game: execFileSync('git', ['show', `${ref}:public/games/sound-pairs/game.js`], { cwd: ROOT, encoding: 'utf8' }),
  l10n: execFileSync('git', ['show', `${ref}:public/games/sound-pairs/l10n.js`], { cwd: ROOT, encoding: 'utf8' }) });

// a child's pace, in ms: a clip, listening and choosing, a tap on a button, reading a card
const PACE = { clip: 800, think: 1500, tap: 900, card: 2500 };

/** One page with the game in it and a clock that only moves when told to. fresh() starts the game again in the same page. */
function page(src, lang, rand) {
  const dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only', url: 'https://example.test/games/sound-pairs/' });
  const w = dom.window, P = { w, d: w.document };
  let q = [], now = 0, seq = 0;
  w.setTimeout = (fn, ms) => { q.push({ at: now + (ms || 0), n: seq++, fn }); return seq; };
  w.Math.random = rand;
  w.Audio = class {
    constructor(s) { this.src = s; this.playbackRate = 1; P.log.plays.push(this); }
    play() { const me = this; me.on = true; w.setTimeout(() => { if (me.on && me.onended) me.onended(); }, PACE.clip / me.playbackRate); return Promise.resolve(); }
    pause() { this.on = false; }
  };
  w.Image = class {};
  w.CDE_LANG = lang; w.CDE_IC = (name) => `<i class="i-${name}"></i>`;
  w.eval(src.l10n);
  w.CDE_T = (k) => { const D = w.CDE_STRINGS; return (D[lang] || {})[k] ?? D.en[k]; };
  w.CDE_LVL = (n, m) => `${n}/${m}`; w.CDE_SCORE = () => {};
  w.CDE_END = (o) => { P.log.ended = o; };
  w.CDE_LEVEL = (o) => { P.log.levels.push(o); };
  P.fresh = () => {
    q = []; now = 0; P.log = { plays: [], ended: null, levels: [] };
    w.document.body.innerHTML = '<div id="menu"><button id="startBtn"></button></div><div id="app"></div>';
    w.eval(src.game);
  };
  P.go = (ms) => { const end = now + ms; for (;;) { let k = -1; for (let i = 0; i < q.length; i++) if (q[i].at <= end && (k < 0 || q[i].at < q[k].at || (q[i].at === q[k].at && q[i].n < q[k].n))) k = i; if (k < 0) break; const j = q.splice(k, 1)[0]; now = j.at; j.fn(); } now = end; };
  P.time = () => now;
  return P;
}

/** The ways to answer. Each gets the round ({ target, words: [left, right], pair: [first, second] }) and what it has seen so far. */
export const CHILDREN = {
  hears: (p) => (r, me) => (me.rand() < p ? r.target : r.words.find((x) => x !== r.target)),
  coin: () => (r, me) => r.words[me.rand() < 0.5 ? 0 : 1],
  left: () => (r) => r.words[0],
  right: () => (r) => r.words[1],
  sameWord: () => (r) => r.pair[0],            // always "pear", "three", "sheep": the first word of a pair, or the picture I like
  otherWord: () => (r) => r.pair[1],
  inTurn: () => (r, me) => r.words[me.n % 2],
  notTwice: () => (r, me) => {                 // the one pattern the order has: a pair never asks the same word three times
    const was = me.asked[r.pair.join()] || [];
    if (was.length > 1 && was.at(-1) === was.at(-2)) return r.pair.find((x) => x !== was.at(-1));
    return r.words[me.rand() < 0.5 ? 0 : 1];
  },
};

/** One child plays until the end card. Returns what happened. P = a page (made here when none is given). */
export function playOne(src, lang, choose, rand = Math.random, P = page(src, lang, rand)) {
  P.fresh();
  const { d, go } = P, log = P.log, $ = (s) => d.querySelector(s);
  const me = { n: 0, asked: {}, rand };
  const out = { answers: 0, misses: 0, passed: 0, tries: 0, teach: 0, trophy: false, good: null, firstTry: null, taps: 1 };
  $('#startBtn').click();
  for (let guard = 0; guard < 6000 && !log.ended; guard++) {
    if ($('#teachGo')) { go(400 + 2 * PACE.clip / 0.8 + 350 + PACE.tap); out.teach++; out.taps++; $('#teachGo').click(); continue; }
    const card = $('#app .card');
    if (card) {
      out.tries++;
      const next = [...card.querySelectorAll('button.primary')].find((b) => b.id !== 'tryAgain');
      if (next) out.passed++;
      if (out.firstTry == null) out.firstTry = !!next;
      go(PACE.card); out.taps++; (next || $('#tryAgain')).click(); continue;
    }
    if ($('#app .opt.ok')) {
      const nx = $('#app .row button.next');        // the version before: a miss waits for a tap on Next, after both words
      if (nx) { go(500 + 2 * PACE.clip + 350 + PACE.tap); out.taps++; nx.click(); } else go(150);
      continue;
    }
    const opts = [...d.querySelectorAll('#app .opts:not(.teach) .opt')];
    if ($('#sayBtn') && opts.length === 2) {
      go(250 + PACE.clip + PACE.think);
      const target = log.plays.at(-1).src.match(/\/([a-z]+)\.mp3/)[1], words = opts.map((b) => b.dataset.word);
      const lv = P.w.SP_LEVELS[+($('.hud-level').textContent.match(/\d+/)[0]) - 1];
      const r = { target, words, pair: lv.pairs.find((p) => p.includes(target)) };
      const pick = choose(r, me);
      me.n++; (me.asked[r.pair.join()] ||= []).push(target);
      out.answers++; out.taps++; if (pick !== target) out.misses++;
      opts.find((b) => b.dataset.word === pick).click();
      continue;
    }
    go(100);
  }
  if (log.ended) {
    out.tries++; out.good = !!log.ended.good; out.trophy = /i-trophy/.test($('#app .card h2').innerHTML);
    if (out.trophy) out.passed++;   // the last level has no card of its own: its end is the trophy
  }
  out.ms = P.time(); out.levels = P.w.SP_LEVELS.length;
  return out;
}

/** n children of one kind. */
export function simulate(src, lang, choose, n, rand = Math.random) {
  const a = { n, answers: 0, misses: 0, passed: 0, tries: 0, min: 0, trophy: 0, good: 0, first: 0, taps: 0 };
  let P = null;
  for (let i = 0; i < n; i++) {
    if (i % 15 === 0) { if (P) P.w.close(); P = page(src, lang, rand); }   // a page that is used for long keeps everything it ever made
    const o = playOne(src, lang, choose, rand, P);
    a.answers += o.answers; a.misses += o.misses; a.passed += o.passed; a.tries += o.tries; a.min += o.ms / 60000; a.taps += o.taps;
    a.trophy += o.trophy ? 1 : 0; a.good += o.good ? 1 : 0; a.first += o.firstTry ? 1 : 0;
  }
  if (P) P.w.close();
  const r1 = (x) => Math.round(x * 10) / 10;
  return { children: n, rounds: r1(a.answers / n), minutes: r1(a.min / n), taps: r1(a.taps / n), levelsPlayed: r1(a.tries / n), levelsPassed: r1(a.passed / n),
    level1FirstTry: Math.round(100 * a.first / n), trophy: Math.round(1000 * a.trophy / n) / 10, saidGood: Math.round(1000 * a.good / n) / 10 };
}

const KINDS = { 'coin (cannot hear it)': CHILDREN.coin(), 'hears 19 in 20': CHILDREN.hears(0.95), 'hears 9 in 10': CHILDREN.hears(0.9), 'hears 8 in 10': CHILDREN.hears(0.8), 'hears 7 in 10': CHILDREN.hears(0.7),
  'always left': CHILDREN.left(), 'always right': CHILDREN.right(), 'same word of a pair / the picture': CHILDREN.sameWord(), 'the other word': CHILDREN.otherWord(),
  'left, right in turn': CHILDREN.inTurn(), 'not the word asked twice': CHILDREN.notTwice() };

/** The same in a process of its own, which ends when it is done: a page in jsdom keeps memory for every game played in it
 *  (1,000 children in one process ran out of 4 GB). kind = a name of KINDS; before = a git ref, or '' for the files as they are. */
export function simulateApart(kind, n, lang = 'he', before = '') {
  const out = execFileSync(process.execPath, ['--max-old-space-size=1200', fileURLToPath(import.meta.url), `--kind=${kind}`, `--n=${n}`, `--lang=${lang}`, ...(before ? [`--before=${before}`] : [])], { cwd: ROOT, encoding: 'utf8' });
  return JSON.parse(out);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=') || d;
  const n = +arg('n', 200), lang = arg('lang', 'he'), before = arg('before', ''), kind = arg('kind', '');
  if (kind) process.stdout.write(JSON.stringify(simulate(before ? AT(before) : NOW(), lang, KINDS[kind], n)));
  else {
    for (const ref of [...(before ? [before] : []), '']) {
      console.log(`\n${ref ? `BEFORE (${ref})` : 'NOW'}, interface ${lang}, ${n} children each`);
      for (const k of Object.keys(KINDS)) {
        const parts = []; for (let left = n; left > 0; left -= 100) parts.push(simulateApart(k, Math.min(100, left), lang, ref));
        const sum = (f) => Math.round(10 * parts.reduce((a, r) => a + r[f] * r.children, 0) / n) / 10;
        console.log(k.padEnd(34), JSON.stringify(Object.fromEntries(Object.keys(parts[0]).map((f) => [f, f === 'children' ? n : sum(f)]))));
      }
    }
    console.log('Before, every level passed whatever the score, so levelsPassed = levels played. trophy, saidGood (the end card tells the site the run went well) and level1FirstTry are % of children.');
  }
}

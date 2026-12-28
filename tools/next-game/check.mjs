#!/usr/bin/env node
// Quick check of a new game, without a browser: node tools/next-game/check.mjs <id> [--draft]
// It plays the game's own rules (window.CDE_RULES in core.js, the contract is written there) and its page in jsdom.
//   rules   one defensible answer per choice · no simple rule wins · nobody finishes by blind tapping · no sound-alikes by ear
//   texts   no words for the body · every text key is used, asked for and there in en, he, es · every clip exists
//   page    played to the end in three languages by tapping · the task is not on the screen before it was heard · one clip that
//           fails brings the words and does not silence the game · clips that hang (a sound output that stands still) cost one short
//           look, bring the words, are tried again in the next round, and the first one that moves brings normal play back
//   left    what is still the starter's, and where the game is not registered yet (--draft: listed, not a fault)
// Each check has a planted fault in src/__tests__/gameStarter.test.js. The two limits below are our choice, not measured.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';
import { clipFile } from '../../src/data/clipVersions.js';
import { alike, bodyWords } from './words.mjs';
import { line, missing } from './places.mjs';

const DEALS = 1500;                       // rounds dealt per level
const BLIND = { taps: 3, share: 0.01 };   // with 3 times the taps a child who understands needs, at most 1 in 100 may finish a level
const LANGS = ['en', 'he', 'es'];
const ROOT = resolve(import.meta.dirname, '../..');
const SHARED = ['game-shell.js', 'game-shell.css'];
/** The shared shell: one file, in public/games from the first game on, in templates/shared before that */
export const sharedFile = (root, f) => [join(root, 'public/games', f), join(root, 'templates/shared', f)].find(existsSync);

/** { id, files: { name: text }, shared: { name: text } }: the texts of a game, so that a test can change one of them */
export function readGame(dir, id, root = ROOT) {
  const files = Object.fromEntries(readdirSync(dir).filter((f) => /\.(js|html)$/.test(f)).map((f) => [f, readFileSync(join(dir, f), 'utf8')]));
  const names = [...files['index.html'].matchAll(/<script src="\.\.\/([\w-]+\.js)" defer>/g)].map((m) => m[1]);
  return { id, root, files, shared: Object.fromEntries(names.map((f) => [f, readFileSync(SHARED.includes(f) ? sharedFile(root, f) : join(root, 'public/games', f), 'utf8')])) };
}
const run = (win, src) => new Function('window', src)(win);
const random = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const low = (s) => String(s).toLowerCase().trim();
const copy = (o) => JSON.parse(JSON.stringify(o));
const memo = (f) => { const m = new Map(); return (a, b) => { const k = `${a}|${b}`; if (!m.has(k)) m.set(k, f(a, b)); return m.get(k); }; };
const near = memo(alike);

// ---------- the rules ----------
export function checkRules(game) {
  const win = {}, faults = new Map(), notes = [];
  const fault = (kind, text) => { const l = faults.get(kind) || faults.set(kind, []).get(kind); if (!l.includes(text)) l.push(text); };
  run(win, game.files['data.js']); run(win, game.files['core.js']);
  run(win, readFileSync(join(game.root, 'public/games/word-bank.js'), 'utf8'));
  const C = win.CDE_RULES, LEVELS = win.CDE_DATA.LEVELS, bank = win.CDE_BANK;
  const idOf = Object.fromEntries(bank.words.map((w) => [w[1], w[0]]));
  const onePicture = memo((a, b) => { const [x, y] = [idOf[a], idOf[b]]; return !!x && !!y && ((bank.clash[x] || []).includes(y) || (bank.clash[y] || []).includes(x)); });

  LEVELS.forEach((level, l) => {
    const L = `level ${l + 1}`, rnd = random(l + 1), rules = new Map(); let taps = 0;
    // a rule of thumb, counted over every different question it says something about
    const count = (name, key, pick, right, n) => { if (pick == null) return; const r = rules.get(name) || rules.set(name, new Map()).get(name); r.set(key, [right.includes(pick) ? 1 : 0, right.length / n]); };
    for (let i = 0; i < DEALS; i++) {
      const R = C.deal(l, i % level.rounds, rnd);
      for (let step = 0; ; step++) {
        if (step > 60) { fault('one answer', `${L}: a round does not end after 60 right taps`); break; }
        const v = C.look(R), ask = low(v.ask), fits = v.options.filter((o) => o.is.some((w) => low(w) === ask)).map((o) => o.id);
        const takes = v.options.filter((o) => /^(right|done)$/.test(C.tap(copy(R), o.id))).map((o) => o.id);
        if (v.any ? !fits.length : fits.length !== 1) fault('one answer', `${L}: "${ask}" has ${fits.length} right answers${fits.length ? ` (${fits.join(', ')})` : ''}`);
        for (const id of takes) if (!fits.includes(id)) fault('one answer', `${L}: the game takes "${id}" for "${ask}", but by its own words that is not true`);
        for (const id of fits) if (!takes.includes(id)) fault('one answer', `${L}: "${id}" is true for "${ask}", but the game calls it wrong`);
        if (!takes.length) break;
        for (const o of v.options) for (const w of fits.includes(o.id) ? [] : o.is.map(low)) {
          if (onePicture(ask, w)) fault('one answer', `${L}: "${ask}" beside "${w}": one picture can be both (word-bank.js, clash)`);
          if (v.by === 'ear' && near(ask, w)) fault('sound-alikes', `${L}: "${ask}" and "${w}" sound alike, and only the ear decides`);
        }
        const n = v.options.length, key = JSON.stringify([ask, v.options.map((o) => [o.id, o.label])]);
        if (n > 1) {
          v.options.forEach((o, p) => { count(`place ${p + 1}`, key, o.id, takes, n); count(`always "${o.id}"`, key, o.id, takes, n); });
          count('the last place', key, v.options[n - 1].id, takes, n);
          if (v.options.every((o) => o.label)) for (const [name, s] of [['the longest', -1], ['the shortest', 1]]) {
            const by = v.options.slice().sort((a, b) => s * (a.label.length - b.label.length)); if (by[0].label.length !== by[1].label.length) count(name, key, by[0].id, takes, n);
          }
          for (const [name, f] of Object.entries(C.shortcuts || {})) count(`own shortcut "${name}"`, key, f(copy(v), copy(R)), takes, n);
        }
        taps++;
        if (C.tap(R, takes[0]) === 'done') break;
      }
    }
    for (const [name, r] of rules) {
      const all = [...r.values()], N = all.length, won = all.reduce((s, x) => s + x[0], 0) / N, p = all.reduce((s, x) => s + x[1], 0) / N;
      const limit = p + Math.max(0.05, 3.5 * Math.sqrt(p * (1 - p) / N));   // chance, and what chance does with N questions
      if (won > limit || (won === 1 && N >= 3)) fault('simple rule', `${L}: ${name} is right in ${Math.round(won * 100)}% of ${N} questions (chance ${Math.round(p * 100)}%)`);
    }
    // a child who understands nothing: taps at random, but never again what was just wrong
    const need = taps / DEALS * level.rounds; let finished = 0; const KIDS = 1000;
    for (let k = 0; k < KIDS; k++) {
      let done = 0, R = C.deal(l, 0, rnd), no = [];
      for (let t = Math.round(need * BLIND.taps); t > 0 && done < level.rounds; t--) {
        const o = C.look(R).options.filter((x) => !no.includes(x.id)); if (!o.length) { no = []; continue; }
        const id = o[Math.floor(rnd() * o.length)].id, what = C.tap(R, id);
        if (what === 'wrong') no.push(id); else no = [];
        if (what === 'done') done++;
        if (what === 'done' || what === 'new') R = C.deal(l, done % level.rounds, rnd);
      }
      if (done >= level.rounds) finished++;
    }
    notes.push(`${L}: ${need.toFixed(0)} taps for a child who understands; ${(finished / KIDS * 100).toFixed(1)}% of blind children finish it with ${BLIND.taps} times as many`);
    if (finished / KIDS > BLIND.share) fault('blind tapping', `${L}: ${Math.round(finished / KIDS * 100)} of 100 children who tap at random finish it with ${BLIND.taps} times the taps it needs`);
  });
  return { faults: flat(faults), notes };
}
const flat = (m) => [...m].flatMap(([kind, l]) => [...l.slice(0, 3), ...(l.length > 3 ? [`… and ${l.length - 3} more`] : [])].map((x) => `${kind} | ${x}`));

// ---------- the texts ----------
/** Every text key a script or a page asks for: T('key'), T(a ? 'x' : 'y'), data-l10n="key", and id: / pick: / end: in data and settings */
function asked(sources) {
  const out = new Set(['title']);   // cde-l10n.js puts it in the tab
  for (const s of sources) {
    for (const m of s.matchAll(/data-l10n="(\w+)"|\b(?:id|pick|end): ?'(\w+)'/g)) out.add(m[1] || m[2]);
    for (const m of s.matchAll(/\bT\(/g)) {
      let d = 1, i = m.index + 2; const from = i; while (d && i < s.length) { if (s[i] === '(') d++; if (s[i] === ')') d--; i++; }
      for (const q of s.slice(from, i).matchAll(/'(\w+)'/g)) out.add(q[1]);
    }
  }
  return out;
}
const strings = (o) => (typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : []);
export function checkTexts(game) {
  const own = {}, out = [], win = { CDE_LANG: 'en' }, page = new JSDOM(game.files['index.html']).window.document;
  run(own, game.files['l10n.js']);
  const STR = own.CDE_STRINGS, code = Object.entries(game.files).filter(([f]) => f !== 'l10n.js').map(([, s]) => s), uses = asked(code);
  for (const l of LANGS) for (const k of Object.keys(STR.en)) if (STR[l][k] == null) out.push(`text keys | "${k}" is missing in ${l}`);
  for (const l of LANGS) for (const k of Object.keys(STR[l])) if (STR.en[k] == null) out.push(`text keys | "${k}" is there in ${l}, not in en`);
  const shell = asked([game.shared['game-shell.js']]);
  for (const k of Object.keys(STR.en)) if (!uses.has(k) && !shell.has(k)) out.push(`text keys | nobody asks for "${k}" (${STR.en[k]})`);
  // the words on the page, in the data and in the texts
  run(win, game.files['data.js']);
  page.querySelectorAll('script,style').forEach((n) => n.remove());
  const data = strings(win.CDE_DATA), say = { en: [page.title, page.body.textContent, ...data, ...strings(STR.en)], he: [...data, ...strings(STR.he)], es: [...data, ...strings(STR.es)] };
  for (const l of LANGS) for (const w of new Set(say[l].filter((s) => !s.startsWith('/')).flatMap((s) => bodyWords(s, l)))) out.push(`body words | ${l}: "${w}"`);
  for (const s of new Set(data.filter((x) => /^\/.*\.mp3/.test(x)))) {
    const file = s.split('?')[0], name = file.startsWith('/audio/') ? file.slice(7, -4) : '';
    if (!existsSync(join(game.root, 'public', file))) out.push(`clips | no file ${file}`);
    else if (name && s !== `/audio/${clipFile(name)}`) out.push(`clips | ${s} was recorded again: /audio/${clipFile(name)}`);
  }
  return [...new Set(out)];
}

// ---------- the page, in jsdom with a clock of its own: nothing waits for real ----------
export async function openPage(game, lang, { broken = () => false, hangs = () => false, load = 20, saved = null } = {}) {
  const html = game.files['index.html'].replace(/<script[\s\S]*?<\/script>/g, '');
  const w = new JSDOM(html, { runScripts: 'outside-only', url: `https://x.test/games/${game.id}/?lang=${lang}` }).window;
  if (w.document.readyState !== 'complete') await new Promise((r) => { w.addEventListener('load', r); });
  let t = 0, seq = 0; const jobs = new Map(), plays = [], unknown = new Set(), errors = [];
  w.addEventListener('error', (e) => errors.push(e.message));
  w.setTimeout = (f, ms, ...a) => { jobs.set(++seq, { at: t + (+ms || 0), f, a }); return seq; };
  w.setInterval = (f, ms, ...a) => { jobs.set(++seq, { at: t + (+ms || 10), f, a, every: +ms || 10 }); return seq; };
  w.clearTimeout = w.clearInterval = w.cancelAnimationFrame = (i) => { jobs.delete(i); };
  w.requestAnimationFrame = (f) => w.setTimeout(() => f(t), 16);
  Object.defineProperty(w.performance, 'now', { value: () => t });
  const pass = async (ms) => {
    for (const end = t + ms; ;) {
      for (let i = 0; i < 4; i++) await Promise.resolve();
      const [id, j] = [...jobs].filter(([, x]) => x.at <= end).sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0] || [];
      if (!j) { t = end; return; }
      t = Math.max(t, j.at); if (j.every) j.at += j.every; else jobs.delete(id);
      try { j.f(...j.a); } catch (e) { errors.push(e.message); }
    }
  };
  if (saved) w.localStorage.setItem(...saved);
  w.fetch = () => Promise.resolve({ ok: false, blob: () => null, json: () => null });
  w.Audio = class {
    constructor() { this.paused = true; this.readyState = 0; }
    get currentTime() { return this.from == null ? 0 : (t - this.from) / 1000; }
    play() {
      this.paused = false; this.readyState = 0; this.from = null;
      plays.push(this.src); w.clearTimeout(this.t);
      if (broken(plays.length)) { this.onerror?.(); const p = Promise.reject(Object.assign(new Error('no'), { name: 'NotSupportedError' })); p.catch(() => {}); return p; }
      const n = plays.length, begin = () => {
        this.readyState = 4; this.onplaying?.(); if (hangs(n)) return;   // it says "playing", its time stays at 0, no end and no error
        this.from = t; this.t = w.setTimeout(() => { this.paused = true; this.onended?.(); }, 600);
      };
      this.t = w.setTimeout(begin, load);
      return Promise.resolve();
    }
    pause() { this.paused = true; this.from = null; w.clearTimeout(this.t); }
  };
  const state = (v) => Object.defineProperty(w.document, 'readyState', { value: v, configurable: true });
  state('loading');
  for (const [, up, f] of game.files['index.html'].matchAll(/<script src="\.(\.?)\/([\w-]+\.js)" defer>/g)) {
    try { w.eval(up ? game.shared[f] : game.files[f]); } catch (e) { errors.push(`${f}: ${e.message}`); }
    if (f === 'cde-l10n.js') { const T = w.CDE_T; w.CDE_T = (k) => { const s = T(k); if (s == null) unknown.add(String(k)); return s; }; }
  }
  state('complete'); w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
  await pass(50);
  const $ = (s) => w.document.querySelector(s);
  const shown = (leave) => { const c = w.document.body.cloneNode(true); c.querySelectorAll(`[hidden],svg,.about,.vh,${leave}`).forEach((n) => n.remove()); const it = w.document.createTreeWalker(c, 4), out = []; while (it.nextNode()) out.push(it.currentNode.nodeValue.trim()); return out.filter(Boolean).join(' '); };   // word by word: two boxes side by side are two words
  return { w, $, G: w.CDE_GAME, pass, plays, unknown, errors, shown };
}
const has = (text, word) => new RegExp(`(^|[^\\p{L}])${word.replace(/[^\p{L} ]/gu, '')}([^\\p{L}]|$)`, 'iu').test(text);

export async function checkPage(game) {
  const out = new Set(), safe = async (name, f) => { try { await f(); } catch (e) { out.add(`page | ${name}: ${e.message}`); } };   // a page that throws is a fault, not the end of the check
  for (const lang of LANGS) await safe(lang, () => playThrough(game, lang, out));
  if (!out.has(DEAD)) { await safe('a clip that fails', () => failedClip(game, out)); await safe('a clip that hangs', () => stuckClip(game, out)); }
  return [...out];
}
const DEAD = 'page | it does not start: no window.CDE_GAME';
async function playThrough(game, lang, out) {
  const p = await openPage(game, lang), { G, $ } = p, seen = new Set(); let cards = 0;
  if (!G) { out.add(DEAD); for (const e of p.errors) out.add(`page | ${lang}: ${e}`); return; }
  const task = () => G.task.split(/[^\p{L}' ]+/u).map((s) => s.trim()).filter((s) => s.length > 2);
  for (let i = 0, was = ''; i < 5000 && !$('.cde-end'); i++) {
    if (!$('#card').hidden) {
      cards++; const b = $('#card .primary');
      if (/undefined|null|\{n\}/.test(p.shown('script'))) out.add(`page | ${lang}: a text is missing on the card after level ${cards}`);
      if (!b) { out.add(`page | ${lang}: the card after level ${cards} has no way on`); break; }
      b.click(); await p.pass(50); was = ''; continue;
    }
    if (G.roundKey !== was) {
      was = G.roundKey; seen.add(was); const text = p.shown('#tray');
      const C = p.w.CDE_RULES, [l, r] = was.split(':').map(Number);
      if (C.look(C.deal(l, r, Math.random)).by === 'ear') for (const word of task()) if (has(text, word)) out.add(`page | ${lang}, round ${was}: "${word}" can be read before it was heard`);
      const latin = lang === 'he' && p.shown('#tray,[lang="en"],bdi,#homePill').match(/[A-Za-z]{3,}/g);
      if (latin) out.add(`page | he: English left on the screen: ${latin.join(' ')}`);
    }
    G.dbg.solveForTest(); await p.pass(400);
  }
  if (!$('.cde-end')) out.add(`page | ${lang}: right answers do not lead to the end (stopped in round ${G.roundKey})`);
  else if (cards !== G.levels.length - 1) out.add(`page | ${lang}: ${cards} cards for ${G.levels.length} levels`);
  else if (seen.size !== G.levels.reduce((n, l) => n + l.rounds, 0)) out.add(`page | ${lang}: ${seen.size} rounds were played, the levels have ${G.levels.map((l) => l.rounds).join(' + ')}`);
  for (const k of p.unknown) out.add(`text keys | the page asks for "${k}", which is nowhere`);
  for (const e of p.errors) out.add(`page | ${lang}: ${e}`);
  p.w.close();
}
// the first clip of the first task fails: the words come, and the next round is tried aloud again
async function failedClip(game, out) {
  const p = await openPage(game, 'en', { broken: (n) => n === 1 }), { G, $ } = p, first = G.task;
  $('#hear').click(); await p.pass(300);
  if (!p.plays.length) out.add('failed clip | the loudspeaker plays nothing');
  else if (!p.shown('#tray').includes(first)) out.add('failed clip | the clip failed and the words did not come');
  const at = G.roundKey;
  for (let i = 0; i < 200 && G.roundKey === at; i++) { G.dbg.solveForTest(); await p.pass(200); }
  await p.pass(3000);
  const n = p.plays.length, read = G.shown; $('#hear').click(); await p.pass(300);
  if (G.roundKey === at) out.add('failed clip | the game stops after a clip that failed');
  else if (p.plays.length === n) out.add('failed clip | after one clip that failed the game stays silent');
  else if (read) out.add('failed clip | after one clip that failed the next round is written, not said');
  p.w.close();
}

// a device whose sound output hangs: every clip is loaded and "plays", but stands still. Later it wakes up.
export async function stuckClip(game, out) {
  const round = async (p) => { const at = p.G.roundKey; let ms = 0; while (p.G.roundKey === at && ms < 60000) { p.G.dbg.solveForTest(); await p.pass(100); ms += 100; } return ms; };
  const quiet = await openPage(game, 'en'); quiet.$('#snd').click(); await quiet.pass(300); const off = await round(quiet); quiet.w.close();
  let hang = true; const p = await openPage(game, 'en', { hangs: () => hang }), { G, $ } = p, first = G.task;
  $('#hear').click(); await p.pass(2000);
  if (!p.shown('#tray').includes(first)) out.add('stuck clip | two seconds after a clip that hangs the words are not there');
  const ms = await round(p), n = p.plays.length;
  if (ms > off + 500) out.add(`stuck clip | a round takes ${(ms / 1000).toFixed(1)} seconds of waiting for clips nobody hears, ${(off / 1000).toFixed(1)} with the sound off`);
  await p.pass(1000); hang = false; await round(p); await p.pass(1000); if (!$('#card').hidden) return p.w.close();   // a level of two rounds: nothing more to see
  if (n === p.plays.length) out.add('stuck clip | after a clip that hung the game stays silent');
  await round(p); await p.pass(1000);
  if (G.shown) out.add('stuck clip | the sound is back, but the next round is written, not said');
  p.w.close();
}

/** What is still the starter's: its REPLACE marks, its name, and no title of its own for the tab in Hebrew and Spanish */
export const leftovers = (game) => [
  ...Object.entries(game.files).flatMap(([f, s]) => { const n = (s.match(/REPLACE|Starter Game|starter-game/g) || []).length; return n ? [`starter | ${f}: ${n} places are still the starter's (search REPLACE)`] : []; }),
  ...((game.files['l10n.js'].match(/\btitle:/g) || []).length < 3 ? ['starter | l10n.js: no title for the tab in every language'] : [])];

export async function check(game) {
  const { faults, notes } = checkRules(game);
  return { faults: [...faults, ...checkTexts(game), ...await checkPage(game)], notes, left: leftovers(game) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [id, ...opt] = process.argv.slice(2), draft = opt.includes('--draft'), starter = id === 'starter';
  const dir = join(ROOT, starter ? 'templates/next-game' : `public/games/${id}`);
  if (!id || !existsSync(join(dir, 'core.js'))) { console.error('node tools/next-game/check.mjs <id> [--draft]   (id "starter" = the starter itself)'); process.exit(2); }
  const game = readGame(dir, starter ? 'starter-game' : id), r = await check(game);
  const key = (game.files['game.js'].match(/KEY = '([\w-]+)'/) || [])[1] || '', open = starter ? [] : missing(ROOT, id, key);
  const red = [...r.faults, ...(starter || draft ? [] : [...r.left, ...open.filter((x) => !x.optional).map((x) => `not registered | ${x.file}: ${x.what}`)])];
  console.log(r.notes.map((x) => `  ${x}`).join('\n'));
  if (draft) console.log(`Still to do:\n${[...r.left.map((x) => `  ${x}`), ...open.map(line)].join('\n')}`);
  console.log(red.length ? `\n${red.length} faults:\n${red.map((x) => `  ${x}`).join('\n')}` : '\nNo faults found. Now play it yourself, with the sound on and with it off.');
  process.exitCode = red.length ? 1 : 0;
}

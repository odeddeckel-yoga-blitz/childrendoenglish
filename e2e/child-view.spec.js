// Every game on the hub, seen as a child sees it: on two phones, in three languages, by touch. What is asked of each screen is in
// e2e/lib/child-view.mjs. Why (12-27): the card after a level gave "next level" and "a different game" the same weight while
// every test was green, because each of them checked its own game's parts and none asked what stands out.
// Three lists keep it honest: KNOWN faults of the live games (a new one fails, and so does one that is gone), UNREACHED states
// (a state nobody looked at never counts as fine), and the planted faults at the end, one per rule.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import process from 'node:process';
import { GAME_HUB, START_KEYS, firstLevel } from '../src/data/gameHub.js';
import { SIZES, GAMES, Child, install, onShell } from './lib/child-view.mjs';

test.use({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
// the sizes and the touch are set here, so every test runs in one of the two projects: every second one in the other, which
// spreads them over the machines on GitHub
const once = (n) => test.skip(test.info().project.name !== ['chromium', 'mobile'][n % 2], 'runs once, in the other project');

const STATES = ['start', 'play', 'wrong', 'level', 'play2', 'level2', 'end'];
// a fault that has to wait, with its reason: { game, lang: ['es'], faults: ['360 end | ...'], why } ("360 end" = on the 360 px phone, at
// the end of the game). Empty since the first four were repaired.
const KNOWN = [];
// screens the walk never sees, by game. Not a screen of its own, so not listed: the answers of Letter Drop and Word Zapper move
// (they are touched, but not measured), and what is drawn on the canvas of Word Zapper and Category Conveyor cannot be read.
const UNREACHED = ['word-zapper', 'category-conveyor', 'spelling-forge'].map((game) => ({ game, states: ['level', 'play2', 'level2'], why: 'the levels run on: there is no card between them' }));

// what the list does not know, and what it still says but is no longer so: both fail
const verdict = (found, listed) => [...found.filter((x) => !listed.includes(x)).map((x) => `NEW FAULT: ${x}`), ...listed.filter((x) => !found.includes(x)).map((x) => `GONE, take it off the list: ${x}`)];

const SHOTS = process.env.CHILD_VIEW_SHOTS;   // a folder: keep a picture of every state

async function walk(page, id, lang, grade = '') {
  const g = GAMES[id] || onShell, c = new Child(page, id), found = new Set(), seen = new Set(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await install(page);
  if (grade) await page.addInitScript((k) => localStorage.setItem('cde_grade', k), grade);   // chosen on the home page
  await page.goto(`/games/${id}/index.html?lang=${lang}`);
  await page.waitForFunction((s) => window.CDE_WAY && window.__cv.shown(document.querySelector(s)), g.start);
  await page.evaluate(() => document.fonts.ready);
  if (g.ready) await page.evaluate(`(${g.ready})()`);
  // look at a screen that stands still, on both phones
  const look = async (state, rule, arg, sizes = [...SIZES].reverse()) => {
    for (const [width, height] of sizes) {
      if (sizes.length > 1) { await page.setViewportSize({ width, height }); await page.waitForTimeout(130); }   // 130: the next game's button takes no tap in its first moment (next-game.js)
      const r = await page.evaluate(([f, a]) => [...window.__cv[f](...a), ...window.__cv.cut()], [rule, arg || []]);
      for (const x of r) found.add(`${width} ${state} | ${x}`);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${id}-${lang}-${width}-${state}.png` });
    }
    seen.add(state);
  };
  const parts = { ask: g.ask, opts: g.opts, say: g.say, canvas: !!g.canvas, drawn: !!g.drawn };
  // every later round, on the small phone: other words, other lengths
  const each = g.start !== '#startBtn' || g.runs ? null : async () => {
    const r = await page.evaluate((a) => window.__cv.card() ? [] : [...window.__cv.answers(a), ...window.__cv.cut()], parts);
    for (const x of r) { if (SHOTS && !found.has(`360 rounds | ${x}`)) await page.screenshot({ path: `${SHOTS}/${id}-${lang}-360-rounds.png` }); found.add(`360 rounds | ${x}`); }
  };
  const cardUp = () => page.evaluate(() => !!window.__cv.card());
  const more = () => page.evaluate((s) => { const b = document.querySelector(s); return !!b && window.__cv.shown(b); }, g.before || '#none');

  await look('start', 'start', [g.start]);
  if (g.start === '#startBtn') await c.press('#startBtn');
  await page.waitForTimeout(150);
  await look('play', 'play', [parts]);
  if (await more()) { await c.press(g.before); await page.waitForTimeout(60); await look('play', 'play', [parts]); }   // a first look at the two sounds, then the round
  if (await c.round()) {
    await page.waitForTimeout(60);
    const before = await page.evaluate(([s, d]) => d ? window.__cv.red() : window.__cv.said(s), [g.say, !!g.drawn]);
    if (await c.answer(g.wrong)) {
      // the game gets a moment to answer (Word Memory turns the second card only when the first word has been said)
      await page.waitForFunction(([s, d, b]) => d ? window.__cv.red() > b + 150 : window.__cv.said(s) !== b, [g.say, !!g.drawn, before], { timeout: 1000, polling: 30 }).catch(() => {});
      await page.waitForTimeout(30);
      await look('wrong', 'wrong', [parts, before], g.drawn ? SIZES.slice(0, 1) : undefined);   // a drawn flash is gone before a second size
      const next = await page.evaluate(() => { const b = document.querySelector('#app .next, #nextBtn'); return !!b && window.__cv.shown(b); }), was = await c.key();
      if (next) await c.press('#app .next, #nextBtn');
      if (next ? !await page.waitForFunction(`(${g.key})() !== ${JSON.stringify(was)}`, null, { timeout: 9000 }).then(() => true, () => false) : !await c.round()) found.add('360 wrong | wrong answer: the game does not go on');
    }
  } else found.add('360 play | play: a right answer by touch does nothing');
  // a grade's start: the first screens are what is new there. The cards after them are walked from level 1 above; here a game may
  // begin on its last level, where the first card is already the end
  if (grade) { for (const e of errors) found.add(`page error | ${e}`); return { found: [...found].sort(), missed: ['start', 'play'].filter((x) => !seen.has(x)) }; }
  if (g.runs) {
    if (g.last) { await page.evaluate(`(${g.last})()`); await c.playOn(); }
    // a good run ends on the next game; the one after it is lost at once, and there "again" leads
    for (let run = 0; run < (g.lose ? 2 : 1); run++) {
      if (run) await c.press('#againBtn');
      for (let n = 0; g.lose && n < 60 && !await cardUp(); n++) { await page.evaluate(`(${g.lose})()`); await page.waitForTimeout(60); }
      if (await cardUp()) await look('end', 'end');
    }
  } else {
    if (await c.playOn(each)) {
      await look('level', 'level');
      if (g.trim) await page.evaluate(`(${g.trim})()`);
      await c.press(); await page.waitForTimeout(100);
      if (await cardUp()) found.add('360 level | level end: the button to go on does nothing');
      else {
        await look('play2', 'play', [parts]);
        if (await c.playOn(each)) {
          await look('level2', 'level');   // from here on another game is offered, small and below
          if (g.last) await page.evaluate(`(${g.last})()`);
          for (let n = 0; n < 4 && !await page.evaluate(() => !!document.querySelector('.cde-end')); n++) { if (await cardUp()) await c.press(); await page.waitForTimeout(100); await c.playOn(each); }
          if (await page.evaluate(() => !!document.querySelector('.cde-end'))) await look('end', 'end');
        }
      }
    }
  }
  for (const b of c.blocked) found.add(`360 play | ${b}`);
  for (const e of errors) found.add(`page error | ${e}`);
  return { found: [...found].sort(), missed: STATES.filter((s) => !seen.has(s)) };
}

test('the lists: a new fault fails, and so does a listed one that is gone', () => {
  once(0);
  expect(verdict(['a', 'b'], ['b', 'c'])).toEqual(['NEW FAULT: a', 'GONE, take it off the list: c']);
  expect(verdict(['b'], ['b'])).toEqual([]);
  expect([...KNOWN, ...UNREACHED].filter((k) => !GAMES[k.game] || !k.why || !(k.faults || k.states).length)).toEqual([]);
});
test('every game on the hub list has a driver', () => { once(0); expect(Object.keys(GAMES).sort()).toEqual(Object.keys(GAME_HUB).sort()); });

Object.keys(GAMES).flatMap((id) => ['en', 'he', 'es'].map((lang) => [id, lang])).forEach(([id, lang], n) => {
  test(`child view: ${id}, ${lang}`, async ({ page }) => {
    once(n);
    test.setTimeout(120000);
    const t0 = Date.now(), r = await walk(page, id, lang);
    if (SHOTS) fs.appendFileSync(`${SHOTS}/faults.jsonl`, JSON.stringify({ id, lang, ms: Date.now() - t0, ...r }) + '\n');
    const mine = (l) => l.filter((k) => k.game === id && (!k.lang || k.lang.includes(lang)));
    expect([...verdict(r.found, mine(KNOWN).flatMap((k) => k.faults)), ...verdict(r.missed.map((s) => `nobody saw the screen "${s}"`), mine(UNREACHED).flatMap((k) => k.states).map((s) => `nobody saw the screen "${s}"`))]).toEqual([]);
  });
});

// A child who chose a grade on the home page starts some games above level 1 (src/data/gameHub.js `from`, public/games/grade-start.js).
// The first screens must hold there too: the row of levels under Start, the longer sentences of an upper level, a wrong answer there.
// Each game that starts higher for some grade is walked that far once, for the oldest grade it has a level for; the language takes turns.
const HIGHER = Object.keys(GAMES).map((id) => [id, START_KEYS.filter((k) => firstLevel(id, k) > 1).at(-1)]).filter(([, k]) => k);
test('the games that start higher for a grade are on the list', () => { once(0); expect(HIGHER.length).toBeGreaterThanOrEqual(12); expect(HIGHER.map(([id]) => id)).toEqual(expect.arrayContaining(['robot-chef', 'three-blue-cats', 'treasure-map', 'spelling-forge', 'word-zapper'])); });
HIGHER.forEach(([id, grade], n) => {
  const lang = ['he', 'en', 'es'][n % 3];
  test(`child view, ${grade} chosen: ${id} opens at level ${firstLevel(id, grade)}, ${lang}`, async ({ page }) => {
    once(n);
    test.setTimeout(120000);
    const r = await walk(page, id, lang, grade);
    // it did open there: the place the game kept, or the level this run began at (no level has ended yet)
    const at = await page.evaluate((game) => { const own = { 'three-blue-cats': 'cde_tbc', 'robot-chef': 'cde_rc', 'treasure-map': 'cde_tm', 'who-is-it': 'cde_wi' }[game]; return own ? JSON.parse(localStorage.getItem(own) || '{}').lvl + 1 : window.CDE_GO.from() + 1; }, id);
    expect(at, 'the level it started at').toBe(firstLevel(id, grade));
    const mine = (l) => l.filter((k) => k.game === id && (!k.lang || k.lang.includes(lang)));
    expect([...verdict(r.found, mine(KNOWN).flatMap((k) => k.faults)), ...r.missed.map((s) => `nobody saw the screen "${s}"`)]).toEqual([]);
  });
});

// the starter for new games (templates/next-game): not published, so its files are handed to the page here. What it gets wrong,
// every game made from it would get wrong.
['en', 'he', 'es'].forEach((lang, n) => {
  test(`child view: the starter for new games, ${lang}`, async ({ page }) => {
    once(n);
    test.setTimeout(120000);
    const at = (f) => [`templates/shared/${f}`, `public/games/${f}`].find((p) => fs.existsSync(p));
    await page.route(/\/games\/(starter-game\/|game-shell\.)/, (r) => { const f = new URL(r.request().url()).pathname.replace('/games/', ''); return r.fulfill({ path: f.startsWith('starter-game/') ? f.replace('starter-game', 'templates/next-game') : at(f) }); });
    const r = await walk(page, 'starter-game', lang);
    expect([r.found, r.missed]).toEqual([[], []]);
  });
});

// ---- each rule must see the fault it is there for: planted on a live page, seen, and gone again when the plant is taken out ----
const plant = (page, [rule, arg], { css = '', lid = '', run = null }) => page.evaluate(([f, a, style, over, js]) => {
  const s = document.createElement('style'); s.textContent = style; document.head.appendChild(s);
  const d = document.createElement('div');
  if (over) { const r = document.querySelector(over).getBoundingClientRect(); d.id = 'lid'; d.style.cssText = `position:fixed;z-index:9999;background:#fff;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; document.body.appendChild(d); }
  const undo = js ? new Function(`return (${js})()`)() : null;
  const out = window.__cv[f](...a);
  s.remove(); d.remove(); if (undo) undo();
  return out;
}, [rule, arg || [], css, lid, run && String(run)]);

test('planted faults: the start screen, a round and a wrong answer', async ({ page }) => {
  once(0);
  await install(page);
  await page.goto('/games/beginning-sounds/index.html');
  await page.waitForFunction(() => window.BS && document.querySelector('#startBtn'));
  const g = GAMES['beginning-sounds'], c = new Child(page, 'beginning-sounds'), parts = { ask: g.ask, opts: g.opts, say: g.say };
  let rule = ['start', ['#startBtn']];
  expect(await plant(page, rule, {})).toEqual([]);
  expect(await plant(page, rule, { css: '#startBtn{margin-top:700px !important}' })).toEqual(['start: #startBtn is below the screen']);
  expect(await plant(page, rule, { lid: '#startBtn' })).toEqual(['start: #startBtn is under #lid']);
  expect(await plant(page, rule, { run: () => { const b = document.createElement('button'); b.id = 'rival'; b.textContent = 'Play'; b.className = 'primary'; b.style.cssText = 'width:300px;height:64px;background:#18203a'; document.querySelector('#startBtn').before(b); return () => b.remove(); } })).toEqual(['start: #rival is as strong as #startBtn']);
  await page.tap('#startBtn');
  await page.waitForSelector('#app .opt');
  rule = ['play', [parts]];
  expect(await plant(page, rule, {})).toEqual([]);
  expect(await plant(page, rule, { css: '#app .hud-label,#app .tip{display:none}' })).toEqual(['play: nothing says what to do']);
  expect(await plant(page, rule, { css: '#app .tip{display:none}', lid: '#app .hud-label' })).toEqual(['play: the instruction div.hud-label is under #lid']);
  expect(await plant(page, rule, { lid: '#app .opt' })).toEqual(['play: an answer (button.opt) is under #lid']);
  expect(await plant(page, rule, { css: '#app .grid{margin-top:600px}' })).toEqual(['play: an answer (button.opt) is below the screen']);
  const word = () => { const b = document.querySelector('#app .opt'), w = document.createElement('span'), q = document.createElement('i'); b.style.position = 'relative'; w.textContent = 'quiet'; w.style.cssText = 'position:absolute;left:4px;top:4px'; b.append(w); const at = w.getBoundingClientRect(); q.id = 'speaker'; q.style.cssText = `position:fixed;background:#18203a;left:${at.right - 8}px;top:${at.top}px;width:20px;height:20px`; b.after(q); return () => { w.remove(); q.remove(); }; };
  expect(await plant(page, rule, { run: word })).toEqual(['play: the word on an answer is under #speaker']);
  expect(await plant(page, ['cut'], {})).toEqual([]);
  expect(await plant(page, ['cut'], { css: '#app .hud-level{width:40px;overflow:hidden;white-space:nowrap;margin:auto}' })).toEqual(['cut text: cut at the side in div.hud-level']);
  expect(await plant(page, ['cut'], { css: '#app .hud-level{white-space:nowrap;letter-spacing:40px}' })).toEqual(['cut text: runs off the side of the screen in div.hud-level']);
  const before = await page.evaluate((s) => window.__cv.said(s), g.say);
  await c.answer(g.wrong);
  await page.waitForSelector('#nextBtn');
  rule = ['wrong', [parts, before]];
  expect(await plant(page, rule, {})).toEqual([]);
  expect(await plant(page, rule, { css: '#app .feedback{display:none}' })).toEqual(['wrong answer: no visible reaction']);
  expect(await plant(page, rule, { lid: '#app .feedback' })).toEqual(['wrong answer: the reaction (p.feedback) is under #lid']);
  expect(await plant(page, rule, { css: '#nextBtn{margin-top:600px}' })).toEqual(['wrong answer: the button to go on is below the screen']);
});

test('planted faults: the card after a level (as it was before 12-27) and the card at the end', async ({ page }) => {
  once(1); test.setTimeout(60000);
  await install(page);
  await page.goto('/games/three-blue-cats/index.html');
  await page.waitForFunction(() => window.TBC && document.querySelector('#tray .t'));
  const c = new Child(page, 'three-blue-cats');
  await page.evaluate(() => { window.TBC.S.wish = 5; window.TBC.go(0); });
  expect(await c.playOn()).toBe(true);
  expect(await plant(page, ['level'], {})).toEqual([]);
  // the old card: a small "next level" and under it the large picture card of another game
  const old = () => { const b = document.querySelector('#nextLevelBtn'), n = window.CDE_WAY.gameCard(window.CDE_WAY.next('three-blue-cats'), 'next'); n.go.classList.remove('go'); b.classList.remove('nxt'); document.querySelector('#freeBtn').after(n.box); return () => { n.box.remove(); b.classList.add('nxt'); }; };
  expect(await plant(page, ['level'], { run: old })).toEqual(['level end: the way out (div.cde-nx) is nearly as large as going on']);
  expect(await plant(page, ['level'], { run: () => { const h = document.querySelector('#cardTitle'), a = document.createElement('a'); a.href = '/games/'; a.textContent = 'All games'; h.after(a); return () => a.remove(); } })).toEqual(['level end: the way out (a) stands above or beside going on']);
  expect(await plant(page, ['level'], { css: '#card .stars{margin-top:-40px}' })).toEqual(['card: the heading is under svg']);
  expect(await plant(page, ['level'], { css: '#freeBtn{width:100%;min-height:90px !important;background:#18203a !important}' })).toEqual(['level end: #freeBtn is as strong as going on']);
  await page.evaluate(`(${GAMES['three-blue-cats'].last})()`);
  expect(await c.playOn()).toBe(true);
  await page.waitForSelector('.cde-end'); await page.waitForTimeout(200);   // its button takes no tap in the first moment
  expect(await plant(page, ['end'], {})).toEqual([]);
  expect(await plant(page, ['end'], { css: '#againBtn{background:#18203a !important}' })).toEqual(['game end: 2 strong buttons (a.cde-btn, #againBtn)']);
  expect(await plant(page, ['end'], { lid: '[data-kdm-primary]' })).toEqual(['game end: the next step is under #lid']);
  // a poor run turns the shared card round: "again" leads and the next game stands under it (end-card.js, the same for every game)
  await page.evaluate(() => window.CDE_END({ game: 'three-blue-cats', again: document.querySelector('#againBtn'), good: false }));
  expect(await page.evaluate(() => window.__cv.leads(window.__cv.card()).id)).toBe('againBtn'); await page.waitForTimeout(200);
  expect(await plant(page, ['end'], {})).toEqual([]);
});

// Letter Trail (/games/letter-trail/) in a real browser, with real strokes: watch, trace, the start dot, the lines, from memory,
// the word at the end of a level and its card, on small phones in English and Hebrew; a second finger; the page that does not
// move under a writing finger; the keyboard; the sheets on paper. The letters, the reader and the page's rules are unit tests
// (src/__tests__/letterTrail*.test.js); the walk of every game as a child sees it is e2e/child-view.spec.js.
// LT_SHOTS=<folder> keeps a picture of every state.
import { test, expect } from '@playwright/test';
import process from 'node:process';
import { loadGame, write, random } from '../src/__tests__/helpers/letterTrailHand.js';
import { fitProblems, leak } from './lib/game-checks.mjs';

const { C } = loadGame();
const URL = '/games/letter-trail/index.html', SHOTS = process.env.LT_SHOTS, OY = 40;
test.use({ viewport: { width: 360, height: 640 }, hasTouch: true, deviceScaleFactor: 1 });
// the sizes are set here, so one project is enough
test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'runs once, in the phone project');
  await page.emulateMedia({ reducedMotion: 'reduce' });   // the pulsing button and the beating start dot never stand still for Playwright
});

async function open(page, lang = 'en', save = null) {
  // (with reduced motion the snail shows a whole stroke at a time instead of walking it)
  const seen = { errs: [] };
  page.on('pageerror', (e) => seen.errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) seen.errs.push(m.text()); });
  await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  await page.addInitScript((s) => {
    window.__plays = []; if (s) localStorage.setItem('cde_letter_trail', s);
    HTMLMediaElement.prototype.play = function () { window.__plays.push(this.src.replace(/^.*\//, '')); clearTimeout(this.__t); this.__t = setTimeout(() => this.onended && this.onended(), 60); return Promise.resolve(); };
    HTMLMediaElement.prototype.pause = function () { clearTimeout(this.__t); };
    if (window.speechSynthesis) window.speechSynthesis.speak = () => window.__plays.push('DEVICE VOICE');
  }, save);
  await page.goto(`${URL}?lang=${lang}`);
  await page.waitForFunction(() => window.LT && window.CDE_WAY && window.LT.step);
  await page.evaluate(() => document.fonts.ready);
  return seen;
}
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` }); };
const calm = (page) => page.waitForFunction(() => !window.LT.waits && !window.CDE_GAME.busy, null, { timeout: 15000 });
/** pad units → the screen */
const at = async (page) => { const r = await page.locator('#pad').boundingBox(); return ([x, y]) => [r.x + x * r.width / 360, r.y + y * r.height / 370]; };
/** real strokes with the mouse (the page reads pointer events: a finger, a pen and a mouse are the same to it) */
async function draw(page, strokes, upTo = 1) {
  const px = await at(page);
  for (const s of strokes) {
    const pts = s.slice(0, Math.max(2, Math.ceil(s.length * upTo))).map(px);
    await page.mouse.move(...pts[0]); await page.mouse.down();
    for (const q of pts.slice(1)) await page.mouse.move(...q);
    await page.mouse.up();
  }
}
const model = (ch) => C.letter(ch).s.map((s) => (s.dot ? [s.p[0], s.p[0]] : s.p.filter((_, i) => i % 2 === 0 || i === s.p.length - 1)).map(([x, y]) => [x + C.ox(ch), y + OY]));
const hand = (ch, how = {}, seed = 1) => write(C, ch, { at: [C.ox(ch), OY], shaky: 2, ...how }, random(seed));
const go = (page, lvl, round) => page.evaluate(([l, r]) => { const g = window.CDE_GAME; g.S.lvl = l; g.S.round = r; g.go(l); }, [lvl, round]);
const step = (page) => page.evaluate(() => `${window.LT.step.kind} ${window.LT.step.ch}`);
/** the line that says what to do: in sight, in the bar, with the text of this step in the page's language */
const told = async (page, key) => { await expect(page.locator('#todo')).toBeVisible(); await expect(page.locator('#todo')).toHaveText(await page.evaluate((k) => window.CDE_T(k), key)); };
/** boxes that lie on each other or leave the screen: [] when all is well */
const clash = (page, sels) => page.evaluate((list) => {
  const out = [], box = list.map((s) => [s, document.querySelector(s)]).filter(([, e]) => e && e.getClientRects().length).map(([s, e]) => [s, e.getBoundingClientRect()]);
  for (const [s, r] of box) if (r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5 || r.width < 2 || r.height < 2) out.push(`${s} leaves the screen: ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`);
  for (let i = 0; i < box.length; i++) for (let j = i + 1; j < box.length; j++) { const [a, x] = box[i], [b, y] = box[j]; if (Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 1) out.push(`${a} lies on ${b}`); }
  return out;
}, sels);
const PARTS = ['#world .top', '#pic', '#road', '#bar', '#pad'];

for (const lang of ['en', 'he']) {
  test(`a first visit, ${lang}, 360 px: watch, trace, the start dot, the lines, from memory, then the word and the card`, async ({ page }) => {
    test.setTimeout(120000);
    const seen = await open(page, lang);
    await shot(page, `${lang}-360-1-start`);
    expect(await fitProblems(page, ['#homePill', '#lvl', '#snd', '#hear', '#mode'])).toEqual([]);
    await expect(page.locator('#hear')).toContainText({ en: 'Tap and listen', he: 'לחצו והקשיבו' }[lang]);
    // nothing is mirrored: the path, the picture with its word and the pad run from left to right in Hebrew too
    expect(await page.evaluate(() => ['#world', '#tray', '#gap'].map((s) => getComputedStyle(document.querySelector(s)).direction))).toEqual(['ltr', 'ltr', 'ltr']);
    await page.click('#hear');
    await page.waitForFunction(() => window.LT.waits);   // the snail shows the letter
    await calm(page);
    expect(await page.evaluate(() => window.__plays)).toEqual(['cat.mp3']);
    expect(await step(page)).toBe('trace c');
    await draw(page, model('c'), 0.55);
    await shot(page, `${lang}-360-2-trace`);
    expect(await page.evaluate(() => window.LT.tr.k)).toBeGreaterThan(15);
    const px = await at(page), k = await page.evaluate(() => window.LT.tr.k);
    await draw(page, [[[20, 60], [340, 60], [340, 330]]]);   // off the path, round the edge of the pad: nothing moves, nothing is lost
    expect(await page.evaluate(() => window.LT.tr.k)).toBe(k);
    await draw(page, [model('c')[0].slice(Math.floor(model('c')[0].length * 0.5))]);
    await calm(page); expect(await step(page)).toBe('dot c');
    await told(page, 'dot'); await page.click('#show'); await told(page, 'dot'); await expect(page.locator('#task')).toHaveText('cat');   // the word beside it, the instruction stays
    await expect(page.locator('#guide .start')).toHaveCount(1);
    const dot = await page.locator('#guide .start').boundingBox(), start = px(model('c')[0][0]);
    expect(Math.hypot(dot.x + dot.width / 2 - start[0], dot.y + dot.height / 2 - start[1])).toBeLessThan(6);   // the dot is where the letter starts
    await shot(page, `${lang}-360-3-start-dot`);
    await draw(page, hand('c', { scale: 0.9 }));
    await page.waitForFunction(() => window.CDE_GAME.roundKey === '0:1', null, { timeout: 15000 }); await calm(page);
    expect(await step(page)).toBe('copy c'); await told(page, 'copy');
    await draw(page, hand('c', { slant: 0.15 })); await page.waitForFunction(() => window.LT.step.kind === 'mem'); await calm(page);
    await shot(page, `${lang}-360-4-memory`); await told(page, 'mem');
    await expect(page.locator('#gap .slot.here')).toHaveCount(1); await expect(page.locator('#model path')).toHaveCount(0); await expect(page.locator('#guide *')).toHaveCount(0);
    // backwards first: the game says so in the child's language, shows the model over the letter, and the lines are empty again
    await draw(page, hand('c', { back: 'all' })); await page.click('#check');
    await expect(page.locator('#todo.msg')).toHaveText({ en: 'The other way round. Watch the snail.', he: 'לכיוון השני. הסתכלו על החילזון.' }[lang]);
    expect((await page.locator('#clue').boundingBox()).width).toBeLessThanOrEqual(1);   // no bubble over the picture
    await expect(page.locator('#over path')).toHaveCount(1);
    await shot(page, `${lang}-360-5-memory-model-over`);
    await calm(page); await expect(page.locator('#ink path')).toHaveCount(0); expect(await page.evaluate(() => window.CDE_GAME.roundKey)).toBe('0:1');
    await expect(page.locator('#todo.msg')).toHaveCount(0, { timeout: 8000 }); await told(page, 'mem'); await expect(page.locator('#task')).toHaveText('_at');
    await draw(page, hand('c', { scale: 1.15, clumsy: 6 }, 3));
    await page.waitForFunction(() => window.CDE_GAME.roundKey === '0:2', null, { timeout: 15000 });
    // the word at the end of the level
    await go(page, 0, 8); await calm(page);
    await told(page, 'word');
    let inked = null;
    for (const ch of 'dad') { await draw(page, hand(ch, {}, ch.charCodeAt(0))); if (ch === 'a') await shot(page, `${lang}-360-6-word`); await page.waitForFunction((c) => window.LT.waits || window.LT.step.ch !== c || window.CDE_GAME.busy, ch); await page.waitForFunction(() => !window.LT.waits || !document.getElementById('card').hidden, null, { timeout: 15000 });
      if (ch === 'a') inked = await page.evaluate(() => { const b = (e) => { const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, height: r.height }; }; return { frames: [...document.querySelectorAll('#gap .slot.own svg')].map(b), lines: [...document.querySelectorAll('#gap .slot.own svg')].map((s) => s.querySelector('.base').getBoundingClientRect().width <= s.getBoundingClientRect().width + 1), ink: [...document.querySelectorAll('#gap .slot.own svg')].map((s) => b(s.querySelector('path:not(.base)'))) }; }); }
    // the child's own d and a stood in one frame, on one baseline: the ink of a begins lower than the ink of d and ends at the same height
    expect(inked.frames[0].top).toBeCloseTo(inked.frames[1].top, 0); expect(inked.frames[0].height).toBeCloseTo(inked.frames[1].height, 0);
    expect(inked.ink[1].top - inked.ink[0].top).toBeGreaterThan(inked.frames[0].height * 0.25); expect(Math.abs(inked.ink[1].bottom - inked.ink[0].bottom)).toBeLessThan(inked.frames[0].height * 0.12);
    expect(inked.lines, 'the baseline of a small letter is as wide as its slot, not as the screen').toEqual([true, true]);
    await expect(page.locator('#card .card')).toBeVisible({ timeout: 15000 });
    expect(await page.evaluate(() => [...document.querySelectorAll('#gap .slot.own svg')].map((s) => s.querySelector('.base').getBoundingClientRect().width <= s.getBoundingClientRect().width + 1))).toEqual([true, true, true]);   // the finished word behind the card
    // thirteen stars: all of them on the card, on this phone and on the smallest one
    for (const [w, h] of [[360, 640], [320, 568]]) {
      await page.setViewportSize({ width: w, height: h });
      expect(await page.evaluate(() => { const c = document.querySelector('#card .card').getBoundingClientRect(); return [...document.querySelectorAll('#card .stars span')].filter((e) => { const r = e.getBoundingClientRect(); return r.left < c.left || r.right > c.right || r.left < 0 || r.right > innerWidth; }).length; }), `stars off the card at ${w}`).toBe(0);
      await expect(page.locator('#card .stars span')).toHaveCount(13);
    }
    await page.setViewportSize({ width: 360, height: 640 });
    await expect(page.locator('#nextLevelBtn')).toContainText('o g q');
    await page.waitForTimeout(400); await shot(page, `${lang}-360-7-level-end`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(await leak(page)).toEqual([]);
    expect(await page.evaluate(() => window.__plays.filter((p) => p === 'DEVICE VOICE'))).toEqual([]);
    expect(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('cde_letter_trail'))).sort())).toEqual(['day', 'done', 'known', 'lvl', 'round', 'shaky', 'snd']);
    expect(seen.errs).toEqual([]);
  });
}

test('320 px: the pad is as wide as the phone allows, everything is on the first screen, and the page does not move under a writing finger', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page); await page.click('#hear'); await page.waitForFunction(() => window.LT.waits); await calm(page);
  const pad = await page.locator('#pad').boundingBox(), bar = await page.locator('#bar').boundingBox();
  expect(pad.width).toBeGreaterThanOrEqual(265); expect(pad.y + pad.height).toBeLessThanOrEqual(568); expect(pad.y).toBeGreaterThanOrEqual(bar.y + bar.height - 1);
  // a tall letter is about 150 px high on the smallest phone, a small one 75
  expect(200 * pad.height / 370).toBeGreaterThan(145);
  expect(await fitProblems(page, ['#homePill', '#lvl', '#snd', '#hear', '#mode', '#help'])).toEqual([]);
  expect(await page.evaluate(() => getComputedStyle(document.getElementById('pad')).touchAction)).toBe('none');
  const client = await page.context().newCDPSession(page), px = await at(page), pts = model('c')[0].map(px);
  const touch = (type, list) => client.send('Input.dispatchTouchEvent', { type, touchPoints: list.map(([x, y], id) => ({ x, y, id, radiusX: 8, radiusY: 8 })) });
  // one finger traces half; a second finger comes down and both move: only the first one writes
  await touch('touchStart', [pts[0]]); for (const q of pts.slice(1, 15)) await touch('touchMove', [q]);
  const k = await page.evaluate(() => window.LT.tr.k); expect(k).toBeGreaterThan(15); expect(await step(page)).toBe('trace c');
  await touch('touchStart', [pts[14], px([300, 320])]); await touch('touchMove', [pts[14], px([300, 60])]); await touch('touchMove', [pts[14], px([40, 60])]);
  expect(await page.evaluate(() => window.LT.tr.k)).toBe(k);
  for (const q of pts.slice(15)) await touch('touchMove', [q, px([40, 60])]);
  await touch('touchEnd', []);
  await calm(page); expect(await step(page)).toBe('dot c');
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await shot(page, 'en-320-start-dot');
});

for (const lang of ['he', 'es']) test(`320 x 568, ${lang}: buttons, picture, path, task bar and pad never lie on each other, with every instruction and the longest thing the game says`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page, lang);
  expect(await clash(page, PARTS)).toEqual([]);   // the first screen
  await page.click('#hear'); await page.waitForFunction(() => window.LT.waits); await calm(page);
  expect(await clash(page, PARTS)).toEqual([]);
  const sizes = [];
  for (const [l, r] of [[0, 0], [0, 1], [0, 4], [0, 8], [8, 0], [5, 0], [7, 0]]) {   // trace, the lines, from memory, the word, a capital, umbrella, juice
    await go(page, l, r); await calm(page);
    for (const shown of [false, true]) {
      if (shown) await page.click('#show');
      expect(await clash(page, PARTS), `task ${l}:${r}${shown ? ', the word shown' : ''}`).toEqual([]);
      // the picture is whole and below the buttons, the word beside it is inside the garden
      expect(await page.evaluate(() => { const w = document.querySelector('#world').getBoundingClientRect(), t = document.querySelector('#world .top').getBoundingClientRect(), out = []; for (const s of ['#pic', '#gap']) { const r = document.querySelector(s).getBoundingClientRect(); if (r.top < t.bottom - 1 || r.bottom > w.bottom + 1 || r.left < w.left - 1 || r.right > w.right + 1) out.push(s); } const p = document.querySelector('#pic').getBoundingClientRect(); if (p.height < 56 || Math.abs(p.width - p.height) > 1) out.push(`picture ${Math.round(p.width)}x${Math.round(p.height)}`); return out; }), `task ${l}:${r}`).toEqual([]);
      sizes.push((await page.locator('#pad').boundingBox()).width);
    }
  }
  // the longest line the game can say, in the bar: still nothing on anything, and no bubble
  const longest = await page.evaluate(() => { const s = window.CDE_STRINGS[window.CDE_LANG], text = ['off', 'notDot', 'direction', 'order', 'other', 'dotGone', 'unclear', 'back'].map((k) => s[k].replace('{x}', 'W')).sort((a, b) => b.length - a.length)[0], c = document.getElementById('clue'); c.textContent = text; c.hidden = false; return text; });
  await expect(page.locator('#todo.msg')).toHaveText(longest);
  expect(await clash(page, PARTS)).toEqual([]); expect((await page.locator('#clue').boundingBox()).width).toBeLessThanOrEqual(1);
  sizes.push((await page.locator('#pad').boundingBox()).width);
  expect(Math.min(...sizes), 'the pad stays large').toBeGreaterThanOrEqual(250);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && scrollY === 0)).toBe(true);
  await shot(page, `${lang}-320-longest-message`);
});

test('Hebrew, tracing: the bar of t from the right is not taken; the game says "the other way" at once, the snail shows the stroke, and the stem stays', async ({ page }) => {
  await open(page, 'he'); await page.click('#hear'); await page.waitForFunction(() => window.LT.waits); await calm(page);
  await go(page, 2, 5); await page.waitForFunction(() => window.LT.waits).catch(() => {}); await calm(page);
  expect(await step(page)).toBe('trace t');
  const [stem, bar] = model('t');
  await draw(page, [stem]);
  expect(await page.evaluate(() => [window.LT.tr.s, window.LT.tr.k])).toEqual([1, 0]);
  const px = await at(page); await page.mouse.click(...px(bar.at(-1)));   // one touch on the far end of the bar
  expect(await page.evaluate(() => [window.LT.tr.s, window.LT.tr.k, window.LT.step.kind])).toEqual([1, 0, 'trace']);
  await draw(page, [bar.slice().reverse()]);
  await expect(page.locator('#todo.msg')).toHaveText('לכיוון השני. הסתכלו על החילזון.');
  expect(await page.locator('#snail path').count()).toBeGreaterThan(0);
  await shot(page, 'he-360-trace-other-way');
  await calm(page);
  expect(await page.evaluate(() => [window.LT.tr.s, window.LT.tr.k, window.LT.step.kind])).toEqual([1, 0, 'trace']);
  await expect(page.locator('#trail path')).toHaveCount(1);   // the stem that was traced (an upright line has no width, so "visible" cannot be asked)
  await draw(page, [bar]); await calm(page);
  expect(await step(page)).toBe('dot t');
  // the first line of t, then a long think: nothing is said, nothing is wiped
  await draw(page, [hand('t')[0]]); await page.waitForTimeout(4000);
  await expect(page.locator('#todo.msg')).toHaveCount(0); await expect(page.locator('#ink path')).toHaveCount(1);
  expect(await page.evaluate(() => window.LT.step.miss)).toBe(0);
  await draw(page, [hand('t')[1]]); await page.waitForFunction(() => window.CDE_GAME.roundKey === '2:6', null, { timeout: 15000 });
});

test('where a stroke goes back over itself (d, n, p, m) no two arrows lie on each other, at the start and on the way', async ({ page }) => {
  await open(page); await page.click('#hear'); await page.waitForFunction(() => window.LT.waits); await calm(page);
  for (const [l, r, ch] of [[0, 5, 'd'], [3, 2, 'n'], [4, 5, 'p'], [3, 5, 'm']]) {
    await go(page, l, r); await page.waitForFunction(() => window.LT.waits).catch(() => {}); await calm(page);
    expect(await step(page)).toBe(`trace ${ch}`);
    for (const part of [0, 0.4, 0.7]) {
      if (part) await draw(page, [model(ch)[0].slice(0, Math.floor(model(ch)[0].length * part))]);
      const near = await page.evaluate(() => { const a = [...document.querySelectorAll('#guide .arrow')].map((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); let min = 999; for (const x of a) for (const y of a) if (x !== y) min = Math.min(min, Math.hypot(x[0] - y[0], x[1] - y[1])); return [a.length, min]; });
      expect(near[1], `${ch} at ${part}: ${near[0]} arrows`).toBeGreaterThan(12);
    }
    await shot(page, `en-360-arrows-${ch}`);
  }
});

test('with the keyboard, and for a hand that cannot draw: dots in the order of the pencil; from memory none of them glows', async ({ page }) => {
  await open(page); await page.click('#hear'); await page.waitForFunction(() => window.LT.waits); await calm(page);
  await page.keyboard.press('Tab');
  await expect(page.locator('#dots button.glow')).toHaveCount(1);
  expect(await fitProblems(page, ['#dots button'])).toEqual([]);
  for (let i = 0; i < 4; i++) { await page.locator('#dots button.glow').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(80); }
  await calm(page); expect(await step(page)).toBe('dot c');
  await page.keyboard.press('ArrowDown'); expect(await page.evaluate(() => !!document.activeElement.closest('#dots'))).toBe(true);
  await go(page, 0, 4); await calm(page);
  await expect(page.locator('#dots button.glow')).toHaveCount(0); expect(await page.locator('#dots button').count()).toBeGreaterThanOrEqual(10);
  await shot(page, 'en-360-dots-memory');
  // a tap on a wrong dot says so and loses nothing
  const wrong = await page.evaluate(() => { const s = window.LT.step, right = window.CDE_RULES.seq(s)[s.at]; return [...document.querySelectorAll('#dots button')].find((b) => b.dataset.id !== right).dataset.id; });
  await page.click(`#dots [data-id="${wrong}"]`);
  await expect(page.locator('#todo.msg')).toHaveText('Not this dot.'); expect(await page.evaluate(() => window.CDE_GAME.roundKey)).toBe('0:4');
});

test('on paper: one page for a level with its letters, start dots, arrows and empty lines, and nothing of the game', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
  await page.click('#lvl'); await page.click('#sheetBtn');
  expect(await page.evaluate(() => window.__printed)).toBe(1);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#sheets .pg')).toHaveCount(1); await expect(page.locator('#sheets .pg')).toBeVisible(); await expect(page.locator('#app')).toBeHidden(); await expect(page.locator('#card')).toBeHidden();
  await expect(page.locator('#sheets h2')).toHaveText('Letter Trail: c a d');
  if (SHOTS) await page.pdf({ path: `${SHOTS}/sheet-level-1.pdf`, format: 'A4' }).catch(() => {});
  await shot(page, 'sheet-level-1');
});

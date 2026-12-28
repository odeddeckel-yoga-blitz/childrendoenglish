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
    await expect(page.locator('#guide .start')).toHaveCount(1);
    const dot = await page.locator('#guide .start').boundingBox(), start = px(model('c')[0][0]);
    expect(Math.hypot(dot.x + dot.width / 2 - start[0], dot.y + dot.height / 2 - start[1])).toBeLessThan(6);   // the dot is where the letter starts
    await shot(page, `${lang}-360-3-start-dot`);
    await draw(page, hand('c', { scale: 0.9 }));
    await page.waitForFunction(() => window.CDE_GAME.roundKey === '0:1', null, { timeout: 15000 }); await calm(page);
    expect(await step(page)).toBe('copy c');
    await draw(page, hand('c', { slant: 0.15 })); await page.waitForFunction(() => window.LT.step.kind === 'mem'); await calm(page);
    await shot(page, `${lang}-360-4-memory`);
    await expect(page.locator('#gap .slot.here')).toHaveCount(1); await expect(page.locator('#model path')).toHaveCount(0); await expect(page.locator('#guide *')).toHaveCount(0);
    // backwards first: the game says so in the child's language, shows the model over the letter, and the lines are empty again
    await draw(page, hand('c', { back: 'all' })); await page.click('#check');
    await expect(page.locator('#clue')).toHaveText({ en: 'The other way round. Watch the arrows.', he: 'לכיוון השני. הסתכלו על החיצים.' }[lang]);
    await expect(page.locator('#over path')).toHaveCount(1);
    await shot(page, `${lang}-360-5-memory-model-over`);
    await calm(page); await expect(page.locator('#ink path')).toHaveCount(0); expect(await page.evaluate(() => window.CDE_GAME.roundKey)).toBe('0:1');
    await draw(page, hand('c', { scale: 1.15, clumsy: 6 }, 3));
    await page.waitForFunction(() => window.CDE_GAME.roundKey === '0:2', null, { timeout: 15000 });
    // the word at the end of the level
    await go(page, 0, 8); await calm(page);
    for (const ch of 'dad') { await draw(page, hand(ch, {}, ch.charCodeAt(0))); if (ch === 'a') await shot(page, `${lang}-360-6-word`); await page.waitForFunction((c) => window.LT.waits || window.LT.step.ch !== c || window.CDE_GAME.busy, ch); await page.waitForFunction(() => !window.LT.waits || !document.getElementById('card').hidden, null, { timeout: 15000 }); }
    await expect(page.locator('#card .card')).toBeVisible({ timeout: 15000 });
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
  await expect(page.locator('#clue')).toHaveText('Not this dot.'); expect(await page.evaluate(() => window.CDE_GAME.roundKey)).toBe('0:4');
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

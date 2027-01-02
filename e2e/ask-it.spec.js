// Ask It! (/games/ask-it/) in a real browser: every screen fits four sizes with 44 px targets, also in Hebrew and with a wide
// font (the first screen, a teach card, the tallest round of each level, a miss, the right question shown); a whole game without
// an error; languages, contrast and direction; the keyboard alone; and its rule page with the sheet to print.
// What a round asks, that it has one right answer and cannot be won without reading: src/__tests__/askIt.test.js. The page in
// jsdom: askItPlay.test.js.
import { test, expect } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { fitProblems, leak, contrastProblems, visiblePrimaries, wideFont } from './lib/game-checks.mjs';

async function open(page, q = '', seen = true) {
  const land = [];
  page.on('request', (r) => { if (r.url().includes('/api/land')) land.push(r.url()); });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  if (seen) await page.addInitScript(() => { if (!localStorage.getItem('cde_ai_best')) localStorage.setItem('cde_ai_best', JSON.stringify({ t_three: 1, t_five: 1 })); });
  await page.goto(`/games/ask-it/index.html${q}`);
  await page.waitForFunction(() => window.AI && window.CDE_STRINGS && window.cdeSay && window.CDE_WAY);
  return land;
}
const ready = (page) => page.waitForFunction(() => AI.r && !AI.S.answered && document.querySelectorAll('#app .opt').length > 2, null, { timeout: 12000 });
/** The letters are here and nothing has moved for 200 ms: only then is a size worth measuring. */
async function still(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => new Promise((ok) => {
    let last = '', since = performance.now();
    const look = () => {
      const now = [...document.querySelectorAll('#menu *, #app *')].map((e) => { const b = e.getBoundingClientRect(); return `${b.x.toFixed(1)},${b.y.toFixed(1)},${b.width.toFixed(1)},${b.height.toFixed(1)}`; }).join(';');
      if (now !== last) { last = now; since = performance.now(); }
      if (performance.now() - since > 200) ok(); else requestAnimationFrame(look);
    };
    look();
  }));
}
const broken = (page) => page.evaluate(() => [...document.querySelectorAll('main bdi')].filter((b) => /\s/.test(b.textContent.trim()) && getComputedStyle(b.parentElement).direction === 'rtl' && b.getClientRects().length > 1).map((b) => b.textContent));
// the tallest round of a level: the longest question and answer, a note on the wall, the most tiles
const TALL = (lv) => {
  const size = (r) => r.q.length * 2 + r.ans.length + (r.tiles || r.opts).join('  ').length + (r.scene.note ? 20 : 0);
  let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  let best = null; for (let i = 0; i < 500; i++) { const r = AI.C.deal(lv, rnd); if (!best || size(r) > size(best)) best = r; }
  AI.dbg.startLevel(lv); AI.dbg.show(best);
};
const overlaps = (page) => page.evaluate(() => {
  const box = [...document.querySelectorAll('#app button:not([hidden]), #homePill, #cdePause')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('.qslot')).map((e) => [e, e.getBoundingClientRect()]), bad = [];
  for (let i = 0; i < box.length; i++) for (let j = i + 1; j < box.length; j++) { const [a, b] = [box[i][1], box[j][1]]; if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) bad.push(`${box[i][0].textContent} / ${box[j][0].textContent}`); }
  return bad;
});
// a whole wrong question: the free tiles as they lie
const wrongBuild = () => { for (const b of document.querySelectorAll('.bank .opt')) if (b.getAttribute('aria-disabled') !== 'true' && !AI.S.answered && document.querySelector('.qslot:not(.full)')) b.click(); };

const SIZES = [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1366, height: 768 }];
for (const [vp, how] of [...SIZES.map((v) => [v, '']), [SIZES[0], 'he'], [SIZES[1], 'he'], [SIZES[2], 'he'], [{ width: 360, height: 640 }, 'wide font']]) {
  test(`fits ${vp.width}x${vp.height} ${how}: Start, a teach card, the round of every level, a miss and the way on, all on the screen`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize(vp);
    if (how === 'wide font') await wideFont(page);
    await open(page, how === 'he' ? '?lang=he' : '', false);
    await still(page);
    expect(await fitProblems(page, ['#startBtn', '#homePill'])).toEqual([]);
    expect(await page.evaluate(() => { const t = (s) => document.querySelector(s).getBoundingClientRect().top; return t('#startBtn') < t('#levels') && t('#levels') < t('.sub'); }), 'Start first, then the levels, then the text').toBe(true);
    expect(await broken(page)).toEqual([]);
    await page.click('#startBtn');
    for (let i = 0; i < 3; i++) {   // the teach cards of level 1
      await still(page);
      expect(await fitProblems(page, ['#app .tword', '#app .tex', '#app .pic.room', '#sayBtn', '#nextBtn', '#homePill'], ['#sayBtn', '#nextBtn', '#homePill']), `teach card ${i + 1}`).toEqual([]);
      expect(await broken(page)).toEqual([]);
      await page.click('#nextBtn');
    }
    for (let lv = 0; lv < 5; lv++) {
      const mode = await page.evaluate((l) => AI.LEVELS[l].mode, lv);
      await page.evaluate(() => localStorage.setItem('cde_ai_best', JSON.stringify({ t_three: 1, t_five: 1 })));
      await page.evaluate(TALL, lv); await still(page);
      const taps = ['#homePill', '#cdePause', '#app .opt', '#sayBtn'], line = mode === 'build' ? ['#app .qline', '#app .ans'] : mode === 'pick' ? ['#showBtn'] : ['#app .sent', '#app .ans'];
      expect(await fitProblems(page, ['#app .hud-label', '#app .pic.room', ...line, ...taps], [...taps, '#showBtn']), `level ${lv + 1}`).toEqual([]);
      expect(await overlaps(page), `level ${lv + 1}`).toEqual([]);
      if (mode === 'build') {
        await page.evaluate(() => { AI.dbg.stepForTest(); AI.dbg.stepForTest(); }); await still(page);
        expect(await fitProblems(page, ['#app .qslot .placed', '#app .bank .opt:not(.used)'], ['#app .qslot .placed', '#app .bank .opt:not(.used)']), `level ${lv + 1}, two tiles placed`).toEqual([]);
        await page.evaluate(() => { for (const b of [...document.querySelectorAll('.qslot .placed')].reverse()) b.click(); });
        await page.evaluate(wrongBuild); await still(page);
        expect(await fitProblems(page, ['#app .qline', '#app .feedback .lead'], []), `level ${lv + 1}, a wrong question`).toEqual([]);
        await page.waitForTimeout(1300); await page.evaluate(wrongBuild); await page.waitForTimeout(1300); await page.evaluate(wrongBuild); await still(page);
        if (await page.evaluate(() => AI.S.answered && !!document.querySelector('.qline.shown'))) expect(await fitProblems(page, ['#app .qline', '#app .feedback .lead', '#sayBtn', '#nextBtn'], ['#sayBtn', '#nextBtn']), `level ${lv + 1}, the right question shown`).toEqual([]);
      } else {
        await page.evaluate(() => AI.dbg.missForTest()); await still(page);
        expect(await fitProblems(page, ['#app .opt', '#app .feedback .lead'], ['#app .opt']), `level ${lv + 1}, a miss`).toEqual([]);
        await page.evaluate(() => AI.dbg.missForTest()); await still(page);
        expect(await fitProblems(page, ['#app .opt.right', '#app .feedback .lead', '#sayBtn', '#nextBtn'], ['#app .opt.right', '#sayBtn', '#nextBtn']), `level ${lv + 1}, the right one shown`).toEqual([]);
      }
      expect(await overlaps(page), `level ${lv + 1}, after the misses`).toEqual([]);
      expect(await broken(page), `level ${lv + 1}`).toEqual([]);
    }
  });
}

test('a whole game: five levels to the end card, the endless rounds, no error, nothing sent from a test browser', async ({ page }) => {
  test.setTimeout(300000);
  const errs = [];
  page.on('pageerror', (e) => errs.push(`pageerror ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(`console ${m.text()}`); });
  page.on('response', (r) => { if (r.status() >= 400) errs.push(`${r.status()} ${r.url()}`); });
  const land = await open(page, '', false);
  await page.click('#startBtn');
  for (let lv = 0; lv < 5; lv++) {
    for (let t = 0; t < 3 && await page.locator('#app .teach').count(); t++) await page.click('#nextBtn');   // the teach cards of levels 1 and 2
    for (let i = 0; i < 6; i++) {
      await ready(page);
      expect(await page.evaluate(() => [AI.S.lvl, AI.S.good])).toEqual([lv, i]);
      const key = await page.evaluate(() => AI.roundKey);
      for (let k = 0; k < 12 && !await page.evaluate(() => AI.S.answered); k++) {   // a real click on each right button, one tile after the other
        const at = await page.evaluate(() => {
          const r = AI.r, list = [...document.querySelectorAll('#app .opt')], n = document.querySelectorAll('.qslot.full').length;
          return list.findIndex((b) => b.getAttribute('aria-disabled') !== 'true' && (r.mode === 'build' ? b.getAttribute('data-w') === r.target[n] : b.getAttribute('data-opt') === r.a));
        });
        await page.locator('#app .opt').nth(at).click();
      }
      await page.waitForFunction((k) => AI.roundKey !== k, key, { timeout: 20000 });
    }
    await expect(page.locator('#app .card .stars .on')).toHaveCount(3);
    if (lv < 4) {   // the next level is the biggest button of the card, and no other game stands beside it
      const [nl, re] = [await page.locator('#nextLevelBtn').boundingBox(), await page.locator('#retryBtn').boundingBox()];
      expect(nl.width * nl.height).toBeGreaterThan(1.5 * re.width * re.height); expect(nl.y).toBeLessThan(re.y);
      await page.click('#nextLevelBtn');
    }
  }
  expect(await visiblePrimaries(page)).toBe(1);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('cde_ai_best')))).toEqual({ t_three: 1, three: 3, t_five: 1, five: 3, build: 3, many: 3, listen: 3 });
  await page.click('#keepBtn'); await ready(page);
  await expect(page.locator('.dots')).toHaveCount(0);
  expect(errs).toEqual([]); expect(land).toEqual([]);
});

for (const lang of ['en', 'he', 'es']) {
  test(`language ${lang}, contrast and direction, a teach card, every level before and after a miss`, async ({ page }) => {
    test.setTimeout(90000);
    await open(page, `?lang=${lang}`, false);
    expect(await leak(page)).toEqual([]);
    await page.click('#startBtn'); await still(page);
    expect(await leak(page), 'teach card').toEqual([]);
    expect(await contrastProblems(page, '.hud-level, .hud-label, .tword, .tgloss, .tasks, .tex, .tcount, #nextBtn'), 'teach card').toEqual([]);
    await expect(page.locator('.tgloss')).toHaveCount(lang === 'en' ? 0 : 1);
    for (let lv = 0; lv < 5; lv++) {
      await page.evaluate((l) => { localStorage.setItem('cde_ai_best', JSON.stringify({ t_three: 1, t_five: 1 })); AI.dbg.startLevel(l); }, lv); await still(page);
      const text = '.hud-level, .hud-label, #app .sent, #app .ans, #app .opt, .tip, .qmark, #showBtn';
      expect(await contrastProblems(page, text), `level ${lv + 1}`).toEqual([]);
      if (await page.evaluate(() => AI.r.mode) === 'build') await page.evaluate(wrongBuild); else await page.evaluate(() => AI.dbg.missForTest());
      await still(page);
      expect(await leak(page), `level ${lv + 1}, a miss`).toEqual([]);
      expect(await contrastProblems(page, `${text}, .feedback .lead, .placed`), `level ${lv + 1}, a miss`).toEqual([]);
      expect(await page.evaluate(() => [...document.querySelectorAll('#app .sent, #app .opts, #app .ans, #app .qline')].map((e) => getComputedStyle(e).direction))).not.toContain('rtl');
    }
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('main')).direction)).toBe(lang === 'he' ? 'rtl' : 'ltr');
  });
}

test('the keyboard alone: Tab and Enter choose a word and build a question, Escape pauses, the focus is always to be seen', async ({ page }) => {
  await open(page);
  await page.keyboard.press('Tab');
  for (let i = 0; i < 6 && await page.evaluate(() => document.activeElement.id) !== 'startBtn'; i++) await page.keyboard.press('Tab');
  await page.keyboard.press('Enter'); await ready(page);
  const on = () => page.evaluate(() => { const e = document.activeElement; return { opt: e.getAttribute('data-opt') || e.getAttribute('data-w'), line: getComputedStyle(e).outlineStyle }; });
  const want = await page.evaluate(() => AI.r.a), key = await page.evaluate(() => AI.roundKey);
  for (let i = 0; i < 14 && (await on()).opt !== want; i++) await page.keyboard.press('Tab');
  expect(await on()).toEqual({ opt: want, line: 'solid' });
  await page.keyboard.press('Enter');
  await page.waitForFunction((k) => AI.roundKey !== k, key, { timeout: 20000 });
  expect(await page.evaluate(() => document.activeElement === document.querySelector('#app .opt'))).toBe(true);
  // a built question: every tile by Tab and Enter
  await page.evaluate(() => AI.dbg.startLevel(2)); await ready(page);
  await page.locator('#app .bank .opt').first().focus();
  for (let n = 0; n < 8 && !await page.evaluate(() => AI.S.answered); n++) {
    const next = await page.evaluate(() => AI.r.target[document.querySelectorAll('.qslot.full').length]);
    for (let i = 0; i < 30 && ((await on()).opt !== next || !await page.evaluate(() => document.activeElement.closest('.bank'))); i++) await page.keyboard.press('Tab');
    expect((await on()).line).toBe('solid');
    await page.keyboard.press('Enter');
  }
  expect(await page.evaluate(() => AI.S.answered && !!document.querySelector('.qline.ok'))).toBe(true);
  await page.keyboard.press('Escape'); await expect(page.locator('#cdeCard')).toBeVisible();
  await page.keyboard.press('Escape'); await expect(page.locator('#cdeCard')).toHaveCount(0);
});

test('a screen reader hears what a control is: the gap, the loudspeaker, the places of the question, the picture left out', async ({ page }) => {
  await open(page);
  await page.click('#startBtn'); await ready(page);
  expect(await page.evaluate(() => [document.querySelector('.gap').getAttribute('aria-label'), document.querySelector('#sayBtn').getAttribute('aria-label'), document.querySelector('.pic.room').getAttribute('aria-hidden'), document.querySelector('.feedback').getAttribute('role'), document.querySelector('.dots').getAttribute('aria-label')]))
    .toEqual(['missing word', 'Hear it again', 'true', 'status', '0 / 6']);
  await page.evaluate(() => AI.dbg.startLevel(2)); await ready(page);
  expect(await page.evaluate(() => [document.querySelector('.qline').getAttribute('aria-label'), document.querySelector('.bank').getAttribute('aria-label')])).toEqual(['Your question', 'Words']);
});

// The rule page is built into dist/ (the dev server does not have it), like the other grammar pages.
const DIST = join(process.cwd(), 'dist');
test.describe('the rule page', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!existsSync(join(DIST, 'grammar/question-words/index.html')), 'run npm run build first');
    await page.route((url) => /^\/(grammar|he\/english-grammar|es\/gramatica)\//.test(url.pathname), (route) => {
      const f = join(DIST, new URL(route.request().url()).pathname, 'index.html');
      route.fulfill(existsSync(f) ? { status: 200, contentType: 'text/html', body: readFileSync(f) } : { status: 404, body: 'not found' });
    });
    await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  });
  for (const path of ['/grammar/question-words/', '/he/english-grammar/question-words/']) for (const vp of [SIZES[0], SIZES[1], SIZES[3]]) {
    test(`${path} at ${vp.width}: the pictures load, nothing sideways, links and buttons are 44 px, contrast, twelve sentences with a key`, async ({ page }) => {
      await page.setViewportSize(vp); await page.goto(path);
      await expect(page.locator('h1')).toHaveCount(1);
      await page.evaluate(() => { document.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; }); return Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; })))); });
      expect(await page.evaluate(() => [...document.querySelectorAll('main img')].filter((i) => !i.naturalWidth).map((i) => i.src))).toEqual([]);
      expect(await page.evaluate(() => document.scrollingElement.scrollWidth)).toBeLessThanOrEqual(vp.width + 1);
      expect(await broken(page)).toEqual([]);
      expect(await page.evaluate(() => [...document.querySelectorAll('.hh a, main a, main button')].map((e) => [e.textContent.trim(), e.getBoundingClientRect()]).filter(([, b]) => b.width && (b.height < 43.5 || b.width < 43.5)).map(([t, b]) => `${t} ${Math.round(b.width)}x${Math.round(b.height)}`))).toEqual([]);
      expect(await contrastProblems(page, 'main h1, main h2, main p, main li, main dt, main dd, main .btn, main .en, main .ch, .hh a')).toEqual([]);
      await expect(page.locator('#sheet li')).toHaveCount(12); await expect(page.locator('#key li')).toHaveCount(12);
      await expect(page.locator(`main a[href^="/games/ask-it/"]`)).toHaveCount(1);
    });
  }
});

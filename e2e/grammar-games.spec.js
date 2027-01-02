// The three grammar games (/games/where-is-it/, /games/pronoun-swap/, /games/yesterday-i/, one engine: public/games/grammar-engine.js)
// in a real browser: every screen fits four sizes with 44 px targets, also with a wide font and in Hebrew; contrast; keyboard;
// reduced motion; the sound beside the round; a whole game without an error; and their topic pages with the sheet to print.
// What a round says, how a level is done and that it cannot be won without reading: the unit tests grammar*.test.js.
import { test, expect } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { instrumentSpeech, checkSpeech } from './lib/speech-sync.mjs';
import { cold } from './lib/cold-net.mjs';
import { fitProblems, leak, contrastProblems, visiblePrimaries, wideFont } from './lib/game-checks.mjs';
import { GRAMMAR_GAMES, loadBank } from '../scripts/grammar-sentences.mjs';
import { GRAMMAR_ES } from '../scripts/build-grammar-pages.mjs';

async function open(page, game, q = '') {
  const land = [];
  page.on('request', (r) => { if (r.url().includes('/api/land')) land.push(r.url()); });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  await page.goto(`/games/${game}/index.html${q}`);
  await page.waitForFunction(() => window.GR && window.CDE_STRINGS && window.cdeSay && window.CDE_WAY);
  return land;
}
const ready = (page) => page.waitForFunction(() => GR.r && !GR.S.answered && document.querySelectorAll('#app .opt').length === GR.r.opts.length, null, { timeout: 12000 });
/** The letters and the pictures are here, and nothing has moved for 200 ms: only then is a size worth measuring. */
async function still(page) {
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; })))]));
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
/** Pieces of English of more than one word that a right-to-left line breaks in the middle. */
const broken = (page) => page.evaluate(() => [...document.querySelectorAll('main bdi')].filter((b) => /\s/.test(b.textContent.trim()) && getComputedStyle(b.parentElement).direction === 'rtl' && b.getClientRects().length > 1).map((b) => b.textContent));
// the tallest round of a level: the longest sentence, the longest explanation after a wrong tap
const TALL = (lv) => {
  const L = GR.LEVELS[lv], size = (r) => { const w = r.opts.filter((o) => o !== r.a).map((o) => r.why[o].say.length); return r.s.length * 2 + r.opts.join('  ').length + Math.max(...w); };
  let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  let best = null; for (let i = 0; i < 600; i++) { const r = L.deal(rnd); if (!best || size(r) > size(best)) best = r; }
  GR.dbg.startLevel(lv); GR.dbg.show(best);
};

const LEVELS = Object.fromEntries(GRAMMAR_GAMES.map((g) => [g, loadBank(g).levels.length]));   // three, and four in Am, Is or Are?
const SIZES = [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1366, height: 768 }];
for (const game of GRAMMAR_GAMES) {
  test.describe(game, () => {
    for (const [vp, how] of [...SIZES.map((v) => [v, '']), [SIZES[0], 'he'], [SIZES[1], 'he'], [SIZES[2], 'he'], [{ width: 360, height: 640 }, 'wide font']]) {
      test(`fits ${vp.width}x${vp.height} ${how}: Play, the round, a wrong tap and the way on, all on the screen`, async ({ page }) => {
        await page.setViewportSize(vp);
        if (how === 'wide font') await wideFont(page);
        await open(page, game, how === 'he' ? '?lang=he' : '');
        await still(page);
        expect(await fitProblems(page, ['#startBtn', '#homePill'])).toEqual([]);
        expect(await page.evaluate(() => { const t = (s) => document.querySelector(s).getBoundingClientRect().top; return t('#startBtn') < t('#levels') && t('#levels') < t('.sub'); }), 'Play first, then the levels, then the text').toBe(true);
        expect(await broken(page)).toEqual([]);
        await page.click('#startBtn');
        for (let lv = 0; lv < LEVELS[game]; lv++) {
          await page.evaluate(TALL, lv);
          await still(page);
          expect(await page.evaluate(() => { const e = document.querySelector('.chunks .end'); if (!e) return true; const [a, b] = [...e.children].map((x) => x.getBoundingClientRect()); return b.top < a.bottom && b.bottom > a.top && b.left - a.right < 6; }), 'the full stop right after the last part').toBe(true);
          const all = ['#homePill', '#cdePause', '#app .opt'];
          expect(await fitProblems(page, ['#app .hud-label', '#app .sent', ...all], all), `level ${lv + 1}`).toEqual([]);
          await page.evaluate(() => GR.dbg.missForTest()); await still(page);
          expect(await fitProblems(page, ['#app .opt', '#app .feedback'], ['#app .opt']), `level ${lv + 1}, a wrong tap`).toEqual([]);
          await page.evaluate(() => GR.dbg.missForTest()); await still(page);
          expect(await fitProblems(page, ['#app .opt', '#sayBtn', '#nextBtn'], ['#app .opt', '#sayBtn', '#nextBtn']), `level ${lv + 1}, the right one shown`).toEqual([]);
          // no button on another, none under the home or the pause button
          expect(await page.evaluate(() => {
            const box = [...document.querySelectorAll('#app button:not([hidden]), #homePill, #cdePause')].map((e) => [e, e.getBoundingClientRect()]), bad = [];
            for (let i = 0; i < box.length; i++) for (let j = i + 1; j < box.length; j++) { const [a, b] = [box[i][1], box[j][1]]; if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) bad.push(`${box[i][0].textContent} / ${box[j][0].textContent}`); }
            return bad;
          }), `level ${lv + 1}`).toEqual([]);
        }
      });
    }

    test('a whole game: every level to the end card, the endless rounds, no error, nothing sent from a test browser', async ({ page }) => {
      test.setTimeout(240000);
      const errs = [];
      page.on('pageerror', (e) => errs.push(`pageerror ${e.message}`));
      page.on('console', (m) => { if (m.type() === 'error') errs.push(`console ${m.text()}`); });
      page.on('response', (r) => { if (r.status() >= 400) errs.push(`${r.status()} ${r.url()}`); });
      const land = await open(page, game);
      await page.click('#startBtn');
      for (let lv = 0; lv < LEVELS[game]; lv++) {
        for (let i = 0; i < 6; i++) {
          await ready(page);
          expect(await page.evaluate(() => [GR.S.lvl, GR.S.good])).toEqual([lv, i]);
          const key = await page.evaluate(() => GR.roundKey);
          await page.locator('#app .opt').nth(await page.evaluate(() => [...document.querySelectorAll('#app .opt')].findIndex((b) => b.getAttribute('data-opt') === GR.r.a))).click();
          await page.waitForFunction((k) => GR.roundKey !== k, key, { timeout: 15000 });
        }
        await expect(page.locator('#app .card .stars .on')).toHaveCount(3);
        if (lv < LEVELS[game] - 1) {   // the next level is the biggest button of the card, and no other game stands beside it
          const [nl, re] = [await page.locator('#nextLevelBtn').boundingBox(), await page.locator('#retryBtn').boundingBox()];
          expect(nl.width * nl.height).toBeGreaterThan(1.5 * re.width * re.height); expect(nl.y).toBeLessThan(re.y);
          await expect(page.locator('#app .card .cde-nx')).toHaveCount(0);
          await page.click('#nextLevelBtn');
        }
      }
      expect(await visiblePrimaries(page)).toBe(1);
      await page.click('#keepBtn'); await ready(page);
      await expect(page.locator('.dots')).toHaveCount(0);
      expect(errs).toEqual([]); expect(land).toEqual([]);
    });

    for (const lang of ['en', 'he', 'es']) {
      test(`language ${lang}, contrast and direction, before and after a wrong tap`, async ({ page }) => {
        await open(page, game, `?lang=${lang}`);
        expect(await leak(page)).toEqual([]);
        await page.click('#startBtn');
        for (let lv = 0; lv < LEVELS[game]; lv++) {
          await page.evaluate((l) => GR.dbg.startLevel(l), lv); await still(page);
          const text = '.hud-level, .hud-label, #app .sent, #app .opt, .tip, .find-ask, .chip';
          expect(await contrastProblems(page, text), `level ${lv + 1}`).toEqual([]);
          await page.evaluate(() => GR.dbg.missForTest()); await still(page);
          expect(await leak(page), `level ${lv + 1}, a wrong tap`).toEqual([]);
          expect(await contrastProblems(page, `${text}, .feedback p, .why b`), `level ${lv + 1}, a wrong tap`).toEqual([]);
          await page.evaluate(() => GR.dbg.missForTest()); await still(page);
          expect(await contrastProblems(page, `${text}, .feedback p, #nextBtn, .gap, .target`), `level ${lv + 1}, the right one shown`).toEqual([]);
          expect(await page.evaluate(() => [...document.querySelectorAll('#app .sent, #app .opts')].map((e) => getComputedStyle(e).direction))).not.toContain('rtl');
        }
        expect(await page.evaluate(() => getComputedStyle(document.querySelector('main')).direction)).toBe(lang === 'he' ? 'rtl' : 'ltr');
      });
    }

    test('the keyboard alone: Tab and Enter play a round, Escape pauses, the focus is always to be seen', async ({ page }) => {
      await open(page, game);
      await page.keyboard.press('Tab');
      for (let i = 0; i < 6 && await page.evaluate(() => document.activeElement.id) !== 'startBtn'; i++) await page.keyboard.press('Tab');
      await page.keyboard.press('Enter'); await ready(page);
      const on = () => page.evaluate(() => { const e = document.activeElement; return { opt: e.getAttribute('data-opt'), line: getComputedStyle(e).outlineStyle }; });
      const want = await page.evaluate(() => GR.r.a), key = await page.evaluate(() => GR.roundKey);
      for (let i = 0; i < 14 && (await on()).opt !== want; i++) await page.keyboard.press('Tab');
      expect(await on()).toEqual({ opt: want, line: 'solid' });
      await page.keyboard.press('Enter');
      await page.waitForFunction((k) => GR.roundKey !== k, key, { timeout: 15000 });
      expect(await page.evaluate(() => document.activeElement === document.querySelector('#app .opt'))).toBe(true);
      await page.keyboard.press('Escape'); await expect(page.locator('#cdeCard')).toBeVisible();
      await page.keyboard.press('Escape'); await expect(page.locator('#cdeCard')).toHaveCount(0);
    });

    for (const mode of ['warm', 'cold']) test(`speech beside the round (${mode}): a sentence never goes on in the next round`, async ({ page }) => {
      test.skip(!!process.env.CI, 'speech-sync needs real audio output (CI has none)');
      test.setTimeout(90000);
      await instrumentSpeech(page, { audio: new RegExp(`/games/${game}/audio/`), visual: () => (window.GR && GR.roundKey) || '', answerSel: '#app .opt' });
      await open(page, game);
      if (mode === 'cold') await cold(page);
      await page.click('#startBtn');
      for (let i = 0; i < 4; i++) {
        await ready(page); const key = await page.evaluate(() => GR.roundKey);
        await page.waitForTimeout(600);
        if (i === 1) { await page.evaluate(() => GR.dbg.missForTest()); await page.waitForTimeout(400); }
        await page.evaluate(() => GR.dbg.solveForTest());
        await page.waitForFunction((k) => GR.roundKey !== k, key, { timeout: 20000 });
      }
      await page.waitForTimeout(3000);
      const r = checkSpeech(await page.evaluate(() => window.__sync));
      expect(r.spoken).toBeGreaterThanOrEqual(4); expect(r.problems).toEqual([]);
    });
  });
}

// The topic pages are built into dist/ (the dev server does not have them), like e2e/worksheets.spec.js.
const DIST = join(process.cwd(), 'dist'), TOPICS = ['/grammar/prepositions/', '/grammar/pronouns/', '/grammar/past-simple/', '/he/english-grammar/prepositions/', '/he/english-grammar/past-simple/', '/grammar/am-is-are/', '/he/english-grammar/am-is-are/', '/grammar/have-has/', '/he/english-grammar/have-has/', ...(GRAMMAR_ES ? ['/es/gramatica/preposiciones/', '/es/gramatica/pronombres/'] : [])];
test.describe('topic pages', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!existsSync(join(DIST, 'grammar/prepositions/index.html')), 'run npm run build first');
    await page.route((url) => /^\/(grammar|he\/english-grammar|es\/gramatica)\//.test(url.pathname), (route) => {
      const f = join(DIST, new URL(route.request().url()).pathname, 'index.html');
      route.fulfill(existsSync(f) ? { status: 200, contentType: 'text/html', body: readFileSync(f) } : { status: 404, body: 'not found' });
    });
    await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  });
  for (const path of TOPICS) for (const vp of [SIZES[0], SIZES[1], SIZES[3]]) {
    test(`${path} at ${vp.width}: the pictures load, nothing sideways, links and buttons are 44 px, contrast`, async ({ page }) => {
      await page.setViewportSize(vp); await page.goto(path);
      await expect(page.locator('h1')).toHaveCount(1);
      await page.evaluate(() => { document.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; }); return Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; })))); });
      expect(await page.evaluate(() => [...document.querySelectorAll('main img')].filter((i) => !i.naturalWidth).map((i) => i.src))).toEqual([]);
      expect(await page.evaluate(() => document.scrollingElement.scrollWidth), 'a phone zooms out for a page that is too wide, so innerWidth grows with it').toBeLessThanOrEqual(vp.width + 1);
      expect(await broken(page)).toEqual([]);
      expect(await page.evaluate(() => [...document.querySelectorAll('.hh a, main a, main button')].map((e) => [e.textContent.trim(), e.getBoundingClientRect()]).filter(([, b]) => b.width && (b.height < 43.5 || b.width < 43.5)).map(([t, b]) => `${t} ${Math.round(b.width)}x${Math.round(b.height)}`))).toEqual([]);
      expect(await contrastProblems(page, 'main h1, main h2, main p, main li, main dt, main dd, main .btn, main .en, main .ch, .hh a')).toEqual([]);
    });
  }
  test('print: only the rule and the sheet, the answers on their own page, three sheets of paper at most', async ({ page, browserName }) => {
    await page.goto('/grammar/prepositions/');
    await page.evaluate(() => { window.__n = 0; window.print = () => { window.__n++; }; });
    await page.locator('[data-print]').click(); await expect.poll(() => page.evaluate(() => window.__n)).toBe(1);
    await page.emulateMedia({ media: 'print' });
    for (const s of ['.hh', '.gtop', '.gprint', 'h1', '.more', '.crawl-mesh']) await expect(page.locator(s).first()).toBeHidden();
    await expect(page.locator('#rule')).toBeVisible(); await expect(page.locator('#sheet')).toBeVisible();
    expect(await page.evaluate(() => getComputedStyle(document.getElementById('key')).breakBefore)).toBe('page');
    if (browserName === 'chromium') { const pdf = (await page.pdf({ preferCSSPageSize: true })).toString('latin1'); expect(pdf.match(/\/Type\s*\/Page[^s]/g).length).toBeLessThanOrEqual(3); }
  });
});

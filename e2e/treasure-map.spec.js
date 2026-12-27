// Treasure Map (/games/treasure-map/): level 1 played to its card in three languages on phones, every kind of map and
// close-up on four screens, the map never mirrored in Hebrew, the directions spoken and not written, one voice, keyboard,
// reduced motion, contrast. The maps, the English and the clips: src/__tests__/treasureMap.test.js and treasureMapPlay.test.js.
import { test, expect } from '@playwright/test';
import { fitProblems, wideFont, leak, contrastProblems } from './lib/game-checks.mjs';

const URL = '/games/treasure-map/index.html';
const BAR = ['#homePill', '#lvl', '#shelf', '#snd', '#cdePause'];
const SIZES = [[320, 568], [390, 844], [768, 1024], [1366, 768]];

async function open(page, lang = 'en') {
  const seen = { errs: [], land: [] };
  page.on('pageerror', (e) => seen.errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') seen.errs.push(m.text()); });
  page.on('request', (r) => { if (r.url().includes('/api/land')) seen.land.push(r.url()); });
  await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  await page.addInitScript(() => {
    window.__plays = [];
    // every clip "plays" for 60 ms: the test is about what is said and shown, not about the machine's sound card
    HTMLMediaElement.prototype.play = function () { window.__plays.push(this.src.replace(/^.*\//, '')); clearTimeout(this.__t); this.__t = setTimeout(() => this.onended && this.onended(), 60); return Promise.resolve(); };
    HTMLMediaElement.prototype.pause = function () { clearTimeout(this.__t); };
    if (window.speechSynthesis) window.speechSynthesis.speak = () => window.__plays.push('DEVICE VOICE');
  });
  await page.goto(`${URL}?lang=${lang}`);
  await page.waitForFunction(() => window.TM && window.CDE_WAY && document.querySelector('#spots .node'));
  await page.evaluate(() => window.TM.setPace(60, 60));
  return seen;
}
const to = (page, lvl, rd, seed = 3) => page.evaluate(([l, r, s]) => { const t = window.TM; Object.assign(t.S, { lvl: l, rd: r, seed: s, free: false }); t.go(l); }, [lvl, rd, seed]);
async function solve(page) {
  const key = await page.evaluate(() => window.TM.roundKey);
  await page.waitForFunction((k) => { const t = window.TM; if (t.roundKey !== k || !document.getElementById('card').hidden) return true; t.dbg.solveForTest(); return false; }, key, { timeout: 30000, polling: 60 });
}

for (const lang of ['en', 'he', 'es']) for (const [w, h] of SIZES.slice(0, 2)) {
  test(`level 1, ${lang}, ${w}x${h}: hear it, tap the place, six chests, then the card with the ways on`, async ({ page }) => {
    test.setTimeout(60000);
    await page.emulateMedia({ reducedMotion: 'reduce' });   // the pulsing button never stands still for Playwright
    await page.setViewportSize({ width: w, height: h });
    const seen = await open(page, lang);
    expect(await fitProblems(page, [...BAR, '#hear', '#words', '#spots .node'])).toEqual([]);
    await expect(page.locator('#hear')).toContainText({ en: 'Tap and listen', he: 'לחצו והקשיבו', es: 'Toca y escucha' }[lang]);
    expect((await page.locator('#hear').boundingBox()).width).toBeGreaterThan(150);
    await page.click('#hear');
    expect(await fitProblems(page, ['#hear', '#words', '#help'])).toEqual([]);
    const goal = await page.evaluate(() => window.TM.R.path[window.TM.R.done[0]]);
    await page.locator(`#spots [data-n="${goal}"]`).click();   // a real tap in the middle of the place
    await page.waitForFunction(() => window.TM.roundKey === '0:1', null, { timeout: 12000 });
    for (let i = 1; i < 6; i++) await solve(page);
    await expect(page.locator('#card .card')).toBeVisible();
    for (const s of ['#nextLevelBtn', '#freeBtn']) await expect(page.locator(s)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(await leak(page)).toEqual([]);
    // the next level is the biggest button of the card, and no other game stands beside it
    const [nl, fr] = [await page.locator('#nextLevelBtn').boundingBox(), await page.locator('#freeBtn').boundingBox()];
    expect(nl.width * nl.height).toBeGreaterThan(1.5 * fr.width * fr.height); expect(nl.y).toBeLessThan(fr.y);
    await expect(page.locator('#card .cde-nx')).toHaveCount(0);
    const [ti, st] = [await page.locator('#cardTitle').boundingBox(), await page.locator('#card .stars').boundingBox()];
    expect(ti.y + ti.height).toBeLessThanOrEqual(st.y + 1); expect(st.y + st.height).toBeLessThanOrEqual(nl.y + 1);   // nothing covers the title
    await page.click('#nextLevelBtn');
    expect(await page.evaluate(() => window.TM.roundKey)).toBe('1:0');
    expect(seen).toEqual({ errs: [], land: [] });
  });
}

for (const [w, h, font] of [...SIZES, [320, 568, 'wide'], [740, 360]]) {
  test(`${w}x${h} ${font || ''}: every round fits: 44 px, whole places, nothing under the buttons or on top of each other`, async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width: w, height: h });
    if (font) await wideFont(page);
    await open(page, 'he');
    const look = (name) => page.evaluate((nm) => {
      const bad = [], q = (s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length), box = (e) => e.getBoundingClientRect();
      const wr = box(document.getElementById('world')), barB = Math.max(...q('.top > *').map((e) => box(e).bottom));
      if (document.documentElement.scrollWidth > innerWidth) bad.push('sideways scroll');
      for (const e of q('#bar, #tray')) if (box(e).bottom > innerHeight + 1) bad.push(`${e.id} below the screen ${box(e).bottom}`);
      for (const e of q('.node, .hit, .ibtn, .t, #step')) {
        const r = box(e); if (r.width < 43.9 || r.height < 43.9) bad.push(`${e.className} ${e.dataset.n || e.textContent} ${r.width.toFixed(1)}x${r.height.toFixed(1)}`);
        if (r.left < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) bad.push(`${e.className} ${e.dataset.n || e.textContent} off the screen`);
        const x = r.left + r.width / 2, y = r.top + r.height / 2, hit = document.elementFromPoint(x, y); if (!hit || !(e === hit || e.contains(hit))) bad.push(`${e.className} ${e.dataset.n || e.dataset.c || e.textContent} is covered by ${hit && (hit.id || hit.className)}`);
      }
      const things = q('#land [data-place], .big, .chest, #pirate, #who');
      for (const e of things) { const r = box(e); if (r.top < barB - 6 || r.left < wr.left - 3 || r.right > wr.right + 3 || r.bottom > wr.bottom + 3) bad.push(`${e.dataset.place || e.id || e.className} not whole: ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)} (buttons end at ${Math.round(barB)})`); }
      return bad.map((b) => nm + ': ' + b);
    }, name);
    for (let l = 0; l < 7; l++) for (let r = 0; r < 6; r++) {
      await to(page, l, r, 11);
      expect(await look(`level ${l + 1} round ${r + 1}`)).toEqual([]);
      if (l === 6 && r === 2) { await page.click('#words'); await page.click('#tr'); expect(await look('with words and translation')).toEqual([]); }
      if (l > 2 && r === 0) {
        await page.click('#hands'); await page.waitForTimeout(80);
        const out = await page.evaluate(() => [...document.querySelectorAll('.hand')].filter((e) => { const b = e.getBoundingClientRect(), s = document.getElementById('world').getBoundingClientRect(); return b.left < s.left || b.right > s.right || b.top < s.top + 50 || b.bottom > s.bottom; }).map((e) => e.id));
        expect(out).toEqual([]);
      }
    }
  });
}

test('the level button is never cut in the middle of a word', async ({ page }) => {
  for (const lang of ['en', 'he', 'es']) {
    await open(page, lang);
    for (const w of [320, 360, 390]) for (const free of [false, true]) {
      await page.setViewportSize({ width: w, height: 700 });
      await page.evaluate((f) => { window.TM.S.found = Array(120).fill('ball'); window.TM.go(3, f); }, free);
      const r = await page.evaluate(() => { const s = document.querySelector('#lvl .w'); return { cut: s.scrollWidth > s.clientWidth, seen: s.clientWidth > 8 }; });
      expect(r, `${lang} ${w} ${free}`).toEqual({ cut: false, seen: true });
    }
  }
});

test('Hebrew: the map is not mirrored, and right on the page is the pirate\'s right', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const at = async (lang) => { await open(page, lang); await to(page, 3, 2, 7); return page.evaluate(() => [...document.querySelectorAll('#spots .node, #land [data-place]')].map((e) => { const r = e.getBoundingClientRect(); return [e.dataset.n, Math.round(r.left), Math.round(r.top)]; })); };
  await page.setViewportSize({ width: 390, height: 844 });
  const en = await at('en'), he = await at('he');
  expect(he.map((x) => x.slice(0, 2))).toEqual(en.map((x) => x.slice(0, 2)));
  await page.click('#hear');
  await page.click('#hands');
  const [l, me, r] = await page.evaluate(() => ['#hand-left', '#pirate', '#hand-right'].map((s) => { const b = document.querySelector(s).getBoundingClientRect(); return b.left + b.width / 2; }));
  expect(l).toBeLessThan(me); expect(r).toBeGreaterThan(me);   // seen from behind, walking up the page
  const turn = await page.evaluate(() => { const t = window.TM; const n = t.R.done[2] - 1; return { n, side: t.R.parts[2].side }; });
  expect(turn.side).toBe('right');
  for (let i = 1; i <= turn.n; i++) { await page.locator(`#spots [data-n="${await page.evaluate((k) => window.TM.R.path[k], i)}"]`).click(); await page.waitForFunction((k) => window.TM.at === k && !window.TM.busy, i); }
  const before = await page.evaluate(() => document.querySelector('#pirate').getBoundingClientRect().left);
  await page.locator(`#spots [data-n="${await page.evaluate((k) => window.TM.R.path[k], turn.n + 1)}"]`).click();
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.TM.face)).toBe(1);
  expect(await page.evaluate(() => document.querySelector('#pirate').getBoundingClientRect().left)).toBeGreaterThan(before + 20);
});

test('the way is spoken, not written: words come on request, after a wrong try and with the sound off', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await to(page, 3, 0);
  const NAME = /school|house|tree|shop|bus stop|bank|hospital|library|police|cinema|castle|park|beach|left|right|straight/i;
  const text = () => page.evaluate(() => document.getElementById('app').innerText);
  expect(await text()).not.toMatch(NAME);
  await page.click('#words');
  await expect(page.locator('#say')).toHaveText(/^Start at the .+ Go straight\. Turn left at the .+ Stop .+\.\s*$/);
  await to(page, 3, 2);
  expect(await text()).not.toMatch(NAME);
  await page.click('#snd');
  expect(await text()).toMatch(/Turn right at the/);
  const n = await page.evaluate(() => window.__plays.length);
  await page.click('#hear');
  expect(await page.evaluate(() => window.__plays.length)).toBe(n);   // sound off: nothing plays
});

test('one voice: the whole way once, a tapped word once, never the device voice', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { window.TM.S.lvl = 2; window.TM.S.rd = 1; window.TM.S.seed = 3; window.TM.go(2); window.__plays.length = 0; });
  await page.locator('#tray [data-w="go straight"]').click();
  await page.waitForFunction(() => !window.TM.busy);
  expect(await page.evaluate(() => window.__plays)).toEqual(['w-go-straight.mp3']);
  await to(page, 3, 0); await page.waitForFunction(() => window.__plays.length === 5);
  expect(await page.evaluate(() => window.__plays.slice(1).map((s) => s.split('-')[0]))).toEqual(['start', 'go', 'turn', 'stop']);
});

test('the pirate does what the tiles say, and the start button takes him back', async ({ page }) => {
  await open(page);
  await to(page, 3, 1);
  const t = (w) => page.locator(`#tray [data-w="${w}"]`).click();
  await t('turn right'); await t('turn left'); await t('go straight');
  await page.waitForFunction(() => window.TM.told.length === 3 && !window.TM.busy);
  await expect(page.locator('#told')).toHaveText('Turn right. Turn left. Go straight.');
  expect(await page.evaluate(() => window.TM.cur !== window.TM.R.map.start && window.TM.face === 0)).toBe(true);
  await page.click('#again');
  expect(await page.evaluate(() => window.TM.cur === window.TM.R.map.start)).toBe(true);
  await solve(page);
});

test('keyboard: arrow keys walk as on the page, Enter opens a tile, Escape closes the shelf and gives the focus back', async ({ page }) => {
  await open(page);
  await to(page, 2, 0); await page.waitForFunction(() => window.__plays.length >= 3);
  await page.keyboard.press('ArrowUp'); await page.waitForFunction(() => window.TM.at === 1 && !window.TM.busy);
  await to(page, 1, 1);
  await page.locator('#tray [data-w="behind"]').focus(); await page.keyboard.press('Enter');
  await expect(page.locator('#told')).toHaveText(/^Look behind/);
  await page.locator('#shelf').focus(); await page.keyboard.press('Enter');
  await expect(page.locator('#card')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#card')).toBeHidden();
  expect(await page.evaluate(() => document.activeElement.id)).toBe('shelf');
});

test('the last level ends on the shared end card with one next game; the treasures stand on the shelf after a reload', async ({ page }) => {
  test.setTimeout(90000);
  await open(page, 'es');
  await to(page, 6, 0);
  for (let i = 0; i < 6; i++) await solve(page);
  await expect(page.locator('#card .cde-end')).toBeVisible();
  await expect(page.locator('#card [data-kdm-primary]')).toHaveCount(1);
  await expect(page.locator('#card [data-kdm-primary]')).toHaveAttribute('href', /^\/games\/[a-z-]+\//);
  await expect(page.locator('#freeBtn')).toBeVisible();
  await page.reload(); await page.waitForFunction(() => window.TM);
  await page.click('#shelf');
  await expect(page.locator('.finds .fi')).toHaveCount(6);
});

test('reduced motion: nothing moves, and he still gets there', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await to(page, 3, 0);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  await solve(page);
});

test('the page brings its own fonts and asks no other site for anything', async ({ page }) => {
  const out = [];
  page.on('request', (r) => { if (!/^(data|blob):/.test(r.url()) && new globalThis.URL(r.url()).hostname !== 'localhost') out.push(r.url()); });
  await open(page, 'he');
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('#lvl')).fontFamily)).toMatch(/^Fredoka/);
  expect(out).toEqual([]);
});

test('contrast: text is WCAG AA', async ({ page }) => {
  await open(page, 'es');
  await to(page, 3, 0); await page.click('#words'); await page.click('#tr'); await page.click('#hands');
  await page.locator(`#spots [data-n="${await page.evaluate(() => window.TM.R.path[1])}"]`).click();
  expect(await contrastProblems(page, '.part, #trans, .pill, .ibtn span, .hand b')).toEqual([]);
  await to(page, 1, 1); await page.locator('#tray [data-w="behind"]').click();
  expect(await contrastProblems(page, '.t, #told, .task')).toEqual([]);
  await page.click('#lvl');
  expect(await contrastProblems(page, '.card h2, .card button, .card a')).toEqual([]);
});

// /he/first-reading/ as a child of 6 to 9 sees it (scripts/build-first-reading-page.mjs, public/first-reading.js), from dist/ (npm run
// build first): what to tap first, every word big enough and with nothing on it, a line that lights up, and one voice at a time.
import { test, expect } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import process from 'node:process';

const DIST = join(process.cwd(), 'dist'), PAGE = '/he/first-reading/';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const SHOTS = process.env.CHILD_VIEW_SHOTS;

test.beforeEach(async ({ page }) => {
  test.skip(!existsSync(join(DIST, PAGE, 'index.html')), 'run npm run build first');
  test.skip(test.info().project.name !== 'mobile', 'sizes are set here: once is enough');
  await page.route('**/api/**', (r) => r.fulfill({ status: 204, body: '' }));
  await page.route((u) => /^\/(he\/|fonts\/|hub|first-reading\.js|print-btn\.js|icons\.svg)/.test(u.pathname), (route) => {
    const p = new URL(route.request().url()).pathname, file = join(DIST, p.endsWith('/') ? `${p}index.html` : p);
    return existsSync(file) ? route.fulfill({ status: 200, contentType: TYPES[extname(file)] || 'application/octet-stream', body: readFileSync(file) }) : route.continue();
  });
  // the sounds are counted, not played: a clip ends when the test says so
  await page.addInitScript(() => {
    window.__a = [];
    window.Audio = class { constructor(s) { this.src = s; window.__a.push(this); } play() { this.on = true; return Promise.resolve(); } pause() { this.on = false; } };
  });
});

const faults = (page) => page.evaluate(() => {
  const bad = [], seen = (e) => e.getClientRects().length > 0;
  if (document.documentElement.scrollWidth > innerWidth) bad.push('the page is wider than the screen');
  for (const e of [...document.querySelectorAll('main a, main button')].filter(seen)) {
    e.scrollIntoView({ block: 'center' });
    const r = e.getBoundingClientRect(), n = e.textContent.trim().slice(0, 24), word = e.matches('.fw');
    if (r.left < 0 || r.right > innerWidth) bad.push(`off the side: ${n}`);
    if (r.height < 43.5 || r.width < (word ? 29.5 : 43.5)) bad.push(`too small: ${n} ${Math.round(r.width)}x${Math.round(r.height)}`);
    if (e.scrollWidth > e.clientWidth + 1) bad.push(`cut off: ${n}`);
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!top || !e.contains(top)) bad.push(`under something: ${n}`);
  }
  scrollTo(0, 0);
  return bad;
});
const shot = async (page, n) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/stories-${n}.png` }); };

for (const [width, height] of [[320, 568], [360, 640], [1366, 768]]) {
  test(`${width}x${height}: nothing cut off, covered or too small; the first story starts on the first screen`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(PAGE); await page.evaluate(() => document.fonts.ready);
    await shot(page, `${width}-top`);
    expect(await faults(page)).toEqual([]);
    expect(await page.evaluate(() => document.querySelector('.fr h2').getBoundingClientRect().bottom), 'the title of the first story').toBeLessThanOrEqual(height);
    // Hebrew runs from the right, the English of a story from the left
    const at = await page.evaluate(() => { const c = document.querySelector('.fr').getBoundingClientRect(), t = document.querySelector('.fr .fw').getBoundingClientRect(); return { dir: getComputedStyle(document.querySelector('.fr .sub')).direction, gap: t.left - c.left }; });
    expect(at.dir).toBe('rtl'); expect(at.gap).toBeLessThan(40);
    if (SHOTS) { await page.locator('#the-cat-in-the-bag').scrollIntoViewIfNeeded(); await page.screenshot({ path: `${SHOTS}/stories-${width}-all.png`, fullPage: true }); }
  });
}

test('...and that look sees a planted fault', async ({ page }) => {
  await page.goto(PAGE);
  await page.addStyleTag({ content: '#my-phone .fw{min-height:20px;padding:0;font-size:12px}#a-big-fin .txt{position:relative}#a-big-fin .txt::after{content:"";position:absolute;inset:0;background:#fff}' });
  const bad = (await faults(page)).join('\n');
  expect(bad).toMatch(/too small: phone/); expect(bad).toMatch(/under something: fin/);
});

test('by touch: a word says itself and lights up, a story lights up line by line, a second tap stops it', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto(PAGE);
  const story = page.locator('#the-cat-in-the-bag'), sounds = () => page.evaluate(() => window.__a.map((a) => [a.src.split('/').pop(), !!a.on]));
  await story.locator('.fw', { hasText: 'man' }).first().tap();
  expect(await sounds()).toEqual([['man.mp3', true]]);
  await expect(story.locator('.fw.sel')).toHaveText('man');
  const play = story.locator('[data-play]');
  await play.tap();
  await expect(play.locator('.ic')).toBeHidden(); // no play sign on a button that stops
  await expect(play).toHaveText('עצירה'); await expect(story.locator('.snt.on')).toHaveText('A man has a cat.');
  await expect(story.locator('.fw.sel')).toHaveCount(0);
  await page.evaluate(() => window.__a.at(-1).onended());
  await expect(story.locator('.snt.on')).toHaveText('The cat has a hat.');
  await shot(page, '360-playing');
  expect((await sounds()).filter(([, on]) => on)).toHaveLength(1); // one voice at a time
  await play.tap();
  await expect(play).toHaveText('הקשיבו לסיפור'); await expect(story.locator('.snt.on')).toHaveCount(0);
  expect((await sounds()).filter(([, on]) => on)).toHaveLength(0);
});

test('on paper: two stories to a page, English from the left, no buttons', async ({ page }) => {
  await page.goto(PAGE); await page.emulateMedia({ media: 'print' });
  const m = await page.evaluate(() => ({ n: document.querySelectorAll('.fr-print').length, seen: [...document.querySelectorAll('button, .chips, h1, .crawl-mesh, .hh')].filter((e) => e.getClientRects().length).length, align: getComputedStyle(document.querySelector('.fr-print .en')).textAlign }));
  expect(m).toEqual({ n: 10, seen: 0, align: 'left' });
  if (SHOTS) await page.pdf({ path: `${SHOTS}/stories.pdf`, preferCSSPageSize: true });
});

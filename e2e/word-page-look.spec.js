// The word page in the look of the hub (scripts/word-page-look.mjs), as built, from dist/ (run `npm run build` first). For a
// child on a phone: the logo and the site's own header, "Hear" as the first thing to tap, an answer you can see to a right and
// a wrong tap, and the one big link after them. Every word page has this look; all of them at four widths: word-page-fit.spec.js.
import { test, expect } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { WORDS } from '../src/data/words.js';
import { PAGES_HOLD } from '../src/data/pagesHold.js';
import { WORD_PAGE_LOOK } from '../scripts/word-page-look.mjs';

const DIST = join(process.cwd(), 'dist');
const CAT = '/vocabulary/animals/cat/';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const built = (p) => readFileSync(join(DIST, p, 'index.html'), 'utf8');

test.skip(({ browserName, isMobile }) => browserName !== 'chromium' || isMobile, 'sizes are set per test');
test.beforeEach(async ({ page }) => {
  test.skip(!existsSync(join(DIST, CAT, 'index.html')), 'run npm run build first');
  await page.route('**/api/**', (r) => r.fulfill({ status: 204, body: '' }));
  await page.route((u) => /^\/(vocabulary|thumbs|images|fonts)\/|^\/(vocab-quiz|word-mem|land-beacon)\.js$|^\/icons\.svg$/.test(u.pathname), (route) => {
    const p = new URL(route.request().url()).pathname;
    const file = join(DIST, p.endsWith('/') ? p + 'index.html' : p);
    if (!existsSync(file)) return route.fulfill({ status: 404, body: 'not found' });
    return route.fulfill({ status: 200, contentType: TYPES[extname(file)] || 'application/octet-stream', body: readFileSync(file) });
  });
  await page.addInitScript(() => {
    window.__cls = 0; window.__said = [];
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    window.Audio = class { constructor(src) { window.__said.push(src); } play() { return Promise.resolve(); } pause() {} };
  });
});

const top = (page, sel) => page.locator(sel).first().evaluate((e) => e.getBoundingClientRect().top + window.scrollY);

for (const [w, h] of [[360, 740], [390, 844], [1366, 768]]) {
  test(`cat at ${w}x${h}: logo and shared header, Hear first, quick check, then the big link`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto(CAT, { waitUntil: 'load' });
    await expect(page.locator('header.hh .logo svg')).toBeVisible();
    const inner = (html) => html.match(/<header class="hh">[\s\S]*?<\/header>/)?.[0];
    expect(inner(built(CAT))).toBe(inner(built('/'))); // the header of the home page itself
    await expect(page.locator('.site-head')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('cat');
    // the first button of the page content, whole in the first view, and as tall as the game buttons
    const first = page.locator('main button, main .btn').first();
    await expect(first).toHaveText(/Hear “cat”/);
    const box = await first.boundingBox();
    expect(box.y + box.height).toBeLessThanOrEqual(h);
    expect(box.height).toBeGreaterThanOrEqual(56);
    await expect(page.locator('.wa-voice')).toHaveText('computer voice');
    const [hear, quiz, link] = [await top(page, '.wa-hear'), await top(page, '.mini-quiz'), await top(page, '.wa-cta .btn')];
    expect(hear).toBeLessThan(link);
    expect(quiz).toBeLessThan(link);
    await expect(page.locator('.wa-cta .btn')).toHaveText('Practice Animals');
    expect(built(CAT)).not.toContain('Practise');
    // the page fits, nothing jumps, a finger hits everything
    const m = await page.evaluate(() => ({
      wide: document.documentElement.scrollWidth - window.innerWidth, cls: window.__cls,
      small: [...document.querySelectorAll('main a, main button, header a, .wl-foot a')].filter((e) => !e.closest('p, details, figcaption'))
        .map((e) => [e.outerHTML.slice(0, 80), e.getBoundingClientRect()]).filter(([, r]) => r.width > 0 && r.height < 43.5).map(([s]) => s),
    }));
    expect(m.wide).toBeLessThanOrEqual(0);
    expect(m.cls).toBeLessThan(0.02);
    expect(m.small).toEqual([]);
  });
}

test('a wrong and a right tap both show and say what happened', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto(CAT);
  await page.locator('.wa-hear').click();
  expect(await page.evaluate(() => window.__said)).toEqual(['/audio/cat.mp3']);
  const [right, wrong] = [page.locator('.mq-opt[data-k="cat"]'), page.locator('.mq-opt:not([data-k="cat"])').first()];
  const border = (l) => l.evaluate((e) => getComputedStyle(e).borderTopColor);
  await expect(page.locator('.mq-note, .mq-yay').filter({ visible: true })).toHaveCount(0);
  await wrong.click();
  await expect(page.locator('.mq-note')).toBeInViewport();
  await expect(page.locator('.mq-note')).toHaveText('Not this one. Try again.');
  expect(await border(wrong)).toBe('rgb(163, 58, 18)');
  await page.waitForTimeout(800);
  await expect(wrong).toHaveClass(/mq-no/); // the mark stays; the shake is over
  await right.click();
  await expect(page.locator('.mq-note')).toBeHidden();
  await expect(page.locator('.mq-yay')).toBeInViewport();
  expect(await border(right)).toBe('rgb(23, 105, 58)');
  // one big link onward, not two to the same place
  await expect(page.locator('.mq-cta')).toBeInViewport();
  await expect(page.locator('.wa-cta')).toBeHidden();
});

test('every word page has the look, and none is left on the plain page', async () => {
  expect(WORD_PAGE_LOOK).toBe('all');
  const faults = WORDS.filter((w) => !PAGES_HOLD.has(w.id)).filter((w) => {
    const html = built(`/vocabulary/${w.category}/${w.id}/`);
    return !html.includes('<header class="hh"><a class="logo"') || (html.match(/<h1[ >]/g) || []).length !== 1 || !html.includes('>computer voice<') || html.includes('wa-band') || /practise/i.test(html);
  });
  expect(faults.map((w) => w.id)).toEqual([]);
});

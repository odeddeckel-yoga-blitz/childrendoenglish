import { test, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { TNUFA6_HOLD, TNUFA_WORD_CHECKS, TNUFA_READINGS, TNUFA_PHRASE_SETS } from '../src/data/tnufa6.js';

// I482: the Tnufa grade 6 practice (/he/tnufa-6-english/, scripts/build-tnufa6-pages.mjs). Static pages built into
// dist/ by `npm run build` (vite dev doesn't serve them): served from dist/, like printables-es.spec.
const DIST = join(process.cwd(), 'dist');
const BASE = '/he/tnufa-6-english/';
const STATIC = /^\/he\/(tnufa-6-english|grade-6)\//;
const PAGES = [BASE, ...[...TNUFA_WORD_CHECKS, ...TNUFA_READINGS, ...TNUFA_PHRASE_SETS].map((x) => `${BASE}${x.slug}/`)];

test.beforeEach(async ({ page }) => {
  test.skip(!existsSync(join(DIST, 'he', 'tnufa-6-english', 'index.html')), 'run npm run build first');
  await page.route((url) => STATIC.test(url.pathname), (route) => {
    const p = new URL(route.request().url()).pathname;
    const file = join(DIST, p.endsWith('/') ? p + 'index.html' : p);
    if (!existsSync(file)) return route.fulfill({ status: 404, body: 'not found' });
    route.fulfill({ status: 200, contentType: 'text/html', body: readFileSync(file) });
  });
  await page.route('**/api/land**', (route) => route.fulfill({ status: 204, body: '' }));
});

for (const path of PAGES) {
  test(`${path}: Hebrew RTL, self canonical, noindex while held, pictures load, no sideways scroll, taps >= 44 px`, async ({ page }) => {
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'he');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://childrendoenglish.com${path}`);
    // held (TNUFA6_HOLD): noindex,nofollow until the owner's Hebrew read + push OK; indexable after the ship commit
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', TNUFA6_HOLD ? /^noindex/ : /^index/);
    await expect(page.locator('.not-affiliated')).toContainText('אינו קשור');
    await page.evaluate(() => { document.querySelectorAll('img[loading=lazy]').forEach((i) => { i.loading = 'eager'; }); });
    await page.evaluate(() => Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; })))));
    expect(await page.evaluate(() => [...document.querySelectorAll('main img')].filter((i) => !i.naturalWidth).map((i) => i.getAttribute('src')))).toEqual([]);
    expect(await page.evaluate(() => document.scrollingElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    const small = await page.evaluate(() => [...document.querySelectorAll('main a, main button, main summary, .breadcrumb a')]
      .map((e) => [e, e.getBoundingClientRect()]).filter(([, r]) => r.width && r.height && (r.height < 44 || r.width < 44))
      .map(([e, r]) => `${e.textContent.trim().slice(0, 30)} ${Math.round(r.width)}x${Math.round(r.height)}`));
    expect(small).toEqual([]);
    expect(errs).toEqual([]);
  });
}

test('a word check: 10 questions, a wrong pick stays marked, the first-try score shows on the landing', async ({ page }) => {
  await page.goto(`${BASE}words-animals/`);
  const qs = page.locator('.q');
  await expect(qs).toHaveCount(10);
  await expect(page.locator('.q.pic img')).toHaveCount(8);
  // the picture's alt text must not name the answer
  for (const alt of await page.locator('.q.pic img').evaluateAll((els) => els.map((e) => e.alt))) expect(alt).not.toMatch(/[A-Za-z]/);
  const wrong = qs.nth(0).locator('.opt:not([data-ok])').first();
  await wrong.click();
  await expect(wrong).toHaveClass(/bad/);
  await expect(qs.nth(0).locator('.fb')).toHaveText('לא בדיוק. נסו שוב.');
  for (let i = 0; i < 10; i++) await qs.nth(i).locator('.opt[data-ok]').click();
  await expect(page.locator('#read-score')).toContainText('9/10');
  await page.goto(BASE);
  await expect(page.locator('[data-t6="t6-words-animals"] .t6-score')).toContainText('9/10');
  await expect(page.locator('#t6-status')).toContainText('1');
  await expect(page.locator('#t6-status a')).toHaveCount(0); // 90% first try: nothing to repeat
});

test('a weak practice is named on the landing, with a link back to it', async ({ page }) => {
  await page.goto(`${BASE}phrases-time-and-place/`);
  const qs = page.locator('.q');
  for (let i = 0; i < 10; i++) {
    if (i < 5) await qs.nth(i).locator('.opt:not([data-ok])').first().click();
    await qs.nth(i).locator('.opt[data-ok]').click();
  }
  await expect(page.locator('#read-score')).toContainText('5/10');
  await page.goto(BASE);
  const weak = page.locator('#t6-status a');
  await expect(weak).toContainText('זמן ומקום');
  await expect(weak).toHaveAttribute('href', `${BASE}phrases-time-and-place/`);
});

test('a reading: 5 questions with 4 options; print shows only the sheet and a key that matches the page', async ({ page }) => {
  await page.goto(`${BASE}reading-story-lost-key/`);
  await expect(page.locator('.q')).toHaveCount(5);
  await expect(page.locator('.q').first().locator('.opt')).toHaveCount(4);
  const onPage = await page.locator('.q').evaluateAll((qs) => qs.map((q) => [...q.querySelectorAll('.opt')].findIndex((o) => o.dataset.ok)));
  const key = await page.locator('.key li').evaluateAll((els) => els.map((e) => 'abcd'.indexOf(e.dataset.key)));
  expect(key).toEqual(onPage);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.hero')).toBeHidden();
  await expect(page.locator('.psheet')).toHaveCount(2);
  await expect(page.locator('.psheet').first()).toBeVisible();
});

test('a reading ends with a writing task; its one model answer stays closed until asked for, and prints in the key', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}reading-story-lost-key/`);
  const r = TNUFA_READINGS.find((x) => x.slug === 'reading-story-lost-key');
  await expect(page.locator('.t6-write .qt').first()).toHaveText(r.write.task);
  await page.locator('#t6-w').fill('He can put it on a string.');
  const model = page.locator('.t6-model .qt');
  await expect(model).toBeHidden();
  await page.locator('.t6-model summary').click();
  await expect(model).toHaveText(r.write.model);
  await expect(page.locator('.key')).toContainText(r.write.model);
});

test('the /he/ home links the landing only once the hold is off', async () => {
  test.skip(!existsSync(join(DIST, 'he', 'index.html')), 'run npm run build first');
  const html = readFileSync(join(DIST, 'he', 'index.html'), 'utf-8');
  expect(html.includes(`href="${BASE}"`)).toBe(!TNUFA6_HOLD);
});

test('the grade 6 page links to the practice', async ({ page }) => {
  await page.goto('/he/grade-6/');
  await expect(page.locator(`a[href="${BASE}"]`)).toHaveCount(TNUFA6_HOLD ? 0 : 1);
});

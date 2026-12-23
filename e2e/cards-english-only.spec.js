import { test, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';

// The 13 English flashcard pages and their hub show and promise no Hebrew (owner 12-23). Static pages from dist/.
const SETS = ['animals', 'food', 'home', 'transport', 'nature', 'colors', 'numbers', 'clothing', 'school', 'sports', 'feelings', 'everyday', 'toys'];
const HEB = /[֐-׿]/;
const file = (p) => `dist${p}index.html`;

test.beforeEach(async ({ page }) => {
  test.skip(!existsSync(file('/printable-flashcards/food/')), 'run npm run build first');
  await page.route((url) => /^\/printable-flashcards\//.test(url.pathname), (route) => {
    const f = file(new URL(route.request().url()).pathname);
    route.fulfill(existsSync(f) ? { status: 200, contentType: 'text/html', body: readFileSync(f) } : { status: 404, body: 'not found' });
  });
  await page.route('**/api/land**', (route) => route.fulfill({ status: 204, body: '' }));
});

for (const s of SETS) {
  test(`${s}: cards, text and search description have no Hebrew; the Hebrew set is one tap away`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/printable-flashcards/${s}/?internal=1`);
    expect(await page.locator('.flashcard').count()).toBeGreaterThan(20);
    expect(await page.locator('.container .grid').innerText()).not.toMatch(HEB);
    expect(await page.locator('#sheet-data').textContent()).not.toMatch(HEB);
    for (const text of [await page.locator('meta[name=description]').getAttribute('content'), await page.locator('.answer-first').innerText(), await page.locator('.glance').innerText(),
      (await page.locator('script[type="application/ld+json"]').allTextContents()).join(' ')]) expect(text).not.toMatch(/Hebrew/);
    await expect(page.locator(`.lang-variant a[href="/printable-flashcards/${s}/hebrew/"]`)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

test('the hub promises no Hebrew on the English cards; the Hebrew cards still have it', async ({ page }) => {
  const hub = readFileSync(file('/printable-flashcards/'), 'utf8');
  expect(hub).not.toMatch(/Hebrew translation/);
  await page.goto('/printable-flashcards/food/hebrew/');
  expect(await page.locator('.flashcard').first().innerText()).toMatch(HEB);
});

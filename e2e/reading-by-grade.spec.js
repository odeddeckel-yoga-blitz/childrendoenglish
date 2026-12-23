import { test, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';

// The Hebrew reading hub sorted by grade (A2802). Static pages from dist/ (run `npm run build` first).
const html = (p) => readFileSync(`dist/${p}/index.html`, 'utf8');

test.beforeEach(async ({ page }) => {
  await page.route((url) => /^\/band-1\/reading\/$/.test(url.pathname), (route) => {
    const file = `dist${new URL(route.request().url()).pathname}index.html`;
    route.fulfill(existsSync(file) ? { status: 200, contentType: 'text/html', body: readFileSync(file) } : { status: 404, body: 'not found' });
  });
  await page.route('**/api/land**', (route) => route.fulfill({ status: 204, body: '' }));
});

test('Hebrew hub: 4 grade headings, all 23 texts once, old level anchors still there, no sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/band-1/reading/?internal=1');
  await expect(page).toHaveTitle(/טקסטים באנגלית עם שאלות/);
  await expect(page.locator('h1')).toContainText('טקסטים באנגלית');
  await expect(page.locator('section.grade > h2')).toHaveCount(4);
  // "ג׳–ו׳" stays on one line, and the note does not touch the first grade heading (both were wrong on a phone, 12-23)
  expect(await page.locator('h1 .nb').evaluate((e) => e.getClientRects().length)).toBe(1);
  const noteEnd = await page.locator('.grade-note').evaluate((e) => e.getBoundingClientRect().bottom);
  const headTop = await page.locator('#grade-3-h').evaluate((e) => e.getBoundingClientRect().top);
  expect(headTop - noteEnd).toBeGreaterThanOrEqual(16);
  const links = await page.locator('section.grade a.unit-card').evaluateAll((a) => a.map((x) => x.getAttribute('href')));
  expect(links).toHaveLength(23);
  expect(new Set(links).size).toBe(23);
  for (let n = 1; n <= 5; n++) await expect(page.locator(`#level-${n}`)).toHaveCount(1);
  await page.locator('a.lvl[href="#grade-5"]').click();
  await expect(page.locator('#grade-5')).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('the Spanish hub keeps its levels and says nothing about grades', () => {
  const h = html('es/lecturas');
  expect(h).toContain('id="level-5"');
  expect(h).not.toContain('id="grade-');
});

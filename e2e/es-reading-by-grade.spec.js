import { test, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';

// The Spanish reading hub sorted by primary grade (A2846). Static pages from dist/ (run `npm run build` first).
test.beforeEach(async ({ page }) => {
  await page.route((url) => /^\/es\/lecturas\//.test(url.pathname), (route) => {
    const file = `dist${new URL(route.request().url()).pathname}index.html`;
    route.fulfill(existsSync(file) ? { status: 200, contentType: 'text/html', body: readFileSync(file) } : { status: 404, body: 'not found' });
  });
  await page.route('**/api/land**', (route) => route.fulfill({ status: 204, body: '' }));
});

for (const width of [360, 1366]) {
  test(`Spanish hub at ${width} px: 5 grade headings, 23 texts once, title and H1 as before, no sideways scroll`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/es/lecturas/?internal=1');
    await expect(page).toHaveTitle(/^23 lecturas cortas en inglés para niños, en 5 niveles, con audio y preguntas/);
    await expect(page.locator('h1')).toHaveText('Lecturas cortas en inglés');
    await expect(page.locator('section.grade > h2')).toHaveText([/primero y segundo de primaria \(1\.º y 2\.º grado\)/, /tercero de primaria/, /cuarto de primaria/, /quinto de primaria/, /sexto de primaria \(6\.º grado\)/]);
    const links = await page.locator('section.grade a.unit-card').evaluateAll((a) => a.map((x) => x.getAttribute('href')));
    expect(links).toHaveLength(23);
    expect(new Set(links).size).toBe(23);
    for (const n of [1, 2, 3, 4, 5]) await expect(page.locator(`#level-${n}`)).toHaveCount(1);   // old links to a level still land
    for (const a of await page.locator('nav.levels a').all()) {
      expect((await a.boundingBox()).height).toBeGreaterThanOrEqual(44);
      await expect(page.locator(await a.getAttribute('href'))).toHaveCount(1);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

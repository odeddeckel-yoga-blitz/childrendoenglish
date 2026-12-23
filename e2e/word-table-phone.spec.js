import { test, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';

// Every page with a word table fits a 360 and a 320 px phone, also with a wide font (Android and Linux fonts are wider than
// this Mac's). Measured on the table itself against the width asked for: phone emulation widens the page and hides the fault.
const PAGES = ['/he/grade-1/', '/he/grade-2/', '/he/grade-3/', '/he/grade-4/', '/he/grade-5/', '/he/grade-6/', '/he/english-words/numbers-1-100/', '/he/english-words/days-of-the-week/',
  '/band-1/animals/', '/band-1/everyday/', '/units/jet-1/unit-1/', '/units/fantastic-five/unit-1/', '/ar/units/jet-1/unit-1/', '/he/tnufa-6-english/words-animals/'];
const built = (p) => existsSync(`dist${p}index.html`) && readFileSync(`dist${p}index.html`, 'utf8').includes('class="words"');

test('the list still names real pages with a word table', () => {
  test.skip(!existsSync('dist/index.html'), 'run npm run build first');
  expect(PAGES.filter(built).length).toBe(PAGES.length);
});
for (const width of [360, 320]) {
  test(`word tables fit ${width} px with a wide font`, async ({ page }) => {
    test.skip(!existsSync('dist/index.html'), 'run npm run build first');
    await page.route('**/api/land**', (route) => route.fulfill({ status: 204, body: '' }));
    await page.route((url) => PAGES.includes(url.pathname), (route) => route.fulfill({ status: 200, contentType: 'text/html', body: readFileSync(`dist${new URL(route.request().url()).pathname}index.html`) }));
    await page.setViewportSize({ width, height: 740 });
    const wide = [];
    for (const p of PAGES.filter(built)) {
      await page.goto(`${p}?internal=1`);
      await page.addStyleTag({ content: '*{font-family:Verdana,"DejaVu Sans",sans-serif !important}' });
      const over = await page.evaluate((w) => Math.max(...[...document.querySelectorAll('table.words')].map((t) => { const r = t.getBoundingClientRect(); return Math.max(r.right - w, -r.left); })), width);
      if (over > 0.5) wide.push(`${p} ${Math.round(over)} px`);
    }
    expect(wide).toEqual([]);
  });
}

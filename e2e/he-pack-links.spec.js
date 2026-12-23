import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

// Pack repair (A2802): /he/ links the print packs, a title promises only what the pack prints, and the practice test
// fits one page with its key. Static pages from dist/ (run `npm run build` first).
const html = (p) => readFileSync(`dist/${p}/index.html`, 'utf8');
const base = 'dist/he/printables';

test.beforeEach(async ({ page }) => {
  await page.route((url) => /^\/he\/(printables\/.*)?$/.test(url.pathname), (route) => {
    const file = `dist${new URL(route.request().url()).pathname}index.html`;
    route.fulfill(existsSync(file) ? { status: 200, contentType: 'text/html', body: readFileSync(file) } : { status: 404, body: 'not found' });
  });
  await page.route('**/api/land**', (route) => route.fulfill({ status: 204, body: '' }));
});

test('/he/ links the six grade packs and the pack hub', () => {
  const h = html('he');
  const row = h.slice(h.indexOf('id="packs"'), h.indexOf('</nav>', h.indexOf('id="packs"')));
  for (let n = 1; n <= 6; n++) expect(row).toContain(`href="/he/printables/grade-${n}/"`);
  expect(row).toContain('href="/he/printables/"');
});

test('a pack title says word search or test exactly when the pack has one', () => {
  test.skip(!existsSync(base), 'needs a build');
  const dirs = readdirSync(base, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  expect(dirs.length).toBeGreaterThanOrEqual(34);
  for (const d of dirs) {
    const h = html(`he/printables/${d}`), title = h.match(/<title>([^<]*)/)[1];
    expect(title.includes('תפזורת'), `${d}: ${title}`).toBe(h.includes('id="pk-search"'));
    expect(title.includes('מבחן'), `${d}: ${title}`).toBe(h.includes('id="pk-exam"'));
    expect(title, d).toContain('דפי עבודה');
    expect(title.replace(' | Children Do English', '').length, `${d}: ${title}`).toBeLessThanOrEqual(65);
  }
});

for (const [n, pages] of [[3, 5], [4, 6], [5, 6], [6, 5]]) {
  test(`grade ${n} pack prints on exactly ${pages} pages, as its button says`, async ({ page }) => {
    await page.goto(`/he/printables/grade-${n}/?internal=1`);
    await expect(page.locator('.print-btn')).toContainText(`${pages} עמודים`);
    await expect(page.locator('.pk-sheet')).toHaveCount(pages);
    await page.evaluate(() => Promise.all([...document.images].map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); })));
    const pdf = (await page.pdf({ format: 'A4', preferCSSPageSize: true })).toString('latin1');
    expect((pdf.match(/\/Type\s*\/Page\b(?!s)/g) || []).length).toBe(pages);
  });
}

test('grade 4 and 5: the printed key marks the option that is right on the sheet', async ({ page }) => {
  for (const n of [4, 5]) {
    await page.goto(`/he/printables/grade-${n}/?internal=1`);
    const r = await page.evaluate(() => {
      const cards = new Map([...document.querySelectorAll('.pk-card')].map((c) => [c.querySelector('.pk-en').textContent, c.querySelector('.pk-gl').textContent]));
      const rows = [...document.querySelectorAll('.pk-exam > div')], key = [...document.querySelectorAll('.pk-exam-key li')];
      return rows.map((d, i) => ({ want: cards.get(d.dataset.word), got: d.querySelectorAll('.pk-opts span')[+key[i].dataset.ok].textContent.slice(3) }));
    });
    expect(r).toHaveLength(10);
    for (const x of r) expect(x.got).toBe(x.want);
    expect(await page.locator('.pk-exam-qkey li').count()).toBe(3);
    // on paper the number must stand next to its answer (the list is English inside a Hebrew page; 12-23 it was a column away)
    await page.emulateMedia({ media: 'print' });
    const gaps = await page.locator('.pk-exam-qkey li').evaluateAll((l) => l.map((li) => {
      const g = document.createRange(); g.selectNodeContents(li);
      return g.getBoundingClientRect().left - li.getBoundingClientRect().left;
    }));
    for (const g of gaps) expect(g).toBeLessThan(8);
    await page.emulateMedia({ media: 'screen' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});

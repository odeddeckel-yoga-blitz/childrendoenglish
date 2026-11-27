import { test, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { TOPIC_PACKS, LETTER_GROUPS, EARLY_GRADES, letterPackPath, topicPackPath, earlyPackPath, HE_PACKS_WAVE2_INDEX, HE_PACKS_ES_HREFLANG } from '../scripts/build-he-packs-wave2.mjs';

// Printable packs wave 2 (idea I559, branch feat/he-packs-wave2-1127): grades 1–2, 12 topic packs, 5 letter packs under
// /he/printables/, plus the hub and the pages that link them. Static pages from dist/ (run `npm run build` first).
// Run on the phone project: CI=1 npx playwright test e2e/printables-he-wave2.spec.js --project=mobile
const DIST = join(process.cwd(), 'dist');
const STATIC = /^\/(he\/(printables|english-games|english-words)|es\/fichas)\//;
const html = (p) => readFileSync(join(DIST, p, 'index.html'), 'utf8');
const EARLY = EARLY_GRADES.map(earlyPackPath), TOPICS = TOPIC_PACKS.map(topicPackPath), LETTERS = LETTER_GROUPS.map(letterPackPath);
const PACKS = [...EARLY.map((p) => [p, 5]), ...TOPICS.map((p) => [p, 5]), ...LETTERS.map((p) => [p, 4])];

test.beforeEach(async ({ page }) => {
  test.skip(!existsSync(join(DIST, 'he', 'printables', 'grade-1', 'index.html')), 'run npm run build first');
  await page.route((url) => STATIC.test(url.pathname), (route) => {
    const p = new URL(route.request().url()).pathname;
    const file = join(DIST, p.endsWith('/') ? p + 'index.html' : p);
    if (!existsSync(file)) return route.fulfill({ status: 404, body: 'not found' });
    route.fulfill({ status: 200, contentType: 'text/html', body: readFileSync(file) });
  });
  await page.route('**/api/land**', (route) => route.fulfill({ status: 204, body: '' }));
});

for (const [path, pages] of [['/he/printables/', 0], ...PACKS]) {
  test(`${path}: Hebrew RTL, pictures load, self canonical, no sideways scroll${pages ? `, prints on ${pages} A4 pages` : ''}`, async ({ page }) => {
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'he');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://childrendoenglish.com${path}`);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', HE_PACKS_WAVE2_INDEX ? /^index/ : /noindex/);
    await page.evaluate(() => { document.querySelectorAll('img[loading=lazy]').forEach((i) => { i.loading = 'eager'; }); });
    await page.evaluate(() => Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; })))));
    expect(await page.evaluate(() => [...document.querySelectorAll('main img')].filter((i) => !i.naturalWidth).map((i) => i.getAttribute('src')))).toEqual([]);
    expect(await page.evaluate(() => document.scrollingElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    expect(errs).toEqual([]);
    if (!pages) return;
    // print: only the sheets show, and the PDF has exactly one A4 page per sheet
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.pk-tools')).toBeHidden();
    await expect(page.locator('.hero')).toBeHidden();
    await expect(page.locator('.pk-sheet')).toHaveCount(pages);
    const pdf = (await page.pdf({ format: 'A4', preferCSSPageSize: true, printBackground: true })).toString('latin1');
    expect((pdf.match(/\/Type\s*\/Page[^s]/g) || []).length).toBe(pages);
  });
}

test('a topic pack: the key matches the matching sheet; hreflang he ↔ es both ways', async ({ page }) => {
  await page.goto('/he/printables/animals/');
  const rows = await page.locator('#pk-match .pk-col.l .pk-item').evaluateAll((els) => els.map((e) => [e.dataset.n, e.dataset.word]));
  expect(rows).toHaveLength(8);
  for (const [n, word] of rows) {
    const letter = await page.locator(`#pk-key li[data-n="${n}"]`).getAttribute('data-letter');
    await expect(page.locator(`#pk-match .pk-col.r .pk-item[data-letter="${letter}"]`)).toHaveAttribute('data-word', word);
  }
  await expect(page.locator('.pk-label').first()).toContainText('חיות');
  // /es is frozen to 12-31: while HE_PACKS_ES_HREFLANG is false there is no pair and no head change on /es pages.
  for (const cat of TOPIC_PACKS) {
    if (HE_PACKS_ES_HREFLANG) {
      expect(html(`he/printables/${cat}`)).toContain(`hreflang="es" href="https://childrendoenglish.com/es/fichas/${cat}/"`);
      expect(html(`es/fichas/${cat}`)).toContain(`hreflang="he" href="https://childrendoenglish.com/he/printables/${cat}/"`);
    } else {
      expect(html(`he/printables/${cat}`)).not.toMatch(/<link rel="alternate" hreflang="es"/);
      expect(html(`es/fichas/${cat}`)).not.toMatch(/<link rel="alternate" hreflang="he"/);
    }
  }
  // no twin, no hreflang: grades 1–2, letters, and the Spanish topic without a Hebrew pack
  for (const p of [...EARLY, ...LETTERS]) expect(html(p.slice(1, -1))).not.toMatch(/<link rel="alternate" hreflang/);
  expect(html('es/fichas/clothing')).not.toMatch(/<link rel="alternate" hreflang/);
});

test('a grade 1 pack: big pictures, the key matches the pictures, the circled word and the missing letter', async ({ page }) => {
  await page.goto('/he/printables/grade-1/');
  const rows = await page.locator('#pk-match .ek-col.l .ek-item').evaluateAll((els) => els.map((e) => [e.dataset.n, e.dataset.word]));
  expect(rows).toHaveLength(6);
  for (const [n, word] of rows) {
    const letter = await page.locator(`#pk-key li[data-n="${n}"]`).getAttribute('data-letter');
    await expect(page.locator(`#pk-match .ek-col.r .ek-item[data-letter="${letter}"]`)).toHaveAttribute('data-word', word);
  }
  const circled = await page.locator('#pk-circle .ek-row').evaluateAll((els) => els.map((e) => e.querySelectorAll('.ek-opts span')[+e.dataset.ok].textContent === e.dataset.word));
  expect(circled).toHaveLength(8);
  expect(circled.every(Boolean)).toBe(true);
  // grade 1 blanks the first letter
  const blanks = await page.locator('#pk-missing .ek-row').evaluateAll((els) => els.map((e) => [e.dataset.pos, e.querySelector('.ek-lt').textContent]));
  expect(blanks.every(([pos, first]) => pos === '0' && first === '')).toBe(true);
  expect(await page.locator('#pk-match .ek-col.r img').count()).toBe(6);
  await expect(page.locator('.pk-label').first()).toContainText('כיתה א׳');
});

test('a letters pack: no pictures, every capital has its small letter, the key counts match the rows', async ({ page }) => {
  await page.goto('/he/printables/letters-a-e/');
  expect(await page.locator('main img').count()).toBe(0);
  const caps = await page.locator('#pk-match .lk-col.l .lk-item').evaluateAll((els) => els.map((e) => e.dataset.cap.toLowerCase()));
  const small = await page.locator('#pk-match .lk-col.r .lk-item').evaluateAll((els) => els.map((e) => e.dataset.small));
  expect([...small].sort()).toEqual([...caps].sort());
  small.forEach((s, i) => expect(s).not.toBe(caps[i]));
  for (const row of await page.locator('#pk-match .lk-crow').all()) {
    const L = await row.getAttribute('data-letter');
    const n = await row.locator('span.c').evaluateAll((els, l) => els.filter((e) => e.textContent === l).length, L);
    expect(String(n)).toBe(await row.getAttribute('data-count'));
    await expect(page.locator(`#pk-key .lk-crow[data-letter="${L}"] span.c.on`)).toHaveCount(n);
  }
  // sort: every bank word sits under its first letter in the key
  const bank = await page.locator('#pk-first .lk-bank span').allTextContents();
  const keyed = (await page.locator('#pk-key li[data-letter]').allTextContents()).flatMap((t) => t.split(':')[1].split(',').map((w) => w.trim()));
  expect([...keyed].sort()).toEqual([...bank].sort());
});

test('the pages that link wave 2: topic pages, the ABC page and the hub', async () => {
  for (const cat of TOPIC_PACKS) expect(html(`he/english-games/${cat}`)).toContain(`href="/he/printables/${cat}/"`);
  expect(html('he/english-games/clothing')).not.toContain('href="/he/printables/clothing/"');
  for (const p of LETTERS) expect(html('he/english-words/abc')).toContain(`href="${p}"`);
  const hub = html('he/printables');
  for (const [p] of PACKS) expect(hub).toContain(`href="${p}"`);
  expect(hub).toContain('href="/he/printables/jet-2-unit-3/"');   // wave 1 stays on the hub
});

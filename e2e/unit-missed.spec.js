// The words a child still misses, on a unit page (public/unit-practice.js), on a small phone and by touch: a whole round, the wrong
// answers, "only what I missed", the next visit and the clear button. The logic is in src/__tests__/unitMissed.test.js; here: nothing
// covered, cut off or too small for a finger. Reads dist/ (npm run build first).
import { test, expect } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import process from 'node:process';

const DIST = join(process.cwd(), 'dist'), PAGE = '/units/jet-1/unit-1/', KEY = 'cde_unit_missed';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
const SHOTS = process.env.CHILD_VIEW_SHOTS;
test.use({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true });

test.beforeEach(async ({ page }) => {
  test.skip(!existsSync(join(DIST, PAGE, 'index.html')), 'run npm run build first');
  test.skip(test.info().project.name !== 'mobile', 'a phone page: once is enough');
  await page.route('**/api/**', (r) => r.fulfill({ status: 204, body: '' }));
  await page.route((u) => /^\/(units\/|unit-practice\.js|word-mem\.js|icons\.svg)/.test(u.pathname), (route) => {
    const p = new URL(route.request().url()).pathname, file = join(DIST, p.endsWith('/') ? `${p}index.html` : p);
    return existsSync(file) ? route.fulfill({ status: 200, contentType: TYPES[extname(file)] || 'application/octet-stream', body: readFileSync(file) }) : route.continue();
  });
});

/** What is wrong with the practice block as it stands: a button under another one, off the side, too small, or text cut off. */
const faults = (page) => page.evaluate(() => {
  const bad = [], all = [...document.querySelectorAll('.unit-tools select, .unit-tools button, #practice button, .modes button')].filter((e) => e.offsetParent);
  const box = all.map((e) => [e, e.getBoundingClientRect()]), name = (e) => e.textContent.trim().slice(0, 30) || e.id;
  if (document.documentElement.scrollWidth > innerWidth) bad.push('the page is wider than the screen');
  for (const [e, r] of box) {
    if (r.left < 0 || r.right > innerWidth) bad.push(`off the side: ${name(e)}`);
    if (r.height < 43.5 || r.width < 43.5) bad.push(`too small: ${name(e)}`);
    if (e.scrollWidth > e.clientWidth + 1 && e.tagName !== 'SELECT') bad.push(`cut off: ${name(e)}`);
    for (const [f, q] of box) if (e !== f && r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1) bad.push(`${name(e)} on ${name(f)}`);
  }
  return [...new Set(bad)];
});
const shot = async (page, n) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/unit-${n}.png` }); };

/** One round of "hear and choose"; wrong(i) says which answers to miss. */
async function round(page, wrong = () => false, look = null) {
  for (let i = 0; i < 10 && await page.locator('#practice .opts').count(); i++) {
    const ans = await page.evaluate(() => { const o = [...document.querySelectorAll('#practice .opt')].map((b) => b.textContent); return JSON.parse(document.getElementById('unit-data').textContent).find((w) => w.opts.join() === o.join()).ans; });
    await page.locator('#practice .opt').nth(wrong(i) ? (ans + 1) % 4 : ans).tap();
    if (wrong(i)) { // the tapped answer turns red, the right one green, and the word is said in a line below
      await expect(page.locator('#practice .opt.no')).toHaveCount(1); await expect(page.locator('#practice .opt.ok')).toHaveCount(1);
      await expect(page.locator('#practice .feedback')).toHaveText(/=/);
      if (look) await look();
    }
    await page.locator('#practice .next').tap();
  }
}

test('a round with three misses, only those again, and what is left on the next visit', async ({ page }) => {
  await page.goto(PAGE);
  await page.locator('.jump-btn').tap();
  await expect(page.locator('#unit-group')).toBeVisible();
  await page.locator('#practice-h').evaluate((e) => e.scrollIntoView());
  expect(await faults(page)).toEqual([]); await shot(page, '1-start');
  await page.locator('#unit-group').selectOption('1');
  await round(page, (i) => i < 3, async () => { expect(await faults(page)).toEqual([]); await shot(page, '2-wrong'); });
  const redo = page.locator('[data-redo]');
  await expect(redo).toBeInViewport({ ratio: 1 }); expect(await faults(page)).toEqual([]); await shot(page, '3-end');
  expect(Object.values(JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY)))[0]).toHaveLength(3);
  await redo.tap();
  await round(page, (i) => i === 0);
  await page.goto('about:blank'); await page.goto(PAGE);
  await expect(page.locator('[data-left]')).toHaveText('נשארה מילה אחת לחזרה');
  await page.locator('#practice-h').evaluate((e) => e.scrollIntoView());
  expect(await faults(page)).toEqual([]); await shot(page, '4-next-visit');
  await page.locator('[data-left]').tap();
  await expect(page.locator('#practice .progress')).toHaveText('1 / 1');
  await page.locator('[data-clear]').tap();
  await expect(page.locator('.unit-left')).toBeHidden();
  expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBeNull();
});

test('...and the look at the page sees a planted fault', async ({ page }) => {
  await page.goto(PAGE);
  expect(await faults(page)).toEqual([]);
  await page.addStyleTag({ content: '.big-say{margin-bottom:-40px !important}' });
  expect((await faults(page)).join()).toMatch(/ on /);
});

import { test, expect } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';

// A child comes back (public/games/go-on.js), on a small phone and from dist/ (run `npm run build` first): the home names the place, the
// game opens there, nothing moves while the page loads, and level 1 is one tap away. The rule itself: src/__tests__/goOn.test.js.
const DIST = join(process.cwd(), 'dist');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.json': 'application/json' };
test.use({ viewport: { width: 360, height: 640 } });

const LEVEL = (l, d) => ({ l, d, t: Date.now() });
async function returning(page, go, played, lang = 'en') {
  await page.addInitScript(([g, p, l]) => {
    window.__cls = 0; window.__moved = [];
    new PerformanceObserver((li) => { for (const e of li.getEntries()) { window.__cls += e.value; window.__moved.push(`${e.value.toFixed(3)} at ${Math.round(e.startTime)}: ` + e.sources.map((s) => { const n = s.node && (s.node.nodeType === 1 ? s.node : s.node.parentElement); return `${n ? n.id || n.className || n.tagName : '?'} ${Math.round(s.previousRect.top)}>${Math.round(s.currentRect.top)}`; }).join(', ')); } }).observe({ type: 'layout-shift', buffered: true });
    if (localStorage.getItem('seeded')) return;
    localStorage.setItem('seeded', '1'); localStorage.setItem('cde_go', JSON.stringify({ '': g })); localStorage.setItem('cde_played', JSON.stringify(p)); if (l !== 'en') localStorage.setItem('cde_lang', l);
  }, [go, played, lang]);
}
// follow a card of the home. By its address, not by a click: a click may show the page the browser fetched ahead (speculation rules),
// and that one comes from the dev server, not from dist/
const follow = async (page, link) => { await expect(link).toBeVisible(); await page.goto(await link.getAttribute('href')); };
// how much a start screen moves for a first visit: in Hebrew the line under Start is English until the page is read, and shorter after
const firstVisit = async (page, url) => {
  const kept = await page.evaluate(() => { const g = localStorage.getItem('cde_go'); localStorage.removeItem('cde_go'); return g; });
  await page.goto(url); await page.waitForLoadState('load'); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300); await expect(page.locator('.cde-levels')).toHaveCount(0);
  const moved = await cls(page); await page.evaluate((g) => localStorage.setItem('cde_go', g), kept); return moved;
};
const cls = (page) => page.evaluate(() => window.__cls);
const still = async (page, most = 0.02) => expect(await cls(page), (await page.evaluate(() => window.__moved)).join(' | ')).toBeLessThan(most);   // a failure names what moved

test.beforeEach(async ({ page }) => {
  test.skip(!existsSync(join(DIST, 'games', 'opposites', 'index.html')), 'run npm run build first');
  await page.route('**/api/**', (r) => r.fulfill({ status: 204, body: '' }));
  await page.route((u) => /^\/(he\/|games\/|thumbs\/|fonts\/|images\/|audio\/|icons|hub|word-mem|land-beacon|$)/.test(u.pathname), (route) => {
    const p = new URL(route.request().url()).pathname, file = join(DIST, p.endsWith('/') ? p + 'index.html' : p);
    return existsSync(file) ? route.fulfill({ status: 200, contentType: TYPES[extname(file)] || 'application/octet-stream', body: readFileSync(file) }) : route.continue();
  });
});

for (const [lang, home, name, start, one] of [['en', '/', 'Opposites, level 3', 'Level 3', 'Level 1'], ['he', '/he/', 'Opposites, שלב 3', 'שלב 3', 'שלב 1']]) {
  test(`${lang}: the home names the place, one tap opens the game there, and nothing moves`, async ({ page }) => {
    await returning(page, { opposites: { '': LEVEL(2, [0, 1]) } }, { opposites: { t: Date.now() - 1000, n: 1, c: '' } }, lang);
    await page.goto(home); await page.waitForLoadState('load');
    const tile = page.locator('#back-r a').first();
    await expect(tile).toContainText(name); await expect(tile).toBeInViewport(); await expect(page.locator('#back-r a')).toHaveCount(2);
    await still(page);
    const to = await tile.getAttribute('href'), first = await firstVisit(page, to);
    await page.goto(to);
    await expect(page.locator('#startBtn')).toHaveText(start);
    await page.waitForFunction(() => window.OPP); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300);
    await still(page, first + 0.02);
    const row = await page.evaluate(() => { const at = (e) => e.getBoundingClientRect(); return { wide: document.documentElement.scrollWidth - innerWidth, low: Math.max(...[...document.querySelectorAll('#startBtn,.cde-levels button')].map((e) => at(e).bottom)), small: [...document.querySelectorAll('.cde-levels button')].filter((e) => at(e).width < 44 || at(e).height < 44).length, n: document.querySelectorAll('.cde-levels button').length }; });
    expect(row.wide).toBeLessThanOrEqual(0); expect(row.low).toBeLessThanOrEqual(640); expect([row.small, row.n]).toEqual([0, 3]);
    await page.locator('#startBtn').click(); expect(await page.evaluate(() => window.OPP.S.lvl)).toBe(2);
    await page.reload(); await page.getByRole('button', { name: one, exact: true }).click(); expect(await page.evaluate(() => window.OPP.S.lvl)).toBe(0);
  });
}

test('Word Memory: every topic has its place, and tapping a topic moves no topic button', async ({ page }) => {
  await returning(page, { 'word-memory': { food: LEVEL(1, [0]) } }, { 'word-memory': { t: Date.now() - 1000, n: 1, c: '' } });
  await page.goto('/'); await page.waitForLoadState('load'); await follow(page, page.locator('#back-r a', { hasText: 'Word Memory: Food, level 2' }));
  await page.waitForFunction(() => window.WM); await expect(page.locator('#startBtn')).toHaveText('Level 2'); await still(page);
  const food = page.locator('[data-topic="food"]'), was = await food.boundingBox();
  await page.locator('[data-topic="home"]').click(); await expect(page.locator('#startBtn')).toHaveText('Start'); expect(await food.boundingBox()).toEqual(was);
  await food.click(); await page.locator('#startBtn').click(); expect(await page.evaluate(() => [window.WM.S.topic, window.WM.S.lvl])).toEqual(['food', 1]);
});

test('a level really played is where the next visit starts; "Start fresh" on the home forgets it', async ({ page }) => {
  await page.goto('/games/opposites/'); await page.waitForFunction(() => window.OPP); await page.locator('#startBtn').click();
  await expect.poll(() => page.evaluate(() => { window.OPP.dbg.solveForTest(); return !!document.querySelector('#nextLevelBtn'); }), { timeout: 60000, intervals: [150] }).toBe(true);
  await page.goto('/games/opposites/'); await expect(page.locator('#startBtn')).toHaveText('Level 2');
  await page.goto('/'); await expect(page.locator('#back-r a').first()).toContainText('Opposites, level 2'); await page.locator('#fresh').click();
  await page.goto('/games/opposites/'); await expect(page.locator('#startBtn')).toHaveText('Start'); await expect(page.locator('.cde-levels')).toHaveCount(0);
});

// the games with the fullest start screens: the row of levels is whole and Start stays on the first screen
for (const [id, n] of [['read-it', 10], ['word-zapper', 8], ['category-conveyor', 8], ['spelling-forge', 8], ['sound-pairs', 7]]) {
  test(`${id}: the start screen of a child who comes back, 360 px`, async ({ page }) => {
    // the same page for a first visit and for a child who comes back: the row may add no movement of its own
    await returning(page, { [id]: { '': LEVEL(4, [0, 1, 2, 3]) } }, {});
    await page.goto(`/games/${id}/`); const first = await firstVisit(page, `/games/${id}/`);
    await page.goto(`/games/${id}/`); await page.waitForLoadState('load'); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300);
    await expect(page.locator('#startBtn')).toHaveText('Level 5'); await expect(page.locator('#startBtn')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.cde-levels button')).toHaveCount(n);
    const r = await page.evaluate(() => ({ out: [...document.querySelectorAll('.cde-levels button')].filter((e) => { const b = e.getBoundingClientRect(); return b.left < 0 || b.right > innerWidth || b.width < 44 || b.height < 44; }).length, one: document.elementFromPoint(...(() => { const b = document.querySelector('.cde-levels button').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })())?.textContent }));
    await still(page, first + 0.02); expect(r.out).toBe(0); expect(r.one).toBe('1');
  });
}

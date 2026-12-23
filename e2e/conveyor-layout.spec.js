// Category Conveyor (and Word Zapper's menu) on a phone (/review-unit 12-23). The menu and the end card were centred by an auto margin on their last item;
// that item is hidden in Hebrew and Spanish (menu) and after a run (end card), so everything fell to the bottom of the screen.
// Word Zapper has the same rule but its last item is always shown: checked here so it stays right.
import { test, expect } from '@playwright/test';

const open = async (page, lang, w, h, game = 'category-conveyor') => {
  await page.setViewportSize({ width: w, height: h });
  await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  await page.goto(`/games/${game}/index.html?lang=${lang}`);
  await page.waitForFunction(() => window.CDE_STRINGS && document.readyState === 'complete');
};
/** Free space above the first and below the last visible item of an overlay (above counts from its padding). */
const space = (page, id) => page.evaluate((i) => {
  const o = document.getElementById(i), pad = parseFloat(getComputedStyle(o).paddingTop), box = o.getBoundingClientRect();
  const kids = [...o.children].filter((k) => k.offsetParent !== null).map((k) => k.getBoundingClientRect());
  return { above: Math.min(...kids.map((k) => k.top)) - box.top - pad, below: box.bottom - Math.max(...kids.map((k) => k.bottom)) - parseFloat(getComputedStyle(o).paddingBottom) };
}, id);

for (const game of ['category-conveyor', 'word-zapper']) for (const lang of ['he', 'es']) {
  test(`${game} ${lang}: the menu stands in the middle, not at the bottom`, async ({ page }) => {
    await open(page, lang, 390, 844, game);
    const s = await space(page, 'menu');
    expect(Math.abs(s.above - s.below)).toBeLessThan(12);
  });
}
test('the end card stands in the middle, not at the bottom', async ({ page }) => {
  await open(page, 'en', 390, 844);
  await page.evaluate(() => { CC.start(); CC.dbg.state.shields = 0; });
  await page.evaluate(() => window.gameOver());
  await expect(page.locator('#over')).toBeVisible();
  const s = await space(page, 'over');
  expect(Math.abs(s.above - s.below)).toBeLessThan(12);
});
test('320 px: four bins fit, and the counters stand clear of the home button', async ({ page }) => {
  await open(page, 'he', 320, 568);
  await page.evaluate(() => { CC.start(); CC.dbg.state.level = 6; window.renderBins(); });
  const r = await page.evaluate(() => {
    const b = [...document.querySelectorAll('.bin')].map((e) => e.getBoundingClientRect());
    return { n: b.length, left: Math.min(...b.map((x) => x.left)), right: Math.max(...b.map((x) => x.right)), hud: document.getElementById('hud').getBoundingClientRect().top, pill: document.getElementById('homePill').getBoundingClientRect().bottom };
  });
  expect(r.n).toBe(4);
  expect(r.left).toBeGreaterThanOrEqual(0);
  expect(r.right).toBeLessThanOrEqual(320);
  expect(r.hud).toBeGreaterThanOrEqual(r.pill);
});

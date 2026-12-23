// Category Conveyor: a scoped ?words= set that has none of level 1's bins (animals/food) used to leave the spawn pool empty
// (pickWord TypeError at game.js:241, 1 hit 11-07..11-14). It must still start and put a card on the belt.
import { test, expect } from '@playwright/test';

test('conveyor: scoped words with none of the level-1 bins still spawn a card (no TypeError)', async ({ page }) => {
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  await page.goto('/games/category-conveyor/index.html?words=hat,shirt,shoes,dress,jacket,red,blue,green');
  await page.waitForFunction(() => window.CC && window.CDE_STRINGS);
  await page.evaluate(() => CC.start());
  await page.waitForFunction(() => CC.dbg.itemsOnBelt() > 0, null, { timeout: 8000 });
  expect(errs).toEqual([]);
});

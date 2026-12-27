// temporary, goes with the next commit: the level rule on the card as it is on origin/main
import { test, expect } from '@playwright/test';
import { Child, install, SIZES } from './lib/child-view.mjs';
test.use({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
for (const lang of ['en', 'he', 'es']) test(`old card ${lang}`, async ({ page }) => {
  test.skip(test.info().project.name !== 'mobile');
  test.setTimeout(90000);
  await install(page);
  for (const f of ['game.js', 'index.html']) await page.route(`**/games/three-blue-cats/${f}*`, async (r) => r.fulfill({ contentType: f.endsWith('js') ? 'text/javascript' : 'text/html', body: await (await fetch(`https://raw.githubusercontent.com/odeddeckel-yoga-blitz/childrendoenglish/26dc4f55342503f4aeb7c9c56fec50ce18b554b9/public/games/three-blue-cats/${f}`)).text() }));
  await page.goto(`/games/three-blue-cats/index.html?lang=${lang}`);
  await page.waitForFunction(() => window.TBC && document.querySelector('#tray .t'));
  expect(await new Child(page, 'three-blue-cats').playOn()).toBe(true);
  const found = [];
  for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); await page.waitForTimeout(90); for (const x of await page.evaluate(() => window.__cv.level())) found.push(`${width} level | ${x}`); console.log(`\nSHOT OLD-${lang}-${width} ${(await page.screenshot({ type: 'jpeg', quality: 35 })).toString('base64')}`); }
  expect(found).toEqual([]);
});

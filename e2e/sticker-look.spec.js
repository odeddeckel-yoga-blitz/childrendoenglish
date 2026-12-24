// The Sticker Album look (?look=sticker, owner 12-24) on all 19 games, in three languages and three screen sizes: Start on the
// first screen of a phone, nothing wider than the screen, nothing under the home button, stickers and name there, no errors.
import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const DIR = path.resolve('public/games');
const GAMES = fs.readdirSync(DIR).filter((d) => fs.existsSync(path.join(DIR, d, 'index.html')));
const SIZES = [[320, 568], [390, 844], [1366, 768]];

for (const g of GAMES) {
  test(`sticker look: ${g}`, async ({ page }) => {
    test.setTimeout(120000);
    const errors = [], bad = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    for (const lang of ['en', 'he', 'es']) for (const [width, height] of SIZES) {
      const at = `${lang} ${width}x${height}`;
      await page.setViewportSize({ width, height });
      await page.goto(`/games/${g}/index.html?look=sticker&internal=1&lang=${lang}`);
      const measure = () => page.evaluate(() => {
        const pill = document.getElementById('homePill').getBoundingClientRect(), under = [];
        for (const e of document.querySelectorAll('h1,h2,button,.pill,.hud *,.hud-label,#targetRow')) {
          const r = e.getBoundingClientRect(), s = getComputedStyle(e);
          if (e.id === 'homePill' || e.closest('#homePill') || !r.width || s.visibility === 'hidden' || !e.checkVisibility({ checkOpacity: true })) continue;
          if (r.top < pill.bottom - 2 && r.bottom > pill.top + 2 && r.left < pill.right - 2 && r.right > pill.left + 2) under.push(`${e.tagName}.${e.className}`);
        }
        return { side: document.documentElement.scrollWidth - innerWidth, under, pics: [...document.querySelectorAll('.stk img')].filter((i) => i.naturalWidth > 0).length };
      });
      const start = page.locator('#startBtn');
      await expect(start).toBeVisible();
      await expect.poll(async () => (await measure()).pics, { message: `${at} stickers` }).toBe(3);
      const box = await start.boundingBox(), menu = await measure();
      if (box.y + box.height > height) bad.push(`${at}: Start ends at ${Math.round(box.y + box.height)}`);
      if (menu.side > 0) bad.push(`${at}: start screen ${menu.side}px too wide`);
      if (menu.under.length) bad.push(`${at}: under the home button: ${menu.under}`);
      expect(await page.locator('#menu h1').textContent()).not.toMatch(/[A-Z]{2}/);
      await start.click();
      await page.waitForTimeout(700);
      const play = await measure();
      if (play.side > 0) bad.push(`${at}: game ${play.side}px too wide`);
      if (play.under.length) bad.push(`${at}: in the game, under the home button: ${play.under}`);
    }
    expect(bad).toEqual([]);
    expect(errors).toEqual([]);
  });
}

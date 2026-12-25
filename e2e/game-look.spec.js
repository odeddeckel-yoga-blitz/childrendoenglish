// The look of the games (public/games/sticker.css, for everyone since 12-25) in three languages and three screen sizes: Play on the
// first screen of a phone, nothing wider than the screen, nothing under the home button or the pause button, every text readable
// (this replaced one contrast test per game, which compared with the old dark page), the pause card whole and tappable, no errors.
import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const DIR = path.resolve('public/games');
const GAMES = fs.readdirSync(DIR).filter((d) => /data-page=/.test(fs.existsSync(path.join(DIR, d, 'index.html')) ? fs.readFileSync(path.join(DIR, d, 'index.html'), 'utf8') : ''));
const SIZES = [[320, 568], [390, 844], [1366, 768]];

// Readable: every visible text on the play screen and after an answer has 4.5:1 (3:1 when large) on the nearest solid ground.
const lowContrast = () => {
  const rgb = (c) => { const n = (c.match(/[\d.]+/g) || []).map(Number); return n.length < 4 ? [...n.slice(0, 3), 1] : n; };
  const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3]));
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ground = (e) => { const st = []; for (let n = e; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c[3] > 0) st.push(c); if (c[3] === 1) break; } return st.reverse().reduce((b, c) => over(c, b), [255, 255, 255]); };
  const out = new Set();
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const e = n.parentElement, s = getComputedStyle(e);
    if (!n.nodeValue.trim() || !e.getClientRects().length || s.visibility === 'hidden' || !e.checkVisibility({ checkOpacity: true }) || e.closest('script,style,:disabled')) continue;
    const bg = ground(e), a = lum(over(rgb(s.color), bg)), b = lum(bg), r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700);
    if (r < (big ? 3 : 4.5)) out.add(`${e.tagName}.${e.className} "${n.nodeValue.trim().slice(0, 20)}" ${r.toFixed(2)}`);
  }
  return [...out];
};

for (const g of GAMES) {
  test(`game look: ${g}`, async ({ page }) => {
    test.setTimeout(120000);
    const errors = [], bad = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    for (const lang of ['en', 'he', 'es']) for (const [width, height] of SIZES) {
      const at = `${lang} ${width}x${height}`;
      await page.setViewportSize({ width, height });
      await page.goto(`/games/${g}/index.html?internal=1&lang=${lang}`);
      const measure = () => page.evaluate(() => {
        const box = (id) => { const e = document.getElementById(id); return e && e.getClientRects().length ? e.getBoundingClientRect() : null; };
        const pills = [box('homePill'), box('cdePause')].filter(Boolean), under = [];
        for (const e of document.querySelectorAll('h1,h2,button,.pill,.hud *,.hud-label,#targetRow')) {
          const r = e.getBoundingClientRect(), s = getComputedStyle(e);
          if (e.closest('#homePill, #cdeBand') || !r.width || s.visibility === 'hidden' || !e.checkVisibility({ checkOpacity: true })) continue;
          for (const pill of pills) if (r.top < pill.bottom - 2 && r.bottom > pill.top + 2 && r.left < pill.right - 2 && r.right > pill.left + 2) under.push(`${e.tagName}#${e.id}.${e.className}`);
        }
        // a box with a ground or an edge and four square corners has lost its style (12-25: home button, counters, sound buttons)
        const square = [...document.querySelectorAll('body *:not(.overlay)')].filter((e) => {
          const r = e.getBoundingClientRect(), s = getComputedStyle(e);
          return r.width >= 20 && r.height >= 20 && r.width < innerWidth - 20 && s.visibility !== 'hidden' && s.borderRadius === '0px' && (!/^(rgba\(0, 0, 0, 0\)|transparent)$/.test(s.backgroundColor) || parseFloat(s.borderTopWidth) > 0);
        }).map((e) => `${e.tagName}#${e.id}.${e.className}`);
        return { square, side: document.documentElement.scrollWidth - innerWidth, under, pics: [...document.querySelectorAll('.stk img')].filter((i) => i.naturalWidth > 0).length };
      });
      const start = page.locator('#startBtn');
      await expect(start).toBeVisible();
      await expect.poll(async () => (await measure()).pics, { message: `${at} stickers` }).toBe(3);
      const box = await start.boundingBox(), menu = await measure();
      if (box.y + box.height > height) bad.push(`${at}: Start ends at ${Math.round(box.y + box.height)}`);
      if (menu.square.length) bad.push(`${at}: start screen, square corners: ${menu.square}`);
      if (menu.side > 0) bad.push(`${at}: start screen ${menu.side}px too wide`);
      if (menu.under.length) bad.push(`${at}: under the home button: ${menu.under}`);
      expect(await page.locator('#menu h1').textContent()).not.toMatch(/[A-Z]{2}/);
      const dimMenu = await page.evaluate(lowContrast); if (dimMenu.length) bad.push(`${at}: start screen hard to read: ${dimMenu.join(' | ')}`);
      await start.click();
      await page.waitForTimeout(700);
      const play = await measure();
      const dim = await page.evaluate(lowContrast);
      const opt = page.locator('#app .opt:visible, .bin:visible').first();
      if (await opt.count()) { await opt.click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(250); dim.push(...await page.evaluate(lowContrast)); }
      if (dim.length) bad.push(`${at}: hard to read: ${[...new Set(dim)].join(' | ')}`);
      if (play.square.length) bad.push(`${at}: in the game, square corners: ${play.square}`);
      if (play.side > 0) bad.push(`${at}: game ${play.side}px too wide`);
      if (play.under.length) bad.push(`${at}: in the game, under the home or pause button: ${play.under}`);
      await page.click('#cdePause');
      const card = await page.evaluate(() => [...document.querySelectorAll('#cdeCard a, #cdeCard button')].map((e) => { e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { t: e.textContent.trim(), ok: r.height >= 44 && r.left >= 0 && r.right <= innerWidth && (hit === e || e.contains(hit)) }; }));
      if (card.length < 3 || card.some((c) => !c.ok)) bad.push(`${at}: pause card: ${JSON.stringify(card.filter((c) => !c.ok))}`);
      const dimCard = await page.evaluate(lowContrast); if (dimCard.length) bad.push(`${at}: pause card hard to read: ${dimCard.join(' | ')}`);
    }
    expect(bad).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('game look: the longest words of Beginning Sounds fit three narrow cards', async ({ page }) => {
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 700 });
    await page.goto('/games/beginning-sounds/index.html?internal=1');
    await page.click('#startBtn');
    const r = await page.evaluate(async () => {
      await document.fonts.load('600 19px Fredoka', 'watermelon');
      const out = [];
      for (let k = 0; k < 40; k++) { BS.dbg.startLevel(k % 3); for (const e of document.querySelectorAll('.opt .word')) if (e.scrollWidth > e.clientWidth + 1) out.push(e.textContent); }
      return [...new Set(out)];
    });
    expect(r, `${width}px`).toEqual([]);
  }
});

test('beside "Another game?" the home button shows its icon only, no cut letter', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/games/category-conveyor/index.html');
  await page.waitForSelector('#homePill');
  await page.evaluate(() => document.documentElement.classList.add('cde-chip'));
  const seen = await page.evaluate(async () => {
    await document.fonts.ready;
    const pill = document.getElementById('homePill'), box = pill.getBoundingClientRect(), range = document.createRange();
    const texts = document.createTreeWalker(pill, NodeFilter.SHOW_TEXT);
    let most = -99;
    while (texts.nextNode()) if (texts.currentNode.data.trim()) { range.selectNodeContents(texts.currentNode); most = Math.max(most, box.right - range.getBoundingClientRect().left); }
    return { width: box.width, most };
  });
  expect(seen.width).toBeLessThanOrEqual(48);
  expect(seen.most).toBeLessThanOrEqual(0);
});

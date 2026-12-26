import { test, expect } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';

// The hub pages (owner 12-25) in a real browser, from dist/ (run `npm run build` first): the first view on small phones,
// nothing wider than the screen, nothing that moves while it loads, finger-sized targets, and one tap into five questions.
const DIST = join(process.cwd(), 'dist');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const PAGES = ['/', '/he/', '/games/', '/he/english-games/', '/games/animals/', '/he/english-games/animals/', '/games/feelings-words/'];
const STATIC = /^\/(he\/|games\/|thumbs\/|fonts\/|hub|land-beacon|$)/;

test.beforeEach(async ({ page }) => {
  test.skip(!existsSync(join(DIST, 'games', 'animals', 'index.html')), 'run npm run build first');
  await page.route('**/api/**', (r) => r.fulfill({ status: 204, body: '' }));
  await page.route((u) => STATIC.test(u.pathname), (route) => {
    const p = new URL(route.request().url()).pathname;
    const file = join(DIST, p.endsWith('/') ? p + 'index.html' : p);
    if (!existsSync(file)) return route.continue();
    return route.fulfill({ status: 200, contentType: TYPES[extname(file)] || 'application/octet-stream', body: readFileSync(file) });
  });
  await page.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  });
});

// the first game of Start here fits the grade and the language (public/games/fit.js), and choosing a grade changes it
test('start here: the first card is the game that fits', async ({ page }) => {
  const first = () => page.locator('.start .g:visible').evaluateAll((all) => all.map((a) => { const r = a.getBoundingClientRect(); return { lead: /(^| )f-/.test(a.className), href: a.getAttribute('href'), at: r.top * 1e4 + (document.dir === 'rtl' || document.documentElement.dir === 'rtl' ? -r.left : r.left) }; }).sort((a, b) => a.at - b.at));
  const seen = {};
  for (const p of ['/', '/he/']) {
    await page.goto(p);
    for (const g of ['', 'g3', 'g56']) {
      if (g) await page.locator(`#grades [data-g="${g}"]`).click();
      const cards = await first();
      expect(cards, p + g).toHaveLength(6); expect(cards[0].lead, p + g).toBe(true);
      seen[p + g] = cards[0].href.split('/')[2];
    }
    await page.locator('#grades [data-g=""]').click();
  }
  expect(seen['/']).not.toBe(seen['/he/']); expect(seen['/g3']).not.toBe(seen['/he/g3']); expect(seen['/g3']).not.toBe(seen['/g56']);
});

for (const [w, h] of [[320, 568], [390, 844], [768, 1024], [1366, 768]]) {
  test(`${w}x${h}: nothing wider than the screen, nothing moves, targets fit a finger`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    for (const p of PAGES) {
      await page.goto(p);
      await page.waitForLoadState('load');
      const m = await page.evaluate(() => ({
        wide: document.documentElement.scrollWidth - window.innerWidth, cls: window.__cls,
        small: [...document.querySelectorAll('main a, main button, header a')].filter((e) => !e.closest('p, details') || e.matches('.share, .btn')).map((e) => [e.outerHTML.slice(0, 80), e.getBoundingClientRect()])
          .filter(([, r]) => r.width > 0 && (r.height < 43.5 || r.width < 43.5)).map(([s]) => s),
        // the three stickers of a card stay inside it (they stuck out at 320 and 768 px)
        out: [...document.querySelectorAll('.g, .day')].filter((c) => c.offsetParent).flatMap((c) => {
          const b = c.getBoundingClientRect();
          return [...c.querySelectorAll('.stk > *')].map((k) => k.getBoundingClientRect()).filter((r) => r.left < b.left || r.right > b.right).map((r) => `${c.dataset.id || c.className}: ${Math.round(r.left - b.left)} ${Math.round(r.right - b.right)}`);
        }),
      }));
      expect(m.out, p).toEqual([]);
      expect(m.wide, p).toBeLessThanOrEqual(0);
      expect(m.cls, p).toBeLessThan(0.02);
      expect(m.small, p).toEqual([]);
    }
  });
}

test('a child who played here sees the row in the first view, and it does not push the page after it is drawn', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem('cde_played', JSON.stringify({ 'word-memory': { t: Date.now(), n: 1, c: 'food' } })));
  await page.goto('/');
  await expect(page.locator('#back')).toBeInViewport();
  await expect(page.locator('#back a').first()).toHaveAttribute('href', '/games/word-memory/?topic=food');
  expect(await page.evaluate(() => window.__cls)).toBeLessThan(0.02);
  await page.locator('#fresh').click();
  await expect(page.locator('#back')).toBeHidden();
});

test('grade: one game of the day at a time, six games under Start here', async ({ page }) => {
  await page.goto('/');
  for (const g of ['', 'g12', 'g3', 'g4', 'g56']) {
    await page.locator(`#grades [data-g="${g}"]`).click();
    await expect(page.locator('.day:visible')).toHaveCount(1);
    await expect(page.locator('.start .g:visible')).toHaveCount(6);
  }
});

test('one tap from the home and from a topic page into five questions, without a name', async ({ page }) => {
  await page.goto('/games/animals/');
  await page.locator('a.btn[href*="practice=animals"]').click();
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.view), { timeout: 15000 }).toBe('audioQuiz');
  await page.goto('/');
  await page.locator('a.btn[href*="practice=mix"]').click();
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.view), { timeout: 15000 }).toMatch(/Quiz$/);
});

for (const [w, h, lang] of [[320, 568, 'en'], [390, 740, 'en'], [390, 740, 'he'], [768, 1024, 'en'], [844, 390, 'en']]) {
  test(`practice at ${w}x${h} (${lang}): the word, the sound button and all four pictures are whole without scrolling, also after a miss`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto(`/app?practice=animals${lang === 'he' ? '&lang=he' : ''}`);
    await expect(page.locator('[data-option]')).toHaveCount(4, { timeout: 15000 });
    await expect(page.locator('html')).toHaveClass(/practice-look/);
    const cut = () => page.evaluate(() => {
      const out = [];
      for (const e of document.querySelectorAll('.pl-top button, .pl-hear, .pl-word, [data-option], .pl-foot > *')) {
        const r = e.getBoundingClientRect();
        if (r.top < 0 || r.left < 0 || r.bottom > innerHeight + 0.5 || r.right > innerWidth + 0.5 || r.width < 40) out.push(`${e.className || e.dataset.option}: ${Math.round(r.top)}-${Math.round(r.bottom)}`);
      }
      return { out, scroll: document.documentElement.scrollHeight - innerHeight, wide: document.documentElement.scrollWidth - innerWidth };
    });
    expect(await cut()).toEqual({ out: [], scroll: 0, wide: 0 });
    const word = (await page.locator('.pl-word h2').textContent()).trim();
    const grid = await page.locator('[data-quiz-grid]').boundingBox();
    await page.locator(`[data-option]:not([aria-label="${word}"])`).first().click();
    await expect(page.getByTestId('miss-help')).toContainText(word);
    await expect(page.locator('[data-state="right"]')).toHaveAttribute('aria-label', new RegExp(`^${word}`));
    expect(await cut()).toEqual({ out: [], scroll: 0, wide: 0 });
    expect(await page.locator('[data-quiz-grid]').boundingBox()).toEqual(grid); // nothing moves under the finger
  });
}

for (const lang of ['en', 'he']) {
  test(`the end of a round at 320x568 (${lang}), all five missed: one main button, at most three small ones, everything on the screen`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(`/app?practice=animals${lang === 'he' ? '&lang=he' : ''}`);
    for (let i = 0; i < 5; i++) {
      await expect(page.locator('.pl-steps .done')).toHaveCount(i, { timeout: 15000 });
      const word = (await page.locator('.pl-word h2').textContent()).trim();
      await page.locator(`[data-option]:not([aria-label="${word}"])`).first().click();
    }
    await expect(page.locator('.pl-end')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('.pl-main')).toHaveCount(1);
    expect(await page.locator('.pl-more > *').count()).toBeLessThanOrEqual(3);
    const low = await page.evaluate(() => Math.max(...[...document.querySelectorAll('.pl-end a, .pl-end button')].map((e) => e.getBoundingClientRect().bottom)) - innerHeight);
    expect(low).toBeLessThanOrEqual(0);
  });
}

test('/games/: a skill shows its own games, All shows every one', async ({ page }) => {
  await page.goto('/games/#spelling');
  await expect(page.locator('#spelling')).toBeVisible();
  await expect(page.locator('#listening')).toBeHidden();
  await page.locator('#skillbar .chip').first().click();
  await expect(page.locator('#listening')).toBeVisible();
});

// A button drawn as a flex row drops the space between a word and the tag after it ("גילאי" + "6-8" became one word).
test('no lost space between words in buttons and links', async ({ page }) => {
  for (const path of ['/', '/he/', '/games/', '/he/english-games/', '/games/animals/', '/he/english-games/animals/', '/he/grade-4/', '/he/tnufa-6-english/']) {
    await page.goto(`${path}?internal=1`);
    const lost = await page.evaluate(() => {
      const out = [];
      for (const e of document.querySelectorAll('a, button, .mini, .chips, summary')) {
        const s = getComputedStyle(e);
        if (!/flex|grid/.test(s.display) || parseFloat(s.columnGap) > 0) continue;
        for (const n of e.childNodes) {
          if (n.nodeType !== 3 || !n.data.trim()) continue;
          if ((/ $/.test(n.data) && n.nextElementSibling) || (/^ /.test(n.data) && n.previousElementSibling)) out.push(e.textContent.trim().slice(0, 60));
        }
      }
      return [...new Set(out)];
    });
    expect(lost, path).toEqual([]);
  }
});

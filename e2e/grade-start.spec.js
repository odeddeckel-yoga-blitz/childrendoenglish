import { test, expect } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { GAME_HUB, firstLevel } from '../src/data/gameHub.js';

// A child chooses a grade on the home page, on a small phone and from dist/ (run `npm run build` first): the first game offered
// opens at the level marked for that grade and the levels are there to choose from; without a grade every game opens at level 1.
// The table and the rule: src/__tests__/gradeStart.test.js.
const DIST = join(process.cwd(), 'dist');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.json': 'application/json' };
test.use({ viewport: { width: 360, height: 640 } });

test.beforeEach(async ({ page }) => {
  test.skip(!existsSync(join(DIST, 'games', 'grade-start.js')), 'run npm run build first');
  await page.route('**/api/**', (r) => r.fulfill({ status: 204, body: '' }));
  await page.route((u) => /^\/(he\/|games\/|thumbs\/|fonts\/|images\/|audio\/|icons|hub|word-mem|land-beacon|$)/.test(u.pathname), (route) => {
    const p = new URL(route.request().url()).pathname, file = join(DIST, p.endsWith('/') ? p + 'index.html' : p);
    return existsSync(file) ? route.fulfill({ status: 200, contentType: TYPES[extname(file)] || 'application/octet-stream', body: readFileSync(file) }) : route.continue();
  });
});

// the first card of "Start here" as the child sees it: the topmost one that shows
const lead = async (page) => {
  const id = await page.evaluate(() => [...document.querySelectorAll('.start .g')].filter((a) => a.offsetParent).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top || a.getBoundingClientRect().left - b.getBoundingClientRect().left)[0].getAttribute('href').split('/')[2]);
  return id;
};
// by its address, not by a click: a click may show the page the browser fetched ahead (speculation rules), which comes from the dev server
const openLead = async (page, home, id) => { const href = await page.locator(`.start .g[href^="/games/${id}/"]`).first().getAttribute('href'); expect(href.startsWith(`/games/${id}/`)).toBe(true); await page.goto(href); await page.waitForFunction(() => window.CDE_WAY); return home; };
// the level a game page is at: the Start button and its row of levels, or the pill of a game that starts at once
const where = (page) => page.evaluate(() => {
  const b = document.getElementById('startBtn'), pill = document.getElementById('lvl'), row = [...document.querySelectorAll('.cde-levels button, #levels button')].filter((x) => x.offsetParent);
  const num = (s) => +((s || '').match(/\d+/) || [1])[0];
  const inView = row.every((x) => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth && r.width >= 44 && r.height >= 44; });
  return b ? { kind: 'start', level: num(b.textContent), row: row.length, inView, text: b.textContent.trim() } : { kind: 'pill', level: num(pill && pill.textContent), row: 0, inView: true, text: pill ? pill.textContent.trim() : '' };
});

for (const [home, lang] of [['/he/', 'he'], ['/', 'en']]) {
  test(`grades 5-6 on ${home}: the first game opens at its marked level, and the levels are there`, async ({ page }) => {
    await page.goto(home);
    await page.locator('#grades .chip[data-g="g56"]').click();
    await expect(page.locator('html')).toHaveAttribute('data-grade', 'g56');
    expect(await page.evaluate(() => localStorage.getItem('cde_grade'))).toBe('g56');
    const id = await lead(page), want = firstLevel(id, 'g56');
    expect(want, `${id} has a level for grades 5-6`).toBeGreaterThan(0);
    expect(want > 1 || GAME_HUB[id].grades[0] >= 4, `${id}: not a beginners' start`).toBe(true);
    // every card the grade sees is a game with a level for it
    const shown = await page.evaluate(() => [...document.querySelectorAll('.start .g')].filter((a) => a.offsetParent).map((a) => a.getAttribute('href').split('/')[2]));
    expect(shown.length).toBe(6); for (const g of shown) expect(firstLevel(g, 'g56'), g).toBeGreaterThan(0);
    await openLead(page, home, id);
    const at = await where(page);
    expect(at.level, `${id}: ${at.text}`).toBe(want);
    if (at.kind === 'start') { expect(at.row).toBe(GAME_HUB[id].levels); expect(at.inView).toBe(true); }
    else { await page.locator('#lvl').click(); await expect(page.locator('#card [data-lvl]')).toHaveCount(GAME_HUB[id].levels); await expect(page.locator('#card [data-lvl="0"]')).toBeVisible(); }
    if (lang === 'he') expect(at.text, 'the level in Hebrew').toMatch(/[֐-׿]/);
  });
}

test('grades 5-6, a game with a start screen: the button names the level, the row of levels shows at once and fits a small phone, level 1 is one tap', async ({ page }) => {
  await page.addInitScript(() => { window.__cls = 0; new PerformanceObserver((li) => { for (const e of li.getEntries()) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); localStorage.setItem('cde_grade', 'g56'); } });
  await page.goto('/games/spelling-forge/?lang=he');
  await page.waitForLoadState('load'); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300);
  const at = await where(page);
  expect(at).toMatchObject({ kind: 'start', level: 5, row: 8, inView: true }); expect(at.text).toContain('שלב');
  expect(await page.evaluate(() => window.__cls), 'nothing moves while the page is read').toBeLessThan(0.02);
  await expect(page.locator('#startBtn')).toBeInViewport(); await expect(page.locator('.cde-levels button').first()).toBeInViewport();
  await page.locator('.cde-levels button').first().click();
  await expect.poll(() => page.evaluate(() => window.SF.state.level)).toBe(1);
  // nothing new is kept: the grade, and no place before a level has ended
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => /^cde_(go|grade|fit)$/.test(k)).sort())).toEqual(['cde_grade']);
});

test('grade 4: Word Zapper starts at level 4 in English, Spanish and Hebrew; in Arabic at level 1', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('cde_grade', 'g4'));
  for (const [lang, level, rows] of [['en', 4, 8], ['es', 4, 8], ['he', 4, 8], ['ar', 1, 0]]) {
    await page.goto(`/games/word-zapper/?lang=${lang}`); await page.waitForFunction(() => window.CDE_WAY && window.WZ);
    expect(await where(page), lang).toMatchObject({ level, row: rows });
    await page.locator('#startBtn').click();
    await expect.poll(() => page.evaluate(() => window.WZ.dbg.tier), { message: lang }).toBe(level);
  }
});

for (const g of ['', 'g12']) {
  test(`${g ? 'grades 1-2' : 'no grade'}: the first game of the home and the games that start higher for others all open at level 1`, async ({ page }) => {
    await page.addInitScript((k) => { if (k) localStorage.setItem('cde_grade', k); else localStorage.removeItem('cde_grade'); }, g);
    for (const home of ['/', '/he/']) {
      await page.goto(home);
      if (g) await expect(page.locator('html')).toHaveAttribute('data-grade', g); else expect(await page.locator('html').getAttribute('data-grade')).toBeNull();
      const id = await lead(page);
      await openLead(page, home, id);
      expect(await where(page), `${home} ${id}`).toMatchObject({ level: 1, row: 0 });
    }
    for (const id of ['spelling-forge', 'word-zapper', 'robot-chef', 'three-blue-cats', 'treasure-map', 'who-is-it', 'pronoun-swap', 'word-memory']) {
      for (const lang of ['en', 'he', 'es']) {
        await page.goto(`/games/${id}/?lang=${lang}`); await page.waitForFunction(() => window.CDE_WAY);
        const at = await where(page);
        expect(at.level, `${id} ${lang}: ${at.text}`).toBe(1);
        if (at.kind === 'start' && !['pronoun-swap'].includes(id)) expect(at.row, `${id} ${lang}: no row of levels for a first visit`).toBe(0);
      }
    }
  });
}

// Owner, 2 January: "good fits first, the rest below". A grade of 3 and up changes the order of the home page, never which games are on it.
const onPage = (page) => page.evaluate(() => {
  const rtl = document.documentElement.dir === 'rtl', h = document.querySelector('.more-h');
  const cards = [...document.querySelectorAll('.start .g, .more .g')].filter((a) => a.offsetParent).map((a) => { const r = a.getBoundingClientRect(); return { id: a.getAttribute('href').split('/')[2], top: r.top + window.scrollY, at: (r.top + window.scrollY) * 1e4 + (rtl ? -r.left : r.left), w: r.width, right: r.right, left: r.left }; }).sort((a, b) => a.at - b.at);
  return { ids: cards.map((c) => c.id), inside: cards.every((c) => c.left >= 0 && c.right <= window.innerWidth + 1 && c.w > 100), heading: h && h.offsetParent ? h.textContent.trim() : '', headingTop: h && h.offsetParent ? h.getBoundingClientRect().top + window.scrollY : 0, tops: cards.map((c) => c.top), wide: document.documentElement.scrollWidth };
});
for (const [home, heading] of [['/he/', 'עוד משחקים'], ['/', 'More games']]) {
  test(`${home}: grade 3 and up sees all 28 games, the fitting ones first; no grade and grades 1-2 see the page as it was`, async ({ page }) => {
    await page.goto(home);
    for (const key of ['g3', 'g4', 'g56']) {
      await page.locator(`#grades .chip[data-g="${key}"]`).click();
      const p = await onPage(page), fits = p.ids.map((id) => firstLevel(id, key) > 0);
      expect([...p.ids].sort(), key).toEqual(Object.keys(GAME_HUB).sort());
      expect(fits[0], `${key}: a fitting game leads`).toBe(true);
      expect(fits.lastIndexOf(true), `${key}: ${p.ids}`).toBeLessThan(fits.indexOf(false));
      expect(p.heading, key).toBe(heading);
      // the heading stands between Start here (six) and the second list
      expect(p.tops.filter((t) => t < p.headingTop), key).toHaveLength(6);
      expect(p.inside, `${key}: every card inside a small phone`).toBe(true); expect(p.wide, key).toBeLessThanOrEqual(360);
    }
    for (const key of ['g12', '']) {
      await page.locator(`#grades .chip[data-g="${key}"]`).click();
      const p = await onPage(page);
      expect(p.ids, key || 'no grade').toHaveLength(6); expect(p.heading).toBe('');
    }
  });
}
test('grades 5-6: a game from the lower list opens at level 1', async ({ page }) => {
  await page.goto('/he/');
  await page.locator('#grades .chip[data-g="g56"]').click();
  const href = await page.locator('.more .g[href^="/games/word-zapper/"]').getAttribute('href');
  await expect(page.locator('.more .g[href^="/games/word-zapper/"]')).toBeVisible();
  await page.goto(href); await page.waitForFunction(() => window.CDE_WAY && window.WZ);
  expect(await where(page)).toMatchObject({ kind: 'start', level: 1, row: 0 });
});

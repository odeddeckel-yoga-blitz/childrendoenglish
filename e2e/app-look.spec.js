import { test, expect } from '@playwright/test';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import process from 'node:process';

// The app's first screens in the look of the home page (12-29), as built (dist/, run `npm run build` first): nothing moves after
// the first paint, nothing is cut or wider than the screen, every target fits a finger, the text is readable by day and by
// night, and the one main button is on the first screen of the smallest phone. LOOK_DIST=<folder> looks at another build.
const DIST = process.env.LOOK_DIST || join(process.cwd(), 'dist');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg' };
const DAY = 86400000;
const card = (interval, wrong) => ({ lastSeen: Date.now() - DAY, interval, easeFactor: 2.5, correct: 1, wrong });
const MISSED = { cat: card(1, 1), dog: card(1, 2), apple: card(1, 1), ball: card(3, 0) };
const SCREENS = {
  landing: { url: (l) => (l === 'en' ? '/app' : `/app?lang=${l}`), main: '[data-testid="landing-start"]' },
  playerCreate: { url: (l) => `/new-player?lang=${l}`, main: '.btn, button.w-full.bg-blue-600' },
  playerSelect: { players: 3, main: '.players .last, .ring-blue-500' },
  menu: { players: 1, main: '[data-testid="next-card"]' },
  menuNew: { players: 1, age: 0, main: '[data-m1="continue"]' },
};

test.beforeEach(async ({ page }) => {
  test.skip(test.info().project.name !== 'chromium', 'sets its own sizes: once is enough');
  test.skip(!existsSync(join(DIST, 'app', 'index.html')), 'run npm run build first');
  await page.route('**/*', (route) => {
    const p = new URL(route.request().url()).pathname;
    if (p.startsWith('/api')) return route.fulfill({ status: 204, body: '' });
    let file = join(DIST, p);
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file) || file === join(DIST, 'index.html')) { if (extname(p)) return route.fulfill({ status: 404, body: '' }); file = join(DIST, 'app', 'index.html'); }
    return route.fulfill({ status: 200, contentType: TYPES[extname(file)] || 'application/octet-stream', body: readFileSync(file) });
  });
  await page.addInitScript(() => {
    window.__moved = [];
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__moved.push(`${e.value.toFixed(4)} ${(e.sources || []).map((s) => s.node?.className || s.node?.nodeName).join(' ')}`); }).observe({ type: 'layout-shift', buffered: true });
  });
});

async function open(page, name, lang, { dark = false } = {}) {
  const s = SCREENS[name];
  await page.addInitScript(({ n, age, lang, dark, words }) => {
    localStorage.clear();
    localStorage.setItem('childrendoenglish-dark', String(dark));
    if (!n) return;
    const players = (lang === 'he' ? ['נועה', 'איתי', 'Maya'] : ['Maya', 'Tom', 'Alexandra']).slice(0, n).map((name, i) => ({ id: `p${i}`, name, avatar: ['\u{1F98A}', '\u{1F431}', '\u{1F43C}'][i], canRead: true, createdAt: new Date(Date.now() - age).toISOString() }));
    localStorage.setItem('childrendoenglish-players', JSON.stringify({ schemaVersion: 2, activePlayerId: 'p0', players }));
    localStorage.setItem('cde_lang', lang);
    for (const p of players) localStorage.setItem(`childrendoenglish-player-${p.id}`, JSON.stringify({ hasSeenOnboarding: true, totalQuizzes: age ? 3 : 0, bestScores: {}, badges: [], unlockedLevels: ['beginner'], wordProgress: age ? words : {}, uiLanguage: lang, quizHistory: [] }));
  }, { n: s.players || 0, age: s.age ?? 3 * DAY, lang, dark, words: MISSED });
  await page.goto(s.url ? s.url(lang) : '/app');
  await expect(page.locator('html')).toHaveAttribute('data-view', name === 'menuNew' ? 'menu' : name);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
}

/** What moved by itself. The stand-in faces are cut from Arial or Roboto (scripts/hub/fonts.mjs), which every phone, Mac and
 *  Windows computer has; GitHub's Linux has neither, so there a line may break elsewhere when our face comes: up to 0.05. */
const moved = (page) => page.evaluate(async () => {
  const has = await Promise.any(['Arial', 'Roboto'].map((n) => new FontFace('probe', `local("${n}")`).load())).then(() => true, () => false);
  return window.__moved.reduce((n, m) => n + parseFloat(m), 0) > (has ? 0.002 : 0.05) ? window.__moved : [];
});

/** Text under 4.5:1 (3:1 from 24 px) on its own background; text cut by its box; targets under 44 px. */
const LOOK = () => {
  const cx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (t, b) => [0, 1, 2].map((i) => t[i] * t[3] + b[i] * (1 - t[3]));
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }); };
  const faint = [], cut = [], small = [];
  const walk = document.createTreeWalker(document.querySelector('#main-content'), NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const text = walk.currentNode.data.trim(), e = walk.currentNode.parentElement;
    if (!text || !shown(e) || e.closest('svg, .sr-only, [aria-hidden="true"], [disabled]')) continue;
    const chain = []; for (let x = e; x; x = x.parentElement) chain.push(rgba(getComputedStyle(x).backgroundColor));
    const bg = chain.reverse().reduce((b, c) => over(c, b), [255, 255, 255]), css = getComputedStyle(e), fg = over(rgba(css.color), bg);
    const [a, b] = [lum(fg), lum(bg)].sort((p, q) => q - p), ratio = (a + 0.05) / (b + 0.05), size = parseFloat(css.fontSize);
    if (ratio < (size >= 24 ? 3 : 4.5)) faint.push(`${text.slice(0, 24)}: ${ratio.toFixed(2)}`);
    const r = document.createRange(); r.selectNodeContents(walk.currentNode); const t = r.getBoundingClientRect();
    if (t.left < -1 || t.right > innerWidth + 1) cut.push(`${text.slice(0, 24)}: outside the screen`);
    for (let x = e; x && x.id !== 'main-content'; x = x.parentElement) {
      const o = getComputedStyle(x), q = x.getBoundingClientRect();
      if (o.overflowX !== 'visible' && x.getBoundingClientRect().height > 2 && (t.right > q.right + 1 || t.left < q.left - 1 || t.bottom > q.bottom + 2)) { cut.push(`${text.slice(0, 24)}: cut by ${x.className || x.tagName}`); break; }
    }
  }
  for (const e of document.querySelectorAll('#main-content :is(a[href], button, summary, label)')) {
    if (!shown(e) || e.closest('.sr-only') || e.getAttribute('for')) continue;
    const r = e.getBoundingClientRect();
    if (r.height < 43.5 || r.width < 43.5) small.push(`${(e.getAttribute('aria-label') || e.textContent).trim().slice(0, 24)}: ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  return { faint, cut, small, wide: Math.max(0, document.documentElement.scrollWidth - innerWidth), ground: getComputedStyle(document.querySelector('.app-bg')).backgroundColor };
};

for (const [w, h] of [[360, 640], [390, 844], [1366, 768]]) for (const lang of ['en', 'he']) test.describe(() => {
  test.use({ isMobile: w < 800, hasTouch: w < 800 });   // a phone's scroll bar takes no width
  test(`${w}x${h} ${lang}: still, whole, readable, big enough for a finger`, async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: w, height: h });
    for (const name of Object.keys(SCREENS)) {
      await open(page, name, lang);
      const r = await page.evaluate(LOOK);
      expect(await moved(page), `${name}: moved`).toEqual([]);
      expect(r, name).toEqual({ faint: [], cut: [], small: [], wide: 0, ground: 'rgb(255, 248, 232)' });
      // what to do now is on the first screen, whole
      const box = await page.locator(SCREENS[name].main).first().boundingBox();
      expect(box.y + box.height, `${name}: the main button`).toBeLessThanOrEqual(h);
      await expect(page.locator('html')).toHaveAttribute('dir', lang === 'he' ? 'rtl' : 'ltr');
    }
  });
});

test('at night: readable, and dark from the first picture on', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const name of Object.keys(SCREENS)) {
    await open(page, name, 'en', { dark: true });
    const r = await page.evaluate(LOOK);
    expect(r, name).toEqual({ faint: [], cut: [], small: [], wide: 0, ground: 'rgb(15, 23, 42)' });
  }
});

test('before the app has loaded: the start page for a new visitor, only the logo for a child who has a player', async ({ page }) => {
  await page.route('**/assets/*.js', (r) => r.abort());
  const seen = () => page.evaluate(() => [...document.querySelectorAll('[data-shell] h1, [data-shell] .logo, [data-shell] .btn')].filter((e) => getComputedStyle(e).visibility === 'visible').map((e) => e.className || e.tagName));
  await page.goto('/app');
  expect(await seen()).toEqual(['logo', 'H1', 'btn']);
  await page.evaluate(() => localStorage.setItem('childrendoenglish-players', '{"players":[{"id":"a"}]}'));
  await page.goto('/app');
  expect(await seen()).toEqual(['logo']);
});

test('the languages open from the header and the choice stays', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await open(page, 'menu', 'en');
  await page.getByRole('button', { name: 'Language: English' }).click();
  await page.getByRole('option', { name: 'עברית' }).click();
  await expect(page.getByText('ילדים עושים אנגלית')).toBeVisible();
  await expect(page.locator('.site-head a').first()).toHaveAttribute('href', '/he/english-games/');
  expect((await page.evaluate(LOOK)).cut).toEqual([]);
});

test('each of these checks can fail: a planted fault is seen, and gone with the plant', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await open(page, 'playerCreate', 'en');
  const planted = async (css) => {
    await page.evaluate((text) => { const s = document.createElement('style'); s.id = 'plant'; s.textContent = text; document.head.append(s); }, css);
    const r = await page.evaluate(LOOK);
    await page.evaluate(() => document.getElementById('plant').remove());
    return r;
  };
  expect((await planted('.hb .form h2{width:60px;overflow:hidden;white-space:nowrap}')).cut).toEqual(['Create Player: cut by H2']);
  expect((await planted('.hb .hint{color:#c9c4b4}')).faint.length).toBeGreaterThan(1);
  expect((await planted('.hb .sq{width:30px;height:30px}')).small).toEqual(['Back to menu: 30x30']);
  expect((await planted('.hb .form>.btn{width:900px}')).wide).toBeGreaterThan(400);
  expect((await page.evaluate(LOOK)).cut).toEqual([]);
});

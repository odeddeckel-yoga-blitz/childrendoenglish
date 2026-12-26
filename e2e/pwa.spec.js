import { test, expect } from '@playwright/test';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

// Offline, for real (rewritten 12-22: the old test ran on the dev server, which has no service worker, and skipped its own
// checks when the offline reload failed, so it could not fail). This one serves the BUILD (dist/, like seo-flows) from its
// own small server and then shuts that server down: setOffline alone does not cut off a service worker.
const DIST = path.resolve('dist');
const ROUTES = new Set(JSON.parse(fs.readFileSync('vercel.json', 'utf8')).rewrites.filter((r) => r.destination === '/app/index.html').map((r) => r.source));
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', webmanifest: 'application/manifest+json', webp: 'image/webp', png: 'image/png', svg: 'image/svg+xml', mp3: 'audio/mpeg' };

function serveDist() {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.startsWith('/api/')) { res.statusCode = 204; res.end(); return; }
    if (ROUTES.has(p)) p = '/app/';
    const file = path.join(DIST, p.endsWith('/') ? p + 'index.html' : p);
    if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.statusCode = 404; res.end(); return; }
    res.setHeader('content-type', TYPES[path.extname(file).slice(1)] || 'application/octet-stream');
    res.setHeader('cache-control', 'no-store'); // only the service worker can answer once the server is gone
    res.end(fs.readFileSync(file));
  });
  return new Promise((ok) => { server.listen(0, '127.0.0.1', () => ok({
    url: `http://localhost:${server.address().port}`,
    stop: () => new Promise((done) => { server.close(done); server.closeAllConnections(); }),
  })); });
}

test('the app opens and moves between screens with the server gone', async ({ page }) => {
  test.setTimeout(60000);
  expect(fs.existsSync(path.join(DIST, 'sw.js')), 'run `npm run build` first').toBe(true);
  const id = 'player_pwa';
  await page.addInitScript((pid) => {
    localStorage.setItem('childrendoenglish-players', JSON.stringify({ schemaVersion: 2, activePlayerId: pid, players: [{ id: pid, name: 'Tester', avatar: '⭐', canRead: true, createdAt: new Date().toISOString() }] }));
    localStorage.setItem('childrendoenglish-player-' + pid, JSON.stringify({
      hasSeenOnboarding: true, totalQuizzes: 3, bestScores: {}, badges: [], unlockedLevels: ['beginner'], wordProgress: {},
      dailyGoal: { date: null, wordsReviewed: 0 }, currentStreak: 0, longestStreak: 0, lastActiveDate: null, uiLanguage: 'en', quizHistory: [],
    }));
    localStorage.setItem('childrendoenglish-analytics-consent', 'declined');
  }, id);

  const site = await serveDist();
  try {
    await page.goto(site.url + '/app');
    await expect(page.getByTestId('menu-more')).toBeVisible({ timeout: 15000 });
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated', null, { timeout: 30000 });
  } finally { await site.stop(); }

  // the server really is gone: a file nothing has cached can't be fetched
  expect(await page.evaluate(() => fetch('/not-cached-' + Date.now()).then(() => 'answered', () => 'gone'))).toBe('gone');

  await page.goto(site.url + '/app', { waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('menu-more')).toBeVisible({ timeout: 15000 });
  // a lazily loaded screen, from the saved files (a returning child always lands on the menu, so open it from inside)
  await page.evaluate(() => { history.pushState({ gameState: 'badges' }, '', '/badges'); dispatchEvent(new PopStateEvent('popstate', { state: { gameState: 'badges' } })); });
  await expect(page.locator('html')).toHaveAttribute('data-view', 'badges');
  await expect(page.locator('main').getByRole('heading').first()).toBeVisible({ timeout: 10000 });
});

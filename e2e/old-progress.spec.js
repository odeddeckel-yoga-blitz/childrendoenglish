import { test, expect } from '@playwright/test';

// Progress saved by an older version (v1 word cards, a place on the 11-step ladder) opened by the app of today: known =
// first-try right on two different days, the 5-step ladder. Nothing the child reached is taken back.
// Unit tests with every old step and both record formats: src/__tests__/oldProgress.test.jsx.

const PID = 'player_known';
const DAY = 86400000;

async function seed(page, { wordProgress, wordMap = {}, wpV, inbox, cycle } = {}) {
  await page.addInitScript((o) => {
    try { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false, configurable: true }); } catch { /* ignore */ }
    window.__beacons = [];
    navigator.sendBeacon = (url, body) => { window.__beacons.push(String(body)); return true; };
    localStorage.setItem('cde_lang', 'en');
    localStorage.setItem('kit_arm_ladder', '0.25'); // left by an ended comparison
    localStorage.setItem('childrendoenglish-analytics-consent', 'declined');
    if (localStorage.getItem('childrendoenglish-players')) return; // seed once
    const player = { id: o.PID, name: 'Noa', avatar: '🦊', canRead: true, createdAt: new Date(Date.now() - 5 * o.DAY).toISOString() };
    localStorage.setItem('childrendoenglish-players', JSON.stringify({ schemaVersion: 2, activePlayerId: o.PID, players: [player] }));
    const stats = {
      hasSeenOnboarding: true, totalQuizzes: 3, bestScores: { beginner: 0, intermediate: 0, advanced: 0 }, badges: [],
      unlockedLevels: ['beginner'], dailyGoal: { date: null, wordsReviewed: 0 }, currentStreak: 1, longestStreak: 1,
      lastActiveDate: null, uiLanguage: 'en', quizHistory: [], wordProgress: o.wordProgress, wordMap: o.wordMap,
      arcade: { bestByMode: {}, lightningBest: {}, lightningRounds: 0, categoriesTried: [], modesPlayed: [] },
    };
    if (o.wpV) stats.wpV = o.wpV;
    if (o.cycle) stats.cycle = o.cycle;
    localStorage.setItem('childrendoenglish-player-' + o.PID, JSON.stringify(stats));
    if (o.inbox) localStorage.setItem('childrendoenglish-word-inbox', JSON.stringify(o.inbox));
  }, { PID, DAY, wordProgress, wordMap, wpV, inbox, cycle });
  await page.goto('/');
  await page.waitForSelector('#root > *', { timeout: 10000 });
}
const saved = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), 'childrendoenglish-player-' + PID);
const sent = (page, ev) => page.evaluate((e) => window.__beacons.flatMap((b) => { try { return JSON.parse(b).batch || []; } catch { return []; } })
  .filter((x) => x.e === e).map((x) => x.i), ev);

test('an 11-step place and v1 cards: the same set on its last step, the ● on the map kept, all saved', async ({ page }) => {
  const wp = { cat: { lastSeen: Date.now() - 3 * DAY, interval: 14, correct: 3, wrong: 0 }, dog: { lastSeen: Date.now() - DAY, interval: 3, correct: 1, wrong: 0 } };
  await seed(page, { wordProgress: wp, wordMap: { cat: { s: 2, d: '2026-12-01' }, dog: { s: 2, d: '2026-12-02' } }, cycle: { batch: 2, stage: 7 } });
  await expect(page.getByTestId('next-card')).toContainText(/Step (5 of 5|4 of 4): Word Zapper/, { timeout: 10000 });
  await expect(page.getByTestId('mastery-map').locator('[data-topic="animals"]')).toHaveAttribute('aria-label', /Animals: 2 know them, 0 getting there, \d+ not yet/);
  await expect.poll(async () => (await saved(page)).wpV).toBe(2);
  const s = await saved(page);
  expect(s.cycle).toMatchObject({ batch: 2, v: 2 });
  expect(s.wordProgress.cat).toMatchObject({ known: true, li: 14, interval: 14 });
  expect(s.wordProgress.dog.known).toBeUndefined();
  expect(await page.evaluate(() => localStorage.getItem('kit_arm_ladder'))).toBeNull();
});

test('a game answer today for a word right yesterday (inbox fold) makes it known; no split-test event is sent', async ({ page }) => {
  await seed(page, {
    wordProgress: { cat: { lastSeen: Date.now() - DAY, interval: 3, correct: 1, wrong: 0 } },
    inbox: [{ w: 'cat', ok: true, t: Date.now() - 60000, s: 'g-word-zapper', p: PID }],
  });
  await expect.poll(async () => (await saved(page)).wordProgress.cat.known, { timeout: 8000 }).toBe(true);
  expect(await sent(page, 'hn')).toEqual(['see_path']);
  for (const ev of ['cyd', 'knd', 'kna', 'wkn', 'nsd', 'nsf']) expect(await sent(page, ev), ev).toEqual([]);
});

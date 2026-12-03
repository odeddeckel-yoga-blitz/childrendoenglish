import { test, expect } from '@playwright/test';
import { forceArms } from './lib/ladder-arm.mjs';

// Known split by device (src/utils/visitorArm.js, kit arm-bit salt 'known', 11-27; from feat/known-two-days-1127).
// arm 1 = known = first-try right on two different days (wpV 2, the saved blob migrated on load, wkn beacon);
// arm 0 / uncounted = main's rule (interval >= 14, the map's ● from wordMap), the blob never touched.
// On origin/main (da292973) every device has main's rule, so the arm-1 tests fail there.

const PID = 'player_known';
const DAY = 86400000;
const dayOf = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

async function seed(page, { wordProgress, wordMap = {}, wpV, inbox } = {}) {
  await page.addInitScript((o) => {
    try { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false, configurable: true }); } catch { /* ignore */ }
    window.__beacons = [];
    navigator.sendBeacon = (url, body) => { window.__beacons.push(String(body)); return true; };
    localStorage.setItem('cde_lang', 'en');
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
    localStorage.setItem('childrendoenglish-player-' + o.PID, JSON.stringify(stats));
    if (o.inbox) localStorage.setItem('childrendoenglish-word-inbox', JSON.stringify(o.inbox));
  }, { PID, DAY, wordProgress, wordMap, wpV, inbox });
  await page.goto('/');
  await page.waitForSelector('#root > *', { timeout: 10000 });
}
const saved = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), 'childrendoenglish-player-' + PID);
const sent = (page, ev) => page.evaluate((e) => window.__beacons.flatMap((b) => { try { return JSON.parse(b).batch || []; } catch { return []; } })
  .filter((x) => x.e === e).map((x) => x.i), ev);

test('the map: one first-try right is "getting there" in arm 1, "know them" (main\'s wordMap ●) in arm 0', async ({ page }) => {
  const d = dayOf(Date.now());
  const one = { cat: { lastSeen: Date.now(), interval: 3, correct: 1, wrong: 0 } };
  await forceArms(page, { known: 1 });
  await seed(page, { wordMap: { cat: { s: 2, d } }, wordProgress: one });
  const animals = page.getByTestId('mastery-map').locator('[data-topic="animals"]');
  await expect(animals).toHaveAttribute('aria-label', /Animals: 0 know them, 1 getting there, \d+ not yet/, { timeout: 10000 });

  const p0 = await page.context().newPage();
  await forceArms(p0, { known: 0 });
  await seed(p0, { wordMap: { cat: { s: 2, d } }, wordProgress: one });
  await expect(p0.getByTestId('mastery-map').locator('[data-topic="animals"]'))
    .toHaveAttribute('aria-label', /Animals: 1 know them, 0 getting there, \d+ not yet/, { timeout: 10000 });
});

for (const arm of [1, 0, null]) {
  test(`saved blob: ${arm === 1 ? 'migrated to wpV 2 (old interval-14 card known)' : 'untouched (main\'s v1)'} in arm ${arm}`, async ({ page }) => {
    const wp = { cat: { lastSeen: Date.now() - 3 * DAY, interval: 14, correct: 3, wrong: 0 }, dog: { lastSeen: Date.now() - DAY, interval: 3, correct: 1, wrong: 0 } };
    await forceArms(page, { known: arm });
    await seed(page, { wordProgress: wp });
    await page.waitForTimeout(800);
    const s = await saved(page);
    if (arm === 1) {
      expect(s.wpV).toBe(2);
      expect(s.wordProgress.cat).toMatchObject({ known: true, li: 14, interval: 14 });
      expect(s.wordProgress.dog.known).toBeUndefined();
    } else {
      expect(s.wpV).toBeUndefined();
      expect(s.wordProgress).toEqual(wp);
    }
    expect(await sent(page, 'wkn')).toEqual([]); // first sight of a player: seeded, never reported
  });
}

// A game result (word inbox, folded on the treatment ladder's home) answers yesterday's word today: kna + knd in both
// arms; in arm 1 it is the word's 2nd first-try-right day, so the word turns known and one wkn~1 goes out.
for (const arm of [1, 0]) {
  test(`a later-day first try (inbox fold): kna ok~${arm} + knd ans/ret; wkn only in arm 1`, async ({ page }) => {
    const y = Date.now() - DAY;
    const wp = arm === 1
      ? { cat: { lastSeen: y, interval: 3, correct: 1, wrong: 0, li: 3, ud: dayOf(y), rd: [dayOf(y)] } }
      : { cat: { lastSeen: y, interval: 3, correct: 1, wrong: 0 } };
    await forceArms(page, { known: arm, ladder: 1 });
    await seed(page, { wordProgress: wp, wpV: arm === 1 ? 2 : undefined, inbox: [{ w: 'cat', ok: true, t: Date.now() - 60000, s: 'g-word-zapper', p: PID }] });
    await expect.poll(() => sent(page, 'kna'), { timeout: 8000 }).toEqual([`ok~${arm}`]);
    expect(await sent(page, 'knd')).toEqual([`ans~${arm}`, `ret~${arm}`]);
    await page.waitForTimeout(400);
    expect(await sent(page, 'wkn')).toEqual(arm === 1 ? ['n1~1'] : []);
    const s = await saved(page);
    if (arm === 1) expect(s.wordProgress.cat.known).toBe(true);
    else expect(s.wordProgress.cat).toMatchObject({ interval: 7, correct: 2 });
  });
}

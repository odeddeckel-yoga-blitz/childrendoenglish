import { test, expect } from '@playwright/test';
import { WORDS } from '../src/data/words.js';
import { forceArms, realArms } from './lib/ladder-arm.mjs';

// Miss help split by device (src/utils/visitorArm.js, kit arm-bit salt 'misshelp'; re-land of d29b5301 on main).
// arm 1 = after a miss, the right answer's picture + word (the he/es gloss of a repeat miss moves into the card);
// arm 0 / uncounted = main (the gloss line only, no card). The treatment's own spec: e2e/miss-help.spec.js (forced arm 1).
// On origin/main the arm-1 and real-kit tests here fail (no card, no mhd / mhs).

// every word has one past miss, so the first miss in the quiz is a repeat miss (the gloss's case under he)
function seed(page, lang) {
  const wordProgress = Object.fromEntries(WORDS.map((w) => [w.id, { lastSeen: Date.now(), interval: 1, correct: 0, wrong: 1 }]));
  return page.addInitScript(({ lang, wordProgress }) => {
    localStorage.setItem('cde_lang', lang);
    localStorage.setItem('childrendoenglish-analytics-consent', 'declined');
    if (localStorage.getItem('childrendoenglish-players')) return;
    const player = { id: 'player_mha', name: 'Arm', avatar: '🦊', canRead: true, createdAt: new Date().toISOString() };
    localStorage.setItem('childrendoenglish-players', JSON.stringify({ schemaVersion: 2, players: [player], activePlayerId: player.id }));
    localStorage.setItem('childrendoenglish-player-player_mha', JSON.stringify({
      totalQuizzes: 2, bestScores: { beginner: 8, intermediate: 0, advanced: 0 }, badges: [], unlockedLevels: ['beginner'],
      wordProgress, wordMap: { cat: { s: 1, d: '2026-11-01' }, dog: { s: 1, d: '2026-11-01' } },
      dailyGoal: { date: null, wordsReviewed: 0 }, currentStreak: 0, longestStreak: 0, lastActiveDate: null,
      hasSeenOnboarding: true, uiLanguage: lang, quizHistory: [],
      arcade: { bestByMode: {}, lightningBest: {}, lightningRounds: 0, categoriesTried: [], modesPlayed: [] },
    }));
  }, { lang, wordProgress });
}
async function topicQuizSkip(page) {
  await page.goto('/');
  const animals = page.getByTestId('mastery-map').locator('[data-topic="animals"]');
  await expect(animals).toBeVisible({ timeout: 10000 });
  await animals.click();
  const skip = page.getByRole('button', { name: /^(Skip this word|דלגו על מילה זו|Saltar esta palabra)$/ });
  await expect(skip).toBeVisible({ timeout: 10000 });
  await skip.click();
}

for (const arm of [0, null]) {
  test(`arm ${arm}: a repeat miss under he shows main's gloss line and no card`, async ({ page }) => {
    await forceArms(page, { misshelp: arm });
    await seed(page, 'he');
    await topicQuizSkip(page);
    const hint = page.getByTestId('l1-hint');
    await expect(hint).toBeVisible();
    await page.waitForTimeout(600);
    await expect(page.getByTestId('miss-help')).toHaveCount(0);
    await expect(hint).toHaveClass(/mt-8/); // main's standalone line, not the card's second layer
  });
}

test('arm 1: the same miss shows the card with the gloss inside it', async ({ page }) => {
  await forceArms(page, { misshelp: 1 });
  await seed(page, 'he');
  await topicQuizSkip(page);
  const card = page.getByTestId('miss-help');
  await expect(card).toBeVisible();
  await expect(card.getByTestId('l1-hint')).toBeVisible();
  await expect(page.getByTestId('l1-hint')).toHaveCount(1);
});

// The real kit (webdriver off): the device's arm rides on the split's events (l1n~a's next-encounter rule: unit tests).
// main's own l1h @ <word> stays plain in both arms.
for (const [u, arm] of [[0.75, 1], [0.25, 0]]) {
  test(`real kit arm ${arm}: mhd miss~${arm} once; mhs only in arm 1; main's l1h plain`, async ({ page }) => {
    const sent = [];
    page.on('request', (r) => {
      if (!r.url().includes('/api/land') || r.method() !== 'POST') return;
      try { for (const x of JSON.parse(r.postData() || '{}').batch || []) sent.push(`${x.e}:${x.i}`); } catch { /* not a batch */ }
    });
    await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
    await realArms(page, { misshelp: u });
    await seed(page, 'he');
    await topicQuizSkip(page);
    await expect(page.getByTestId('miss-help')).toHaveCount(arm === 1 ? 1 : 0);
    const missed = await page.evaluate(() => JSON.parse(localStorage.getItem('cde_mh_pending') || '[]'));
    expect(missed).toHaveLength(1);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('cde_l1h_pending') || '[]'))).toEqual(missed); // main's list
    await page.getByRole('button', { name: 'צאו מהחידון' }).click(); // quit: the quiz's batches go at unmount
    await page.getByRole('button', { name: 'סיום החידון' }).click();
    await expect.poll(() => sent.filter((s) => s.startsWith('mhd:'))).toEqual([`mhd:miss~${arm}`]);
    expect(sent.filter((s) => s.startsWith('mhs:'))).toEqual(arm === 1 ? [expect.stringMatching(/^mhs:(image|word|audio|listen)~1$/)] : []);
    expect(sent.filter((s) => s.startsWith('l1h:'))).toEqual([`l1h:${missed[0]}`]);
    expect(sent.filter((s) => /^(mhs|mhd):/.test(s) && !s.endsWith(`~${arm}`))).toEqual([]);
  });
}

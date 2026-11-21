import { test, expect } from '@playwright/test';
import { WORDS } from '../src/data/words.js';

// First-language hint (brief 11-21 #3b): a word missed on an earlier visit, missed
// again now, shows "word = gloss" under the Hebrew/Spanish UI; nothing under English.
// Every word carries one past miss, so the first miss in the quiz is a repeat miss.
function seed(page, lang) {
  const wordProgress = Object.fromEntries(WORDS.map((w) => [w.id, { lastSeen: Date.now(), interval: 1, correct: 0, wrong: 1 }]));
  return page.addInitScript(({ lang, wordProgress }) => {
    localStorage.setItem('cde_lang', lang);
    const player = { id: 'player_l1', name: 'Hint', avatar: '🦊', canRead: true, createdAt: new Date().toISOString() };
    localStorage.setItem('childrendoenglish-players', JSON.stringify({ schemaVersion: 2, players: [player], activePlayerId: player.id }));
    localStorage.setItem('childrendoenglish-player-player_l1', JSON.stringify({
      totalQuizzes: 2, bestScores: { beginner: 8, intermediate: 0, advanced: 0 }, badges: [], unlockedLevels: ['beginner'],
      wordProgress, wordMap: { cat: { s: 1, d: '2026-11-01' }, dog: { s: 1, d: '2026-11-01' } },
      dailyGoal: { date: null, wordsReviewed: 0 }, currentStreak: 0, longestStreak: 0, lastActiveDate: null,
      hasSeenOnboarding: true, uiLanguage: lang, quizHistory: [],
      arcade: { bestByMode: {}, lightningBest: {}, lightningRounds: 0, categoriesTried: [], modesPlayed: [] },
    }));
  }, { lang, wordProgress });
}

async function startTopicQuizAndSkip(page) {
  await page.goto('/');
  const animals = page.getByTestId('mastery-map').locator('[data-topic="animals"]');
  await expect(animals).toBeVisible({ timeout: 10000 });
  await animals.click();
  const skip = page.getByRole('button', { name: /skip this word|דלגו על מילה זו|salta/i });
  await expect(skip).toBeVisible({ timeout: 10000 });
  await skip.click();
}

test('Hebrew UI: a repeat miss shows the Hebrew gloss, the English word isolated LTR', async ({ page }) => {
  await seed(page, 'he');
  await startTopicQuizAndSkip(page);
  const hint = page.getByTestId('l1-hint');
  await expect(hint).toBeVisible();
  await expect(hint).toBeInViewport({ ratio: 1 }); // not under the fold on a phone
  await expect(hint).toHaveAttribute('dir', 'rtl');
  const word = (await hint.locator('bdi[dir="ltr"]').textContent()).trim();
  const w = WORDS.find((x) => x.word === word);
  expect(w, `hint word "${word}" is a vocabulary word`).toBeTruthy();
  await expect(hint).toHaveText(`${word} = ${w.hebrewTranslation}`);
});

test('English UI: no hint after a repeat miss', async ({ page }) => {
  await seed(page, 'en');
  await startTopicQuizAndSkip(page);
  await page.waitForTimeout(300);
  await expect(page.getByTestId('l1-hint')).toHaveCount(0);
});

import { test, expect } from '@playwright/test';
import { WORDS } from '../src/data/words.js';
import ES from '../src/data/word-glosses-es.js';

// First-language hint (brief 11-21 #3b): a word missed on an earlier visit, missed
// again now, shows "word = gloss" under the Hebrew/Spanish UI; nothing under English.
// Every word carries one past miss, so the first miss in the quiz is a repeat miss.
// The hint must be on screen and must never cover an answer option (owner 11-21).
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
  const skip = page.getByRole('button', { name: /^(Skip this word|דלגו על מילה זו|Saltar esta palabra)$/ });
  await expect(skip).toBeVisible({ timeout: 10000 });
  await skip.click();
}

const overlaps = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

const GLOSS = { he: (w) => w.hebrewTranslation, es: (w) => ES[w.id] };

for (const vp of [{ width: 390, height: 844 }, { width: 320, height: 568 }]) {
  test.describe(`${vp.width}×${vp.height}`, () => {
    test.use({ viewport: vp });

    for (const lang of ['he', 'es']) {
      test(`${lang} UI: a repeat miss shows the gloss, on screen, covering no option`, async ({ page }) => {
        await seed(page, lang);
        await startTopicQuizAndSkip(page);
        const hint = page.getByTestId('l1-hint');
        await expect(hint).toBeVisible();
        await expect(hint).toBeInViewport({ ratio: 1 });
        await expect(hint).toHaveAttribute('dir', lang === 'he' ? 'rtl' : 'ltr');
        const word = (await hint.locator('bdi[dir="ltr"]').textContent()).trim();
        const w = WORDS.find((x) => x.word === word);
        expect(w, `hint word "${word}" is a vocabulary word`).toBeTruthy();
        await expect(hint).toHaveText(`${word} = ${GLOSS[lang](w)}`);

        const box = await hint.boundingBox();
        const options = page.locator('[data-option], button[data-word]');
        expect(await options.count()).toBe(4);
        for (const o of await options.all()) {
          const ob = await o.boundingBox();
          expect(overlaps(box, ob), `hint ${JSON.stringify(box)} covers option ${JSON.stringify(ob)}`).toBe(false);
        }
      });
    }

    if (vp.height === 568) {
      for (const [lang, reducedMotion] of [['he', 'no-preference'], ['es', 'reduce']]) {
        test(`${lang} UI (${reducedMotion} motion): after a hint scroll, the next question's prompt and all options are in view`, async ({ page }) => {
          await page.emulateMedia({ reducedMotion });
          await seed(page, lang);
          await startTopicQuizAndSkip(page);
          await expect(page.getByTestId('l1-hint')).toBeInViewport({ ratio: 1 });
          const before = await page.locator('[data-option], button[data-word]').evaluateAll((els) => els.map((e) => e.dataset.option || e.dataset.word).join());
          // the next question (the hint stays ~2.7 s + the word audio)
          await expect(page.getByTestId('l1-hint')).toHaveCount(0, { timeout: 10000 });
          await expect.poll(() => page.locator('[data-option], button[data-word]').evaluateAll((els) => els.map((e) => e.dataset.option || e.dataset.word).join())).not.toBe(before);
          await expect(page.locator('[data-quiz-prompt]')).toBeInViewport({ ratio: 1 });
          const options = page.locator('[data-option], button[data-word]');
          await expect(options).toHaveCount(4);
          for (const o of await options.all()) await expect(o).toBeInViewport({ ratio: 1 });
        });
      }
    }

    test('en UI: no hint after a repeat miss, so nothing covers an option', async ({ page }) => {
      await seed(page, 'en');
      await startTopicQuizAndSkip(page);
      await expect(page.locator('[data-option], button[data-word]')).toHaveCount(4);
      await page.waitForTimeout(300);
      await expect(page.getByTestId('l1-hint')).toHaveCount(0);
    });
  });
}

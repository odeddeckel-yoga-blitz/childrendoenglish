import { test, expect } from '@playwright/test';
import { forceArms, armOn } from './lib/ladder-arm.mjs';
import { WORDS } from '../src/data/words.js';

// Written for the TREATMENT arm of the miss-help split (src/utils/visitorArm.js, salt 'misshelp'; re-land of d29b5301):
// the split ships dark (MISSHELP_ARM_ON false), so turn it on (armOn, dev-server-only override) and force arm 1
// (Playwright's webdriver flag gives every page the control arm). The control and the dark default: e2e/arm-misshelp.spec.js.
test.beforeEach(async ({ page }) => { await armOn(page, ['misshelp']); await forceArms(page, { misshelp: 1 }); });

// Miss help (learn layer 11-27, design item 3): after a miss, the RIGHT answer's
// picture + word shows under the options and the word's clip plays (only after the
// child's own tap, and never when sound is off). It must never cover an answer option
// and must be fully on screen; on a small phone (320x568, owner 11-27) it scrolls into view only from the 2nd miss
// in the quiz. No past misses here, so this is a FIRST miss: no gloss (main's L1 hint, e2e/l1-hint.spec.js, is the
// card's second layer in this arm: the last test here).
function seed(page, lang, { muted = false } = {}) {
  const wordProgress = Object.fromEntries(WORDS.map((w) => [w.id, { lastSeen: Date.now(), interval: 1, correct: 1, wrong: 0 }]));
  return page.addInitScript(({ lang, wordProgress, muted }) => {
    localStorage.setItem('cde_lang', lang);
    if (muted) localStorage.setItem('childrendoenglish-sound', 'false');
    const player = { id: 'player_mh', name: 'Miss', avatar: '🦊', canRead: true, createdAt: new Date().toISOString() };
    localStorage.setItem('childrendoenglish-players', JSON.stringify({ schemaVersion: 2, players: [player], activePlayerId: player.id }));
    localStorage.setItem('childrendoenglish-player-player_mh', JSON.stringify({
      totalQuizzes: 2, bestScores: { beginner: 8, intermediate: 0, advanced: 0 }, badges: [], unlockedLevels: ['beginner'],
      wordProgress, wordMap: { cat: { s: 1, d: '2026-11-01' }, dog: { s: 1, d: '2026-11-01' } },
      dailyGoal: { date: null, wordsReviewed: 0 }, currentStreak: 0, longestStreak: 0, lastActiveDate: null,
      hasSeenOnboarding: true, uiLanguage: lang, quizHistory: [],
      arcade: { bestByMode: {}, lightningBest: {}, lightningRounds: 0, categoriesTried: [], modesPlayed: [] },
    }));
  }, { lang, wordProgress, muted });
}

// Every word clip the page starts (HTMLMediaElement.play), in order; the unlock clip is not a word.
function recordPlays(page) {
  return page.addInitScript(() => {
    window.__plays = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...a) {
      const m = String(this.src).match(/\/audio\/([a-z0-9-]+)\.mp3/);
      if (m && m[1] !== '_unlock') window.__plays.push(m[1]);
      return play.apply(this, a);
    };
  });
}
const plays = (page) => page.evaluate(() => window.__plays.slice());
const resetPlays = (page) => page.evaluate(() => { window.__plays.length = 0; });

async function startTopicQuiz(page) {
  await page.goto('/');
  const animals = page.getByTestId('mastery-map').locator('[data-topic="animals"]');
  await expect(animals).toBeVisible({ timeout: 10000 });
  await animals.click();
  const skip = page.getByRole('button', { name: /^(Skip this word|דלגו על מילה זו|Saltar esta palabra)$/ });
  await expect(skip).toBeVisible({ timeout: 10000 });
  return skip;
}

const overlaps = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const OPTIONS = '[data-option], button[data-word]';

for (const vp of [{ width: 390, height: 844 }, { width: 320, height: 568 }]) {
  test.describe(`${vp.width}×${vp.height}`, () => {
    test.use({ viewport: vp });

    for (const lang of ['he', 'es', 'en']) {
      test(`${lang} UI: a first miss shows the right answer's picture + word (on screen; small phone: not scrolled to), covering no option, and plays its clip`, async ({ page }) => {
        await seed(page, lang);
        await recordPlays(page);
        const skip = await startTopicQuiz(page);
        await page.waitForTimeout(500); // any clip the question itself plays
        await resetPlays(page);
        await skip.scrollIntoViewIfNeeded();
        const y0 = await page.evaluate(() => window.scrollY);
        await skip.click();

        const card = page.getByTestId('miss-help');
        await expect(card).toBeVisible();
        if (vp.height === 568) {
          // owner 11-27: on a small phone a FIRST miss does not scroll the page (the card may sit below the fold)
          await page.waitForTimeout(600);
          expect(await page.evaluate(() => window.scrollY)).toBe(y0);
          await expect(card).not.toBeInViewport({ ratio: 1 });
        } else {
          await expect(card).toBeInViewport({ ratio: 1 });
        }
        await expect(page.getByTestId('l1-hint')).toHaveCount(0); // first miss: no gloss
        const id = await card.getAttribute('data-word-id');
        const w = WORDS.find((x) => x.id === id);
        expect(w, `card word "${id}" is a vocabulary word`).toBeTruthy();
        // the RIGHT answer: one of the four options, and its own picture
        await expect(page.locator(`[data-option="${id}"], button[data-word="${id}"]`)).toHaveCount(1);
        await expect(page.getByTestId('miss-help-img')).toHaveAttribute('src', `/images/${id}.webp`);
        await expect(card).toContainText(w.word);
        await expect(card).toHaveAttribute('dir', lang === 'he' ? 'rtl' : 'ltr');

        const box = await card.boundingBox();
        const options = page.locator(OPTIONS);
        expect(await options.count()).toBe(4);
        for (const o of await options.all()) {
          const ob = await o.boundingBox();
          expect(overlaps(box, ob), `card ${JSON.stringify(box)} covers option ${JSON.stringify(ob)}`).toBe(false);
        }
        const clip = w.word.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-');
        await expect.poll(() => plays(page), { timeout: 4000 }).toContain(clip);
      });
    }
  });
}

test.describe('small phone, 2nd miss', () => {
  test.use({ viewport: { width: 320, height: 568 } });
  for (const lang of ['he', 'en']) {
    test(`${lang} UI: the 2nd miss in a quiz scrolls the card fully into view, covering no option`, async ({ page }) => {
      await seed(page, lang);
      const skip = await startTopicQuiz(page);
      await skip.click();
      const card = page.getByTestId('miss-help');
      await expect(card).toBeVisible();
      await expect(card).toHaveCount(0, { timeout: 8000 }); // the next question (main's 2.5 s miss beat + the word)
      await expect(skip).toBeVisible({ timeout: 8000 });
      await skip.click();
      await expect(card).toBeVisible();
      await expect(card).toBeInViewport({ ratio: 1 });
      const box = await card.boundingBox();
      for (const o of await page.locator(OPTIONS).all()) {
        const ob = await o.boundingBox();
        expect(overlaps(box, ob), `card ${JSON.stringify(box)} covers option ${JSON.stringify(ob)}`).toBe(false);
      }
    });
  }
});

test.describe('sound off', () => {
  test.use({ viewport: { width: 320, height: 568 } });
  test('he UI, muted: the card still shows, no word clip is played', async ({ page }) => {
    await seed(page, 'he', { muted: true });
    await recordPlays(page);
    const skip = await startTopicQuiz(page);
    await skip.click();
    await expect(page.getByTestId('miss-help')).toBeVisible(); // a first miss: shown, not scrolled to (owner 11-27)
    await page.waitForTimeout(1200);
    expect(await plays(page)).toEqual([]);
  });
});

test.describe('repeat miss', () => {
  for (const vp of [{ width: 390, height: 844 }, { width: 320, height: 568 }]) {
    test(`he UI ${vp.width}x${vp.height}: the gloss is the card's second layer, the card fully on screen, covering no option`, async ({ page }) => {
      await page.setViewportSize(vp);
      const wordProgress = Object.fromEntries(WORDS.map((w) => [w.id, { lastSeen: Date.now(), interval: 1, correct: 0, wrong: 1 }]));
      await seed(page, 'he');
      await page.addInitScript((wp) => {
        const k = 'childrendoenglish-player-player_mh';
        const s = JSON.parse(localStorage.getItem(k));
        localStorage.setItem(k, JSON.stringify({ ...s, wordProgress: wp }));
      }, wordProgress);
      const skip = await startTopicQuiz(page);
      await skip.click();
      const card = page.getByTestId('miss-help');
      await expect(card).toBeVisible();
      const hint = card.getByTestId('l1-hint');
      await expect(hint).toBeVisible();
      const id = await card.getAttribute('data-word-id');
      const w = WORDS.find((x) => x.id === id);
      await expect(hint).toHaveText(`${w.word} = ${w.hebrewTranslation}`);
      await expect(page.getByTestId('l1-hint')).toHaveCount(1);
      await expect(card).toBeInViewport({ ratio: 1 }); // a gloss scrolls the card in even on a small phone
      const box = await card.boundingBox();
      for (const o of await page.locator(OPTIONS).all()) {
        const ob = await o.boundingBox();
        expect(overlaps(box, ob), `card ${JSON.stringify(box)} covers option ${JSON.stringify(ob)}`).toBe(false);
      }
    });
  }
});

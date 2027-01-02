import { test, expect } from '@playwright/test';

/**
 * Playthrough gate for the 3 arcade games (infra-uplift P1).
 *
 * The shared game-kit harness (game-kit/test/playthrough.mjs) asserts the
 * KDM template contract (window.Line.dbg, #cv, #hubBack) which these games
 * deliberately don't implement — each exposes its own contract
 * (WZ / SF / CC globals). So the CI gate drives THOSE contracts through the
 * games' real input paths instead: start each game, make correct moves,
 * assert progress, and assert zero page errors.
 *
 * Also asserts the analytics-purity invariant the plan calls out: under
 * automation (navigator.webdriver) neither the land beacon nor the games'
 * learn beacons may reach /api/land.
 */

// Each game: how to wait for readiness and drive N correct moves via its contract.
const GAMES = [
  {
    id: 'word-zapper',
    ready: () => window.WZ && WZ.dbg.screen === 'play' && WZ.dbg.hasTargetSprite(),
    move: () => WZ.dbg.solveForTest(),
    score: () => WZ.dbg.score,
  },
  {
    id: 'spelling-forge',
    ready: () => window.SF && !!SF.dbg.word,
    move: () => { SF.dbg.solveForTest(); SF.forge(); },
    score: () => SF.dbg.score,
  },
  {
    id: 'category-conveyor',
    ready: () => window.CC && CC.dbg.screen === 'play' && !!CC.dbg.activeWord(),
    // tapBin takes the category KEY of the tapped bin; sorting the active
    // item into its own category is a correct move
    move: () => {
      const cat = CC.dbg.activeCat();
      if (cat) CC.tapBin(cat);
    },
    score: () => CC.dbg.score,
  },
];

for (const g of GAMES) {
  test(`${g.id}: playable via real input paths, no errors, no beacon leaks`, async ({ page }) => {
    // belt/spawn games can take >30s to feed 5 items on the mobile profile
    test.setTimeout(60000);
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(String(e)));
    const beaconHits = [];
    page.on('request', (r) => {
      if (r.url().includes('/api/land')) beaconHits.push(r.url());
    });

    // explicit index.html: the vite dev server's SPA fallback swallows the
    // bare /games/<id>/ directory URL (production serves either form statically)
    await page.goto(`/games/${g.id}/index.html`);
    await page.click('#startBtn');
    await page.waitForFunction(g.ready, null, { timeout: 10000 });

    const before = await page.evaluate(g.score);
    for (let i = 0; i < 5; i++) {
      await page.evaluate(g.move);
      // let spawn/level animations settle between moves
      await page.waitForTimeout(400);
      await page.waitForFunction(g.ready, null, { timeout: 10000 }).catch(() => {});
    }
    const after = await page.evaluate(g.score);

    expect(after, `${g.id} score should grow after 5 correct moves`).toBeGreaterThan(before);
    expect(pageErrors, `${g.id} page errors`).toEqual([]);
    // webdriver exclusion must hold for land-beacon.js AND the g_lvl/g_cmp learn beacons
    expect(beaconHits, `${g.id} beacons must not fire under automation`).toEqual([]);
  });
}

// Practice-ladder scoping: ?words= must restrict the playable pool (word-zapper
// exposes the target word id; across several rounds it must stay inside the set).
test('word-zapper honors ?words= scoping', async ({ page }) => {
  const ids = ['cat', 'dog', 'fish', 'bird', 'rabbit'];
  await page.goto(`/games/word-zapper/index.html?words=${ids.join(',')}&from=ladder`);
  await page.click('#startBtn');
  await page.waitForFunction(() => window.WZ && WZ.dbg.screen === 'play' && WZ.dbg.hasTargetSprite(), null, { timeout: 10000 });
  for (let i = 0; i < 6; i++) {
    const target = await page.evaluate(() => WZ.dbg.targetWord());
    expect(ids, `round ${i} target ${target} must be in the scoped set`).toContain(target);
    await page.evaluate(() => WZ.dbg.solveForTest());
    await page.waitForTimeout(350);
    await page.waitForFunction(() => WZ.dbg.hasTargetSprite(), null, { timeout: 10000 }).catch(() => {});
  }
});

// DOM-chrome localization (2026-10-10): menus/HUD/overlays follow the app's
// interface language (?lang= mirrors the cde_lang localStorage flag); the
// spoken/typed English content does not change.
test('game chrome follows the interface language (he / es), English stays default', async ({ page }) => {
  await page.goto('/games/word-zapper/index.html?lang=he');
  await expect(page.locator('#startBtn')).toHaveText('התחלה');
  await expect(page.locator('#startBtn')).toHaveAttribute('dir', 'rtl');
  await page.goto('/games/spelling-forge/index.html?lang=es');
  await expect(page.locator('#startBtn')).toHaveText('EMPEZAR A FORJAR');
  await page.goto('/games/category-conveyor/index.html?lang=he');
  await expect(page.locator('#startBtn')).toHaveText('להתחיל למיין');
  await page.goto('/games/category-conveyor/index.html');
  await expect(page.locator('#startBtn')).toHaveText('START SORTING');
  // The ▶ is a drawn icon since 11-04 (owner: no emoji icons), not a character.
  await expect(page.locator('#startBtn svg use')).toHaveAttribute('href', '/icons.svg#i-play');
});

// 11-04 (owner, as on the flashcards 11-03): an English-interface player sees no translation in the
// games; Hebrew and Spanish players keep theirs.
test('word-zapper and spelling-forge show no Hebrew in English, the gloss in he / es', async ({ page }) => {
  await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  for (const lang of ['en', 'he']) {
    await page.goto(`/games/word-zapper/index.html?lang=${lang}`);
    await page.click('#startBtn');
    await page.waitForFunction(() => WZ.dbg.targetWord(), null, { timeout: 15000 });
    // 01-02: the meaning comes about 2.5 s after the word (the child works from the English word first); until then the line says
    // what to do, in the interface language. So the gloss is asked for by name, not by "some Hebrew on the line".
    if (lang === 'en') {
      await page.waitForTimeout(3200);
      expect(await page.locator('#targetHe').textContent()).not.toMatch(/[֐-׿]/);
      expect(await page.evaluate(() => WZ.dbg.meaningShown())).toBe(false);
    } else {
      expect(await page.evaluate(() => WZ.dbg.meaningShown())).toBe(false);
      await page.waitForFunction(() => WZ.dbg.meaningShown(), null, { timeout: 8000 });
      expect(await page.locator('#targetHe').textContent()).toMatch(/[֐-׿]/);
    }
    await page.goto(`/games/spelling-forge/index.html?lang=${lang}`);
    await page.click('#startBtn');
    await page.waitForFunction(() => window.SF && !!SF.dbg.word);
    if (lang === 'en') await expect(page.locator('#heWord')).toBeHidden();
    else await expect(page.locator('#heWord')).toHaveText(/[֐-׿]/);
    await page.evaluate(() => { SF.dbg.solveForTest(); SF.forge(); });
    const line = await page.locator('#statusLine').textContent();
    expect(line).toContain(lang === 'en' ? 'CLANG!' : 'קלאנג!');   // follows the interface language since 12-22
    if (lang === 'en') expect(line).not.toMatch(/[֐-׿]|·\s*·/);
  }
});

// Kit §5.52: a helper's claim is re-checked as the board changes. After 4 misses the forge fills all
// but one slot ("One letter left"); a child who pulls a tile back must read "2 letters left".
test('spelling-forge: the letters-left helper line re-counts when a tile is pulled back', async ({ page }) => {
  await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  await page.goto('/games/spelling-forge/index.html');
  await page.click('#startBtn');
  await page.waitForFunction(() => window.SF && !!SF.dbg.word);
  for (let i = 0; i < 4; i++) {
    await page.evaluate(() => SF.dbg.wrongForTest());
    await page.waitForFunction(() => !SF.state.locked, null, { timeout: 8000 });
  }
  await expect(page.locator('#statusLine')).toHaveText(/One letter left/, { timeout: 15000 });
  await page.evaluate(() => SF.tapSlot(SF.state.slots.findIndex((s) => s.ch !== null)));
  await expect(page.locator('#statusLine')).toHaveText(/2 letters left/);
});

// 10-28: kids stalled in Spelling Forge (61 opens → 1.4 level-ups each); the
// FORGE button sat below the fold on 360×640 phones. The kid's own last letter
// now strikes the forge — no FORGE tap needed.
test('spelling-forge: tapping the last letter forges the word on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/games/spelling-forge/index.html');
  await page.click('#startBtn');
  await page.waitForFunction(() => window.SF && !!SF.dbg.word);
  const letters = await page.evaluate(() => SF.dbg.word.en.split(''));
  for (const ch of letters) {
    const i = await page.evaluate((c) => SF.state.tiles.findIndex((t) => !t.used && t.ch === c), ch);
    await page.click(`.tile[data-tile="${i}"]`);
  }
  await expect.poll(() => page.evaluate(() => SF.dbg.score)).toBeGreaterThan(0);
  expect(await page.evaluate(() => SF.state.forged)).toBe(1);
});

// R2C6: Letter Twins tracks. m/n/w/u from the menu picker; letter sounds = no photo
// and no word until the answer, then both appear; a wrong pick shows the sound tip.
test('letter-twins: m n w u track and the letter-sounds track', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  await page.goto('/games/letter-twins/index.html');
  await page.click('[data-track="mnwu"]');
  await expect(page.locator('[data-track="mnwu"]')).toHaveAttribute('aria-pressed', 'true');
  await page.click('#startBtn');
  await expect(page.locator('#app .opt')).toHaveCount(2);
  expect((await page.locator('#app .opt').allInnerTexts()).sort()).toEqual(['m', 'n']);

  await page.goto('/games/letter-twins/index.html?track=sounds');
  await page.click('#startBtn');
  await expect(page.locator('#app .opt')).toHaveCount(4);
  expect((await page.locator('#app .opt').allInnerTexts()).sort()).toEqual(['a', 'p', 's', 't']);
  await expect(page.locator('#app .pic')).toBeHidden();
  await expect(page.locator('#app .gap-word')).toBeHidden();
  const word = (await page.locator('#app .pic').getAttribute('src')).match(/\/images\/(\w+)\.webp/)[1];
  const wrong = ['s', 'a', 't', 'p'].find((l) => l !== word[0]);
  await page.click(`#app .opt[data-letter="${wrong}"]`);
  await expect(page.locator('#app .pic')).toBeVisible();
  await expect(page.locator('#app .gap-word')).toHaveText(word);
  await expect(page.locator('#app .feedback')).toContainText(`begins with the sound of`);
  await page.click('#app .next');
  const word2 = (await page.locator('#app .pic').getAttribute('src')).match(/\/images\/(\w+)\.webp/)[1];
  await page.click(`#app .opt[data-letter="${word2[0]}"]`);
  await expect(page.locator('#app .feedback')).toContainText('Right');
  expect(errors).toEqual([]);
});

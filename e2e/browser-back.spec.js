import { test, expect } from '@playwright/test';

// Browser Back in a run (review 12-22, src/utils/appHistory.js) in a real browser: jsdom's history is not the browser's.
const view = (page) => page.evaluate(() => document.documentElement.dataset.view);
const onView = (page, re) => expect.poll(() => view(page), { timeout: 10000 }).toMatch(re);
const record = (page) => page.evaluate(() => {
  const { activePlayerId } = JSON.parse(localStorage.getItem('childrendoenglish-players'));
  return JSON.parse(localStorage.getItem('childrendoenglish-player-' + activePlayerId));
});

test.beforeEach(async ({ page }) => { await page.route('**/api/**', (r) => r.fulfill({ status: 204 })); });

test('a new child: Back mid-quiz goes to the menu with the answer saved; Forward does not reopen the quiz', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('landing-start').click();
  await page.getByRole('button', { name: 'Start playing' }).click();
  await onView(page, /^menu$/);
  await page.locator('[data-m1="continue"]').click();
  await onView(page, /Quiz$/);
  await page.locator('.grid.grid-cols-2 button').first().click();
  await page.goBack();
  await onView(page, /^menu$/);
  expect(Object.keys((await record(page)).wordProgress)).toHaveLength(1);
  await page.evaluate(() => window.history.forward());
  await page.waitForTimeout(500);
  await onView(page, /^menu$/);
});

test('after a quiz ends no copy of the menu is left: one Back leaves the menu', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('landing-start').click();
  await page.getByRole('button', { name: 'Start playing' }).click();
  await onView(page, /^menu$/);
  await page.locator('[data-m1="continue"]').click();
  await onView(page, /Quiz$/);
  await page.getByRole('button', { name: 'Quit quiz' }).click();
  await page.getByRole('button', { name: 'End Quiz' }).click();
  await page.getByRole('button', { name: 'Back to Menu' }).click();
  await onView(page, /^menu$/);
  await expect.poll(() => page.evaluate(() => window.history.state?.gameState)).toBe('menu');
  await page.goBack();
  await onView(page, /^playerCreate$/); // the screen before the menu
});

test('a #quiz link opens its quiz once; Back leaves it for good', async ({ page }) => {
  await page.goto('/app#quiz/image/cat,dog,fish,bird');
  await onView(page, /^imageQuiz$/);
  expect(new URL(page.url()).hash).toBe('');
  await page.evaluate(() => window.history.back());
  await page.waitForTimeout(800);
  await onView(page, /^landing$/);
});

import { test, expect } from '@playwright/test';

// Engagement review 11-29: a first visit can reach one word game with no player (shipped dark; ?nosetup=1 previews it).
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('childrendoenglish-analytics-consent', 'declined'));
  await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
});

test('off by default: the landing has no no-setup door', async ({ page }) => {
  await page.goto('/');
  await page.waitForSelector('[data-testid="landing-start"]');
  await expect(page.getByTestId('landing-nosetup')).toHaveCount(0);
});

test('?nosetup=1: door → Word Zapper starts on the starter words with no player created', async ({ page }) => {
  await page.goto('/?nosetup=1');
  const door = page.getByTestId('landing-nosetup');
  await expect(door).toBeVisible();
  const href = await door.getAttribute('href');
  expect(href).toMatch(/^\/games\/word-zapper\/\?words=banana/);
  await page.goto(href.replace('/word-zapper/?', '/word-zapper/index.html?')); // vite dev has no directory index; Vercel does
  await expect(page.locator('#startBtn')).toBeVisible();
  await page.locator('#startBtn').click();
  await expect(page.locator('#menu')).not.toHaveClass(/show/);
  expect(await page.evaluate(() => localStorage.getItem('childrendoenglish-players'))).toBeNull();
});

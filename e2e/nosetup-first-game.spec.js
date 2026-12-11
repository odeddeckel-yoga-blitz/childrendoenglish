import { test, expect } from '@playwright/test';
import { realArms } from './lib/ladder-arm.mjs';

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

// The arm (salt 'nosetup') launched 12-11: NOSETUP_ARM_ON true. A counted arm-1 device on the real kit path sees the door and
// sends nsd land~1; a counted arm-0 device sees main's landing and sends nsd land~0.
for (const [label, roll, door, tag] of [['arm 1', 0.75, 1, 'land~1'], ['arm 0', 0.25, 0, 'land~0']]) {
  test(`arm live: a counted ${label} device ${door ? 'sees the door' : 'gets no door'} and sends nsd @ ${tag}`, async ({ page }) => {
    await realArms(page, { nosetup: roll });
    const sent = [];
    page.on('request', (r) => { if (r.url().includes('/api/land')) sent.push(r.postData() || ''); });
    await page.goto('/');
    await page.waitForSelector('[data-testid="landing-start"]');
    await expect(page.getByTestId('landing-nosetup')).toHaveCount(door);
    await expect.poll(() => sent.some((b) => /"nsd"/.test(b) && b.includes(tag))).toBe(true);
    expect(sent.filter((b) => /"nsf"/.test(b))).toEqual([]);
  });
}

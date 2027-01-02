// Class Battle, room code box: Enter must not send the code while an input method is still composing
// (Hebrew, Chinese, Japanese and other keyboards confirm a letter with Enter). A plain Enter still sends it.
import { test, expect } from '@playwright/test';

test.skip(({ browserName, isMobile }) => browserName !== 'chromium' || isMobile, 'one keyboard run is enough');

async function openCodeBox(page) {
  let calls = 0;
  await page.route('**/api/land', (r) => r.fulfill({ status: 204 }));
  await page.route('**/api/live**', (r) => { calls++; return r.fulfill({ status: 404, json: { error: 'no room' } }); });
  await page.goto('/battle/index.html');
  await page.click('#btnKid');
  await page.locator('#codeInput').fill('ABCDE');
  return () => calls;
}
const press = (page, init) => page.locator('#codeInput').evaluate((el, i) => {
  el.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...i }));
}, init);

test('Enter during composition does not send the room code', async ({ page }) => {
  const calls = await openCodeBox(page);
  await press(page, { key: 'Enter', isComposing: true });
  await press(page, { key: 'Enter', keyCode: 229, which: 229 });   // older browsers report only the 229 key code
  await page.waitForTimeout(300);
  await expect(page.locator('#joinErr')).toHaveText('');
  expect(calls()).toBe(0);
});

test('a plain Enter still sends it', async ({ page }) => {
  await openCodeBox(page);
  await press(page, { key: 'Enter', keyCode: 13, which: 13 });
  await expect(page.locator('#joinErr')).not.toHaveText('');
});

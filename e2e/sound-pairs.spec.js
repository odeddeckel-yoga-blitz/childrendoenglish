// Sound Pairs as a child plays it, on two small phones, in Hebrew and English (01-02: the picture level, the pair that is met
// before it is asked, the miss that goes on by itself). What is asked of every screen: the photos are really there, everything
// a finger needs is on the screen without scrolling, nothing is wider than the phone. The rules of the game itself (pass rule,
// order, counts) are in src/__tests__/soundPairsTeach.test.js; the look of every game's screens in e2e/child-view.spec.js.
import { test, expect } from '@playwright/test';

const PHONES = [[360, 640], [320, 568]];
const PHOTO = ['pear', 'bear', 'pea', 'bee', 'three', 'tree', 'cap', 'cup', 'sheep', 'ship'];

/** What of `sel` is not wholly on the screen, and whether the page is wider than the phone. */
const off = (page, sel) => page.evaluate((s) => {
  const out = [...document.querySelectorAll(s)].filter((e) => { const r = e.getBoundingClientRect(); return r.width < 2 || r.top < 0 || r.left < 0 || r.bottom > innerHeight + 0.5 || r.right > innerWidth + 0.5; }).map((e) => e.id || e.className);
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push('the page is wider than the phone');
  if (scrollY > 0) out.push('the page has scrolled');
  return out;
}, sel);
const target = (page) => page.evaluate(() => window.__said.at(-1));
const open = async (page, lang, w, h) => {
  await page.setViewportSize({ width: w, height: h });
  await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  await page.addInitScript(() => {
    window.__said = [];
    const A = window.Audio; window.Audio = function (src) { const m = /\/audio\/pairs\/([a-z]+)\.mp3/.exec(src || ''); if (m) window.__said.push(m[1]); return new A(src); };
  });
  await page.goto(`/games/sound-pairs/index.html?lang=${lang}`);
  await page.click('#startBtn');
};

for (const [w, h] of PHONES) for (const lang of ['he', 'en']) {
  test(`${w}x${h} ${lang}: a pair is met with its photos, then asked; a miss says both again and goes on by itself`, async ({ page }, info) => {
    test.skip(info.project.name !== 'chromium', 'one browser is enough: the sizes are set here');
    test.setTimeout(90000);
    await open(page, lang, w, h);

    // met: two photo cards, both on the screen with the button to go on
    const meet = page.locator('#app .opts.teach .opt');
    await expect(meet).toHaveCount(2);
    const pair = await meet.evaluateAll((l) => l.map((b) => b.dataset.word));
    expect(PHOTO).toEqual(expect.arrayContaining(pair));
    await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('#app .opt img')].every((i) => i.complete && i.naturalWidth > 50))).toBe(true);
    expect(await off(page, '#app .hud, #app .teach-h, #app .opts.teach .opt, #app .opt img, #teachGo')).toEqual([]);
    await expect(page.locator('#sayBtn')).toHaveCount(0);
    await page.waitForTimeout(2600);                       // both words were said
    expect(await page.evaluate(() => window.__said)).toEqual(pair);
    await meet.nth(1).click(); await meet.nth(1).click();   // hear one again, twice
    expect((await page.evaluate(() => window.__said)).slice(2)).toEqual([pair[1], pair[1]]);
    await page.click('#teachGo');

    // asked: the loudspeaker, the question, the same two photo cards, all on the screen
    await expect(page.locator('#sayBtn')).toBeVisible();
    await expect(page.locator('#app .ask')).toHaveText(lang === 'he' ? 'מה שמעתם?' : 'What did you hear?');
    expect(await page.locator('#app .opts:not(.teach) .opt').evaluateAll((l) => l.map((b) => b.dataset.word))).toEqual(pair);
    expect(await off(page, '#app .hud, #sayBtn, #app .ask, #app .opts .opt, #app .opt img')).toEqual([]);
    await page.waitForTimeout(600);
    const t = await target(page);
    expect(pair).toContain(t);

    // a miss: the line and both cards stay on the screen, no button is needed, and the next pair comes by itself
    await page.locator(`#app .opt:not([data-word="${t}"])`).click();
    await expect(page.locator('#app .feedback')).toContainText(t);
    await expect(page.locator(`#app .opt.ok[data-word="${t}"]`)).toBeVisible();
    expect(await off(page, '#app .opts .opt, #app .feedback')).toEqual([]);
    await expect(page.locator('#app button.next, #app .row button')).toHaveCount(0);
    await expect(page.locator('#app .opts.teach')).toBeVisible({ timeout: 9000 });
    expect(await page.locator('#app .dot.miss').count()).toBe(1);
  });
}

test('320x568 he: after the picture level, the two sounds with their photos, then a round without photos, all on the screen', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium', 'one browser is enough: the size is set here');
  test.setTimeout(120000);
  await open(page, 'he', 320, 568);
  for (let n = 0; n < 200 && !await page.locator('#app .card').count(); n++) {
    if (await page.locator('#teachGo').count()) { await page.click('#teachGo'); continue; }
    if (await page.locator('#sayBtn').count() && !await page.locator('#app .opt.ok').count()) { await page.waitForTimeout(350); await page.locator(`#app .opts .opt[data-word="${await target(page)}"]`).click().catch(() => {}); }
    await page.waitForTimeout(150);
  }
  // the card after a passed level: the stars, the score, and "next level" leads
  await expect(page.locator('#app .card .score')).toHaveText('10 / 10');
  expect(await off(page, '#app .card .stars, #app .card h2, #app .card .score, #app .card .primary, #tryAgain')).toEqual([]);
  await page.locator('#app .card .primary').first().click();
  // level 2: p and b, pear and bear with the photos the child has just met
  await expect(page.locator('#app .teach-snd')).toHaveText(['p', 'b']);
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('#app .opt img')].every((i) => i.complete && i.naturalWidth > 50))).toBe(true);
  expect(await off(page, '#app .hud, #app .teach-h, #app .opts.teach .opt, #app .opt img, #teachGo')).toEqual([]);
  await page.click('#teachGo');
  await expect(page.locator('#sayBtn')).toBeVisible();
  await expect(page.locator('#app .opts img')).toHaveCount(0);
  expect(await off(page, '#app .hud, #sayBtn, #app .ask, #app .opts .opt')).toEqual([]);
});

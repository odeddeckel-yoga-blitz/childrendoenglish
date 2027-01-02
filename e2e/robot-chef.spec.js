// Robot Chef (/games/robot-chef/): level 1 played to its card in all three languages on phones, every tray on four screens,
// the request that is only heard, one voice, help, the free kitchen with its shelf, keyboard, reduced motion, contrast.
// The rules, the English and the clips: src/__tests__/robotChef.test.js; all 51 requests: robotChefPlay.test.js.
import { test, expect } from '@playwright/test';
import process from 'node:process';
import { fitProblems, wideFont, leak, contrastProblems } from './lib/game-checks.mjs';
import { instrumentSpeech, checkSpeech } from './lib/speech-sync.mjs';

const URL = '/games/robot-chef/index.html';
const BAR = ['#homePill', '#lvl', '#cdePause', '#snd', '#hear', '#help'];

async function open(page, lang = 'en', sound = 'half a second') {
  const seen = { errs: [], land: [] };
  page.on('pageerror', (e) => seen.errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') seen.errs.push(m.text()); });
  page.on('request', (r) => { if (r.url().includes('/api/land')) seen.land.push(r.url()); });
  await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  // GitHub has no sound device, so a clip "plays" for half a second here; 'blocked' = the browser refuses; 'real' = leave it alone
  await page.addInitScript((how) => {
    window.__plays = [];
    if (how === 'real') return;
    HTMLMediaElement.prototype.play = function () {
      window.__plays.push(this.src.replace(/^.*\//, ''));
      if (how === 'blocked') return Promise.reject(new DOMException('play() is not allowed', 'NotAllowedError'));
      if (how === 'broken') return Promise.reject(new DOMException('no source', 'NotSupportedError'));
      const n = (this.__n = (this.__n || 0) + 1), at = (ms, ev) => setTimeout(() => { if (this.__n === n) this.dispatchEvent(new Event(ev)); }, ms);
      at(20, 'playing'); at(520, 'ended');
      return Promise.resolve();
    };
    if (window.speechSynthesis) window.speechSynthesis.speak = () => window.__plays.push('DEVICE VOICE');
  }, sound);
  await page.goto(`${URL}?lang=${lang}`);
  await page.waitForFunction(() => window.RC && document.querySelector('#tray .t'));
  return seen;
}
const tile = (page, w, k) => page.locator(`#tray .t[data-w="${w}"]${k ? `[data-k="${k}"]` : ''}`).first();
const roundDone = (page, key) => page.waitForFunction((k) => RC.roundKey !== k || !document.getElementById('card').hidden, key, { timeout: 15000 });
const still = (page) => page.waitForFunction(() => !RC.moving, null, { timeout: 15000 });
async function solve(page) {
  const key = await page.evaluate(() => RC.roundKey);
  for (let n = 0; n < 60 && !(await page.evaluate(() => RC.busy)); n++) expect(await page.evaluate(() => RC.dbg.solveForTest())).toBe(true);
  await roundDone(page, key);
}

for (const lang of ['en', 'he', 'es']) for (const [w, h] of [[320, 568], [390, 844]]) {
  test(`${lang} ${w}x${h}: level 1 to its card; every control on screen; the card has one next game and the way on`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: w, height: h });
    const seen = await open(page, lang);
    expect(await fitProblems(page, [...BAR, '#words', '#tray .t'])).toEqual([]);
    for (let r = 0; r < 6; r++) {
      const say = await page.evaluate(() => RC.round.say);
      await expect(page.locator('#wish')).not.toHaveText(say);   // heard, not written
      if (r === 1) {   // another order: the robot does it and takes it back at once, nothing is lost; the first time the request
        // is only heard again, the second time the words stand there
        await tile(page, 'fish').click();
        await expect(page.locator('#say')).toHaveText('Put the fish on the plate.');
        await expect(page.locator('#stage .it[data-f="fish"]')).toHaveCount(1);
        await still(page);
        await expect(page.locator('#stage .it[data-f="fish"]')).toHaveCount(0);
        await expect(page.locator('#wish')).not.toHaveText(say); await expect(page.locator('#note')).toBeHidden();
        await tile(page, 'cheese').click();
        await still(page);
        await expect(page.locator('#stage .it[data-f="cheese"]')).toHaveCount(0);
        await expect(page.locator('#wish')).toHaveText(say); await expect(page.locator('#note')).toBeVisible();
        expect(await page.evaluate(() => RC.roundKey)).toBe('0:1');
      }
      await solve(page);
    }
    await expect(page.locator('#card .card')).toBeVisible();
    expect(await fitProblems(page, ['#nextLevelBtn', '#freeBtn'])).toEqual([]);
    expect(await leak(page)).toEqual([]);
    // the next level is the biggest button of the card, and no other game stands beside it
    const [nl, fr] = [await page.locator('#nextLevelBtn').boundingBox(), await page.locator('#freeBtn').boundingBox()];
    expect(nl.width * nl.height).toBeGreaterThan(1.5 * fr.width * fr.height); expect(nl.y).toBeLessThan(fr.y);
    await expect(page.locator('#card .cde-nx')).toHaveCount(0);
    const [ti, st] = [await page.locator('#cardTitle').boundingBox(), await page.locator('#card .stars').boundingBox()];
    expect(ti.y + ti.height).toBeLessThanOrEqual(st.y + 1); expect(st.y + st.height).toBeLessThanOrEqual(nl.y + 1);   // nothing covers the title
    await page.click('#nextLevelBtn');
    expect(await page.evaluate(() => RC.roundKey)).toBe('1:0');
    expect(seen).toEqual({ errs: [], land: [] });
  });
}

// the kitchen moves to its new place when the bar or the words change height: measure once it has stood still for 200 ms
const settled = (page) => page.evaluate(async () => {
  const at = () => ['#robot svg', '#stage', '#world'].map((s) => { const q = document.querySelector(s).getBoundingClientRect(); return [q.top, q.left, q.height].map(Math.round); }).join();
  let was = '', since = performance.now();
  const end = since + 4000;
  while (performance.now() < end) {
    const now = at();
    if (now !== was) { was = now; since = performance.now(); } else if (performance.now() - since > 200) return;
    await new Promise((ok) => requestAnimationFrame(ok));
  }
  throw new Error('the kitchen never stands still');
});

for (const [w, h, font] of [[320, 568, ''], [320, 568, 'wide'], [390, 844, ''], [768, 1024, ''], [1366, 768, '']]) {
  test(`${w}x${h} ${font}: every level fits with its words shown, no sideways page scroll, every word 44 px and within reach`, async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: w, height: h });
    if (font) await wideFont(page);
    await open(page, 'he');
    for (let l = 0; l < 10; l++) {
      await page.evaluate((i) => { RC.S.round = 0; RC.go(Math.min(i, 8), i === 9); }, l);
      if (l < 9) await page.click('#words');
      await settled(page);
      const r = await page.evaluate(() => {
        const bad = [], tray = document.getElementById('tray').getBoundingClientRect(), wr = document.getElementById('world').getBoundingClientRect();
        if (tray.bottom > innerHeight + 1) bad.push('tray below the screen ' + tray.bottom);
        if (wr.height < 150) bad.push('kitchen ' + wr.height);
        if (document.documentElement.scrollWidth > innerWidth) bad.push('sideways scroll');
        for (const b of document.querySelectorAll('#tray .t, #tray .more')) {
          const q = b.getBoundingClientRect(), row = b.closest('.row');
          if (q.height < 44 || q.width < 44) bad.push(`${b.textContent} ${q.width}x${q.height}`);
          if (q.top < tray.top - 1 || q.bottom > innerHeight) bad.push(b.textContent + ' above or below');
          if (q.right > innerWidth && row.scrollWidth <= row.clientWidth) bad.push(b.textContent + ' out of reach');
        }
        const more = document.querySelector('#tray .more')?.getBoundingClientRect(), food = document.querySelector('#tray .line .row')?.getBoundingClientRect();
        if (more && more.left < food.right - 0.5) bad.push(`the other-words button covers a word ${more.left} < ${food.right}`);
        const st = document.getElementById('stage').getBoundingClientRect(), bar = document.querySelector('.top').getBoundingClientRect();
        if (st.width < 180) bad.push('stage ' + st.width);
        if (st.top < bar.bottom - 4) bad.push(`the kitchen starts under the buttons ${st.top} < ${bar.bottom}`);
        return bad;
      });
      expect(r, `level ${l + 1}`).toEqual([]);
      expect(await fitProblems(page, l === 9 ? ['#homePill', '#lvl', '#cdePause', '#snd', '#keep', '#shelf', '#clean'] : [...BAR, '#tr'])).toEqual([]);
    }
  });
}

for (const [w, h] of [[320, 568], [390, 740], [768, 740], [1366, 768]]) {
  test(`${w}x${h}: the robot uses the room there is; window, shelf and hat stay below the buttons`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    for (const l of [0, 4, 8]) {
      await page.evaluate((i) => { RC.S.round = 0; RC.go(i); }, l);
      await settled(page);
      const r = await page.evaluate(() => {
        const box = (s) => document.querySelector(s).getBoundingClientRect(), bar = box('.top').bottom, world = box('#world'), hat = box('#robot svg');
        return { hat: hat.top - bar, part: (world.bottom - hat.top) / (world.bottom - bar), left: hat.left - world.left, right: world.right - hat.right };
      });
      expect(r.hat, `level ${l + 1}`).toBeGreaterThan(-6);
      expect(r.part, `level ${l + 1}: empty wall over the robot`).toBeGreaterThan(0.72);
      expect(Math.min(r.left, r.right)).toBeGreaterThan(0);
    }
  });
}

test('one voice: a word is said once, a whole order once in its parts, never the device voice; sound off writes the request down', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { RC.go(3); });
  await page.waitForTimeout(300);
  await page.evaluate(() => { window.__plays.length = 0; });
  await tile(page, 'cheese').click();
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.__plays)).toEqual(['w-cheese.mp3']);
  await tile(page, 'on').click(); await tile(page, 'bread').click();
  await page.waitForFunction(() => window.__plays.length >= 4);
  expect(await page.evaluate(() => window.__plays.slice(0, 4))).toEqual(['w-cheese.mp3', 'on.mp3', 'o-put-the-cheese.mp3', 'p-on-the-bread.mp3']);
  await roundDone(page, '3:0');
  await page.click('#snd');
  await expect(page.locator('#wish')).toHaveText('Put the egg in the bowl.');
  const n = await page.evaluate(() => window.__plays.length);
  await tile(page, 'egg').click();
  expect(await page.evaluate(() => window.__plays.length)).toBe(n);
  expect(await page.evaluate(() => window.__plays.includes('DEVICE VOICE'))).toBe(false);
});

test('the first screen: a large "Tap and listen" button, no written request; heard, it says "Hear it again"', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });   // the button beats until it is heard: it stands still for the tap
  await open(page, 'en', 'blocked');
  await expect(page.locator('#hear')).toContainText('Tap and listen');
  await expect(page.locator('#hear')).toHaveClass(/call/);
  await expect(page.locator('#wish')).toHaveText('');
  const box = await page.locator('#hear').boundingBox();
  expect(box.width).toBeGreaterThan(130); expect(box.height).toBeGreaterThanOrEqual(50);
  await page.evaluate(() => { HTMLMediaElement.prototype.play = function () { setTimeout(() => this.dispatchEvent(new Event('ended')), 100); return Promise.resolve(); }; });
  await page.click('#hear');
  await expect(page.locator('#hear')).toContainText('Hear it again');
  await expect(page.locator('#hear')).not.toHaveClass(/call/);
  await expect(page.locator('#wish')).toHaveText('');
});

test('a request that cannot be heard is written down', async ({ page }) => {
  await open(page, 'en', 'broken');
  await expect(page.locator('#wish')).toHaveText('I want a banana, please.');
});

test('help: first the sound of a missing word, then its first letter; the word is never tapped or marked', async ({ page }) => {
  await open(page);
  await page.evaluate(() => RC.go(1));
  const looks = () => page.evaluate(() => [...document.querySelectorAll('#tray .t')].map((b) => b.className + b.getAttribute('style') + b.getAttribute('aria-pressed') + getComputedStyle(b).outlineStyle).join('|'));
  const before = await looks();
  await page.click('#help');
  await expect(page.locator('#clue')).toBeVisible();
  await expect(page.locator('#clue .letter')).toHaveCount(0);
  expect((await page.evaluate(() => window.__plays)).pop()).toBe('w-cut.mp3');
  await page.click('#help');
  await expect(page.locator('#clue .letter')).toHaveText('c');
  await page.click('#help');
  expect(await looks()).toBe(before);
  expect(await page.evaluate(() => [Object.keys(RC.P).length, RC.roundKey])).toEqual([0, '1:0']);
});

test('free kitchen: a fish cake with bananas, what cannot be done, the shelf, and all of it after a reload', async ({ page }) => {
  await open(page);
  await page.evaluate(() => RC.setBeat(150));
  await page.click('#lvl');
  await expect(page.locator('#card [data-lvl]')).toHaveCount(9);
  await page.click('#freeBtn');
  for (const [w, k] of [['put'], ['fish'], ['in'], ['cake', 'at'], ['put'], ['three'], ['banana'], ['on'], ['cake', 'at'], ['bake'], ['cake', 'food']]) await tile(page, w, k).click();
  await expect(page.locator('#say')).toHaveText('Bake the cake.');
  await still(page);
  await expect(page.locator('#stage .it')).toHaveCount(3);
  await page.click('#keep');
  await expect(page.locator('#onShelf .kept')).toHaveCount(1);
  await expect(page.locator('#stage .it')).toHaveCount(0);
  for (const w of ['cut', 'the']) await tile(page, w).click();
  await page.click('#moreBtn');
  await tile(page, 'milk').click();
  await expect(page.locator('#talk')).toHaveText('You cannot cut milk.');
  await page.reload();
  await page.waitForFunction(() => window.RC);
  await page.click('#shelf');
  await expect(page.locator('#card .dish')).toHaveText(['Fish and banana cake']);
  await page.click('#closeBtn');
  await page.click('#lvl'); await page.click('#card [data-lvl="8"]');
  expect(await page.evaluate(() => RC.roundKey)).toBe('8:0');
});

test('the last level ends on the shared end card: the free kitchen goes on, and one next game', async ({ page }) => {
  test.setTimeout(120000);
  await open(page);
  await page.click('#snd');
  await page.evaluate(() => { RC.setBeat(60); RC.go(8); });
  for (let i = 0; i < 4; i++) await solve(page);
  await expect(page.locator('#card .cde-end')).toBeVisible();
  await expect(page.locator('#card [data-kdm-primary]')).toHaveCount(1);
  await expect(page.locator('#card [data-kdm-primary]')).toHaveAttribute('id', 'freeBtn');
  await expect(page.locator('#card .cde-nx a')).toHaveAttribute('href', /^\/games\/[a-z-]+\/$/);
});

test('the words and their translation only after a tap, and gone again with the next request', async ({ page }) => {
  await open(page, 'he');
  await expect(page.locator('#tr')).toBeHidden();
  await page.click('#words');
  await expect(page.locator('#wish')).toHaveText('I want a banana, please.');
  await expect(page.locator('#trans')).toBeHidden();
  await page.click('#tr');
  await expect(page.locator('#trans')).toHaveText('אני רוצה בננה, בבקשה.');
  await tile(page, 'banana').click();
  await roundDone(page, '0:0');
  await expect(page.locator('#trans')).toBeHidden();
  await expect(page.locator('#tr')).toBeHidden();
  await expect(page.locator('#wish')).toHaveText('');
});

test('keyboard: a word with Enter, Escape closes the level list and gives the focus back', async ({ page }) => {
  await open(page);
  await page.evaluate(() => RC.go(1));
  await tile(page, 'cut').focus();
  await page.keyboard.press('Enter');
  expect(await page.evaluate(() => RC.P.act)).toBe('cut');
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement.textContent)).toBe('wash');
  await page.locator('#lvl').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#card')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#card')).toBeHidden();
  expect(await page.evaluate(() => document.activeElement.id)).toBe('lvl');
});

test('reduced motion: nothing moves, and the work still shows', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await page.evaluate(() => RC.go(0, true));
  for (const [w, k] of [['cut'], ['tomato', 'food']]) await tile(page, w, k).click();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  await still(page);
  expect(await page.evaluate(() => RC.K.items[0].cut)).toBe(1);
  await expect(page.locator('#stage .it[data-f="tomato"]')).toHaveCount(1);
});

test('the page brings its own fonts and asks no other site for anything', async ({ page }) => {
  const out = [];
  page.on('request', (r) => { if (!/^(data|blob):/.test(r.url()) && new globalThis.URL(r.url()).hostname !== 'localhost') out.push(r.url()); });
  await open(page, 'he');
  expect(await page.evaluate(async () => (await Promise.all(['600 20px Fredoka', '500 16px Rubik'].map((f) => document.fonts.load(f, 'aא')))).every((x) => x.length > 0))).toBe(true);
  expect(out).toEqual([]);
});

test('contrast: text is WCAG AA', async ({ page }) => {
  await open(page, 'es');
  await page.evaluate(() => RC.go(5));
  await page.click('#words'); await page.click('#tr'); await page.click('#help'); await page.click('#help');
  expect(await contrastProblems(page, '#wish, #trans, #say, .t[aria-disabled=false], .pill, .ibtn, #clue span, #clue .letter')).toEqual([]);
  await tile(page, 'cut').click(); await tile(page, 'some').click(); await tile(page, 'egg').click();
  await still(page);
  expect(await contrastProblems(page, '#say, #note, .t[aria-disabled=false]')).toEqual([]);
  await page.click('#lvl');
  expect(await contrastProblems(page, '.card h2, .card button, .card a')).toEqual([]);
});

test('speech sync: the robot, the thanks and the next request never talk over each other', async ({ page }) => {
  test.skip(!!process.env.CI, 'speech-sync needs real audio output (CI has none)');
  test.setTimeout(90000);
  await instrumentSpeech(page, { audio: /\/audio\/[a-z0-9-]+\.mp3/, visual: () => (window.RC && RC.roundKey) || '', answerSel: '#tray .t' });
  await open(page, 'en', 'real');
  for (const w of ['banana', 'apple', 'cheese', 'fish']) { await page.waitForTimeout(1800); const key = await page.evaluate(() => RC.roundKey); await tile(page, w).click(); await roundDone(page, key); }
  await page.waitForTimeout(2500);
  const r = checkSpeech(await page.evaluate(() => window.__sync));
  expect(r.spoken).toBeGreaterThan(8);
  expect(r.problems).toEqual([]);
});

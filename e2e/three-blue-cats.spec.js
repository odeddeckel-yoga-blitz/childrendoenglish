// Three Blue Cats (/games/three-blue-cats/): level 1 played to its card in all three languages on phones, the tray of the fullest
// level on a small phone, one voice that says a tapped word once, help that never gives the answer, the saved world,
// keyboard and reduced motion. The English of every order, the wishes and the clips: src/__tests__/threeBlueCats.test.js.
import { test, expect } from '@playwright/test';
import process from 'node:process';
import { fitProblems, wideFont, leak, contrastProblems } from './lib/game-checks.mjs';
import { instrumentSpeech, checkSpeech } from './lib/speech-sync.mjs';

const URL = '/games/three-blue-cats/index.html';
const BAR = ['#homePill', '#lvl', '#cdePause', '#snd', '#hear', '#help'];
// A wish is heard first: its sentence is hidden until it is needed (see the unit tests for every case).

async function open(page, lang = 'en', sound = 'ok') {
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
      const n = (this.__n = (this.__n || 0) + 1), at = (ms, ev) => setTimeout(() => { if (this.__n === n) this.dispatchEvent(new Event(ev)); }, ms);
      at(20, 'playing'); at(520, 'ended');
      return Promise.resolve();
    };
    if (window.speechSynthesis) window.speechSynthesis.speak = () => window.__plays.push('DEVICE VOICE');
  }, sound);
  await page.goto(`${URL}?lang=${lang}`);
  await page.waitForFunction(() => window.TBC && document.querySelector('#tray .t'));
  return seen;
}
const tile = (page, w) => page.locator(`#tray .t[data-w="${w}"]`);
async function wishDone(page, key) { await page.waitForFunction((k) => TBC.roundKey !== k || !document.getElementById('card').hidden, key, { timeout: 12000 }); }

for (const lang of ['en', 'he', 'es']) for (const [w, h] of [[320, 568], [390, 844]]) {
  test(`level 1, ${lang}, ${w}x${h}: six wishes by tapping words, then the card with the ways on`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: w, height: h });
    const seen = await open(page, lang);
    expect(await fitProblems(page, [...BAR, '#show', '#tray .t'])).toEqual([]);
    for (const word of ['frog', 'dog', 'hat', 'pizza', 'dinosaur', 'rocket']) {
      const key = await page.evaluate(() => TBC.roundKey);
      await expect(page.locator('#words')).toBeHidden();
      await expect(page.locator('#show')).toBeVisible();
      if (word === 'dog') {   // a wrong word: the world does it, nothing is lost, the wish stays
        await tile(page, 'car').click();
        await expect(page.locator('#say')).toHaveText('A car');
        expect(await page.evaluate(() => TBC.roundKey)).toBe(key);
        await expect(page.locator('#wish')).toHaveText('Now I want a dog.');   // and now the sentence helps
      }
      await tile(page, word).click();
      await wishDone(page, key);
    }
    await expect(page.locator('#card .card')).toBeVisible();
    for (const s of ['#nextLevelBtn', '#freeBtn']) await expect(page.locator(s)).toBeVisible();
    expect(await fitProblems(page, ['#nextLevelBtn', '#freeBtn'])).toEqual([]);
    expect(await leak(page)).toEqual([]);
    // the next level is the biggest button of the card, and no other game stands beside it
    const [nl, fr] = [await page.locator('#nextLevelBtn').boundingBox(), await page.locator('#freeBtn').boundingBox()];
    expect(nl.width * nl.height).toBeGreaterThan(1.5 * fr.width * fr.height); expect(nl.y).toBeLessThan(fr.y);
    await expect(page.locator('#card .cde-nx')).toHaveCount(0);
    const [ti, st] = [await page.locator('#cardTitle').boundingBox(), await page.locator('#card .stars').boundingBox()];
    expect(ti.y + ti.height).toBeLessThanOrEqual(st.y + 1); expect(st.y + st.height).toBeLessThanOrEqual(nl.y + 1);   // nothing covers the title
    await page.click('#nextLevelBtn');
    expect(await page.evaluate(() => TBC.roundKey)).toBe('1:0');
    expect(seen).toEqual({ errs: [], land: [] });
  });
}

for (const [w, h, font] of [[320, 568, ''], [320, 568, 'wide'], [390, 844, ''], [768, 1024, ''], [1366, 768, '']]) {
  test(`${w}x${h} ${font}: every level fits, no sideways page scroll, every word 44 px and within reach`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    if (font) await wideFont(page);
    await open(page, 'he');
    for (let l = 0; l < 9; l++) {
      await page.evaluate((i) => TBC.go(Math.min(i, 7), i === 8), l);
      const look = () => page.evaluate(() => {
        const bad = [], tray = document.getElementById('tray').getBoundingClientRect(), wr = document.getElementById('world').getBoundingClientRect();
        if (tray.bottom > innerHeight + 1) bad.push('tray below the screen ' + tray.bottom);
        if (wr.height < 160) bad.push('world ' + wr.height);
        if (document.documentElement.scrollWidth > innerWidth) bad.push('sideways scroll');
        for (const b of document.querySelectorAll('#tray .t, #tray .more')) {
          const q = b.getBoundingClientRect(), row = b.closest('.row');
          if (q.height < 44 || q.width < 44) bad.push(`${b.textContent} ${q.width}x${q.height}`);
          if (q.top < tray.top - 1 || q.bottom > innerHeight) bad.push(b.textContent + ' above or below');
          if (q.right > innerWidth && row.scrollWidth <= row.clientWidth) bad.push(b.textContent + ' out of reach');
        }
        const more = document.querySelector('#tray .more')?.getBoundingClientRect(), things = document.querySelector('#tray .row')?.getBoundingClientRect();
        if (more && more.left < things.right - 0.5) bad.push(`the more-words button covers a word ${more.left} < ${things.right}`);
        return bad;
      });
      expect(await look(), `level ${l + 1}`).toEqual([]);
      if (l === 8) { expect(await fitProblems(page, ['#homePill', '#lvl', '#cdePause', '#snd', '#keep'])).toEqual([]); continue; }
      expect(await fitProblems(page, [...BAR, '#show'])).toEqual([]);
      await page.click('#show');
      expect(await look(), `level ${l + 1} with the sentence`).toEqual([]);
      expect(await fitProblems(page, [...BAR, '#tr', '#words'], [...BAR, '#tr'])).toEqual([]);
    }
  });
}

for (const [w, h] of [[320, 568], [390, 740], [768, 740], [1366, 768]]) {
  test(`${w}x${h}: house, tree and whatever stands on them are whole, below the button row`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await page.evaluate(() => TBC.go(0, true));
    const above = () => page.evaluate(() => {
      const bar = Math.max(...[...document.querySelectorAll('.top > *')].map((e) => e.getBoundingClientRect().bottom));
      return [...document.querySelectorAll('#stage .place:not(.away):not(:empty), #stage .one')].filter((e) => e.getBoundingClientRect().top < bar - 1).map((e) => `${e.className} ${Math.round(e.getBoundingClientRect().top)} < ${Math.round(bar)}`);
    });
    expect(await above()).toEqual([]);
    for (const x of ['two', 'cat', 'purple', 'dance', 'on', 'house']) await tile(page, x).click();
    expect(await above()).toEqual([]);
    for (const x of ['big', 'jump', 'tree']) await tile(page, x).click();
    expect(await above()).toEqual([]);
  });
}

test('one voice: a tapped word is said once, the sentence of the next wish once, never the device voice', async ({ page }) => {
  await open(page);
  await tile(page, 'cat').click();
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => window.__plays)).toEqual(['w-cat.mp3']);
  await tile(page, 'frog').click();
  await wishDone(page, '0:0');
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => window.__plays)).toEqual(['w-cat.mp3', 'frog.mp3', 'now-i-want-a-dog.mp3']);
  await page.click('#snd');
  await tile(page, 'cat').click();
  expect(await page.evaluate(() => window.__plays.length)).toBe(3);   // sound off: nothing plays
});

test('hear first: the girl speaks, the sentence stays away until a word does not fit; a wish come true is read with its words marked', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // the pulsing button never stands still for Playwright
  await open(page);
  await expect(page.locator('#hear')).toContainText('Tap and listen');
  expect((await page.locator('#hear').boundingBox()).width).toBeGreaterThan(150);
  expect(await page.locator('#app').innerText()).not.toMatch(/I want/);
  await page.click('#hear');
  await expect(page.locator('#hear')).toContainText('Hear it again');
  expect(await page.evaluate(() => window.__plays)).toEqual(['i-want-a-frog.mp3']);
  await expect(page.locator('#words')).toBeHidden();
  await tile(page, 'hat').click();
  await expect(page.locator('#wish')).toHaveText('I want a frog.');
  await tile(page, 'frog').click();
  await expect(page.locator('#wish mark')).toHaveText('frog');
  await wishDone(page, '0:0');
  await expect(page.locator('#words')).toBeHidden();
});

test('from level 2 the first wrong word brings her voice again, the second one the sentence', async ({ page }) => {
  await open(page);
  await tile(page, 'cat').click();
  await page.evaluate(() => { window.__plays = []; TBC.go(1); });
  await tile(page, 'car').click();
  await expect.poll(() => page.evaluate(() => window.__plays)).toEqual(['i-want-a-blue-frog.mp3', 'car.mp3', 'i-want-a-blue-frog.mp3']);
  await expect(page.locator('#words')).toBeHidden();
  await tile(page, 'red').click();
  await expect(page.locator('#wish')).toHaveText('I want a blue frog.');
});

test('no sound (blocked by the browser, or switched off): the sentence is there', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // the pulsing button never stands still for Playwright
  await open(page, 'en', 'blocked');
  await expect(page.locator('#words')).toBeHidden();
  await page.click('#hear');
  await expect(page.locator('#wish')).toHaveText('I want a frog.');
  await page.click('#snd');
  await tile(page, 'frog').click();
  await wishDone(page, '0:0');
  await expect(page.locator('#wish')).toHaveText('Now I want a dog.');
});

test('a wish by meaning takes any right answer', async ({ page }) => {
  await open(page);
  for (const food of ['banana', 'apple']) {
    await page.evaluate(() => { TBC.S.lvl = 5; TBC.S.wish = 2; TBC.S.free = false; TBC.go(5); });
    for (const w of [food, 'in', 'box']) await tile(page, w).click();
    await expect(page.locator('#wish mark').first()).toHaveText('something to eat');
    await wishDone(page, '5:2');
  }
});

test('help: first the sound of a missing word, then its first letter; the word is never tapped or marked', async ({ page }) => {
  await open(page);
  await page.evaluate(() => TBC.go(1));
  const looks = () => page.evaluate(() => [...document.querySelectorAll('#tray .t')].map((b) => b.className + b.getAttribute('style') + b.getAttribute('aria-pressed') + getComputedStyle(b).outlineStyle).join('|'));
  const before = await looks();
  await page.click('#help');
  await expect(page.locator('#clue')).toBeVisible();
  await expect(page.locator('#clue .letter')).toHaveCount(0);
  expect((await page.evaluate(() => window.__plays)).pop()).toBe('frog.mp3');
  await page.click('#help');
  await expect(page.locator('#clue .letter')).toHaveText('f');
  await page.click('#help');
  expect(await looks()).toBe(before);
  expect(await page.evaluate(() => [Object.keys(TBC.P).length, TBC.roundKey])).toEqual([0, '1:0']);
  await tile(page, 'frog').click();
  await expect(page.locator('#clue')).toBeHidden();
  await page.evaluate(() => TBC.setWait(300));   // a pause brings the same two clues, then stays quiet
  await expect(page.locator('#clue .letter')).toHaveText('b');
  await page.waitForTimeout(900);
  expect(await page.evaluate(() => TBC.roundKey)).toBe('1:0');
});

test('free play: every order works, a kept thing and the level are still there after a reload', async ({ page }) => {
  await open(page);
  await page.click('#lvl');
  await expect(page.locator('#card [data-lvl]')).toHaveCount(8);
  await page.click('#freeBtn');
  for (const w of ['three', 'blue', 'small', 'cat', 'sleep', 'under', 'table']) await tile(page, w).click();
  await expect(page.locator('#say')).toHaveText('Three small blue cats sleep under the table.');
  await expect(page.locator('#stage .one')).toHaveCount(3);
  expect(await page.evaluate(() => TBC.scene)).toBe('home');
  await page.click('#moreBtn');
  await tile(page, 'dragon').click();
  await expect(page.locator('#say')).toHaveText('Three small blue dragons sleep under the table.');
  await page.click('#keep');
  await expect(page.locator('#kept .k')).toHaveCount(3);
  await page.reload();
  await page.waitForFunction(() => window.TBC);
  expect(await page.evaluate(() => [TBC.S.free, TBC.S.world.home.map((p) => p.thing)])).toEqual([true, ['dragon']]);
  await page.click('#lvl');
  await page.click('#card [data-lvl="7"]');
  await expect(page.locator('#hearText')).toHaveText('Hear it again');
  await page.click('#show');
  await expect(page.locator('#wish')).toHaveText('Two purple animals dance on the house!');
});

test('the last level ends on the shared end card with one next game', async ({ page }) => {
  test.setTimeout(90000);
  await open(page);
  await page.click('#snd');
  await page.evaluate(() => TBC.go(7));
  for (let i = 0; i < 6; i++) {
    const key = await page.evaluate(() => TBC.roundKey);
    for (let n = 0; n < 8 && !(await page.evaluate(() => TBC.busy)); n++) await page.evaluate(() => TBC.dbg.solveForTest());
    await wishDone(page, key);
  }
  await expect(page.locator('#card .cde-end')).toBeVisible();
  await expect(page.locator('#card [data-kdm-primary]')).toHaveCount(1);
  await expect(page.locator('#card [data-kdm-primary]')).toHaveAttribute('href', /^\/games\/[a-z-]+\/$/);
  await expect(page.locator('#freeBtn')).toBeVisible();
});

test('translation only after a tap, and gone again with the next wish', async ({ page }) => {
  await open(page, 'he');
  await expect(page.locator('#tr')).toBeHidden();   // no sentence yet, so nothing to translate
  await page.click('#show');
  await expect(page.locator('#trans')).toBeHidden();
  await page.click('#tr');
  await expect(page.locator('#trans')).toHaveText('אני רוצה צפרדע.');
  await tile(page, 'frog').click();
  await wishDone(page, '0:0');
  await expect(page.locator('#trans')).toBeHidden();
  await page.click('#show');
  await page.click('#tr');
  await page.evaluate(() => TBC.go(0, true));   // free play has no wish to translate
  await expect(page.locator('#trans')).toBeHidden();
  await expect(page.locator('#trans')).toHaveText('');
});

test('keyboard: a word with Enter, Escape closes the level list and gives the focus back', async ({ page }) => {
  await open(page);
  await tile(page, 'cat').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#say')).toHaveText('A cat');
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement.textContent)).toBe('frog');
  await page.locator('#lvl').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#card')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#card')).toBeHidden();
  expect(await page.evaluate(() => document.activeElement.id)).toBe('lvl');
});

test('reduced motion: nothing moves, and the action still shows', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await page.evaluate(() => TBC.go(0, true));
  for (const w of ['cat', 'fly']) await tile(page, w).click();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  const up = await page.evaluate(() => { const o = document.querySelector('.one').getBoundingClientRect(), b = document.querySelector('.one .body').getBoundingClientRect(); return o.bottom - b.bottom; });
  expect(up).toBeGreaterThan(10);
  await expect(page.locator('.one .wing')).toHaveCount(2);
});

test('the page brings its own fonts and asks no other site for anything', async ({ page }) => {
  const out = [];
  page.on('request', (r) => { if (!/^(data|blob):/.test(r.url()) && new globalThis.URL(r.url()).hostname !== 'localhost') out.push(r.url()); });
  await open(page, 'he');
  expect(await page.evaluate(async () => (await Promise.all(['600 20px Fredoka', '500 16px Rubik'].map((f) => document.fonts.load(f, 'aא')))).every((x) => x.length > 0))).toBe(true);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('#tray .t')).fontFamily)).toMatch(/^Fredoka/);
  expect(out).toEqual([]);
});

test('contrast: text is WCAG AA', async ({ page }) => {
  await open(page, 'es');
  await page.evaluate(() => TBC.go(7));
  expect(await contrastProblems(page, '#hearText, #show')).toEqual([]);
  await page.click('#show'); await page.click('#tr'); await page.click('#help'); await page.click('#help');
  expect(await contrastProblems(page, '#wish, #trans, #say, .t, .pill, .ibtn, #clue span, #clue .letter')).toEqual([]);
  await tile(page, 'cat').click();
  expect(await contrastProblems(page, '#say, .t')).toEqual([]);
  await page.click('#lvl');
  expect(await contrastProblems(page, '.card h2, .card button, .card a')).toEqual([]);
});

test('speech sync: a word never plays over the next wish', async ({ page }) => {
  test.skip(!!process.env.CI, 'speech-sync needs real audio output (CI has none)');
  test.setTimeout(60000);
  await instrumentSpeech(page, { audio: /\/audio\/[a-z0-9-]+\.mp3/, visual: () => (window.TBC && TBC.roundKey) || '', answerSel: '#tray .t' });
  await open(page, 'en', 'real');
  for (const w of ['frog', 'dog', 'hat', 'pizza']) {
    const key = await page.evaluate(() => TBC.roundKey);
    await page.waitForTimeout(1500);
    await tile(page, w).click();
    await wishDone(page, key);
  }
  await page.waitForTimeout(2500);
  const r = checkSpeech(await page.evaluate(() => window.__sync));
  expect(r.spoken).toBeGreaterThan(6);
  expect(r.problems).toEqual([]);
});

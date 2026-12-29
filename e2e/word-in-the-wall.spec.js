// Word in the Wall (/games/word-in-the-wall/): level 1 played to its card in three languages on phones, every level on four screens
// and with a wide font, the first screen, the wall that never shows its word, mistakes, no sound, keyboard, reduced motion, contrast.
// The rules, cheats and recordings: src/__tests__/wordInTheWall.test.js; all levels: wordInTheWallPlay.test.js.
import { test, expect } from '@playwright/test';
import process from 'node:process';
import { fitProblems, wideFont, leak, contrastProblems } from './lib/game-checks.mjs';
import { standsIn } from './lib/whole-word.mjs';
import { instrumentSpeech, checkSpeech } from './lib/speech-sync.mjs';

const URL = '/games/word-in-the-wall/index.html';
const BAR = ['#homePill', '#lvl', '#cdePause', '#snd'];

async function open(page, lang = 'en', { sound = 'half a second', calm = false } = {}) {
  const seen = { errs: [], land: [] };
  page.on('pageerror', (e) => seen.errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') seen.errs.push(m.text()); });
  page.on('request', (r) => { if (r.url().includes('/api/land')) seen.land.push(r.url()); });
  await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  if (calm) await page.emulateMedia({ reducedMotion: 'reduce' });   // nothing pulses or rolls: safe to tap and to measure
  // GitHub has no sound device, so a clip "plays" for half a second here; 'blocked' = the browser refuses; 'real' = leave it alone
  await page.addInitScript((how) => {
    window.__plays = []; window.__how = how;
    if (how === 'real') return;
    HTMLMediaElement.prototype.play = function () {
      window.__plays.push(this.src.replace(/^.*\/|\.mp3$/g, ''));
      if (window.__how === 'blocked') return Promise.reject(new DOMException('play() is not allowed', 'NotAllowedError'));
      if (window.__how === 'broken') return Promise.reject(new DOMException('no source', 'NotSupportedError'));
      const n = (this.__n = (this.__n || 0) + 1);
      setTimeout(() => { if (this.__n === n) this.dispatchEvent(new Event('ended')); }, 500);
      return Promise.resolve();
    };
    if (window.speechSynthesis) window.speechSynthesis.speak = () => window.__plays.push('DEVICE VOICE');
  }, sound);
  await page.goto(`${URL}?lang=${lang}`);
  await page.waitForFunction(() => window.WITW && document.querySelector('#board .tile'));
  return seen;
}
const ready = (page) => page.waitForFunction(() => WITW.phase === 'roll' && !document.querySelector('#hear.call'));
async function pass(page) {
  await ready(page);
  const key = await page.evaluate(() => WITW.roundKey);
  expect(await page.evaluate(() => WITW.dbg.solveForTest())).toBe(true);
  await page.waitForFunction((k) => WITW.roundKey !== k || !document.getElementById('card').hidden, key, { timeout: 15000 });
}

for (const lang of ['en', 'he', 'es']) for (const [w, h] of [[320, 568], [390, 844]]) {
  test(`${lang} ${w}x${h}: level 1 to its card; every control on screen; the card has one way on that leads`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: w, height: h });
    const seen = await open(page, lang, { calm: true });
    expect(await fitProblems(page, [...BAR, '#hear', '#board .tile'])).toEqual([]);
    for (let r = 0; r < 8; r++) { await expect(page.locator('#word')).toHaveCSS('direction', 'ltr'); await pass(page); }
    await expect(page.locator('#card .card')).toBeVisible();
    expect(await fitProblems(page, ['#nextLevelBtn', '#runBtn'])).toEqual([]);
    expect(await leak(page)).toEqual([]);
    // the next level is the biggest button of the card, and no other game stands beside it
    const [nl, fr] = [await page.locator('#nextLevelBtn').boundingBox(), await page.locator('#runBtn').boundingBox()];
    expect(nl.width * nl.height).toBeGreaterThan(1.5 * fr.width * fr.height); expect(nl.y).toBeLessThan(fr.y);
    await expect(page.locator('#card .cde-nx')).toHaveCount(0);
    const [ti, st] = [await page.locator('#cardTitle').boundingBox(), await page.locator('#card .stars').boundingBox()];
    expect(ti.y + ti.height).toBeLessThanOrEqual(st.y + 1); expect(st.y + st.height).toBeLessThanOrEqual(nl.y + 1);   // nothing covers the title
    // the level list has the card of another game: the longest name and the longest line it can have in this language
    await page.click('#nextLevelBtn');
    expect(await page.evaluate(() => WITW.S.lvl)).toBe(1);
    await page.click('#lvl');
    await page.evaluate((l) => {
      const all = Object.values(window.CDE_WAY.GAMES), long = (f) => all.map(f).sort((a, b) => b.length - a.length)[0], c = document.querySelector('#card .cde-nx');
      c.querySelector('.cde-name').textContent = long((g) => g.n); c.querySelector('.cde-why').textContent = long((g) => g[l]);
    }, lang);
    await page.locator('#card .cde-nx').scrollIntoViewIfNeeded();
    expect(await fitProblems(page, ['#card .cde-nx a'])).toEqual([]);
    expect(seen).toEqual({ errs: [], land: [] });
  });
}

for (const [w, h, font] of [[320, 568, ''], [320, 568, 'wide'], [390, 844, ''], [768, 1024, ''], [1366, 768, ''], [740, 360, '']]) {
  test(`${w}x${h} ${font}: every level fits without scrolling, letters 44 px, the word and the sign on the wall are free to see`, async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: w, height: h });
    if (font) await wideFont(page);
    await open(page, 'he', { calm: true });
    for (let l = 0; l < 12; l++) {
      await page.evaluate((i) => WITW.play(Math.min(i, 10), i === 11), l);
      const r = await page.evaluate(() => {
        const bad = [], box = (s) => document.querySelector(s).getBoundingClientRect(), wide = innerWidth > innerHeight && innerHeight <= 480;
        if (document.documentElement.scrollWidth > innerWidth) bad.push('sideways scroll');
        for (const b of document.querySelectorAll('#board .tile')) {
          const q = b.getBoundingClientRect();
          if (q.height < 44 || q.width < 44) bad.push(`${b.textContent} ${q.width}x${q.height}`);
          if (!wide && q.bottom > innerHeight) bad.push(`${b.textContent} below the screen`);
        }
        const world = box('#world'), word = box('#word'), head = box('#head'), wall = box('#wall'), hear = box('#hear'), top = box('.top');
        if (word.left < world.left || word.right > world.right) bad.push('word wider than the road');
        if (head.top < top.bottom - 2) bad.push(`the head is under the buttons ${head.top} < ${top.bottom}`);
        if (box('#legs').bottom > hear.top + 6 && !wide) bad.push('the feet are under the button');
        if (wall.top < top.bottom - 14) bad.push(`the wall starts under the buttons ${wall.top}`);
        const sign = box('#sign svg'), hidden = Math.max(0, sign.bottom - head.top) / sign.height;
        if (hidden > 0.45) bad.push(`the sign is hidden behind the head ${hidden.toFixed(2)}`);
        return bad;
      });
      expect(r, `level ${l + 1}`).toEqual([]);
      expect(await fitProblems(page, [...BAR, '#hear'])).toEqual([]);
    }
  });
}

test('the word fits through the hole: at the moment the wall is here, its three blocks lie inside', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, 'en', { calm: true });
  const r = await page.evaluate(() => {
    const w = document.getElementById('wall'); w.style.transform = 'translate(-50%,0) scale(1)';
    const a = w.getBoundingClientRect(), b = document.getElementById('word').getBoundingClientRect(), k = a.width / 540;
    return { left: b.left - (a.left + 108 * k), right: a.left + 432 * k - b.right, top: b.top - (a.top + 104 * k), bottom: a.top + 238 * k - b.bottom };
  });
  for (const k in r) expect(r[k], k).toBeGreaterThan(-3);
});

test('the first screen: a large "Tap and listen" button calls, the wall stands still; heard, it says "Hear it again"', async ({ page }) => {
  await open(page, 'en', { sound: 'blocked', calm: true });
  await expect(page.locator('#hear')).toContainText('Tap and listen');
  await expect(page.locator('#hear')).toHaveClass(/call/);
  const box = await page.locator('#hear').boundingBox();
  expect(box.width).toBeGreaterThan(200); expect(box.height).toBeGreaterThanOrEqual(56);
  expect(await page.evaluate(() => WITW.phase)).toBe('wait');
  await page.evaluate(() => { window.__how = 'plays'; });
  await page.click('#hear');
  await expect(page.locator('#hear')).toContainText('Hear it again');
  await expect(page.locator('#hear')).not.toHaveClass(/call/);
});

test('the wall rolls closer from level 3 on, passes over the word after a right letter, and the word is the new one', async ({ page }) => {
  await open(page);
  await page.evaluate(() => WITW.play(2));
  await ready(page);
  const a = await page.evaluate(() => WITW.x);
  await page.waitForFunction((x) => WITW.x > x + 0.05, a);
  const to = await page.evaluate(() => WITW.wall.to);
  await pass(page);
  await expect(page.locator('#word')).toHaveText(to);
  expect(await page.evaluate(() => WITW.count)).toBe(1);
});

test('a wrong letter: both words are written and said, then another wall comes', async ({ page }) => {
  await open(page, 'he', { calm: true });
  await ready(page);
  const to = await page.evaluate(() => { window.__plays.length = 0; WITW.dbg.missForTest(); return WITW.wall.to; });
  await expect(page.locator('#board .said')).toHaveCount(2);
  await expect(page.locator('#board .said0 .big')).toHaveText(to);
  expect(await fitProblems(page, ['#board .said', '#goOn'])).toEqual([]);
  const go = await page.evaluate(() => {   // words and arrow in one centred line, right to left in Hebrew
    const q = (s) => document.querySelector(s).getBoundingClientRect(), b = q('#goOn'), t = q('#goOn span'), a = q('#goOn svg'), mid = (r) => r.top + r.height / 2;
    return { line: Math.abs(mid(t) - mid(a)), middle: Math.abs((Math.min(t.left, a.left) + Math.max(t.right, a.right)) / 2 - (b.left + b.width / 2)), arrowLeft: a.right <= t.left };
  });
  expect(go.line).toBeLessThan(3); expect(go.middle).toBeLessThan(3); expect(go.arrowLeft).toBe(true);
  await page.waitForFunction(() => window.__plays.length >= 2);
  await page.click('#goOn');
  await expect(page.locator('#board .tile').first()).toBeVisible();
  expect(await page.evaluate(() => WITW.wall.to)).not.toBe(to);
  expect(await page.evaluate(() => window.__plays.includes('DEVICE VOICE'))).toBe(false);
});

for (const [lang, sound] of [['en', 'broken'], ['he', 'broken'], ['es', 'off']]) {
  test(`${lang}, sound ${sound}: a picture or the home word stands there, never the English word`, async ({ page }) => {
    await open(page, lang, { sound: sound === 'off' ? 'half a second' : sound, calm: true });
    if (sound === 'off') await page.click('#snd');
    await expect(page.locator('#see')).toBeVisible();
    await expect(page.locator('#hear')).toBeHidden();
    const w = await page.evaluate(() => ({ to: WITW.wall.to, g: WITW.D.WORDS[WITW.wall.to] }));
    if (lang === 'en') await expect(page.locator('#see svg')).toBeVisible(); else await expect(page.locator('#seeWord')).toHaveText(w.g[lang === 'he' ? 0 : 1]);
    if (!w.g.some((g) => standsIn(w.to, g))) expect(standsIn(w.to, await page.locator('#see').innerText()), `"${w.to}" stands there`).toBe(false);   // "rat" is not in "rata"
    expect(await fitProblems(page, ['#see', '#board .tile'])).toEqual([]);
  });
}

test('keyboard: a letter with Enter, Escape closes the level list and gives the focus back, older children start at ship', async ({ page }) => {
  await open(page, 'en', { calm: true });
  await ready(page);
  await page.locator('#board .tile').first().focus();
  await page.keyboard.press('Enter');
  expect(await page.evaluate(() => WITW.phase === 'out' || document.querySelector('#board').className === 'shut')).toBe(true);
  await page.locator('#lvl').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#card [data-lvl]')).toHaveCount(11);
  await page.keyboard.press('Escape');
  await expect(page.locator('#card')).toBeHidden();
  expect(await page.evaluate(() => document.activeElement.id)).toBe('lvl');
  await page.click('#lvl');
  await page.click('#card [data-lvl="8"]');
  expect(await page.evaluate(() => WITW.S.lvl)).toBe(8);
});

test('reduced motion: nothing moves, no wall arrives by itself', async ({ page }) => {
  await open(page, 'en', { calm: true });
  await page.evaluate(() => WITW.play(7));
  await ready(page);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  const key = await page.evaluate(() => WITW.roundKey), at = await page.locator('#wall').boundingBox();
  await page.waitForTimeout(2500);
  expect(await page.evaluate(() => WITW.roundKey)).toBe(key);
  expect(await page.locator('#wall').boundingBox()).toEqual(at);
  await pass(page);
});

test('the last wall of the last level opens the shared end card: the walls go on, and one next game', async ({ page }) => {
  test.setTimeout(90000);
  await open(page, 'en', { calm: true });
  await page.evaluate(() => WITW.play(10));
  for (let i = 0; i < 8; i++) await pass(page);
  await expect(page.locator('#card .cde-end')).toBeVisible();
  await expect(page.locator('#card [data-kdm-primary]')).toHaveAttribute('id', 'runBtn');
  await expect(page.locator('#card .cde-nx a')).toHaveAttribute('href', /^\/games\/[a-z-]+\/$/);
});

test('the page brings its own fonts and asks no other site for anything', async ({ page }) => {
  const out = [];
  page.on('request', (r) => { if (!/^(data|blob):/.test(r.url()) && new globalThis.URL(r.url()).hostname !== 'localhost') out.push(r.url()); });
  await open(page, 'he');
  expect(out).toEqual([]);
});

test('contrast: text is WCAG AA', async ({ page }) => {
  await open(page, 'he', { calm: true });
  await ready(page);
  expect(await contrastProblems(page, '#hear, .pill, .tile, #tip, .bk')).toEqual([]);
  await page.evaluate(() => WITW.dbg.missForTest());
  await expect(page.locator('#board .said')).toHaveCount(2);
  expect(await contrastProblems(page, '.said .cap, .said .big b, .said .mean, #goOn')).toEqual([]);
  await page.click('#lvl');
  expect(await contrastProblems(page, '.card h2, .card h3, .card p, .card button, .card a, .still')).toEqual([]);
});

test('speech sync: a wall never speaks over the one before', async ({ page }) => {
  test.skip(!!process.env.CI, 'speech-sync needs real audio output (CI has none)');
  test.setTimeout(90000);
  await instrumentSpeech(page, { audio: /\/audio\/[a-z]+\.mp3/, visual: () => (window.WITW && WITW.roundKey) || '', answerSel: '#board .tile' });
  await open(page, 'en', { sound: 'real' });
  await page.click('#hear');
  for (let i = 0; i < 5; i++) { await page.waitForTimeout(1500); await page.evaluate(() => WITW.dbg[Math.random() < 0.3 ? 'missForTest' : 'solveForTest']()); await page.waitForTimeout(3500); }
  const r = checkSpeech(await page.evaluate(() => window.__sync));
  expect(r.spoken).toBeGreaterThan(4);
  expect(r.problems).toEqual([]);
});

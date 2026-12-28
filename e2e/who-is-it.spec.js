// Who Is It? (/games/who-is-it/): level 1 played to its card in three languages on phones, every kind of round on four sizes and
// with a wide font, one voice that says a tapped word once, help, the listening and telling rounds, keyboard, reduced motion and
// contrast. The English of every sentence, the rounds and the clips: src/__tests__/whoIsIt.test.js.
import { test, expect } from '@playwright/test';
import process from 'node:process';
import { fitProblems, wideFont, leak, contrastProblems } from './lib/game-checks.mjs';
import { instrumentSpeech, checkSpeech } from './lib/speech-sync.mjs';

const URL = '/games/who-is-it/index.html';
const BAR = ['#homePill', '#lvl', '#cdePause', '#snd', '#hear', '#help'];

async function open(page, lang = 'en', sound = 'ok') {
  const seen = { errs: [], land: [] };
  page.on('pageerror', (e) => seen.errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') seen.errs.push(m.text()); });
  page.on('request', (r) => { if (r.url().includes('/api/land')) seen.land.push(r.url()); });
  await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  // GitHub has no sound device, so a clip "plays" for half a second here; 'blocked' = the browser refuses; 'real' = leave it alone
  await page.addInitScript((how) => {
    window.__plays = [];
    if (window.speechSynthesis) window.speechSynthesis.speak = () => window.__plays.push('DEVICE VOICE');
    if (how === 'real') return;
    HTMLMediaElement.prototype.play = function () {
      window.__plays.push(this.src.replace(/^.*\//, ''));
      if (how === 'blocked') return Promise.reject(new DOMException('play() is not allowed', 'NotAllowedError'));
      const n = (this.__n = (this.__n || 0) + 1);
      setTimeout(() => { if (this.__n === n) this.dispatchEvent(new Event('ended')); }, 500);
      return Promise.resolve();
    };
  }, sound);
  await page.goto(`${URL}?lang=${lang}`);
  await page.waitForFunction(() => window.WI && document.querySelector('#tray .t'));
  return seen;
}
const tile = (page, w) => page.locator(`#tray .t[data-w="${w}"]`);
// right taps on the real tiles and children until the round is over
async function solve(page) {
  const id = await page.evaluate(() => WI.roundId);
  for (let i = 0; i < 200; i++) {
    if (await page.evaluate((r) => WI.roundId !== r || !document.getElementById('card').hidden || (WI.dbg.stepForTest(), false), id)) return;
    await page.waitForTimeout(120);
  }
  throw new Error('round not finished');
}
async function to(page, phase) { for (let i = 0; i < 100 && (await page.evaluate(() => WI.phase)) !== phase; i++) { await page.evaluate(() => WI.dbg.stepForTest()); await page.waitForTimeout(120); } expect(await page.evaluate(() => WI.phase)).toBe(phase); }

for (const lang of ['en', 'he', 'es']) for (const [w, h] of [[320, 568], [390, 844]]) {
  test(`level 1, ${lang}, ${w}x${h}: six children found by asking, then the card with the ways on`, async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width: w, height: h });
    const seen = await open(page, lang);
    expect(await fitProblems(page, [...BAR, '#tray .t', '.kid'])).toEqual([]);
    for (let i = 0; i < 6; i++) { expect(await page.evaluate(() => WI.roundKey)).toBe(`0:${i}`); await solve(page); }
    await expect(page.locator('#card .card')).toBeVisible();
    const ways = ['#nextLevelBtn', '#listenBtn'];
    for (const s of ways) await expect(page.locator(s)).toBeVisible();
    expect(await fitProblems(page, ways)).toEqual([]);
    expect(await leak(page)).toEqual([]);
    // the next level is the biggest button of the card, and no other game stands beside it
    const [nl, fr] = [await page.locator('#nextLevelBtn').boundingBox(), await page.locator('#listenBtn').boundingBox()];
    expect(nl.width * nl.height).toBeGreaterThan(1.5 * fr.width * fr.height); expect(nl.y).toBeLessThan(fr.y);
    await expect(page.locator('#card .cde-nx')).toHaveCount(0);
    const [ti, st] = [await page.locator('#cardTitle').boundingBox(), await page.locator('#card .stars').boundingBox()];
    expect(ti.y + ti.height).toBeLessThanOrEqual(st.y + 1); expect(st.y + st.height).toBeLessThanOrEqual(nl.y + 1);   // nothing covers the title
    await page.click('#nextLevelBtn');
    expect(await page.evaluate(() => WI.roundKey)).toBe('1:0');
    expect(seen).toEqual({ errs: [], land: [] });
  });
}

for (const [w, h, font] of [[320, 568, ''], [320, 568, 'wide'], [390, 664, ''], [390, 844, ''], [768, 1024, ''], [1366, 768, ''], [740, 360, '']]) {
  test(`${w}x${h} ${font}: every kind of round fits: no sideways scroll, every word and child 44 px, children big enough and apart`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: w, height: h });
    if (font) await wideFont(page);
    await open(page, 'he');
    const look = () => page.evaluate(() => {
      const bad = [], R = (e) => e.getBoundingClientRect(), field = R(document.getElementById('world')), bar = Math.max(...[...document.querySelectorAll('.top > *')].map((e) => R(e).bottom)), kids = [...document.querySelectorAll('.kid')].map(R);
      if (document.documentElement.scrollWidth > innerWidth) bad.push('sideways scroll');
      for (const k of kids) {
        if (k.width < 44 || k.height < 58) bad.push(`child ${k.width.toFixed(0)}x${k.height.toFixed(0)}`);
        if (k.left < -0.5 || k.right > innerWidth + 0.5 || k.top < bar - 12 || k.bottom > field.bottom + 0.5) bad.push('child outside');
        for (const o of kids) if (o !== k && Math.min(k.right, o.right) - Math.max(k.left, o.left) > 1 && Math.min(k.bottom, o.bottom) - Math.max(k.top, o.top) > 1) bad.push('children overlap');
      }
      for (const b of document.querySelectorAll('#tray:not([hidden]) .t, #panel:not([hidden]) button')) {
        const q = R(b), row = b.closest('.row');
        if (q.height < 43.9 || q.width < 43.9) bad.push(`${b.textContent} ${q.width.toFixed(0)}x${q.height.toFixed(0)}`);
        if (q.bottom > innerHeight + 0.5 && innerHeight > 480) bad.push(b.textContent + ' below the screen');
        if (q.right > innerWidth + 0.5 && !(row && row.scrollWidth > row.clientWidth)) bad.push(b.textContent + ' out of reach');
      }
      return [...new Set(bad)];
    });
    for (let l = 0; l < 8; l++) for (let n = 0; n < 3; n++) {
      await page.evaluate((i) => WI.go(i), l);
      expect(await look(), `level ${l + 1}`).toEqual([]);
      if (l === 6) { await page.click('#showBtn'); expect(await look(), 'words shown').toEqual([]); }
    }
    await page.evaluate(() => WI.go(3)); await page.locator('#tray .t-have').first().click(); await tile(page, 'Is').click(); await page.waitForTimeout(150);
    expect(await look(), 'with the longest message').toEqual([]);
    await page.evaluate(() => WI.go(5)); await to(page, 'sit');
    const slide = await page.evaluate(() => { const p = document.getElementById('panel').getBoundingClientRect(); return p.bottom <= Math.max(innerHeight, 330) + 1; });
    expect(slide).toBe(true); expect(await look(), 'sitting down').toEqual([]);
  });
}

test('one voice: a tapped word is said once, then the question and its answer; sound off is quiet', async ({ page }) => {
  await open(page);
  await tile(page, 'shirt').click();
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.__plays)).toEqual(['w-shirt.mp3']);
  const her = await page.evaluate(() => (WI.R.g === 'she' ? 'her' : 'his'));
  await tile(page, 'red').click(); await tile(page, her).click();
  await expect(page.locator('#line')).toHaveText(`Is ${her} shirt red?`);
  await expect(page.locator('#say')).toHaveText(/^(Yes, it is\.|No, it isn't\.)$/, { timeout: 9000 });
  const plays = await page.evaluate(() => window.__plays);
  expect(plays.slice(0, 3)).toEqual(['w-shirt.mp3', 'w-red.mp3', `is-${her}-shirt-red.mp3`]); expect(plays[3]).toMatch(/^(yes-it-is|no-it-isnt)\.mp3$/);
  await page.evaluate(() => WI.go(1)); await page.click('#snd');
  const n = await page.evaluate(() => window.__plays.length);
  await tile(page, 'glasses').click(); await page.waitForTimeout(400);
  expect(await page.evaluate(() => window.__plays.length)).toBe(n);
});

test('first screen: a large "Tap and listen" says the first sentence, then it is a small loudspeaker', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });   // a pulsing button never stands still for Playwright
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page);
  await expect(page.locator('#hear')).toHaveText('Tap and listen');
  expect((await page.locator('#hear').boundingBox()).width).toBeGreaterThan(200);
  // the one dark button of the first screen, so the large drawings do not outweigh it (e2e/child-view.spec.js)
  expect(await page.locator('#hear').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(24, 32, 58)');
  expect(await contrastProblems(page, '#hear')).toEqual([]);
  expect(await fitProblems(page, [...BAR, '#tray .t', '.kid'])).toEqual([]);
  await page.click('#hear');
  expect(await page.evaluate(() => window.__plays)).toEqual([await page.evaluate(() => (WI.R.g === 'she' ? 'it-is-a-girl-who-is-she.mp3' : 'it-is-a-boy-who-is-he.mp3'))]);
  await expect(page.locator('#hear')).toHaveText('');
  expect((await page.locator('#hear').boundingBox()).width).toBeLessThan(60);
});

test('no sound (blocked by the browser): a description shows its words', async ({ page }) => {
  await open(page, 'en', 'blocked');
  await page.evaluate(() => WI.go(6));
  await expect(page.locator('#panel .lt').first()).toHaveText(await page.evaluate(() => WI.R.lines[0]));
});

test('level 3: the player taps the children who do not fit; one who fits stays and the game says why; help repeats the answer', async ({ page }) => {
  await open(page);
  await page.click('#snd');
  await page.evaluate(() => WI.go(2)); await to(page, 'sit');
  await expect(page.locator('#todo')).toHaveText('Tap the children who do not fit.');
  const i = await page.evaluate(() => WI.R.who);
  await page.locator(`.kid[data-i="${i}"]`).click();
  await expect(page.locator('#fact')).toHaveText(/^S?[Hh]e .+\. (He|She) stays\.$/);
  await expect(page.locator(`.kid[data-i="${i}"]`)).not.toHaveClass(/out/);
  await page.waitForFunction(() => document.querySelectorAll('.kid:not(.out)').length === WI.on.length);   // the boys (or girls) of the first sentence sit down one after the other
  const before = await page.locator('.kid.out').count();
  await page.evaluate(() => WI.dbg.stepForTest());
  await expect(page.locator('.kid.out')).toHaveCount(before + 1);
});

test('the level list: 8 levels and three games that never end; listening hides the words until asked', async ({ page }) => {
  await open(page);
  await page.click('#lvl');
  await expect(page.locator('#card [data-lvl]')).toHaveCount(8);
  await page.click('#listenBtn');
  await expect(page.locator('#panel .ln')).toHaveCount(2);
  expect(await page.evaluate(() => WI.R.lines.some((l) => document.body.innerText.includes(l)))).toBe(false);
  await page.click('#showBtn');
  await expect(page.locator('#panel .lt').first()).toHaveText(await page.evaluate(() => WI.R.lines[0]));
  await page.reload(); await page.waitForFunction(() => window.WI);
  expect(await page.evaluate(() => WI.roundKey)).toBe('free-listen:0');
});

test('the last level ends on the shared end card: the game goes on, and one next game', async ({ page }) => {
  test.setTimeout(120000);
  await open(page); await page.click('#snd');
  await page.evaluate(() => { WI.S.round = 0; WI.go(7); });
  for (let i = 0; i < 6; i++) await solve(page);
  await expect(page.locator('#card .cde-end')).toBeVisible();
  await expect(page.locator('#card [data-kdm-primary]')).toHaveCount(1);
  await expect(page.locator('#card [data-kdm-primary]')).toHaveAttribute('id', 'askBtn');   // asking without end leads, as the free kitchen in Robot Chef
  await expect(page.locator('#card .cde-nx a')).toHaveAttribute('href', /^\/games\/[a-z-]+\/$/);
  await expect(page.locator('#card .frees button')).toHaveCount(2);
});

test('translation only after a tap, gone with the next step', async ({ page }) => {
  await open(page, 'he');
  await expect(page.locator('#trans')).toBeHidden();
  await page.click('#tr');
  await expect(page.locator('#trans')).toHaveText(await page.evaluate(() => (WI.R.g === 'she' ? 'זאת ילדה. מי היא?' : 'זה ילד. מי הוא?')));
  await tile(page, 'red').click();
  await expect(page.locator('#trans')).toBeHidden();
});

test('keyboard: tiles and children with Enter, Escape closes the level list and gives the focus back', async ({ page }) => {
  await open(page); await page.click('#snd');
  await tile(page, 'shirt').focus(); await page.keyboard.press('Enter');
  await expect(page.locator('#line')).toContainText('shirt');
  await page.evaluate(() => WI.go(6));
  await page.locator(`.kid[data-i="${await page.evaluate(() => WI.R.who)}"]`).focus(); await page.keyboard.press('Enter');
  await expect(page.locator('.kid.win .tag')).toHaveText("That's me!");
  await page.waitForFunction(() => WI.phase === 'listen');
  await page.locator('#lvl').focus(); await page.keyboard.press('Enter');
  await expect(page.locator('#card')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#card')).toBeHidden();
  expect(await page.evaluate(() => document.activeElement.id)).toBe('lvl');
});

test('reduced motion: nothing moves, the round still goes on', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page); await page.click('#snd');
  await solve(page);
  expect(await page.evaluate(() => [document.getAnimations().length, WI.roundKey])).toEqual([0, '0:1']);
});

test('the page brings its own fonts and asks no other site for anything', async ({ page }) => {
  const out = [];
  page.on('request', (r) => { if (!/^(data|blob):/.test(r.url()) && new globalThis.URL(r.url()).hostname !== 'localhost') out.push(r.url()); });
  await open(page, 'he');
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('#tray .t')).fontFamily)).toMatch(/^Fredoka/);
  expect(out).toEqual([]);
});

test('contrast: text is WCAG AA', async ({ page }) => {
  await open(page, 'es'); await page.click('#snd');
  for (const l of [3, 4, 5, 7]) { await page.evaluate((i) => WI.go(i), l); expect(await contrastProblems(page, '#line, #say, #pick, .t, .pill, .ibtn')).toEqual([]); }
  await page.evaluate(() => WI.go(2)); await tile(page, 'long hair').click(); expect(await contrastProblems(page, '.t')).toEqual([]);
  await page.click('#help'); expect(await contrastProblems(page, '#say span, .letter')).toEqual([]);
  await to(page, 'sit'); await page.evaluate(() => WI.dbg.stepForTest()); await page.click('#tr'); expect(await contrastProblems(page, '#todo, #fact, #trans, .tag')).toEqual([]);
  await page.evaluate(() => WI.go(6)); expect(await contrastProblems(page, '.show, .lt')).toEqual([]);
  await page.click('#lvl'); expect(await contrastProblems(page, '.card h2, .card h3, .card button, .card a')).toEqual([]);
});

test('speech sync: nothing from one round plays over the next', async ({ page }) => {
  test.skip(!!process.env.CI, 'speech-sync needs real audio output (CI has none)');
  test.setTimeout(90000);
  await instrumentSpeech(page, { audio: /\/audio\/[a-z0-9-]+\.mp3/, visual: () => (window.WI && WI.roundKey) || '', answerSel: '#tray .t, .kid' });
  await open(page, 'en', 'real');
  for (let i = 0; i < 3; i++) await solve(page);
  await page.waitForTimeout(2500);
  const r = checkSpeech(await page.evaluate(() => window.__sync));
  expect(r.spoken).toBeGreaterThan(6); expect(r.problems).toEqual([]);
});

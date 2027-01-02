// Robot Chef played with its real page and code (no browser): all 51 requests by tapping tiles, in three languages, the cards
// between levels, the free kitchen, help, the shelf, one sound at a time, and the rule that a request cannot be solved by
// looking for the same letters. Sizes and looks: e2e/robot-chef.spec.js. The rules and the English: robotChef.test.js.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

vi.setConfig({ testTimeout: 30000 });   // the whole page is drawn again at every step

const G = join(process.cwd(), 'public', 'games');
const read = (...p) => readFileSync(join(G, ...p), 'utf8');
let plays, playing, voices, broken;

function load(lang, keep) {
  const html = read('robot-chef', 'index.html');
  document.body.innerHTML = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>')).replace(/<script[\s\S]*?<\/script>/g, '');
  window.history.replaceState(null, '', `/games/robot-chef/?lang=${lang}`);
  if (!keep) localStorage.clear();
  delete window.CDE_WAY; delete window.CDE_PLAYING;   // one instance per load, in this language
  const state = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
  for (const f of ['../cde-l10n.js', '../next-game.js', '../end-card.js', 'l10n.js', 'data.js', 'core.js', 'art.js', 'kids.js', 'game.js']) (0, eval)(read('robot-chef', f));
  state.mockRestore();
  document.dispatchEvent(new Event('DOMContentLoaded'));
}
const $ = (s) => document.querySelector(s);
const RC = () => window.RC;
const tapWord = (w, k) => $(`#tray .t[data-w="${w}"]${k ? `[data-k="${k}"]` : ''}`).click();
const open = (l, n) => { Object.assign(RC().S, { lvl: l, round: n }); RC().go(l); };   // straight to one request
const text = () => { const c = document.body.cloneNode(true); c.querySelectorAll('[lang="en"],[hidden],.about,.vh,svg,bdi').forEach((n) => n.remove()); return c.textContent; };
const TOTAL = () => RC().D.LEVELS.reduce((n, l) => n + l.rounds.length, 0);

beforeEach(() => {
  plays = []; playing = 0; voices = 0; broken = null;
  vi.stubGlobal('Audio', class {
    constructor() { voices++; }
    play() {
      if (broken) return Promise.reject(Object.assign(new Error('x'), { name: broken }));
      if (this.on) playing--; this.on = true; playing++; plays.push(this.src); clearTimeout(this.t); this.t = setTimeout(() => { this.on = false; playing--; this.onended?.(); }, 700); return Promise.resolve();
    }
    pause() { if (this.on) { this.on = false; playing--; clearTimeout(this.t); } }
  });
  vi.stubGlobal('fetch', () => Promise.resolve({ blob: () => null }));
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

function solve() {
  const key = RC().roundKey;
  for (let i = 0; i < 60 && !RC().busy; i++) { expect(RC().dbg.solveForTest(), `${key} after ${i} taps: ${JSON.stringify(RC().P)}`).toBe(true); expect(playing).toBeLessThanOrEqual(1); }
  expect(RC().busy, key).toBe(true);
  vi.advanceTimersByTime(12000);
  expect(RC().busy).toBe(false);
}
// every letter the child can see, but not the tiles, not the order being built (it is made of tapped tiles) and not hidden parts
function onScreen() {
  const c = document.body.cloneNode(true);
  c.querySelectorAll('[hidden],.about,.vh,#tray,#say,svg,script').forEach((n) => n.remove());
  const labels = [...c.querySelectorAll('[aria-label],[title]')].map((n) => `${n.getAttribute('aria-label') || ''} ${n.title || ''}`);
  return ` ${[c.textContent, ...labels].join(' ').toLowerCase().replace(/[^a-z ]/g, ' ')} `;
}
// a child who knows no English: taps the tiles whose letters stand on the screen, nothing else. → true when that did it
function copyLetters() {
  const key = RC().roundKey;
  for (let turn = 0; turn < 12 && !RC().busy && RC().roundKey === key; turn++) {
    const seen = onScreen(), hit = [...document.querySelectorAll('#tray .t[aria-disabled="false"]')]
      .filter((b) => RC().P[b.dataset.k] !== b.dataset.w && [b.dataset.w, RC().C.plural(b.dataset.w in RC().D.FOODS ? b.dataset.w : 'egg')].some((w) => seen.includes(` ${w} `)));
    if (!hit.length) return false;
    const want = RC().dbg.wantedForTest(), b = hit.find((x) => want && x.dataset.k === want.k && x.dataset.w === want.w);   // even helped to pick the right one of them
    if (!b) return false;
    b.click();
  }
  return RC().busy;
}

describe('the English is needed', () => {
  it('while the request is only spoken, copying letters from the screen solves 0 of 51 requests, in no language', () => {
    for (const lang of ['en', 'he', 'es']) {
      let n = 0, solved = [];
      load(lang);
      RC().D.LEVELS.forEach((l, i) => l.rounds.forEach((r, j) => {
        open(i, j); n++;
        expect(RC().roundKey).toBe(`${i}:${j}`);
        expect($('#app').innerHTML.includes(r.say), `${r.say} stands on the play screen`).toBe(false);
        if (copyLetters()) solved.push(r.say);
      }));
      expect(n).toBe(51);
      expect(solved, lang).toEqual([]);
    }
  }, 60000);
  it('the same copying does work once the words are shown in the early levels (so the count above can fail)', () => {
    let solved = 0;
    load('en');
    RC().D.LEVELS.forEach((l, i) => l.rounds.forEach((r, j) => {
      open(i, j);
      $('#words').click(); expect($('#wish').textContent).toBe(r.say);
      if (copyLetters()) { solved++; expect(l.other, r.say).toBeFalsy(); }   // never in the levels that ask in other words
    }));
    expect(solved).toBeGreaterThan(20);
  }, 60000);
});

describe('Robot Chef', () => {
  it.each(['en', 'he', 'es'])('all 51 requests, 9 cards and the end, in %s', (lang) => {
    load(lang);
    expect(TOTAL()).toBe(51);
    RC().D.LEVELS.forEach((lv, l) => {
      lv.rounds.forEach((r, i) => {
        expect(RC().roundKey).toBe(`${l}:${i}`);
        expect($('#wish').textContent).not.toBe(r.say);
        expect($('#tr').hidden).toBe(true);
        if (i === 0) {
          $('#words').click(); expect($('#wish').textContent).toBe(r.say); expect($('#words').hidden).toBe(true); expect($('#trans').hidden).toBe(true);
          if (lang === 'en') expect($('#tr').hidden).toBe(true);
          else { $('#tr').click(); expect($('#trans').textContent).toBe(r[lang]); }
        }
        solve();
      });
      expect($('#card').hidden, `card after level ${l + 1}`).toBe(false);
      expect($('#freeBtn')).toBeTruthy();
      if (l < 8) {   // the next level leads (owner 12-27): no card of another game beside it, only the small offer after levels 2, 5, 8
        expect(document.querySelectorAll('#card .primary').length).toBe(1);
        expect($('#card .primary').id).toBe('nextLevelBtn'); expect($('#card .primary').classList.contains('nxt')).toBe(true);
        expect($('#card .cde-nx')).toBe(null); expect($('#card a.txt')).toBe(null);
        expect(document.querySelectorAll('#card a').length).toBe(l % 3 === 1 ? 1 : 0);
      } else expect([...document.querySelectorAll('#card a')].some((a) => /^\/games\/[a-z-]+\//.test(a.getAttribute('href')))).toBe(true);
      if (lang === 'he') expect(text().replace(/Children Do English/g, '').match(/[A-Za-z]{2,}/g)).toBe(null);
      if (l < 8) $('#nextLevelBtn').click();
    });
    expect($('#card .cde-end')).toBeTruthy();
    expect(RC().S.done.length).toBe(9);
    expect(voices).toBe(1);
  }, 120000);

  it('an order nobody asked for is done, shown and taken back; then the words of the request stand there', () => {
    load('en'); RC().go(1);
    vi.advanceTimersByTime(3000);
    tapWord('cut'); tapWord('carrot');
    expect($('#say').textContent).toBe('Cut the carrot.');
    vi.advanceTimersByTime(8000);
    expect(RC().K.items).toEqual([]);
    expect(RC().roundKey).toBe('1:0');
    expect($('#wish').textContent).toBe('Cut the bread, please.');
    expect($('#note').hidden).toBe(false);
  });

  it('level 1: a wrong food costs little (only "put the fish", taken back at once, the request again); the second one brings the note and the words', () => {
    load('en');
    vi.advanceTimersByTime(2000); plays = [];
    tapWord('fish');
    expect($('#say').textContent).toBe('Put the fish on the plate.');
    expect(RC().K.items.map((i) => i.f)).toEqual(['fish']);
    vi.advanceTimersByTime(1000);
    expect(RC().K.items).toEqual([]);
    expect(plays.map((p) => p.split('/').pop())).toEqual(['o-put-the-fish.mp3', 'r-i-want-a-banana-please.mp3']);
    expect($('#note').hidden).toBe(true);
    expect($('#wish').textContent).toBe('');
    vi.advanceTimersByTime(2000);
    tapWord('apple');
    expect(RC().K.items.map((i) => i.f)).toEqual(['apple']);
    vi.advanceTimersByTime(1000);
    expect(RC().K.items).toEqual([]);
    expect(RC().roundKey).toBe('0:0');
    expect($('#wish').textContent).toBe('I want a banana, please.');
    expect($('#note').hidden).toBe(false);
    tapWord('banana'); vi.advanceTimersByTime(12000);
    expect(RC().roundKey).toBe('0:1');
    expect($('#wish').textContent).not.toContain('apple');   // the next one is only heard again
  });

  it('the right order at the wrong moment: "something else comes first"', () => {
    load('en'); RC().go(4);
    for (const w of ['then', 'put', 'cheese', 'on']) tapWord(w);
    tapWord('bread', 'at');
    vi.advanceTimersByTime(8000);
    expect($('#note').textContent).toMatch(/comes first/);
    expect(RC().left).toEqual([0, 1]);
  });

  it('level 1 with the sound off: nothing can say the request again, so the first wrong food already brings the note', () => {
    load('en');
    vi.advanceTimersByTime(2000);
    $('#snd').click();
    expect($('#wish').textContent).toBe('I want a banana, please.');
    tapWord('fish');
    expect(RC().K.items.map((i) => i.f)).toEqual(['fish']);
    vi.advanceTimersByTime(8000);
    expect(RC().K.items).toEqual([]);
    expect($('#note').hidden).toBe(false);
    expect(RC().roundKey).toBe('0:0');
  });

  it('a pause gives the sound of a missing word, a second one its first letter, then quiet; no tile is tapped or marked', () => {
    load('en'); RC().go(1);
    vi.advanceTimersByTime(3000);
    const tray = $('#tray').innerHTML;
    vi.advanceTimersByTime(20000);
    expect(plays.pop()).toMatch(/w-cut\.mp3$/);
    expect($('#clue').hidden).toBe(false); expect($('#clue .letter')).toBe(null);
    vi.advanceTimersByTime(21000);
    expect($('#clue .letter').textContent).toBe('c');
    const n = plays.length;
    vi.advanceTimersByTime(90000);
    expect(plays.length).toBe(n);
    expect($('#tray').innerHTML).toBe(tray);
    expect(RC().roundKey).toBe('1:0');
  });

  it('a recipe can be heard once more, not a third time, until its words are shown', () => {
    load('en'); plays = []; RC().go(7);
    const say = () => plays.filter((p) => /\/r-/.test(p)).length;
    vi.advanceTimersByTime(3000); expect(say()).toBe(1);
    $('#hear').click(); vi.advanceTimersByTime(3000); expect(say()).toBe(2);
    expect($('#hear').getAttribute('aria-disabled')).toBe('true');
    $('#hear').click(); vi.advanceTimersByTime(3000); expect(say()).toBe(2);
    $('#words').click(); vi.advanceTimersByTime(3000); expect(say()).toBe(3);
    expect($('#hear').getAttribute('aria-disabled')).toBe('false');
  });

  it('sound off, or a sound that cannot be loaded: the words of the request stand there; before a first touch they do not', async () => {
    load('en'); vi.advanceTimersByTime(1000);
    $('#snd').click();
    expect($('#wish').textContent).toBe('I want a banana, please.');
    const n = plays.length; solve(); expect(plays.length).toBe(n); expect(RC().roundKey).toBe('0:1');
    expect($('#wish').textContent).toBe('Now I want an apple.');
    $('#snd').click(); expect($('#wish').textContent).toBe(''); expect($('#hearText').hidden).toBe(false);
    broken = 'NotSupportedError'; load('en'); await Promise.resolve(); await Promise.resolve();
    expect($('#wish').textContent).toBe('I want a banana, please.');
    broken = 'NotAllowedError'; load('en'); await Promise.resolve(); await Promise.resolve();
    expect($('#wish').textContent).toBe(''); expect($('#hearText').textContent).toBe('Tap and listen'); expect($('#hear').classList.contains('call')).toBe(true);
  });

  it('free kitchen: orders that work, orders that are funny, a dish on the shelf that is there next time, at most 12', () => {
    load('en'); RC().go(0, true);
    for (const w of ['put', 'fish', 'in']) tapWord(w); tapWord('cake', 'at');
    expect($('#say').textContent).toBe('Put the fish in the cake.');
    vi.advanceTimersByTime(6000);
    for (const w of ['put', 'three', 'banana', 'on']) tapWord(w); tapWord('cake', 'at');
    expect($('#say').textContent).toBe('Put three bananas on the cake.');
    tapWord('bake'); tapWord('cake', 'food'); vi.advanceTimersByTime(6000);
    expect(RC().K.items.find((i) => i.f === 'cake')).toMatchObject({ cook: 1, at: 'plate' });
    $('#keep').click();
    expect(RC().K.items).toEqual([]);
    expect(document.querySelectorAll('#onShelf .kept').length).toBe(1);
    tapWord('pour'); tapWord('tomato'); tapWord('in'); tapWord('bowl');
    vi.advanceTimersByTime(3000);
    expect($('#talk').textContent).toBe('You cannot pour tomatoes.');
    for (let i = 0; i < 14; i++) { tapWord('cut'); tapWord('egg'); $('#keep').click(); }
    expect(RC().S.shelf.length).toBe(12);
    load('en', true);
    expect(RC().S.free).toBe(true); expect(RC().S.shelf.length).toBe(12);
    $('#shelf').click();
    expect(document.querySelectorAll('#card .dish').length).toBe(12);
    expect($('#card .dish').textContent).toBe('Egg');
  });

  it('fast fingers: the next word does not wait for the robot, and nothing plays twice at once', () => {
    load('en'); RC().go(0, true);
    for (let i = 0; i < 14; i++) { for (const w of ['wash', 'tomato', 'cut', 'tomato', 'open']) { tapWord(w); expect(playing).toBeLessThanOrEqual(1); } tapWord('fridge'); vi.advanceTimersByTime(50 * (i % 7)); }
    vi.advanceTimersByTime(20000);
    expect(RC().moving).toBe(false);
    expect(RC().K.items.filter((i) => i.f === 'tomato').length).toBe(1);
  }, 30000);

  it('coming back in the middle of "Now cut the carrot": the washed carrot is there', () => {
    localStorage.setItem('cde_rc', JSON.stringify({ lvl: 1, round: 2, done: [] })); load('en', true);
    expect(RC().K.items[0]).toMatchObject({ f: 'carrot', clean: 1 });
    solve(); expect(RC().roundKey).toBe('1:3');
  });

  it('the pause card and the level list offer another game', () => {
    load('en');
    expect(document.documentElement.classList.contains('cde-play')).toBe(true);
    $('#cdePause').click();
    expect($('#cdeCard .cde-nx a').getAttribute('href')).toMatch(/^\/games\/(?!robot-chef)[a-z-]+\/$/);
    $('#cdeCard .cde-on').click();
    $('#lvl').click();
    expect($('#card .cde-nx a').getAttribute('href')).toMatch(/^\/games\/(?!robot-chef)[a-z-]+\/$/);
  });

  it('a broken or old save never stops the game', () => {
    const dish = (items) => JSON.stringify({ lvl: 0, round: 0, free: true, shelf: [{ N: { items } }, null, 7, { N: {} }] });
    for (const bad of ['{', '{"lvl":99}', '{"lvl":2,"round":77,"done":[1,55]}', '"x"', 'null', '{"lvl":1,"shelf":"no"}', dish([{ id: 1, f: 'zebra', at: 'plate' }]), dish([{ id: 1, f: 'egg', at: 1 }]), dish([{ id: 1, f: 'mix', at: 'bowl' }])]) {
      localStorage.setItem('cde_rc', bad); load('en', true);
      expect(document.querySelectorAll('#tray .t').length, bad).toBeGreaterThan(5);
      expect(RC().S.shelf, bad).toEqual([]);
    }
  });
});

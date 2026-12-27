// Word World played with its real page and code (no browser): all 48 wishes by tapping tiles, in three languages, the
// cards between levels, free play, help, the saved world, and one sound at a time. Sizes and looks: e2e/word-world.spec.js.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const G = join(process.cwd(), 'public', 'games');
const read = (...p) => readFileSync(join(G, ...p), 'utf8');
let plays, playing, voices;

function load(lang, keep) {
  const html = read('word-world', 'index.html');
  document.body.innerHTML = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>')).replace(/<script[\s\S]*?<\/script>/g, '');
  window.history.replaceState(null, '', `/games/word-world/?lang=${lang}`);
  if (!keep) localStorage.clear();
  delete window.CDE_WAY; delete window.CDE_PLAYING;   // one instance per load, in this language
  const state = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
  for (const f of ['../cde-l10n.js', '../next-game.js', '../end-card.js', 'l10n.js', 'data.js', 'core.js', 'art.js', 'game.js']) (0, eval)(read('word-world', f));
  state.mockRestore();
  document.dispatchEvent(new Event('DOMContentLoaded'));
}
const $ = (s) => document.querySelector(s);
const tapWord = (w) => $(`#tray .t[data-w="${w}"]`).click();
const text = () => { const c = document.body.cloneNode(true); c.querySelectorAll('[lang="en"],[hidden],.about,.vh,svg,bdi').forEach((n) => n.remove()); return c.textContent; };

beforeEach(() => {
  plays = []; playing = 0; voices = 0;
  vi.stubGlobal('Audio', class {
    constructor() { voices++; }
    play() { if (this.on) playing--; this.on = true; playing++; plays.push(this.src); clearTimeout(this.t); this.t = setTimeout(() => { this.on = false; playing--; this.onended?.(); }, 700); return Promise.resolve(); }
    pause() { if (this.on) { this.on = false; playing--; clearTimeout(this.t); } }
  });
  vi.stubGlobal('fetch', () => Promise.resolve({ blob: () => null }));
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

function solve() {
  const key = window.WW.roundKey;
  for (let i = 0; i < 8 && !window.WW.busy; i++) { expect(window.WW.dbg.solveForTest(), key).toBe(true); expect(playing).toBeLessThanOrEqual(1); }
  vi.advanceTimersByTime(4000);
  expect(window.WW.busy).toBe(false);
}

describe('Word World', () => {
  it.each(['en', 'he', 'es'])('all 48 wishes, 8 cards and the end, in %s', (lang) => {
    load(lang);
    for (let l = 0; l < 8; l++) {
      for (let i = 0; i < 6; i++) {
        expect(window.WW.roundKey).toBe(`${l}:${i}`);
        expect($('#wish').textContent).toBe(window.WW.wish.en);
        expect($('#trans').hidden).toBe(true);
        if (lang === 'en') expect($('#tr').hidden).toBe(true);
        else { $('#tr').click(); expect($('#trans').textContent).toBe(window.WW.wish[lang]); }
        solve();
      }
      expect($('#card').hidden, `card after level ${l + 1}`).toBe(false);
      expect($('#freeBtn')).toBeTruthy();
      expect([...document.querySelectorAll('#card a')].some((a) => /^\/games\/[a-z-]+\//.test(a.getAttribute('href')))).toBe(true);   // one next game
      expect([...document.querySelectorAll('#card a.txt, #card .cde-row a')].length).toBe(1);   // all games
      if (lang === 'he') expect(text().replace(/Children Do English/g, '').match(/[A-Za-z]{2,}/g)).toBe(null);
      if (l < 7) $('#nextLevelBtn').click();
    }
    expect($('#card .cde-end')).toBeTruthy();
    expect(window.WW.S.done.length).toBe(8);
    expect(voices).toBe(1);
    expect(plays.length).toBeGreaterThan(48);
  }, 60000);

  it('the pause card and the level card offer another game; the sound button and the pause button have their own places', () => {
    load('en');
    expect(document.documentElement.classList.contains('cde-play')).toBe(true);
    $('#cdePause').click();
    expect($('#cdeCard .cde-nx a').getAttribute('href')).toMatch(/^\/games\/(?!word-world)[a-z-]+\/$/);
    $('#cdeCard .cde-on').click();
    for (let i = 0; i < 6; i++) solve();
    expect($('#card .cde-nx a').getAttribute('href')).toMatch(/^\/games\/(?!word-world)[a-z-]+\/$/);
    expect(read('word-world', 'index.html')).toMatch(/\.top\{[^}]*right:66px/);
  });


  it('a wrong word is only shown: the wish, the level and the world stay', () => {
    load('en');
    tapWord('car');
    expect($('#say').textContent).toBe('A car');
    vi.advanceTimersByTime(5000);
    expect(window.WW.roundKey).toBe('0:0');
    expect($('#wish').textContent).toBe('I want a frog.');
  });

  it('a pause gives the sound of a missing word, a second one its first letter, then quiet; no tile is tapped or marked', () => {
    load('en');
    window.WW.go(1);
    vi.advanceTimersByTime(3000);
    const tray = $('#tray').innerHTML;
    vi.advanceTimersByTime(13000);
    expect(plays.pop()).toBe('/audio/frog.mp3');
    expect($('#clue').hidden).toBe(false); expect($('#clue .letter')).toBe(null);
    vi.advanceTimersByTime(15000);
    expect($('#clue .letter').textContent).toBe('f');
    const n = plays.length;
    vi.advanceTimersByTime(60000);
    expect(plays.length).toBe(n);
    expect($('#tray').innerHTML).toBe(tray);
    expect(window.WW.roundKey).toBe('1:0');
  });

  it('free play takes every word; what is kept is there next time, at most 8 in a scene', () => {
    load('en');
    window.WW.go(0, true);
    for (const w of ['orange', 'cat', 'sleep', 'in', 'bed']) tapWord(w);
    expect($('#say').textContent).toBe('An orange cat sleeps in the bed.');
    for (let i = 0; i < 10; i++) { if (i) { tapWord('cat'); tapWord('bed'); } $('#keep').click(); }
    expect(window.WW.S.world.home.length).toBe(8);
    load('en', true);
    expect(window.WW.S.free).toBe(true);
    expect(window.WW.S.world.home.length).toBe(8);
  });

  it('coming back in the middle of a wish that goes on with the last one: what it goes on with is there', () => {
    localStorage.clear(); localStorage.setItem('cde_ww', JSON.stringify({ lvl: 5, wish: 1, done: [], world: {} }));
    load('en', true);
    expect($('#wish').textContent).toBe('Now put it under the table!');
    expect($('#say').textContent).toBe('A book on the table');
    tapWord('under'); tapWord('table');
    vi.advanceTimersByTime(4000);
    expect(window.WW.roundKey).toBe('5:2');
  });

  it('free play has no wish, so no translation either, even if the hidden button is pressed', () => {
    load('he');
    $('#tr').click();
    expect($('#trans').textContent).toBe('אני רוצה צפרדע.');
    window.WW.go(0, true);
    $('#tr').click();
    expect([$('#tr').hidden, $('#trans').hidden, $('#trans').textContent]).toEqual([true, true, '']);
  });

  it('a broken or old save never stops the game', () => {
    for (const bad of ['{', '{"lvl":99,"world":{}}', '{"lvl":2,"wish":77,"done":[1,55],"world":{"garden":[null,{"thing":"zebra"},{"thing":"cat"}]}}', '"x"', 'null']) {
      localStorage.clear(); localStorage.setItem('cde_ww', bad);
      load('en', true);
      expect(document.querySelectorAll('#tray .t').length, bad).toBeGreaterThan(5);
      expect(window.WW.S.world.garden.every((p) => p.thing === 'cat')).toBe(true);
    }
  });

  it('sound off: no clip plays, wishes still go on', () => {
    load('en');
    $('#snd').click();
    solve();
    expect(plays).toEqual([]);
    expect(window.WW.roundKey).toBe('0:1');
  });
});

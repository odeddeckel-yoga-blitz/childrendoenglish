// Three Blue Cats played with its real page and code (no browser): all 48 wishes by tapping tiles, in three languages, the
// cards between levels, free play, help, the saved world, and one sound at a time. Sizes and looks: e2e/three-blue-cats.spec.js.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const G = join(process.cwd(), 'public', 'games');
const read = (...p) => readFileSync(join(G, ...p), 'utf8');
let plays, playing, voices, sound;   // sound: 'ok' | 'blocked' (the browser says no) | 'broken' (no file)

function load(lang, keep) {
  const html = read('three-blue-cats', 'index.html');
  document.body.innerHTML = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>')).replace(/<script[\s\S]*?<\/script>/g, '');
  window.history.replaceState(null, '', `/games/three-blue-cats/?lang=${lang}`);
  if (!keep) localStorage.clear();
  delete window.CDE_WAY; delete window.CDE_PLAYING;   // one instance per load, in this language
  const state = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
  for (const f of ['../cde-l10n.js', '../next-game.js', '../end-card.js', 'l10n.js', 'data.js', 'core.js', 'art.js', 'game.js']) (0, eval)(read('three-blue-cats', f));
  state.mockRestore();
  document.dispatchEvent(new Event('DOMContentLoaded'));
}
const $ = (s) => document.querySelector(s);
const tapWord = (w) => $(`#tray .t[data-w="${w}"]`).click();
const text = () => { const c = document.body.cloneNode(true); c.querySelectorAll('[lang="en"],[hidden],.about,.vh,svg,bdi').forEach((n) => n.remove()); return c.textContent; };

beforeEach(() => {
  plays = []; playing = 0; voices = 0; sound = 'ok';
  vi.stubGlobal('Audio', class {
    constructor() { voices++; }
    play() {
      if (sound === 'blocked') return Promise.reject(Object.assign(new Error('no'), { name: 'NotAllowedError' }));
      if (sound === 'broken') { this.onerror?.(); return Promise.reject(Object.assign(new Error('no'), { name: 'NotSupportedError' })); }
      if (this.on) playing--; this.on = true; playing++; plays.push(this.src); clearTimeout(this.t); this.t = setTimeout(() => { this.on = false; playing--; this.onended?.(); }, 700);
      this.onplaying?.(); return Promise.resolve();
    }
    pause() { if (this.on) { this.on = false; playing--; clearTimeout(this.t); } }
  });
  vi.stubGlobal('fetch', () => Promise.resolve({ blob: () => null }));
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

function solve() {
  const key = window.TBC.roundKey;
  for (let i = 0; i < 8 && !window.TBC.busy; i++) { expect(window.TBC.dbg.solveForTest(), key).toBe(true); expect(playing).toBeLessThanOrEqual(1); }
  vi.advanceTimersByTime(4000);
  expect(window.TBC.busy).toBe(false);
}
// Everything a child can read outside the word tiles: text, and the names buttons announce.
function onScreen() {
  const app = $('#app').cloneNode(true);
  app.querySelectorAll('#tray, [hidden], svg').forEach((n) => n.remove());
  const names = [...app.querySelectorAll('[aria-label], [title]')].map((n) => `${n.getAttribute('aria-label') || ''} ${n.title || ''}`);
  return ` ${`${app.textContent} ${names.join(' ')}`.toLowerCase().replace(/[^a-z]+/g, ' ')} `;
}
// A child who knows no English and only matches letters: taps every tile whose word (or its plural, or its -s form) is
// written on the screen, one of a kind.
const FORMS = { mouse: 'mice', butterfly: 'butterflies', fly: 'flies' };
function byLetters() {
  const seen = onScreen(), kinds = new Set();
  for (const w of [...document.querySelectorAll('#tray .t')].map((b) => [b.dataset.k, b.dataset.w])) {
    if (kinds.has(w[0]) || ![w[1], FORMS[w[1]] || w[1] + 's'].some((f) => seen.includes(` ${f} `))) continue;
    kinds.add(w[0]);
    if (!window.TBC.busy && window.TBC.P[w[0]] !== w[1]) tapWord(w[1]);
  }
  return window.TBC.busy;
}

describe('Three Blue Cats', () => {
  it.each(['en', 'he', 'es'])('all 48 wishes, 8 cards and the end, in %s', (lang) => {
    load(lang);
    for (let l = 0; l < 8; l++) {
      for (let i = 0; i < 6; i++) {
        expect(window.TBC.roundKey).toBe(`${l}:${i}`);
        const { en } = window.TBC.wish;
        expect($('#words').hidden).toBe(true); expect($('#app').textContent).not.toContain(en);
        expect($('#trans').hidden).toBe(true); expect($('#tr').hidden).toBe(true);
        $('#show').click();
        expect($('#wish').textContent).toBe(en);
        if (lang === 'en') expect($('#tr').hidden).toBe(true);
        else { $('#tr').click(); expect($('#trans').textContent).toBe(window.TBC.wish[lang]); }
        solve();
      }
      expect($('#card').hidden, `card after level ${l + 1}`).toBe(false);
      expect($('#freeBtn')).toBeTruthy();
      if (l < 7) {   // the next level leads (owner 12-27): no card of another game beside it, only the small offer after levels 2, 5, 8
        expect(document.querySelectorAll('#card .primary').length).toBe(1);
        expect($('#card .primary').id).toBe('nextLevelBtn'); expect($('#card .primary').classList.contains('nxt')).toBe(true);
        expect($('#card .cde-nx')).toBe(null); expect($('#card a.txt')).toBe(null);
        expect(document.querySelectorAll('#card a').length).toBe(l % 3 === 1 ? 1 : 0);
      } else expect([...document.querySelectorAll('#card a')].some((a) => /^\/games\/[a-z-]+\//.test(a.getAttribute('href')))).toBe(true);
      if (lang === 'he') expect(text().replace(/Children Do English/g, '').match(/[A-Za-z]{2,}/g)).toBe(null);
      if (l < 7) $('#nextLevelBtn').click();
    }
    expect($('#card .cde-end')).toBeTruthy();
    expect(window.TBC.S.done.length).toBe(8);
    expect(voices).toBe(1);
    expect(plays.length).toBeGreaterThan(48);
  }, 60000);

  it('hear first: with the sentence hidden, not one wish can be solved by matching letters', () => {
    load('en');
    const solved = [];
    for (let l = 0; l < 8; l++) for (let i = 0; i < 6; i++) {
      window.TBC.S.wish = i; window.TBC.go(l); window.TBC.S.wish = i; window.TBC.go(l);
      expect(window.TBC.roundKey).toBe(`${l}:${i}`);
      if (byLetters()) solved.push(window.TBC.wish.en);
    }
    expect(solved).toEqual([]);
  }, 60000);

  it('the first screen: a loudspeaker to tap, no sentence; the tap says the wish and the sentence stays away', () => {
    load('en');
    expect([$('#wishBar').classList.contains('listen'), $('#words').hidden, $('#hearText').textContent, $('#wish').textContent]).toEqual([true, true, 'Tap and listen', '']);
    $('#hear').click();
    expect(plays).toEqual(['/games/three-blue-cats/audio/i-want-a-frog.mp3']);
    vi.advanceTimersByTime(10000);
    expect([$('#words').hidden, $('#hearText').textContent]).toEqual([true, 'Hear it again']);
  });

  it('level 1: the sentence comes after the first wrong word', () => {
    load('en');
    $('#hear').click();
    tapWord('hat'); expect($('#wish').textContent).toBe('I want a frog.');
  });

  it('from level 2: after the first wrong word she says the wish again, after the word has ended; the second brings the sentence', () => {
    load('en');
    const wish = '/games/three-blue-cats/audio/i-want-a-blue-frog.mp3', hidden = () => $('#words').hidden;
    window.TBC.go(1);
    expect(plays).toEqual([wish]);
    tapWord('frog'); vi.advanceTimersByTime(2000);
    expect([hidden(), plays.length]).toEqual([true, 2]);   // a right word: she stays quiet
    tapWord('red');
    expect($('#say').textContent).toBe('A red frog');   // the world does it anyway
    expect([hidden(), plays.at(-1)]).toEqual([true, '/audio/red.mp3']);
    vi.advanceTimersByTime(600); expect(plays.length).toBe(3);   // the word is still sounding
    vi.advanceTimersByTime(200); expect([plays.length, plays.at(-1), playing]).toEqual([4, wish, 1]);
    vi.advanceTimersByTime(2000);
    tapWord('red'); tapWord('red'); expect(hidden()).toBe(true);   // the same word again is not a second wrong word
    tapWord('green');
    expect($('#wish').textContent).toBe('I want a blue frog.');
    const n = plays.length; vi.advanceTimersByTime(3000); expect(plays.length).toBe(n);   // now she can be read: no repeat
    tapWord('blue'); vi.advanceTimersByTime(4000);
    expect([window.TBC.roundKey, hidden()]).toEqual(['1:1', true]);
    tapWord('red'); expect(hidden()).toBe(true);   // every wish counts from nought
  });

  it('from level 2: another tap right after a wrong word wins; two voices never sound together', () => {
    load('en');
    window.TBC.go(1);
    tapWord('car'); vi.advanceTimersByTime(300); tapWord('frog');
    vi.advanceTimersByTime(3000);
    expect(plays.slice(1)).toEqual(['/audio/car.mp3', '/audio/frog.mp3']);
    expect(playing).toBe(0);
  });

  it('from level 2 on a page that has just opened: a right word brings her voice, not the sentence', () => {
    localStorage.clear(); localStorage.setItem('cde_tbc', JSON.stringify({ lvl: 1, wish: 0, done: [0], world: {} }));
    load('en', true);
    tapWord('frog'); vi.advanceTimersByTime(800);
    expect([$('#words').hidden, plays]).toEqual([true, ['/audio/frog.mp3', '/games/three-blue-cats/audio/i-want-a-blue-frog.mp3']]);
  });

  it('the sentence comes with "show the words", and with it the translation button', () => {
    load('he');
    $('#hear').click(); expect($('#tr').hidden).toBe(true);
    $('#show').click();
    expect([$('#wish').textContent, $('#tr').hidden, $('#trans').hidden, $('#show').hidden]).toEqual(['I want a frog.', false, true, true]);
  });

  it('level 1: the sentence comes when words are tapped before the girl was heard', () => {
    load('en');
    tapWord('car');
    expect($('#wish').textContent).toBe('I want a frog.');
  });

  it('the sentence is there at once when the sound is off, and comes when it is blocked, broken or too slow', async () => {
    load('en'); $('#snd').click();
    expect($('#wish').textContent).toBe('I want a frog.');
    solve(); expect([$('#words').hidden, $('#wish').textContent]).toEqual([false, 'Now I want a dog.']);
    for (const how of ['blocked', 'broken']) {
      sound = 'ok'; load('en'); sound = how;
      expect($('#words').hidden, how).toBe(true);
      $('#hear').click(); await Promise.resolve(); await Promise.resolve();
      expect($('#wish').textContent, how).toBe('I want a frog.');
    }
    sound = 'ok'; load('en');
    vi.stubGlobal('Audio', class { play() { return new Promise(() => {}); } pause() {} });   // never starts, never fails
    $('#hear').click(); vi.advanceTimersByTime(3000); expect($('#words').hidden).toBe(true);
    vi.advanceTimersByTime(2000); expect($('#words').hidden).toBe(false);
  });

  it('a wish come true: its whole sentence stands there with the right words marked, then the next wish is only heard', () => {
    load('en');
    window.TBC.go(4);
    expect(window.TBC.wish.en).toBe('The cat is tired. Good night, cat!');
    tapWord('cat'); tapWord('sleep');
    vi.advanceTimersByTime(900);
    expect($('#wish').textContent).toBe('The cat is tired. Good night, cat!');
    expect([...document.querySelectorAll('#wish mark')].map((m) => m.textContent)).toEqual(['cat', 'tired', 'cat']);
    vi.advanceTimersByTime(2000); expect($('#words').hidden).toBe(false);
    vi.advanceTimersByTime(1500);
    expect([window.TBC.roundKey, $('#words').hidden]).toEqual(['4:1', true]);
    expect(plays.pop()).toBe('/games/three-blue-cats/audio/now-the-cat-wants-to-dance.mp3');
  });

  it('the pause card and the level list offer another game; the sound button and the pause button have their own places', () => {
    load('en');
    expect(document.documentElement.classList.contains('cde-play')).toBe(true);
    $('#cdePause').click();
    expect($('#cdeCard .cde-nx a').getAttribute('href')).toMatch(/^\/games\/(?!three-blue-cats)[a-z-]+\/$/);
    $('#cdeCard .cde-on').click();
    $('#lvl').click();
    expect($('#card .cde-nx a').getAttribute('href')).toMatch(/^\/games\/(?!three-blue-cats)[a-z-]+\/$/);
    expect(read('three-blue-cats', 'index.html')).toMatch(/\.top\{[^}]*right:66px/);
  });


  it('a wrong word is only shown: the wish, the level and the world stay', () => {
    load('en');
    tapWord('car');
    expect($('#say').textContent).toBe('A car');
    vi.advanceTimersByTime(5000);
    expect(window.TBC.roundKey).toBe('0:0');
    expect($('#wish').textContent).toBe('I want a frog.');
  });

  it('a pause gives the sound of a missing word, a second one its first letter, then quiet; no tile is tapped or marked', () => {
    load('en');
    window.TBC.go(1);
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
    expect(window.TBC.roundKey).toBe('1:0');
  });

  it('free play takes every word; what is kept is there next time, at most 8 in a scene', () => {
    load('en');
    window.TBC.go(0, true);
    for (const w of ['orange', 'cat', 'sleep', 'in', 'bed']) tapWord(w);
    expect($('#say').textContent).toBe('An orange cat sleeps in the bed.');
    for (let i = 0; i < 10; i++) { if (i) { tapWord('cat'); tapWord('bed'); } $('#keep').click(); }
    expect(window.TBC.S.world.home.length).toBe(8);
    load('en', true);
    expect(window.TBC.S.free).toBe(true);
    expect(window.TBC.S.world.home.length).toBe(8);
  });

  it('coming back in the middle of a wish that goes on with the last one: what it goes on with is there', () => {
    localStorage.clear(); localStorage.setItem('cde_tbc', JSON.stringify({ lvl: 5, wish: 1, done: [], world: {} }));
    load('en', true);
    $('#show').click();
    expect($('#wish').textContent).toBe('Now put it under the table!');
    expect($('#say').textContent).toBe('A book on the table');
    tapWord('under'); tapWord('table');
    vi.advanceTimersByTime(4000);
    expect(window.TBC.roundKey).toBe('5:2');
  });

  it('free play has no wish, so no translation either, even if the hidden button is pressed', () => {
    load('he');
    $('#show').click(); $('#tr').click();
    expect($('#trans').textContent).toBe('אני רוצה צפרדע.');
    window.TBC.go(0, true);
    $('#tr').click();
    expect([$('#tr').hidden, $('#trans').hidden, $('#trans').textContent]).toEqual([true, true, '']);
  });

  it('a broken or old save never stops the game', () => {
    for (const bad of ['{', '{"lvl":99,"world":{}}', '{"lvl":2,"wish":77,"done":[1,55],"world":{"garden":[null,{"thing":"zebra"},{"thing":"cat"}]}}', '"x"', 'null']) {
      localStorage.clear(); localStorage.setItem('cde_tbc', bad);
      load('en', true);
      expect(document.querySelectorAll('#tray .t').length, bad).toBeGreaterThan(5);
      expect(window.TBC.S.world.garden.every((p) => p.thing === 'cat')).toBe(true);
    }
  });

  it('sound off: no clip plays, wishes still go on', () => {
    load('en');
    $('#snd').click();
    solve();
    expect(plays).toEqual([]);
    expect(window.TBC.roundKey).toBe('0:1');
  });
});

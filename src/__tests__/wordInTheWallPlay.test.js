// Word in the Wall played with its real page and code (no browser): levels and the walls without end in three languages, the wall
// that never shows its word, one voice, mistakes, no sound (picture or home word, never the English), waiting walls, the speed,
// keyboard, saving. Sizes and looks: e2e/word-in-the-wall.spec.js. The rules and the cheats: wordInTheWall.test.js.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { standsIn } from '../../e2e/lib/whole-word.mjs';

vi.setConfig({ testTimeout: 30000 });
const G = join(process.cwd(), 'public', 'games'), DIR = join(G, 'word-in-the-wall');
const read = (f) => readFileSync(join(DIR, f), 'utf8');
let plays, playing, voices, rates, broken;

function load(lang = 'en', { keep = false, calm = false } = {}) {
  const html = read('index.html');
  document.body.innerHTML = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>')).replace(/<script[\s\S]*?<\/script>/g, '');
  window.history.replaceState(null, '', `/games/word-in-the-wall/?lang=${lang}`);
  if (!keep) localStorage.clear();
  window.matchMedia = (q) => ({ matches: calm && /reduced-motion/.test(q), addEventListener() {}, addListener() {} });
  delete window.CDE_WAY; delete window.CDE_PLAYING;
  const state = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
  for (const f of ['../cde-l10n.js', '../fit.js', '../next-game.js', '../end-card.js', 'l10n.js', 'data.js', 'core.js', 'pics.js', 'art.js', 'game.js']) (0, eval)(read(f));
  state.mockRestore();
  document.dispatchEvent(new Event('DOMContentLoaded'));
}
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const W = () => window.WITW;
const tick = (ms) => vi.advanceTimersByTime(ms);
const pass = () => { const k = W().count; expect(W().dbg.solveForTest()).toBe(true); for (let i = 0; i < 40 && W().count === k; i++) tick(50); expect(W().count, JSON.stringify({ phase: W().phase, x: W().x, to: W().wall.to, word: $('#word').textContent })).toBe(k + 1); };
const nextUp = () => { const k = W().roundKey; for (let i = 0; i < 200 && W().roundKey === k && $('#card').hidden; i++) tick(50); };
/** every letter the child can see or a screen reader can say, but not the blocks of the word itself and not the tiles */
function shown() {
  const c = document.body.cloneNode(true);
  c.querySelectorAll('[hidden],.about,.vh:not(#note),#board .tile,#word,script,h1').forEach((n) => n.remove());
  return ` ${[c.textContent, ...[...c.querySelectorAll('[aria-label],[title],[data-word],[alt]')].filter((n) => n.id !== 'me').map((n) => `${n.getAttribute('aria-label')} ${n.title} ${n.getAttribute('data-word')} ${n.getAttribute('alt')}`)].join(' ').toLowerCase().replace(/[^a-z ]/g, ' ')} `;
}

beforeEach(() => {
  plays = []; playing = 0; voices = 0; rates = []; broken = null;
  vi.stubGlobal('Audio', class {
    constructor() { voices++; }
    play() {
      if (broken) return Promise.reject(Object.assign(new Error('x'), { name: broken }));
      if (this.on) playing--; this.on = true; playing++; plays.push(this.src.replace(/^.*\/|\.mp3$/g, '')); rates.push(this.playbackRate); clearTimeout(this.t); this.t = setTimeout(() => { this.on = false; playing--; this.onended?.(); }, 700); return Promise.resolve();
    }
    pause() { if (this.on) { this.on = false; playing--; clearTimeout(this.t); } }
  });
  vi.stubGlobal('fetch', () => Promise.resolve({ blob: () => null }));
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('Word in the Wall', () => {
  it.each(['en', 'he', 'es'])('%s: all 11 levels to their cards, the end card, and the walls without end; the wall never shows its word', (lang) => {
    load(lang);
    expect(W().D.LEVELS.length).toBe(11);
    let seen = 0;
    for (let l = 0; l < 11; l++) {
      expect(W().S.lvl).toBe(l);
      for (let r = 0; r < W().D.ROUNDS; r++) {
        tick(800);
        const to = W().wall.to;
        expect(plays[plays.length - 1], 'the wall says the word').toBe(to);
        expect(shown(), `level ${l + 1}`).not.toContain(` ${to} `);
        expect($('#wall').innerHTML).not.toContain('<text');
        const before = W().wall.from; pass(); seen++;
        expect($('#word').textContent).toBe(to); expect(to).not.toBe(before);
        expect(playing).toBeLessThanOrEqual(1);
        nextUp();
      }
      expect($('#card').hidden, `card after level ${l + 1}`).toBe(false);
      if (l < 10) {   // the next level leads: no card of another game beside it, only the small offer after levels 2, 5, 8
        expect($$('#card .primary').map((b) => b.id)).toEqual(['nextLevelBtn']); expect($('#nextLevelBtn').classList.contains('nxt')).toBe(true);
        expect($('#card .cde-nx')).toBe(null); expect($('#card a.txt')).toBe(null);
        expect($$('#card a').length).toBe(l % 3 === 1 ? 1 : 0);
        $('#nextLevelBtn').click();
      } else { expect($$('#card .cde-nx a').length).toBe(1); expect($$('#card .primary').length).toBe(1); }
    }
    expect(seen).toBe(88); expect(W().S.done.length).toBe(11);
    expect($('#card [data-kdm-primary]').id).toBe('runBtn');
    $('#runBtn').click();
    for (let i = 0; i < 30; i++) { tick(800); pass(); nextUp(); }
    expect(W().S.run).toBe(true); expect($('#card').hidden).toBe(true); expect(W().count).toBe(30); expect(W().S.best).toBe(30);
    expect(voices, 'one voice element').toBe(1);
  });

  it('a wrong letter: flat, both words written and said slowly one after the other, and another word next, at a slower pace', () => {
    load('he'); W().play(4);
    for (let i = 0; i < 12; i++) {
      tick(800); const { from, to } = W().wall, pace = W().st.pace; plays = []; rates = [];
      expect(W().dbg.missForTest()).toBe(true); tick(600);
      expect($('#me').className).toBe('flat');
      tick(800);
      const two = $$('#board .said').map((b) => b.dataset.word);
      expect(two[0]).toBe(to); expect(W().C.diff(...two)).toBeGreaterThanOrEqual(0);
      expect($$('#board .said b').length).toBe(2);   // the block that differs is marked in both
      expect($('#word').textContent).toBe(from);
      const go = $('#goOn'); expect(go.dir).toBe('rtl'); expect([...go.children].map((n) => n.tagName.toLowerCase())).toEqual(['span', 'svg']); expect(go.querySelector('use').getAttribute('href')).toMatch(/arrow-left$/);
      tick(1700); expect(plays).toEqual(two); expect(rates.every((r) => r < 1)).toBe(true); expect(playing).toBeLessThanOrEqual(1);
      nextUp();
      expect(W().wall.to).not.toBe(to); expect(W().wall.from).toBe(from); expect(W().st.pace).toBeGreaterThan(pace - 0.001);
      expect(W().count).toBe(0);
    }
  });

  it('levels 1 and 2 wait as long as the child wants; from level 3 a wall nobody answers arrives, the third one waits', () => {
    load('en');
    for (const l of [0, 1]) { W().play(l); const k = W().roundKey; tick(60000); expect(W().roundKey).toBe(k); expect(W().phase).toBe('roll'); }
    W().play(2); const key = () => W().roundKey, a = key(); tick(30000); expect(key()).not.toBe(a);
    for (let i = 0; i < 100 && W().st.late < 2; i++) tick(500);
    expect(W().st.late).toBe(2); tick(6000); const k = key(); tick(90000); expect(key(), 'it waits').toBe(k);
    expect(W().count).toBe(0);
  });
  it('"The walls wait for me": no wall ever arrives by itself', () => {
    load('en'); $('#lvl').click(); $('#still').click(); $('#card [data-lvl="7"]').click();
    const k = W().roundKey; tick(120000); expect(W().roundKey).toBe(k); tick(100); pass();
  });
  it('reduced motion: the same', () => {
    load('en', { calm: true }); W().play(7); const q = W().roundKey; tick(120000); expect(W().roundKey).toBe(q); pass();
  });
  it('the wall does not start to roll before its word was heard', () => {
    broken = 'NotAllowedError'; load('en'); W().play(2);
    return Promise.resolve().then(() => Promise.resolve()).then(() => {
      const k = W().roundKey; tick(40000); expect(W().phase).toBe('wait'); expect(W().x).toBe(0); expect(W().roundKey).toBe(k);
      expect($('#hear').classList.contains('call')).toBe(true); expect($('#hearText').textContent).toBe('Tap and listen'); expect(W().dumb).toBe(false);
      broken = null; $('#hear').click(); expect(plays).toEqual([W().wall.to]); tick(800);
      expect($('#hearText').textContent).toBe('Hear it again'); expect(W().phase).toBe('roll');
    });
  });

  it.each(['en', 'he', 'es'])('%s, sound off: the picture or the home word, never the English; the game can still be won', (lang) => {
    load(lang); $('#snd').click(); plays = [];
    for (const l of [0, 2, 5, 8, 9]) {
      W().play(l);
      for (let i = 0; i < 6; i++) {
        tick(700); const to = W().wall.to, [he, es] = W().D.WORDS[to], see = $('#see');
        expect(see.hidden).toBe(false); expect($('#hear').hidden).toBe(true);
        if (lang === 'en') expect(see.querySelector('svg'), to).toBeTruthy(); else expect($('#seeWord').textContent).toBe(lang === 'he' ? he : es);
        expect(![he, es].some((g) => standsIn(to, g)) && (standsIn(to, see.textContent) || shown().includes(` ${to} `)), `${to} stands on the screen`).toBe(false);
        pass(); nextUp();
      }
    }
    expect(plays).toEqual([]);
  });
  it('that check takes whole words only: "rat" is not in "rata", but it is seen where the English word itself stands', () => {
    for (const [w, t] of [['rat', 'rata¿Qué palabra es?'], ['red', 'pared'], ['pin', 'pino'], ['jar', 'jarrón'], ['cap', 'capó'], ['can', 'canción']]) expect(standsIn(w, t), `${w} in ${t}`).toBe(false);
    for (const [w, t] of [['rat', 'rat'], ['rat', 'rata, rat'], ['rat', 'Rat¿Qué palabra es?'], ['kit', 'un kit'], ['cat', 'חתול cat']]) expect(standsIn(w, t), `${w} in ${t}`).toBe(true);
  });
  it('a recording that does not come: the same help, and never the English word', async () => {
    broken = 'NotSupportedError'; load('en');
    for (let i = 0; i < 12; i++) await Promise.resolve();
    expect(W().dumb).toBe(true); expect($('#see svg')).toBeTruthy(); expect(shown()).not.toContain(` ${W().wall.to} `);
  });

  const settle = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
  it.each(['en', 'he', 'es'])('%s: one recording that does not come: help for that wall, and the next wall speaks again', async (lang) => {
    load(lang); W().play(2); tick(800);
    broken = 'NotSupportedError'; pass(); nextUp(); await settle();
    expect(W().dumb).toBe(true); expect($('#see').hidden).toBe(false);
    broken = null; plays = []; pass(); nextUp(); await settle();
    expect(W().dumb).toBe(false); expect(plays).toEqual([W().wall.to]); expect($('#hear').hidden).toBe(false); expect($('#see').hidden).toBe(true);
  });
  it('a recording that never ends, twice, then a good one: the voice is never given up; three in a row and the help stands there at once, while the voice is still tried', async () => {
    load('he'); W().play(0); tick(800); const lost = async () => { broken = 'NotSupportedError'; pass(); nextUp(); await settle(); };
    await lost(); await lost(); broken = null; pass(); nextUp(); await settle(); tick(800); expect(W().dumb).toBe(false);
    await lost(); await lost(); broken = null; pass(); nextUp(); await settle(); tick(800); expect(W().dumb, 'a good one in between starts the count again').toBe(false);
    W().play(0); tick(800); await lost(); await lost(); await lost(); broken = null; plays = []; pass(); nextUp(); await settle(); tick(800);
    expect(W().dumb).toBe(true); expect(plays, 'asked for, but nobody waits for it').toEqual([W().wall.to]);
    plays = []; pass(); nextUp(); await settle(); tick(800); expect(W().dumb, 'it was heard: the next wall speaks again').toBe(false); expect(plays).toEqual([W().wall.to]);
    W().play(0); tick(800); await lost(); await lost(); await lost(); await lost(); expect(W().dumb).toBe(true); broken = null; plays = [];
    $('#snd').click(); $('#snd').click(); await settle(); expect(W().dumb, 'the sound button brings it back at once').toBe(false); expect(plays).toEqual([W().wall.to]);
  });

  it('keys: a letter that stands under one block only is taken; under two blocks it moves the focus', () => {
    load('en'); W().play(3);
    for (let i = 0; i < 12; i++) {
      tick(800); const all = $$('#board .tile'), u = W().C.units(W().wall.to)[W().wall.p], same = all.filter((b) => b.dataset.u === u);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: u, bubbles: true }));
      if (same.length > 1) { expect(same).toContain(document.activeElement); $(`#board .tile[data-p="${W().wall.p}"][data-u="${u}"]`).click(); }
      const n = W().count; for (let k = 0; k < 40 && W().count === n; k++) tick(50);
      expect(W().count).toBe(n + 1); nextUp(); if (!$('#card').hidden) W().play(3);
    }
  });
  it('one tap counts once: a second letter while the wall comes changes nothing', () => {
    load('en'); tick(800); const to = W().wall.to; W().dbg.solveForTest(); $$('#board .tile').forEach((b) => b.click());
    expect($('#word').textContent).toBe(to); tick(1000); expect(W().count).toBe(1);
  });
  it('level, words and best run stay on the device; a broken save starts from the beginning', () => {
    load('en'); W().play(5); tick(800); pass(); const been = W().S.been.length; expect(been).toBeGreaterThan(0);
    load('en', { keep: true }); expect(W().S.lvl).toBe(5); expect(W().S.been.length).toBe(been);
    localStorage.setItem('cde_witw', '{"lvl":99,"been":["xyz"]}'); load('en', { keep: true }); expect(W().S.lvl).toBe(0); expect(W().S.been).toEqual([]);
    localStorage.setItem('cde_witw', '{"lvl":2,"been":["xyz","cat","cat"],"done":[1,77]}'); load('en', { keep: true }); expect(W().S.been).toEqual(['cat']); expect(W().S.done).toEqual([1]);
  });
  it('every text exists in the three languages, and Hebrew and Spanish screens carry no English sentence', () => {
    (0, eval)(read('l10n.js')); const X = window.CDE_STRINGS, k = Object.keys(X.en).sort();
    for (const l of ['he', 'es']) { expect(Object.keys(X[l]).sort()).toEqual(k); for (const n of k) if (n !== 'all5') expect(X[l][n], `${l} ${n}`).not.toBe(X.en[n]); }
    for (const n of k) if (n !== 'all5') expect(X.he[n], n).toMatch(/[א-ת]/);
  });
});

// Sound Pairs, how it teaches (01-02). Before: the home card promised "Ship or sheep?" with photos, play had none and opened
// with two English words to read; most children left within two rounds; every second round of a guessing child was a miss that
// cost a replay and a tap on Next; a level passed whatever the score, so a coin "finished" the game after 56 rounds.
// Now: a picture level first (meet the two words, then say which was heard), listening-only levels after it, a miss that
// moves on by itself, a level of 10 rounds that is passed with at most 2 misses, two tries, and one order in every language.
// The game script runs in jsdom with the sound mocked and the clock moved by hand. Every test here fails on the game before.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { simulateApart } from '../../tools/sound-pairs-sim.mjs';
import { GAME_HUB, fitsGrades } from '../data/gameHub.js';

const ROOT = process.cwd(), DIR = join(ROOT, 'public', 'games', 'sound-pairs');
const SRC = readFileSync(join(DIR, 'game.js'), 'utf8'), L10N = readFileSync(join(DIR, 'l10n.js'), 'utf8');
const PHOTO_PAIRS = [['pear', 'bear'], ['pea', 'bee'], ['three', 'tree'], ['cap', 'cup'], ['sheep', 'ship']];

let played, ended, levels, sent;
function load(lang) {
  document.body.innerHTML = '<div id="menu"><button id="startBtn"></button></div><div id="app"></div>';
  played = []; ended = []; levels = []; sent = [];
  window.Audio = class {
    constructor(s) { this.src = s; this.playbackRate = 1; this.word = s.split('/').pop().replace(/\.mp3.*$/, ''); played.push(this); }
    play() { this.on = true; setTimeout(() => { if (this.on && this.onended) this.onended(); }, 700 / this.playbackRate); return Promise.resolve(); }
    pause() { this.on = false; }
  };
  localStorage.clear();
  delete window.CDE_STRINGS; delete window.SP_LEVELS;
  window.CDE_LANG = lang;
  new Function(L10N)();
  window.CDE_T = (k) => { const D = window.CDE_STRINGS; return (D[lang] || {})[k] ?? D.en[k]; };
  window.CDE_LVL = (n, m) => `${n}/${m}`; window.CDE_SCORE = () => {};
  window.CDE_END = (o) => ended.push(o); window.CDE_LEVEL = (o) => levels.push(o);
  Object.defineProperty(navigator, 'webdriver', { value: false, configurable: true });
  navigator.sendBeacon = (u, b) => { sent.push(...JSON.parse(b).batch); return true; };
  new Function(SRC)();
  return window.SP_LEVELS;
}
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const go = (ms) => vi.advanceTimersByTime(ms);
const target = () => played.at(-1).word;
const cards = () => $$('#app .opts:not(.teach) .opt');
/** Get to the next round that waits for an answer (through a meet or teach screen), and return its target. */
function round() {
  for (let i = 0; i < 200 && !(cards().length === 2 && !$('#app .opt.ok')); i++) { if ($('#teachGo')) $('#teachGo').click(); else go(100); }
  go(300);
  return target();
}
const answer = (right) => { const t = round(); cards().find((b) => (b.dataset.word === t) === right).click(); return t; };
/** Play the level on the screen: `miss(n)` says which rounds (0-based) are answered wrong. Stops at the card after it. */
function level(miss = () => false) { let n = 0; for (; n < 40 && !$('#app .card'); n++) { answer(!miss(n)); for (let i = 0; i < 100 && $('#app .opt.ok') && !$('#app .card'); i++) go(100); } return n; }

beforeEach(() => vi.useFakeTimers());
afterEach(() => { vi.useRealTimers(); delete navigator.sendBeacon; });

describe('Sound Pairs: level 1 keeps the promise of the card (photos, and the words are met before they are asked)', () => {
  it('the five photo pairs: every photo is on the site with its licence record, every clip exists', () => {
    const lv = load('he')[0], sources = JSON.parse(readFileSync(join(ROOT, 'scripts', 'IMAGE_SOURCES.json'), 'utf8'));
    expect(lv.pics).toBeTruthy();
    expect(lv.pairs).toEqual(PHOTO_PAIRS);
    for (const w of lv.pairs.flat()) {
      expect(existsSync(join(ROOT, 'public', 'images', `${w}.webp`)), `photo ${w}`).toBe(true);
      expect(sources[w]?.licence || sources[w]?.license, `licence ${w}`).toBeTruthy();
      expect(existsSync(join(ROOT, 'public', 'audio', 'pairs', `${w}.mp3`)), `clip ${w}`).toBe(true);
    }
  });

  it.each(['he', 'en', 'es'])('%s: the first screen is two photo cards; both words are said slowly, a tap says a word again, and only then comes the question', (lang) => {
    load(lang);
    $('#startBtn').click();
    const meet = $$('#app .opts.teach .opt');
    expect(meet).toHaveLength(2);
    const pair = meet.map((c) => c.dataset.word);
    expect(PHOTO_PAIRS.map((p) => [...p].sort().join())).toContain([...pair].sort().join());
    expect(meet.map((c) => c.querySelector('img').getAttribute('src'))).toEqual(pair.map((w) => `/images/${w}.webp`));
    expect($('#sayBtn')).toBeNull();                                  // nothing is asked yet
    go(3500);
    expect(played.map((c) => [c.word, c.playbackRate])).toEqual([[pair[0], 0.8], [pair[1], 0.8]]);
    for (let i = 0; i < 4; i++) { meet[1].click(); go(1000); }       // as often as the child likes
    expect(played.slice(2).map((c) => [c.word, c.playbackRate])).toEqual(Array(4).fill([pair[1], 0.8]));
    expect($('#teachGo')).not.toBeNull();
    $('#teachGo').click(); go(300);
    expect($('#app .ask').textContent).toBe({ he: 'מה שמעתם?', en: 'What did you hear?', es: '¿Qué oíste?' }[lang]);
    expect(cards().map((c) => c.dataset.word)).toEqual(pair);        // the same two cards, in the same places
    expect(cards().every((c) => c.querySelector('img'))).toBe(true);
    expect(pair).toContain(target());
    expect(played.at(-1).playbackRate).toBe(1);
  });

  it('the easy pairs are met first (pear and bear, not sheep and ship), and "Next" is pale until both words were said', () => {
    load('he'); $('#startBtn').click();
    expect($$('#app .opts.teach .opt').map((c) => c.dataset.word).sort()).toEqual(['bear', 'pear']);
    expect($('#teachGo').classList.contains('wait')).toBe(true);
    go(3500);
    expect($('#teachGo').classList.contains('wait')).toBe(false);
    const met = [];
    for (let n = 0; n < 5; n++) { if (n) met.push($$('#app .opts.teach .opt').map((c) => c.dataset.word).sort().join()); answer(true); go(1000); }
    expect(met).toEqual(['bee,pea', 'three,tree', 'cap,cup', 'sheep,ship']);
  });

  it('a card tapped while the two words are being said takes the turn: the demo does not talk over it', () => {
    load('he'); $('#startBtn').click();
    const meet = $$('#app .opts.teach .opt');
    go(600); meet[1].click(); go(4000);                                  // tapped during the first word of the demo
    expect(played.map((c) => c.word)).toEqual([meet[0].dataset.word, meet[1].dataset.word]);   // the demo's own second word never came on top
    expect($$('#app .pulse')).toHaveLength(0);
  });

  it('every pair is met once, asked at once, and asked once more later; a pair never comes straight back', () => {
    for (let run = 0; run < 30; run++) {
      load('he'); $('#startBtn').click();
      const seq = [];
      for (let n = 0; n < 10; n++) {
        const met = !!$('#teachGo') && $$('#app .opts.teach .opt').map((c) => c.dataset.word).sort().join();
        const t = answer(true); seq.push({ pair: cards().map((c) => c.dataset.word).sort().join(), met, t }); go(1000);
      }
      expect(seq.slice(0, 5).every((x) => x.met === x.pair)).toBe(true);
      expect(seq.slice(5).every((x) => x.met === false)).toBe(true);
      expect(new Set(seq.slice(0, 5).map((x) => x.pair)).size).toBe(5);
      expect(new Set(seq.slice(5).map((x) => x.pair)).size).toBe(5);
      seq.forEach((x, i) => expect(seq.slice(Math.max(0, i - 2), i).map((y) => y.pair)).not.toContain(x.pair));
    }
  });

  it('the listening levels come after it, with no photo on the answer cards', () => {
    const lv = load('he'); $('#startBtn').click();
    level();
    $('#app .card .primary').click();
    expect(lv[1].pics).toBeFalsy();
    expect($('#app .opts.teach')).not.toBeNull();                    // the two sounds of the contrast first
    round();
    expect(cards()).toHaveLength(2);
    expect($$('#app .opts:not(.teach) img')).toHaveLength(0);
  });
});

// The card on the home page showed a boat, a sheep and a fish (none of them a photo of the game; no fish in it at all) and
// marked the game difficulty 4 for grades 3-6, so the hub kept it from the grade 1-2 children level 1 is made for.
describe('Sound Pairs: the card on the home page shows the game as it is', () => {
  it('its three pictures are photos of level 1, and the first two are a pair the card names', () => {
    const photos = load('he')[0].pairs.flat(), card = GAME_HUB['sound-pairs'];
    expect(card.pics.filter((p) => !photos.includes(p))).toEqual([]);
    expect(card.pics.slice(0, 2)).toEqual(['ship', 'sheep']);          // "Ship or sheep? Listen well"
    expect(card.en.toLowerCase()).toContain('ship or sheep');
  });
  it('it is offered from grade 1, as an easy game, and the copy the games use for "next game" says the same', () => {
    const card = GAME_HUB['sound-pairs'];
    expect(fitsGrades('sound-pairs', [1, 2])).toBe(true);
    expect(fitsGrades('sound-pairs', [6])).toBe(true);
    expect(card.hard).toBe(2);
    const copy = readFileSync(join(ROOT, 'public', 'games', 'next-game.js'), 'utf8').match(/'sound-pairs':\{p:'([^']+)',[^}]*\be:(\d)/);
    expect(+copy[2]).toBe(card.hard);
    expect(load('he')[0].pairs.flat()).toContain(copy[1].split('/').pop());   // its small picture is a photo of level 1 too
  });
});

describe('Sound Pairs: a miss costs no tap, and listening again costs nothing', () => {
  it('after a wrong tap both words are said again, the right one first, and the next round comes by itself', () => {
    load('he'); $('#startBtn').click();
    const t = answer(false), other = cards().find((c) => c.dataset.word !== t).dataset.word, n = played.length;
    expect($('#app .opt.ok').dataset.word).toBe(t);
    expect($$('#app button.next, #app .row button')).toHaveLength(0);   // no Next, no "Hear both"
    go(3200);
    expect(played.slice(n).map((c) => c.word)).toEqual([t, other]);
    go(1500);
    expect($('#app .opt.ok')).toBeNull();                               // a new screen: the next pair to meet
    expect($('#teachGo')).not.toBeNull();
  });

  it('a device that never says a clip ended still moves on', () => {
    load('he'); $('#startBtn').click();
    window.Audio.prototype.play = function () { return Promise.resolve(); };
    answer(false); go(12100);
    expect($('#app .opt.ok')).toBeNull();
  });

  it('the loudspeaker can be tapped again and again before answering: the level is still a clean one', () => {
    load('he'); $('#startBtn').click();
    for (let n = 0; n < 10; n++) { const t = round(); for (let i = 0; i < 5; i++) { $('#sayBtn').click(); go(900); expect(target()).toBe(t); } answer(true); go(1000); }
    expect(levels[0]).toMatchObject({ level: 0, stars: 3 });
  });
});

describe('Sound Pairs: a level has an end and a fair pass rule', () => {
  it('a listening level: 10 rounds; 2 misses pass, 3 do not', () => {
    load('he'); $('#startBtn').click();
    level(); $('#app .card .primary').click();
    expect(level((n) => n === 1 || n === 6)).toBe(10);
    expect(levels.at(-1)).toMatchObject({ level: 1, stars: 2 });
    expect($('#app .card .primary').textContent).toContain('לשלב הבא');
    load('he'); $('#startBtn').click();
    level(); $('#app .card .primary').click();
    expect(level((n) => n === 1 || n === 6 || n === 8)).toBe(10);
    expect(levels.at(-1)).toMatchObject({ level: 1, fail: true });
    expect($$('#app .card button').map((b) => b.id)).toEqual(['tryAgain']);   // no "next level" after a level that was not passed
    expect($('#app .card h2').textContent).toBe('כמעט! מקשיבים עוד פעם.');
    expect($('#app .card .score').textContent).toBe('7 / 10');
    expect($('#app .card .score').getAttribute('dir')).toBe('ltr');          // or Hebrew draws it as "10 / 7"
  });

  it('the picture level mixes three hard sounds: 3 misses still pass, 4 do not', () => {
    load('he'); $('#startBtn').click();
    expect(level((n) => n === 5 || n === 7 || n === 9)).toBe(10);
    expect(levels.at(-1)).toMatchObject({ level: 0, stars: 2 });
    load('he'); $('#startBtn').click();
    level((n) => n > 5);
    expect(levels.at(-1)).toMatchObject({ level: 0, fail: true });
  });

  it('a run that ended at a level starts again at that level, with its teach step, not at level 1', () => {
    load('he'); $('#startBtn').click();
    level(); $('#app .card .primary').click();
    level((n) => n < 3); $('#tryAgain').click(); level((n) => n < 3);
    expect(ended).toHaveLength(1);
    $('#app .card .primary').click();
    expect($('#app .hud-level').textContent).toContain('2');
    expect($('#app .opts.teach')).not.toBeNull();
    level();
    expect(levels.at(-1)).toMatchObject({ level: 1, stars: 3 });
  });

  it('a passed level played again for fun can go badly without ending the run', () => {
    load('he'); $('#startBtn').click();
    level();
    for (let i = 0; i < 3; i++) { $('#tryAgain').click(); level(() => true); }
    expect(ended).toHaveLength(0);
    expect($$('#app .card button')).toHaveLength(2);                          // "next level" is still there
  });

  it('not passed: the words are met again and the level is played once more; not passed twice: the run ends, with no trophy, and the site hears it went badly', () => {
    load('he'); $('#startBtn').click();
    level((n) => n % 2 === 0);
    $('#tryAgain').click();
    expect($('#app .opts.teach')).not.toBeNull();
    level((n) => n % 2 === 0);
    expect(ended).toHaveLength(1);
    expect(ended[0].good).toBe(false);
    expect($('#app .card h2').innerHTML).not.toContain('trophy');
    expect($('#app .card h2').textContent).toBe('ניסיון יפה! הצלילים האלה מבלבלים.');
    expect(sent.filter((x) => x.e === 'g_cmp')).toEqual([]);
    expect(sent.filter((x) => x.e === 'g_lvl')).toHaveLength(2);            // two levels were played to their end
    expect(sent.filter((x) => x.e === 'mp')).toHaveLength(20);              // and it stopped there: 20 answers, not 56 and more
  });

  it('a second try that is passed goes on, and a later level gets its own two tries', () => {
    load('he'); $('#startBtn').click();
    level((n) => n < 4); $('#tryAgain').click(); level();
    expect(levels.at(-1)).toMatchObject({ level: 0, stars: 3 });
    $('#app .card .primary').click();
    level((n) => n < 3);
    expect(ended).toHaveLength(0);
    expect($('#tryAgain')).not.toBeNull();
  });

  it('a listening level: the first 6 right in a row pass at once; the picture level always plays its 10', () => {
    load('he'); $('#startBtn').click();
    expect(level()).toBe(10);
    $('#app .card .primary').click();
    expect(level()).toBe(6);
    expect(levels.at(-1)).toMatchObject({ level: 1, stars: 3 });
    $('#app .card .primary').click();
    expect(level((n) => n === 5)).toBe(10);                                 // one miss among the first six: the whole level
    expect(levels.at(-1)).toMatchObject({ level: 2, stars: 2 });
  });

  it('every level passed: the trophy, "finished" is counted once, and the site hears it went well', () => {
    const lv = load('en'); $('#startBtn').click();
    for (let i = 0; i < lv.length; i++) { level(); if (i < lv.length - 1) $('#app .card .primary').click(); }
    expect(ended).toHaveLength(1);
    expect(ended[0].good).toBe(true);
    expect($('#app .card h2').innerHTML).toContain('Super ears!');
    expect(sent.filter((x) => x.e === 'g_cmp')).toHaveLength(1);
  });
});

describe('Sound Pairs: one order of levels, and nothing new counted or kept', () => {
  it('Hebrew and English play the same levels in the same order; Spanish the same with its two extra contrasts', () => {
    const he = load('he').map((l) => l.id), en = load('en').map((l) => l.id), es = load('es').map((l) => l.id);
    expect(he).toEqual(['pics', 'p-b', 'v-w', 'th', 'th-d', 'a-u', 'e-a', 'ee-i']);
    expect(en).toEqual(he);
    expect(es.filter((id) => id !== 'sh-ch' && id !== 'e-i')).toEqual(he);
    expect(es).toHaveLength(10);
  });

  it('a picture answer is counted under the contrast of its pair: no new name reaches the counter', () => {
    load('he'); $('#startBtn').click();
    level((n) => n === 0);
    const names = new Set(sent.map((x) => x.e)), items = sent.filter((x) => x.e === 'mp').map((x) => x.i);
    expect([...names].sort()).toEqual(['g_lvl', 'g_open', 'g_start', 'mp']);
    expect(items).toHaveLength(10);
    expect(items.every((i) => /^(p-b|th|a-u|ee-i)_(ok|no)$/.test(i))).toBe(true);
    expect(items.filter((i) => i.endsWith('_no'))).toHaveLength(1);
  });

  it('kept on the device: the best stars per level in cde_sp_best, as before, and nothing else', () => {
    load('he'); $('#startBtn').click();
    level(); $('#app .card .primary').click(); level((n) => n === 2 || n === 3 || n === 4);
    expect(Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i))).toEqual(['cde_sp_best']);
    expect(JSON.parse(localStorage.getItem('cde_sp_best'))).toEqual({ pics: 3 });   // a level that was not passed keeps no star
  });
});

// The shared counter of taps (public/games/game-clicks.js) files a tap under the level it was made on and reads that level from
// window.S. The game kept S private, so every tap on every level was filed as level 1.
describe('Sound Pairs: the tap counter is told which level the child is in', () => {
  const CLICKS = readFileSync(join(ROOT, 'public', 'games', 'game-clicks.js'), 'utf8');
  // the screens the counter files one tap under, with the game as it stands now
  const filed = () => {
    window.history.replaceState(null, '', '/games/sound-pairs/');
    const on = [];
    const add = vi.spyOn(document, 'addEventListener').mockImplementation((t, f) => on.push([t, f]));
    const win = vi.spyOn(window, 'addEventListener').mockImplementation(() => {});
    const tick = vi.spyOn(globalThis, 'setInterval').mockImplementation(() => 0);
    try {
      new Function(CLICKS)();
      for (const [t, f] of on) if (t === 'click') f({ target: $('#sayBtn') });
      return Object.keys(window.__cdeGameClicks());
    } finally { add.mockRestore(); win.mockRestore(); tick.mockRestore(); delete window.__cdeGameClicks; window.history.replaceState(null, '', '/'); }
  };
  afterEach(() => { delete window.S; });

  it('the picture level is level 1, the first listening level is level 2: the same number the child reads at the top', () => {
    load('he'); $('#startBtn').click();
    round();
    expect($('#app .hud-level').textContent).toContain('1');
    expect(filed()).toEqual(['game-l1']);
    level(); $('#app .card .primary').click(); round();
    expect($('#app .hud-level').textContent).toContain('2');
    expect(window.S.lvl).toBe(1);
    expect(filed()).toEqual(['game-l2']);
  });
  it('the line is written the way the counter\'s own test looks for it', () => {
    expect(SRC).toMatch(/^var S=\{lvl:0[^\n]*$/m);
    expect(SRC).toMatch(/^window\.S=S;/m);
  });
});

// The whole game, played by made-up children (tools/sound-pairs-sim.mjs). In the game before, every one of these finished it.
describe('Sound Pairs: who gets through', () => {
  const LONG = 240000;
  it('a child who cannot hear the difference does not finish the game, and sees the end soon', () => {
    const r = simulateApart('coin (cannot hear it)', 80);
    expect(r.trophy).toBe(0);
    expect(r.saidGood).toBe(0);
    expect(r.level1FirstTry).toBeLessThan(32);      // 17% by the rule of the picture level (7 of 10), 5.5% in a listening level
    expect(r.levelsPassed).toBeLessThan(0.7);
    expect(r.rounds).toBeLessThan(36);              // 20, and 20 more for the one in three who gets past the pictures by luck
  }, LONG);
  it('a child who hears it gets on: level 1 at the first try, and the trophy', () => {
    const r = simulateApart('hears 19 in 20', 40);
    expect(r.level1FirstTry).toBeGreaterThan(85);
    expect(r.trophy).toBeGreaterThan(80);
    expect(r.rounds).toBeLessThan(75);
  }, LONG);
  it.each(['always left', 'always right', 'same word of a pair / the picture', 'the other word', 'left, right in turn', 'not the word asked twice'])('a rule that needs no ears does not win: %s', (rule) => {
    const r = simulateApart(rule, 60);
    expect(r.trophy).toBe(0);
    expect(r.level1FirstTry).toBeLessThan(32);
    expect(r.levelsPassed).toBeLessThan(0.7);
  }, LONG);
});

// Topics in the games (12-25): the table src/data/gameTopics.js is made by the games' own word rules, the generated files are
// fresh, and every game really plays every topic in the table with fair words. The old games know only their own short lists.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { GAME_TOPICS } from '../data/gameTopics.js';
import { WORDS, CATEGORIES, collides } from '../data/words.js';
import { DRAWN } from '../data/imageStyle.js';
import { renderBank, renderItems, renderTable, canRenderItems, table, SORT_OUT } from '../../scripts/gen-word-bank.mjs';
import fs from 'fs';
import { openGame, closeGame, read, tick } from './helpers/gamePage.js';

const W = Object.fromEntries(WORDS.map((w) => [w.id, w]));
const style = (ids) => new Set(ids.map((id) => DRAWN.has(id))).size;
const topicOf = (id) => W[id]?.category;
const clear = (ids) => { for (const a of ids) for (const b of ids) if (a !== b && (collides(W[a], W[b]) || window.CDE_TOPICS.clash(a, b))) return `${a}/${b}`; return ''; };
const audio = (en) => fs.existsSync(`public/audio/${en.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.mp3`);
const open = (g, t, more = '') => openGame(g, `?topic=${t}${more}`);
const each = (g) => (GAME_TOPICS[g] || []).map((t) => [t]);

vi.setConfig({ testTimeout: 90000 });   // minutes of play on a fake clock: slow on a busy machine
beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] }); sessionStorage.clear(); localStorage.clear(); });
afterEach(() => { closeGame(); vi.useRealTimers(); });

describe('the table and the word bank', () => {
  it('are fresh: node scripts/gen-word-bank.mjs', () => {
    expect(read('word-bank.js') === renderBank()).toBe(true);
    if (canRenderItems()) expect(read('missing-letter/items.js') === renderItems()).toBe(true);
    expect(fs.readFileSync('src/data/gameTopics.js', 'utf8')).toBe(renderTable(table()));
  });
  it('every topic has at least four games, so the next game on a topic always exists', () => {
    for (const t of CATEGORIES) expect(Object.values(GAME_TOPICS).filter((ts) => ts.includes(t)).length, t).toBeGreaterThanOrEqual(4);
  });
  it('every game of the table brings the table with it, before next-game.js reads it', () => {
    for (const g of Object.keys(GAME_TOPICS)) expect(read(`${g}/index.html`), g).toMatch(/src="\.\.\/game-topics\.js"[\s\S]*src="\.\.\/next-game\.js"/);
  });
  it('Robot Chef is on the food pages, and from there the next game is about food too', () => {
    openGame('opposites');
    expect(GAME_TOPICS['robot-chef']).toEqual(['food']); expect(window.CDE_WAY.href('robot-chef', 'food')).toBe('/games/robot-chef/?topic=food');
    expect(window.CDE_WAY.topicsOf(window.CDE_WAY.next('robot-chef', { topic: 'food', visit: ['robot-chef'] }).id)).toContain('food');
  });
  it('every word the games may use has a picture and a recorded clip', () => {
    openGame('word-zapper');
    for (const w of window.CDE_TOPICS.all) if (!w.skip) { expect(fs.existsSync(`public/images/${w.id}.webp`), w.id).toBe(true); expect(audio(w.en), w.en).toBe(true); expect(w.he, w.id).toBeTruthy(); expect(w.es, w.id).toBeTruthy(); }
  });
  it('a topic a game does not have is ignored, not half played', () => {
    openGame('missing-letter', '?topic=colors'); expect(window.CDE_WAY.topicNow('missing-letter')).toBe('');
  });
});

describe('Word Zapper', () => {
  it('knows far more than its old 82 words', () => { openGame('word-zapper'); expect(window.WZ.dbg.pool.length).toBeGreaterThan(300); });
  it('without a topic a run still starts with the same easy words', async () => {
    const own = [...read('word-zapper/game.js').matchAll(/\{id:'(\w+)',en:[^}]*?lv:1/g)].map((m) => m[1]);
    const g = openGame('word-zapper'); g.start(); await tick(2000);
    for (let i = 0; i < 40; i++) { for (const id of window.WZ.dbg.spriteIds()) expect(own).toContain(id); window.WZ.dbg.wrongForTest(); window.WZ.dbg.dropTarget(); if (!window.WZ.dbg.playing) window.WZ.start(); await tick(400); }
  });
  it.each(each('word-zapper'))('%s: only this topic, one picture style, never two pictures that fit one word', async (t) => {
    const g = open('word-zapper', t); g.start(); await tick(3000);
    const met = new Set();
    for (let i = 0; i < 60; i++) {
      const ids = window.WZ.dbg.spriteIds(); ids.forEach((id) => met.add(id));
      for (const id of ids) expect(topicOf(id), id).toBe(t);
      expect(style(ids)).toBeLessThanOrEqual(1); expect(clear(ids)).toBe('');
      window.WZ.dbg.solveForTest(); await tick(900);
    }
    expect(met.size).toBeGreaterThanOrEqual(12);
  });
  it('?words= still wins over the whole list', async () => {
    const g = openGame('word-zapper', '?words=spoon,plate,knife,towel,candle&from=ladder'); g.start(); await tick(500);
    expect(window.WZ.dbg.pool.sort()).toEqual(['candle', 'knife', 'plate', 'spoon', 'towel']);
  });
});

describe('Picture Bingo', () => {
  const check = (T, lv, d, topic) => {
    const n = lv === 2 ? 16 : 9;
    expect(new Set(d.card).size).toBe(n); expect(style(d.card)).toBe(1); expect(clear(d.card)).toBe('');
    for (const w of d.decoyPool) { expect(d.card).not.toContain(w); expect(d.card.some((c) => T.clash(c, w)), w).toBe(false); }
    if (d.decoySlots.length) expect(d.decoyPool.length).toBeGreaterThanOrEqual(2);
    if (topic) expect(d.card.filter((w) => topicOf(w) === topic).length).toBeGreaterThanOrEqual(lv === 0 ? 6 : lv === 1 ? 9 : 8);
  };
  it.each([[''], ...each('picture-bingo')])('%s: every card is full, of one style, with no two pictures that fit one word', (t) => {
    open('picture-bingo', t);
    for (let k = 0; k < 60; k++) for (const lv of [0, 1, 2]) check(window.CDE_TOPICS, lv, window.PB.dbg.deal(lv), t);
  });
});

describe('Word Memory', () => {
  it.each([['mixed'], ...each('word-memory')])('%s: boards of one style, no two pictures that fit one word, no word twice in a run', (t) => {
    const g = open('word-memory', t); g.start();
    for (let k = 0; k < 25; k++) {
      const seen = []; window.WM.dbg.restartForTest(0);
      for (const lv of [0, 1, 2]) {
        if (lv) { window.WM.S.used = Object.fromEntries(seen.map((x) => [x, 1])); window.WM.dbg.restartForTest.call(null, lv); }
        const ids = [...new Set(window.WM.dbg.state.deck.map((c) => c.id))];
        expect(ids).toHaveLength([3, 4, 6][lv]); expect(clear(ids)).toBe(''); expect(style(ids)).toBe(1);
        if (t !== 'mixed') for (const id of ids) expect(topicOf(id)).toBe(t);
        seen.push(...ids);
      }
    }
  });
});

describe('Category Conveyor', () => {
  it.each(each('category-conveyor'))('%s: a bin of every level; every word fits one bin only; the topic comes about half of the time', async (t) => {
    vi.spyOn(Math, 'random'); const g = open('category-conveyor', t); g.start(); await tick(100);
    const CC = window.CC;
    for (let lv = 1; lv <= 8; lv++) {
      CC.dbg.state.level = lv; const bins = CC.dbg.bins();
      expect(bins).toContain(t); expect(new Set(bins).size).toBe(lv < 3 ? 2 : lv < 6 ? 3 : 4);
      expect(bins.includes('home') && bins.includes('school')).toBe(false); expect(bins.includes('nature') && bins.includes('animals')).toBe(false);
      let own = 0; const n = 150;
      for (let i = 0; i < n; i++) { const w = CC.dbg.pickWord(); expect(bins).toContain(w.cat); expect(topicOf(w.id)).toBe(w.cat); expect(SORT_OUT.has(w.id), w.id).toBe(false); if (w.cat === t) own++; }
      expect(own / n).toBeGreaterThan(0.45);
    }
    vi.restoreAllMocks();
  });
  it('?words= keeps the set of the word path, also words that a full run leaves out', async () => {
    const g = openGame('category-conveyor', '?words=backpack,hat,clock,bed,cat,dog&from=ladder'); g.start(); await tick(100);
    window.CC.dbg.state.level = 4;
    const met = new Set(); for (let i = 0; i < 80; i++) met.add(window.CC.dbg.pickWord().id);
    expect([...met].sort()).toEqual(['backpack', 'bed', 'clock', 'hat']);
  });
});

describe('Odd One Out', () => {
  const run = (t) => {
    open('odd-one-out', t); const OO = window.OO, long = [0, 0, 0], short = [0, 0, 0], n = [0, 0, 0], asOdd = [0, 0];
    for (let lv = 0; lv < 3; lv++) for (let k = 0; k < 60; k++) {
      const plan = OO.dbg.plan(lv); expect(plan).toHaveLength(8);
      for (const r of plan) {
        const G = OO.GROUPS[r.g], O = OO.GROUPS[r.o]; n[lv]++;
        expect(r.cards.filter((w) => G.includes(w) && !O.includes(w))).toHaveLength(3);
        expect(r.cards.filter((w) => O.includes(w) && !G.includes(w))).toEqual([r.odd]);
        expect(r.cards.filter((w) => OO.dbg.style(w) === 'D').length % 2, r.cards.join()).toBe(0);
        if (t) { expect(r.cards.some((w) => topicOf(w) === t)).toBe(true); asOdd[topicOf(r.odd) === t ? 0 : 1]++; }
        const L = r.cards.map((w) => w.length), one = (x) => L.filter((y) => y === x).length === 1;
        if (r.odd.length === Math.max(...L) && one(Math.max(...L))) long[lv]++;
        if (r.odd.length === Math.min(...L) && one(Math.min(...L))) short[lv]++;
      }
    }
    return { long: long.map((x, i) => x / n[i]), short: short.map((x, i) => x / n[i]), asOdd };
  };
  it('without a topic: one clean odd one, and word length gives nothing away', () => {
    const r = run(''); for (const x of [...r.long, ...r.short]) expect(x).toBeLessThan(0.36);
    for (const w of Object.values(window.OO.GROUPS).flat()) expect(window.OO.AMBIGUOUS[w], w).toBeUndefined();
  });
  it.each(each('odd-one-out'))('%s: in every round, as the three and as the odd one', (t) => {
    const { asOdd } = run(t); expect(Math.min(...asOdd) / (asOdd[0] + asOdd[1])).toBeGreaterThan(0.25);
  });
});

describe('Spelling Forge', () => {
  it.each(each('spelling-forge'))('%s: 24 words from short to long, hardly a word twice', async (t) => {
    const g = open('spelling-forge', t); g.start(); await tick(10);
    const met = [];
    for (let i = 0; i < 24 && window.SF.state.screen === 'play'; i++) {
      const w = window.SF.dbg.word; met.push(w.en); expect(topicOf(w.id)).toBe(t); expect(w.en).toMatch(/^[a-z]{3,8}$/);
      window.SF.dbg.solveForTest(); window.SF.forge(); await tick(2600);
    }
    expect(met).toHaveLength(24); expect(new Set(met).size).toBeGreaterThanOrEqual(18);
    expect(met.slice(0, 6).join('').length).toBeLessThan(met.slice(-6).join('').length);
  });
  it('without a topic: the levels climb 3, 4, 5, 6+ letters with many words each', () => {
    openGame('spelling-forge'); for (const [a, b] of [[3, 3], [4, 4], [5, 5], [6, 8]]) expect(window.CDE_TOPICS.spell('', a, b).length).toBeGreaterThan(40);
  });
});

describe('Beginning Sounds', () => {
  it.each([[''], ...each('beginning-sounds')])('%s: one picture starts with the letter, no sound-alikes by accident, no answer twice', (t) => {
    open('beginning-sounds', t); const { B, dbg } = window.BS;
    for (let lv = 0; lv < 3; lv++) for (let k = 0; k < 80; k++) {
      const plan = dbg.plan(lv); expect(plan).toHaveLength(8); expect(new Set(plan.map((r) => r.answer)).size).toBe(8);
      if (!t) for (const r of plan) expect(B.LEVEL_LETTERS[lv]).toContain(r.letter);
      for (const r of plan) {
        const f = r.opts.map((w) => W[w].word[0]);
        expect(new Set(f).size).toBe(3); expect(W[r.answer].word[0]).toBe(r.letter); expect(f.includes('c') && f.includes('k')).toBe(false);
        if (t) expect(topicOf(r.answer)).toBe(t);
        const near = r.opts.filter((w) => (B.PARTNER[r.letter] || []).includes(w[0])).length;
        expect(near, `${r.letter} ${r.opts}`).toBe(lv === 2 && B.PARTNER[r.letter] ? 1 : 0);
        expect(style(r.opts)).toBe(1); expect(clear(r.opts)).toBe('');
      }
    }
  });
});

describe('Missing Letter', () => {
  it.each(each('missing-letter'))('%s: eight different words per level, three letters each, one of them right', (t) => {
    open('missing-letter', t);
    for (let lv = 0; lv < 3; lv++) for (let k = 0; k < 40; k++) {
      const plan = window.ML.dbg.plan(lv); expect(new Set(plan.map((r) => r.word)).size).toBe(8);
      for (const r of plan) { expect(topicOf(r.word)).toBe(t); expect(new Set(r.options).size).toBe(3); expect(r.options).toContain(r.word[r.gap]); }
    }
  });
});

describe('Letter Drop', () => {
  it.each(each('letter-drop'))('%s: five words per level, longer on the later levels, none twice', (t) => {
    open('letter-drop', t); const len = [];
    for (let k = 0; k < 40; k++) {
      const p = [0, 1, 2].map((lv) => window.LD.dbg.plan(lv));
      p.forEach((ws, lv) => { expect(new Set(ws).size).toBe(5); ws.forEach((w) => expect(topicOf(w)).toBe(t)); len[lv] = (len[lv] || 0) + ws.join('').length; });
    }
    expect(len[0]).toBeLessThanOrEqual(len[1]); expect(len[1]).toBeLessThanOrEqual(len[2]);
  });
});

describe('True or False, Sentence Builder, Shopping List', () => {
  it.each(each('true-or-false'))('true-or-false %s: eight different words, every sentence recorded', (t) => {
    open('true-or-false', t);
    for (let lv = 0; lv < 3; lv++) for (let k = 0; k < 30; k++) { const p = window.TF.dbg.plan(lv); expect(new Set(p.map((r) => r.word)).size).toBe(8); for (const r of p) { expect(topicOf(r.word)).toBe(t); expect(fs.existsSync('public' + window.TF.dbg.clip(r.sentence)), r.sentence).toBe(true); } }
  });
  it.each(each('sentence-builder'))('sentence-builder %s: six different words per level', (t) => {
    open('sentence-builder', t);
    for (let lv = 0; lv < 3; lv++) { const p = window.SB.dbg.plan(lv); expect(new Set(p.map((r) => r.word)).size).toBe(6); for (const r of p) expect(topicOf(r.word)).toBe(t); }
  });
  it('shopping list: more food than the old shelf of 29, never two that look alike', () => {
    openGame('shopping-list'); expect(window.SL.D.SHELF.length).toBeGreaterThan(40);
    for (let lv = 0; lv < 3; lv++) for (let k = 0; k < 50; k++) for (const r of window.SL.dbg.plan(lv)) expect(clear(r.shelf)).toBe('');
  });
});

describe('topic buttons', () => {
  it.each(Object.keys(GAME_TOPICS).filter((g) => !['feelings', 'shopping-list', 'robot-chef'].includes(g)))('%s: under Play, one per topic of the table; the chosen topic is played', async (g) => {
    const p = openGame(g), box = document.querySelector('.cde-topics');
    expect([...box.children].map((b) => b.dataset.topic)).toEqual(['mixed', ...GAME_TOPICS[g]]);
    expect(document.getElementById('startBtn').compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    box.querySelector('[data-topic="animals"]').click(); p.start(); await tick(100);
    expect(window.CDE_WAY.topicNow(g)).toBe('animals');
  });
});

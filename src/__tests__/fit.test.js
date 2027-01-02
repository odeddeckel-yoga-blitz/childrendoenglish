// Which game fits a child (public/games/fit.js): the start by grade and interface language, how ended levels move it, practice for a
// skill that needs it, and the note cde_fit in this browser. One set of rules: the hub and the games must use this file.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import '../../public/games/fit.js';
import { GAME_HUB, GRADE_GROUPS } from '../data/gameHub.js';
import { SPOTLIGHT_GAMES, HUB_ONLY_GAMES } from '../data/arcadeGames.js';
import { byPlays, startHere, firstGame } from '../../scripts/hub/rank.mjs';
import { hubContext } from '../../scripts/hub/context.mjs';
import { homePage } from '../../scripts/hub/home-page.mjs';
import { deletedByDeleteAll } from '../utils/storage';
import en from '../utils/i18n.js?raw';
import he from '../utils/i18n-he.js?raw';
import es from '../utils/i18n-es.js?raw';
import { openGame, closeGame } from './helpers/gamePage.js';

const F = globalThis.CDE_FIT, ROOT = join(import.meta.dirname, '..', '..'), DAY = 864e5;
const src = (f) => readFileSync(join(ROOT, 'public', f), 'utf8');
const LIST = Object.keys(GAME_HUB).map((id) => ({ id, s: GAME_HUB[id].skill, e: GAME_HUB[id].hard }));
const game = (id) => LIST.find((g) => g.id === id);
const play = (n, id, ...r) => r.reduce((a, x) => F.adjust(a, game(id), x), n);
const note = () => JSON.parse(localStorage.getItem('cde_fit') || 'null');
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
afterEach(() => { closeGame(); vi.restoreAllMocks(); });

describe('the start', () => {
  it('the table: grade and interface language', () => {
    const row = (lang) => ['', ...GRADE_GROUPS.map((g) => g.key)].map((g) => F.start(g, lang).l);
    expect(row('en')).toEqual([2, 2, 3, 4, 4]);
    for (const l of ['he', 'es', 'ar']) expect(row(l), l).toEqual([1, 1, 2, 3, 3]);
    for (const g of ['g99', 'constructor', null]) expect(F.start(g, 'en')).toEqual({ l: 2, s: {} });
  });
  it('the first game on the hub: fits the grade, no harder than the start, easier where English is not the interface', () => {
    const ctx = hubContext(ROOT), ranked = byPlays(ctx.games, ctx.snap);
    for (const key of ['all', ...GRADE_GROUPS.map((g) => g.key)]) {
      const pick = (lang) => { const g = firstGame(ranked, lang, key, ctx.snap); expect(startHere(ranked, 6, ctx.snap, lang).find((x) => x.game.id === g.id).first).toContain(key); return GAME_HUB[g.id]; };
      const a = pick('en'), b = pick('he');
      expect(b.hard, key).toBeLessThan(a.hard);
      expect(a.hard, key).toBeLessThanOrEqual(F.start(key, 'en').l); expect(b.hard, key).toBeLessThanOrEqual(F.start(key, 'he').l);
      for (const lang of ['en', 'he']) expect(startHere(ranked, 6, ctx.snap, lang).filter((x) => x.groups.includes(key)), key).toHaveLength(6);
    }
    expect(homePage(ctx)).toMatch(/html:not\(\[data-grade\]\) \.start \.f-all,.*\{order:-1\}/);
  });
});

describe('how an ended level counts', () => {
  it('good, fine, poor', () => {
    expect([3, 2, 1].map((stars) => F.result({ stars, level: 0 }))).toEqual([1, 0, -1]);
    expect(F.result({ stars: 2 }, 2)).toBe(1);                                  // a game whose best is two stars
    expect(F.result({ fail: true, level: 5 })).toBe(-1);
    expect([0, 1, 2, 3].map((level) => F.result({ level }))).toEqual([0, 0, 1, 1]);   // no stars: from the third level up
  });
  it('the games whose best is two stars are marked so in next-game.js', () => {
    openGame('opposites');
    for (const id of Object.keys(window.CDE_WAY.GAMES)) {
      const call = src(`games/${id}/game.js`).match(/CDE_LEVEL\(\{game:[^}]*stars:([^,]+),at/);
      expect(window.CDE_WAY.GAMES[id].top, id).toBe(call && /\?2:1$/.test(call[1]) ? 2 : undefined);
    }
  });
  it('one level never moves it far: at most half a step, always between 1 and 5', () => {
    for (let l = 1; l <= 5; l += 0.25) for (const g of LIST) for (const r of [1, 0, -1]) {
      const n = F.adjust({ l, s: {} }, g, r).l;
      expect(Math.abs(n - l)).toBeLessThanOrEqual(0.5); expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(5);
      if (r > 0) expect(n).toBeGreaterThanOrEqual(l); if (r < 0) expect(n).toBeLessThanOrEqual(l); if (!r) expect(n).toBe(l);
    }
  });
  it('an easy game cannot lift a child to the hardest ones, and failing a far too hard one says nothing', () => {
    expect(play({ l: 1, s: {} }, 'picture-bingo', ...Array(50).fill(1)).l).toBe(2);
    expect(play({ l: 4, s: {} }, 'picture-bingo', 1).l).toBe(4);
    expect(play({ l: 2, s: {} }, 'spelling-forge', -1, -1, -1)).toEqual({ l: 2, s: {} });
    expect(play({ l: 5, s: {} }, 'odd-one-out', ...Array(50).fill(-1)).l).toBe(1);
  });
});

describe('the next game', () => {
  it('good results lead to a harder game, poor ones to an easier one', () => {
    const next = (n, id) => F.pick(LIST.filter((g) => g.id !== id), n, { cur: game(id), last: null });
    const mid = { l: 3, s: {} };
    const up = next(play(mid, 'word-zapper', 1, 1, 1, 1), 'word-zapper'), down = next(play(mid, 'word-zapper', -1, -1), 'word-zapper');
    expect(up.e).toBeGreaterThan(3); expect(down.e).toBeLessThan(3);
  });
  it('a skill that went badly twice gets practice at a level the child can manage, with other skills in between', () => {
    let n = play({ l: 4, s: {} }, 'missing-letter', -1, -1);   // spelling
    expect(F.weak(n, 'spelling')).toBe(true); expect(F.weak(play({ l: 4, s: {} }, 'missing-letter', -1), 'spelling')).toBe(false);
    n = { l: 4, s: n.s };                                       // back on their feet
    const seen = [game('missing-letter')];
    for (let i = 0; i < 6; i++) seen.push(F.pick(LIST.filter((g) => !seen.includes(g)), n, { cur: seen.at(-1), last: seen.at(-2) }));
    const at = seen.map((g, i) => (g.s === 'spelling' ? i : -1)).filter((i) => i >= 0);
    expect(at.length).toBeGreaterThan(1);
    at.forEach((i, k) => { if (k) expect(i - at[k - 1]).toBeGreaterThan(2); });
    for (const i of at) expect(seen[i].e).toBeLessThanOrEqual(4.5);
    // after a reading game: straight to spelling with the weak spot, another reading game first without it
    const after = (s, l) => F.pick(LIST.filter((g) => g.id !== 'read-it'), { l, s }, { cur: game('read-it') }).s;
    expect([after(n.s, 3), after({}, 2)]).toEqual(['spelling', 'reading']);   // each at a level where that skill has a game
    // too hard for now: no spelling game is pushed on a child at level 2
    expect(F.pick(LIST, { l: 2, s: n.s }, { cur: game('word-memory') }).s).not.toBe('spelling');
    expect(F.weak(play(n, 'letter-drop', 1), 'spelling')).toBe(false);
  });
});

describe('one set of rules', () => {
  it('next-game.js has the skill and difficulty of gameHub.js, and every game page loads fit.js before it', () => {
    openGame('opposites');
    const G = window.CDE_WAY.GAMES;
    for (const { id } of [...SPOTLIGHT_GAMES, ...HUB_ONLY_GAMES]) {
      expect({ s: G[id].s, e: G[id].e }, id).toEqual({ s: GAME_HUB[id].skill, e: GAME_HUB[id].hard });
      expect(src(`games/${id}/index.html`), id).toMatch(/src="\.\.\/fit\.js" defer><\/script>\s*<script src="\.\.\/next-game\.js"/);
    }
    const data = JSON.parse(homePage(hubContext(ROOT)).match(/data-hub='([^']+)'/)[1].replace(/&#39;/g, "'").replace(/&amp;/g, '&'));
    for (const g of data.games) expect({ s: g.s, e: g.e }, g.i).toEqual({ s: G[g.i].s, e: G[g.i].e });
  });
  it('the hub and the end of a game choose the same game from the same list', () => {
    localStorage.setItem('cde_fit', JSON.stringify({ l: 3.5, s: { listening: -2 }, t: Date.now() }));
    openGame('word-memory');
    const rest = Object.keys(window.CDE_WAY.GAMES).filter((x) => x !== 'word-memory').map((id) => game(id));
    expect(window.CDE_WAY.next('word-memory', { topic: '', visit: ['word-memory'] }).id).toBe(F.pick(rest, F.now('en'), { cur: game('word-memory') }).id);
  });
  it('an old page without fit.js still gets a next game', () => {
    delete window.CDE_FIT;
    try {
      openGame('word-memory', '', { skip: ['fit.js'] });
      window.CDE_LEVEL({ game: 'word-memory', level: 0, stars: 3 });
      expect(window.CDE_WAY.GAMES[window.CDE_WAY.next('word-memory').id].e).toBe(2); expect(note()).toBeNull();
    } finally { window.CDE_FIT = F; }
  });
});

describe('the note in this browser (cde_fit)', () => {
  const tap = () => window.dispatchEvent(new Event('pointerdown'));
  const level = (id, o) => window.CDE_LEVEL({ game: id, level: 0, ...o });
  it('starts from the grade and the language, and keeps a level, sums per skill and a time, nothing else', () => {
    localStorage.setItem('cde_grade', 'g3');
    openGame('odd-one-out', '?lang=he'); tap();
    level('odd-one-out', { stars: 3 });
    expect(Object.keys(note()).sort()).toEqual(['l', 's', 't']); expect(note()).toMatchObject({ l: 2.25, s: { meaning: 1 } });
    level('odd-one-out', { stars: 2 }); expect(note().l).toBe(2.25);
    level('odd-one-out', { stars: 1 }); expect(note()).toMatchObject({ l: 1.75, s: { meaning: 0 } });
  });
  it('leaving is not judged: no result without an ended level, and a run lost with nobody at the screen says nothing', () => {
    openGame('word-zapper');
    window.dispatchEvent(new Event('pagehide')); expect(note()).toBeNull();
    window.CDE_WAY.ended(false); expect(note()).toBeNull();     // nobody touched anything
    tap(); window.CDE_WAY.ended(false); expect(note().l).toBe(2);   // difficulty 3: a poor run cannot say less than 2
    expect(note().s).toEqual({ listening: -1 });
    openGame('opposites'); localStorage.removeItem('cde_fit'); tap(); window.CDE_WAY.ended(false); expect(note()).toBeNull();   // its levels were judged one by one
  });
  it('not on an Arabic interface (its privacy page does not name it); the choice still adapts while the page is open', () => {
    for (const [q, saved] of [['', 'ar']]) {
      localStorage.clear(); if (saved) localStorage.setItem('cde_lang', saved);
      openGame('sentence-builder', q); tap();
      const before = window.CDE_WAY.next('word-memory', { visit: [], topic: '' }).id;
      for (let i = 0; i < 8; i++) level('sentence-builder', { stars: 3 });
      expect(note(), q + saved).toBeNull();
      expect(GAME_HUB[window.CDE_WAY.next('word-memory', { visit: [], topic: '' }).id].hard).toBeGreaterThan(GAME_HUB[before].hard);
    }
    expect(src('land-beacon.js')).toContain("!/^(es|ar)$/.test(new URLSearchParams(location.search).get('lang') || localStorage.getItem('cde_lang') || '')");
  });
  it('kept on a Spanish interface: the Spanish privacy page names it (since January 2027)', () => {
    for (const [q, saved] of [['?lang=es', ''], ['', 'es']]) {
      localStorage.clear(); if (saved) localStorage.setItem('cde_lang', saved);
      openGame('sentence-builder', q); tap();
      for (let i = 0; i < 8; i++) level('sentence-builder', { stars: 3 });
      expect(note(), q + saved).not.toBeNull();
    }
    expect(F.keeps('es')).toBe(true); expect(F.keeps('ar')).toBe(false);
  });
  it('30 days, broken notes and blocked storage: the start again, no error', () => {
    const at = (v) => { localStorage.setItem('cde_fit', typeof v === 'string' ? v : JSON.stringify(v)); return F.now('en').l; };
    expect(at({ l: 4, s: {}, t: Date.now() - 29 * DAY })).toBe(4);
    expect(at({ l: 4, s: {}, t: Date.now() - 31 * DAY })).toBe(2);
    for (const v of ['{no', 'null', '[]', '7', { l: 'x', t: Date.now() }, { l: 4 }]) expect(at(v), JSON.stringify(v)).toBe(2);
    expect(at({ l: 99, s: { reading: 'x', letters: -9 }, t: Date.now() })).toBe(5); expect(F.load().s).toEqual({ letters: -2 });
    localStorage.clear();
    openGame('opposites'); tap();
    for (const k of ['getItem', 'setItem']) vi.spyOn(Storage.prototype, k).mockImplementation(() => { throw new Error('blocked'); });
    for (let i = 0; i < 3; i++) level('opposites', { stars: 3 });
    expect(window.CDE_WAY.next('opposites').id).toBeTruthy();
  });
  it('a note cleared on the hub does not come back from a page that is still open', () => {
    localStorage.setItem('cde_grade', 'g4');
    openGame('sound-pairs'); tap(); level('sound-pairs', { stars: 3 }); expect(note().l).toBe(4.25);
    localStorage.clear(); level('sound-pairs', { stars: 3 }); expect(note().l).toBe(2.5);   // from the start without a grade, not from 4.25
  });
  it('Delete All removes it; the privacy page names it in English, Hebrew and Spanish', () => {
    expect(deletedByDeleteAll('cde_fit')).toBe(true);
    expect(en).toMatch(/note of how the games went[^"]*suggest a game that fits[^"]*30 days/); expect(he).toMatch(/איך הלך במשחקים[^"]*להציע משחק שמתאים[^"]*30 יום/);
    expect(es).toMatch(/nota de cómo fueron los juegos[^"]*sugerir un juego adecuado[^"]*30 días/);
  });
  it('no word shown to a child calls anyone weak, low or behind', () => {
    openGame('word-zapper');
    const seen = JSON.stringify(window.CDE_WAY.GAMES) + src('games/next-game.js').match(/var STR=\{[\s\S]*?\n {2}\};/)[0] + homePage(hubContext(ROOT)).replace(/<(script|style)[\s\S]*?<\/\1>|<[^>]+>/g, ' ');
    expect(seen).not.toMatch(/\b(weak|poor|behind|below|beginner level|low level)\b|חלש|נמוכה/i);
  });
});

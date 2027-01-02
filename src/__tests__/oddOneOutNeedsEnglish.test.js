// Odd One Out needs English from level 2 (01-02). Every card was a photo with its word as a caption, so all 24 rounds could be solved
// from the photos. Level 1 keeps the photos (they teach the words). From level 2 the four cards show the English words with their
// speakers; the photos come with the answer, with the group names, as before. A speaker is never an answer.
// The simulation plays the real game on a fake clock with two pretend children:
//  - one who knows no English: sorts photos perfectly when they are on the screen, otherwise can only pick a card;
//  - one who knows the words: always the odd one.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { openGame, closeGame, tick, read } from './helpers/gamePage.js';

let q;
const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
vi.setConfig({ testTimeout: 300000 });   // whole games on a fake clock: seconds on a free machine, minutes on a busy one
beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] }); localStorage.clear(); sessionStorage.clear(); q = 777; vi.spyOn(Math, 'random').mockImplementation(rnd); });
afterEach(() => { closeGame(); vi.restoreAllMocks(); vi.useRealTimers(); });

const grid = () => document.querySelector('#app .grid');
// is the photo on this card there to be seen? (the rule in index.html: .grid.by-word .oo-card:not(.shown) .opt img{visibility:hidden})
const photoSeen = (card) => !(grid().classList.contains('by-word') && !card.classList.contains('shown'));
const cardOf = (w) => document.querySelector(`#app .oo-card[data-word="${w}"]`);
const S = () => window.OO.S;
async function until(f, ms = 10000) { for (let t = 0; t < ms && !f(); t += 100) await tick(100); expect(f()).toBe(true); }
async function toLevel(lv) {
  while (S().lvl < lv) {
    window.OO.dbg.solveForTest(); await tick(2000);
    const b = document.getElementById('nextLevelBtn'); if (b) { b.click(); await tick(50); }
  }
}

describe('from level 2 the words, not the photos', () => {
  it('level 1: photos as before; levels 2 and 3: every photo hidden until the answer, then all of them, with the group names', async () => {
    openGame('odd-one-out').start(); await tick(100);
    const r1 = window.OO.dbg.round;
    expect(r1.cards.every((w) => photoSeen(cardOf(w)))).toBe(true);
    for (const lv of [1, 2]) {
      await toLevel(lv); await tick(100);
      const r = window.OO.dbg.round;
      expect(grid().classList.contains('by-word'), `level ${lv + 1}`).toBe(true);
      expect(r.cards.filter((w) => photoSeen(cardOf(w)))).toEqual([]);
      for (const w of r.cards) {   // the word and its speaker are there to read and hear
        expect(cardOf(w).querySelector('.word').textContent).toBe(window.CDE_TOPICS.get(w).en);
        expect(cardOf(w).querySelector('.say')).toBeTruthy();
      }
      window.OO.dbg.missForTest();
      expect(r.cards.every((w) => photoSeen(cardOf(w)))).toBe(true);
      expect(document.querySelector('.feedback .reveal').textContent).toMatch(/^3 .+, 1 .+$/);
      document.getElementById('nextBtn').click(); await tick(2000);
    }
  });
  it('a speaker says its word as often as the child likes and is never an answer', async () => {
    const g = openGame('odd-one-out'); g.start(); await tick(100);
    await toLevel(1); await tick(100);
    const r = window.OO.dbg.round, n = g.said.length, round = S().round;
    for (let i = 0; i < 3; i++) for (const w of r.cards) { cardOf(w).querySelector('.say').click(); await tick(700); }
    expect(g.said.length).toBe(n + 12);
    expect(S().answered).toBe(false); expect(S().round).toBe(round);
    expect(r.cards.filter((w) => photoSeen(cardOf(w)))).toEqual([]);
    expect(document.querySelector('#app .opt.ok, #app .opt.no')).toBeNull();
  });
  it('level 2 starts with the tip about the speaker (the game\'s own words)', async () => {
    openGame('odd-one-out', '?lang=he').start(); await tick(100);
    expect(document.querySelector('#app .tip').textContent).toBe(window.CDE_STRINGS.he.tip);
    window.OO.dbg.solveForTest(); await tick(2000); expect(document.querySelector('#app .tip')).toBeNull();
    await toLevel(1); await tick(100);
    expect(document.querySelector('#app .tip')?.textContent).toBe(window.CDE_STRINGS.he.tip);
  });
  it('a word that is two things without its photo (fly, kiwi, fan) comes in level 1 only', () => {
    for (const topic of ['', 'animals', 'food', 'home', 'sports']) {
      openGame('odd-one-out', topic ? `?topic=${topic}` : '');
      const OO = window.OO, two = ['fly', 'kiwi', 'fan'], seen = [new Set(), new Set(), new Set()];
      for (let lv = 0; lv < 3; lv++) for (let k = 0; k < 150; k++) for (const r of OO.dbg.plan(lv)) {
        expect(r.cards.length).toBe(4);
        for (const w of r.cards) if (two.includes(w)) seen[lv].add(w);
      }
      expect([...seen[1], ...seen[2]], `topic ${topic || 'none'}`).toEqual([]);
      if (topic === 'animals') expect(seen[0].has('fly')).toBe(true);
      closeGame();
    }
  });
  it('the page hides the photo of an unanswered card from level 2, and shows the word in its place', () => {
    const css = read('odd-one-out/index.html');
    expect(css).toContain('.grid.by-word .oo-card:not(.shown) .opt img{visibility:hidden;}');
    expect(css).toMatch(/\.grid\.by-word \.oo-card:not\(\.shown\) \.opt \.word\{position:absolute;[^}]*top:52px/);   // below the 44 px speaker at top 8
  });
});

// a whole game: 3 levels of 8 rounds. Returns right answers per level and, per level, seconds and taps.
async function child({ knows, seed, think = 2000 }) {
  q = seed;
  openGame('odd-one-out').start(); await tick(100);
  const right = [0, 0, 0], secs = [0, 0, 0], taps = [0, 0, 0];
  for (let lv = 0; lv < 3; lv++) {
    const t0 = Date.now();
    for (let i = 0; i < 8; i++) {
      await until(() => S().lvl === lv && S().round === i && !S().answered && document.querySelectorAll('#app .opt').length === 4);
      await tick(think);
      const r = window.OO.dbg.round, cards = r.cards.map(cardOf);
      // no English: photos tell the groups when they are seen; a word in English tells nothing
      const pick = knows || cards.every(photoSeen) ? r.odd : r.cards[Math.floor(rnd() * 4)];
      cardOf(pick).querySelector('.opt').click(); taps[lv]++;
      if (pick === r.odd) right[lv]++;
      else { await tick(800); document.getElementById('nextBtn').click(); taps[lv]++; }
      if (i < 7) await until(() => S().round === i + 1);
    }
    await until(() => !!document.querySelector('#app .card'));
    secs[lv] = (Date.now() - t0) / 1000;
    if (lv < 2) { document.getElementById('nextLevelBtn').click(); taps[lv]++; await tick(50); }
  }
  closeGame();
  return { right, secs, taps };
}
const runs = async (o, n) => { const a = []; for (let k = 0; k < n; k++) a.push(await child({ ...o, seed: 3100 + 31 * k })); return a; };
const per = (a, lv, f) => a.reduce((s, x) => s + f(x)[lv], 0) / a.length;

describe('simulation: a child who knows no English, and one who knows the words', () => {
  it('no English: level 1 as before, levels 2 and 3 at chance; the words: every round right, levels as long as before', async () => {
    const none = await runs({ knows: false }, 12), all = await runs({ knows: true }, 4);
    const r = (a, lv) => per(a, lv, (x) => x.right);
    // before the change: 8, 8 and 8 of 8 for both children
    expect(r(none, 0)).toBe(8);
    for (const lv of [1, 2]) expect(r(none, lv), `no English, level ${lv + 1}: ${r(none, lv).toFixed(2)} of 8 (chance 2)`).toBeLessThan(3.2);
    for (const lv of [0, 1, 2]) {
      expect(r(all, lv)).toBe(8);
      expect(per(all, lv, (x) => x.taps)).toBe(lv < 2 ? 9 : 8);   // 8 answers (+ next level)
      expect(per(all, lv, (x) => x.secs)).toBeLessThan(8 * (2 + 1.5) + 1);   // think 2 s + the game's 1.5 s after a right answer
    }
  });
});

// Word Memory and Picture Bingo do not run out after their last level (12-25): most players reached it, and the game stopped there.
// The end card leads with Keep playing; board after board is dealt, and a word comes back only when the others had their turn.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { GAME_TOPICS } from '../data/gameTopics.js';
import { openGame, closeGame, tick } from './helpers/gamePage.js';

vi.setConfig({ testTimeout: 90000 });   // minutes of play on a fake clock: slow on a busy machine
beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] }); sessionStorage.clear(); localStorage.clear(); });
afterEach(() => { closeGame(); vi.useRealTimers(); });
const $ = (id) => document.getElementById(id);
// how many boards back the words of the last board were seen (0 = never)
const backs = (boards) => boards.at(-1).map((w) => { for (let i = boards.length - 2; i >= 0; i--) if (boards[i].includes(w)) return boards.length - 1 - i; return 0; });

async function memoryBoard() {
  for (let k = 0; k < 400 && window.WM.S.phase === 'play'; k++) { window.WM.dbg.solveForTest(); await tick(400); }
  await tick(4000);   // the last word is said, then the level card
}
async function bingoCard() {
  for (let k = 0; k < 600 && !document.querySelector('#app .card'); k++) { window.PB.dbg.solveForTest(); await tick(300); }
}

describe('Word Memory goes on', () => {
  it.each(GAME_TOPICS['word-memory'].map((t) => [t]))('%s: twelve more boards, words not back too soon, nothing lost', async (t) => {
    const g = openGame('word-memory', `?topic=${t}`); g.start(); const boards = [], deck = () => [...new Set(window.WM.S.deck.map((c) => c.w[0]))];
    for (let lv = 0; lv < 3; lv++) { boards.push(deck()); await memoryBoard(); if (lv < 2) $('wmNext').click(); }
    expect($('wmKeep').hasAttribute('data-kdm-primary')).toBe(true);
    expect(document.querySelectorAll('[data-kdm-primary]')).toHaveLength(1);
    const best = localStorage.getItem('cde_wm_best');
    $('wmKeep').click();
    const all = window.WM.TOPICS[t].length;
    for (let b = 0; b < 12; b++) {
      expect(window.WM.S.phase).toBe('play'); boards.push(deck());
      expect(boards.at(-1).length).toBeGreaterThanOrEqual(4); expect(boards.at(-1).length).toBeLessThanOrEqual(8);
      const soon = Math.max(1, Math.floor(all / 8) - 2);   // with n words on hand, a word rests about n / 8 boards (some may wait longer: pairs that clash)
      for (const x of backs(boards)) if (x) expect(x, boards.at(-1).join()).toBeGreaterThan(soon === 1 ? 0 : soon - 1);
      await memoryBoard(); if (b < 11) $('wmNext').click();
    }
    expect(localStorage.getItem('cde_wm_best')).toBe(best);
    $('wmStop').click();
    expect($('wmKeep').hasAttribute('data-kdm-primary')).toBe(true);   // and the end card still lets the child go on
    const lvl = window.WM.S.lvl; $('wmKeep').click(); expect(window.WM.S.lvl).toBe(lvl + 1);
  }, 60000);
  it('a hard board makes the next one smaller, never harder', async () => {
    openGame('word-memory', '?topic=animals').start(); window.WM.dbg.restartForTest(3); const n = window.WM.S.pairs;
    for (let k = 0; k < 400 && window.WM.S.phase === 'play'; k++) { window.WM.dbg.solveForTest(); window.WM.S.moves += window.WM.S.moves < 40 ? 10 : 0; await tick(400); }
    await tick(4000);
    $('wmNext').click(); expect(window.WM.S.pairs).toBeLessThan(n);
  });
});

describe('Picture Bingo goes on', () => {
  it.each([[''], ['animals'], ['school'], ['numbers']])('%s: eight more cards, pictures not back too soon', async (t) => {
    const g = openGame('picture-bingo', t ? `?topic=${t}` : ''); g.start(); const cards = [];
    for (let i = 0; i < 11; i++) {
      await tick(10); cards.push(window.PB.dbg.card); await bingoCard();
      if (i === 2) { expect($('pbKeep').hasAttribute('data-kdm-primary')).toBe(true); $('pbKeep').click(); } else $('nextLevel').click();
      expect(window.PB.dbg.lvl).toBe(i + 1);
    }
    expect(cards.map((c) => c.length)).toEqual([9, 9, 16, 9, 16, 9, 16, 9, 16, 9, 16]);
    const share = (a, b) => a.filter((w) => b.includes(w)).length / a.length;
    for (let i = 1; i < cards.length; i++) if (!t || t === 'animals') expect(share(cards[i], cards[i - 1]), `${i}`).toBeLessThan(t ? 0.05 : 0.35);
    $('pbStop')?.click();
  }, 60000);
});

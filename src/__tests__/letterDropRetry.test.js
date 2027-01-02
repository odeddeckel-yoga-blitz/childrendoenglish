// Letter Drop (review 01-02): when the hearts ran out the same word started again with every shown or caught letter gone, so a
// child who cannot spell it looped on one word (level 3: 13 restarts per word in the checker's simulation); level 1 showed
// every letter and level 2 hid three at once; level 3 asked for knife and write, whose k and w cannot be heard.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { openGame, closeGame, tick } from './helpers/gamePage.js';

vi.setConfig({ testTimeout: 60000 });
beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] }); sessionStorage.clear(); localStorage.clear(); });
afterEach(() => { closeGame(); vi.useRealTimers(); });

const L = () => window.LD;
const faint = () => [...document.querySelectorAll('.slot')].map((s) => (s.classList.contains('faint') ? s.textContent : '_')).join('');
async function until(f, what, ms = 30000) { let ok = false; for (let t = 0; t < ms && !(ok = !!f()); t += 100) await tick(100); expect(ok, what).toBe(true); }
async function catchOne() { await until(() => L().dbg.solveForTest(), 'a needed letter came in reach'); }
async function missOne() { await until(() => L().dbg.wrongForTest(), 'a wrong letter came in reach'); }
async function runOut() { const h = L().S.hearts; for (let i = 0; i < h; i++) await missOne(); expect(L().S.over).toBe(true); await tick(1500); }

describe('Letter Drop: out of hearts is not a loop', () => {
  it('level 3: the letters caught or shown before stay, faint; the second run-out shows the whole word', async () => {
    const g = openGame('letter-drop'); g.start(); L().dbg.startLevel(2); await tick(600);
    const w = L().dbg.word;
    expect(faint()).toBe('_'.repeat(w.length));
    await catchOne();                 // letter 1 caught
    await runOut();                   // letter 2 shown by the first wrong letter
    expect(L().dbg.word).toBe(w);     // the same word again
    expect(faint()).toBe(w.slice(0, 2) + '_'.repeat(w.length - 2));
    expect(L().S.pos).toBe(0);        // still caught in order, from the first letter: no free pass
    await runOut();
    expect(faint()).toBe(w);
    expect(L().S.score).toBe(0);      // a retried word never scores
  });
  it('the next word starts with nothing kept', async () => {
    const g = openGame('letter-drop'); g.start(); L().dbg.startLevel(2); await tick(600);
    await catchOne(); await runOut();
    const w = L().dbg.word;
    for (let i = 0; i < w.length; i++) await catchOne();
    await until(() => L().dbg.word !== w && !!document.querySelector('.slot'), 'the next word');
    expect(faint()).toBe('_'.repeat(L().dbg.word.length));
  });
});

describe('Letter Drop: level 1 ends with a letter to hear', () => {
  it('the last two words of level 1 leave a heard last consonant empty; the first three show every letter', async () => {
    const g = openGame('letter-drop'); g.start(); await tick(600);
    const seen = [];
    for (let r = 0; r < 5; r++) {
      await until(() => L().S.round === r && !!L().dbg.word && !L().S.answered, `round ${r + 1}`);
      const w = L().dbg.word; seen.push([r, w, faint()]);
      for (let i = 0; i < w.length; i++) await catchOne();
      await tick(50);
    }
    for (const [r, w, f] of seen) {
      const heard = /[bcdfgjklmnpqrstvxz]$/.test(w) && w.at(-1) !== w.at(-2);
      expect(f, `${r + 1}: ${w}`).toBe(r >= 3 && heard ? w.slice(0, -1) + '_' : w);
    }
  });
});

describe('Letter Drop: no silent letters to spell from the sound', () => {
  const SILENT = ['knife', 'write', 'comb', 'calm', 'eight', 'eighty', 'ghost', 'knight', 'castle'];
  it('the ladder has none of them', () => {
    openGame('letter-drop');
    for (const ws of L().D.LEVELS.slice(1)) expect(ws.filter((w) => SILENT.includes(w))).toEqual([]);
  });
  it.each([['everyday'], ['toys'], ['numbers'], ['feelings']])('%s: they only come on level 1, where every letter shows', (t) => {
    openGame('letter-drop', `?topic=${t}`);
    for (let k = 0; k < 100; k++) for (const li of [1, 2]) expect(L().dbg.plan(li).filter((w) => SILENT.includes(w))).toEqual([]);
    for (let k = 0; k < 20; k++) expect(L().dbg.plan(0).length).toBe(5);
  });
});

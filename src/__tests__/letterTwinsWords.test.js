// Letter Twins (review 01-02): "hand" was a listening word in the letter-sounds track (no body-part words reach a child), and the
// p/q level had 8 words for 8 rounds: every run the same words, and only the q words had a u after the gap (_ueen, _uilt, _uail),
// so "u next means q" won without listening. Played through the real buttons; the word of a round is the clip it plays.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { BODY, REMOVED } from '../../e2e/lib/game-checks.mjs';
import { openGame, closeGame, tick } from './helpers/gamePage.js';

vi.setConfig({ testTimeout: 90000 });
beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] }); sessionStorage.clear(); localStorage.clear(); });
afterEach(() => { closeGame(); vi.useRealTimers(); });

const word = (src) => src.replace(/\.mp3.*$/, '');
// one level through the real buttons, every round right; returns its words in the order played
async function playLevel(g) {
  const out = [];
  for (let r = 0; r < 8; r++) {
    await tick(300);
    const w = word(g.said.at(-1)); out.push(w);
    document.querySelector(`#app .opt[data-letter="${w[0]}"]`).click();
    await tick(1300);
  }
  return out;
}

describe('Letter Twins: no body-part word in any track', () => {
  it('every word of every level', () => {
    openGame('letter-twins');
    const bad = Object.entries(window.LT_TRACKS).flatMap(([t, lv]) => lv.flatMap((l) => l.words.filter((w) => BODY.includes(w) || REMOVED.includes(w)).map((w) => `${t}/${l.id}: ${w}`)));
    expect(bad).toEqual([]);
  });
});

describe('Letter Twins p / q: not the same 8 words every run, and the letter after the gap does not tell', () => {
  it('ten runs of the level', async () => {
    const runs = [];
    for (let k = 0; k < 10; k++) {
      const g = openGame('letter-twins'); g.start();
      await playLevel(g); document.querySelector('#app .card .primary').click();
      await playLevel(g); document.querySelector('#app .card .primary').click();
      runs.push(await playLevel(g));
      closeGame();
    }
    for (const r of runs) { expect(r.every((w) => /^[pq]/.test(w))).toBe(true); expect(new Set(r).size).toBe(8); }
    expect(new Set(runs.map((r) => [...r].sort().join(' '))).size).toBeGreaterThan(1);       // the words change from run to run
    expect(new Set(runs.map((r) => r.join(' '))).size).toBe(runs.length);                   // never the same 8 in the same order
    const uAfter = runs.flat().filter((w) => w[1] === 'u');
    expect(uAfter.some((w) => w[0] === 'p')).toBe(true);                                     // a u after the gap is not always q
    // second review 01-02: with 5 of 11 p words a run, "u means q" was still right 77% of the time; both p words with a u come every run
    for (const r of runs) expect(r.filter((w) => w[0] === 'p' && w[1] === 'u').sort(), r.join(' ')).toEqual(['pumpkin', 'puzzle']);
    expect(uAfter.filter((w) => w[0] === 'q').length / uAfter.length).toBeLessThanOrEqual(0.6);
  });
});

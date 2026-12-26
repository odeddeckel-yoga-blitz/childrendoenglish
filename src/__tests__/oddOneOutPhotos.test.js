// Odd One Out shows one kind of picture per question (owner 12-24): photos, and drawings only for colours and numbers.
// Before, rounds with two photos and two drawings were dealt on purpose.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { GAME_TOPICS } from '../data/gameTopics.js';
import { DRAWN } from '../data/imageStyle.js';
import { openGame, closeGame } from './helpers/gamePage.js';

beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { closeGame(); vi.useRealTimers(); });

describe('odd one out pictures', () => {
  it('deals one picture style per round, drawings only for colours and numbers', () => {
    openGame('odd-one-out');
    const OO = window.OO, bad = [];
    let n = 0;
    for (let lv = 0; lv < 3; lv++) for (let k = 0; k < 120; k++) for (const r of OO.dbg.plan(lv)) {
      n++;
      const drawn = r.cards.filter((w) => DRAWN.has(w)).length;
      if (drawn !== (r.pair === 'colors-numbers' ? 4 : 0)) bad.push(`${r.pair}: ${r.cards.join(' ')}`);
    }
    expect(n).toBe(2880);
    expect(bad.slice(0, 5)).toEqual([]);
  });
  it.each(GAME_TOPICS['odd-one-out'].map((t) => [t]))('topic %s: photos only', (t) => {
    openGame('odd-one-out', `?topic=${t}`);
    for (let lv = 0; lv < 3; lv++) for (let k = 0; k < 40; k++) for (const r of window.OO.dbg.plan(lv)) for (const w of r.cards) expect(DRAWN.has(w), w).toBe(false);
  });
});

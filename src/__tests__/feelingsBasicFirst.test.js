// Feelings (review 01-02): level 1 took any 8 of the 13 feelings, so a beginner's first round could ask for "worried" between
// bored and shy before happy or sad ever came. Level 1 now plays the eight basic feelings (happy ... excited), as answers and as
// the other faces; levels 2 and 3 keep all thirteen.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { openGame, closeGame } from './helpers/gamePage.js';

beforeEach(() => { vi.useFakeTimers(); sessionStorage.clear(); localStorage.clear(); });
afterEach(() => { closeGame(); vi.useRealTimers(); });

const BASIC = ['happy', 'sad', 'angry', 'scared', 'surprised', 'tired', 'bored', 'excited'];

describe('Feelings level 1: the eight basic feelings', () => {
  it('every answer and every other face of level 1 is a basic feeling; all eight come each time', () => {
    openGame('feelings');
    for (let k = 0; k < 500; k++) {
      const p = window.FE.dbg.plan(0);
      expect(p.map((r) => r.answer).sort()).toEqual([...BASIC].sort());
      for (const r of p) expect(r.opts.filter((o) => !BASIC.includes(o))).toEqual([]);
    }
  });
  it('levels 2 and 3 still ask every feeling', () => {
    openGame('feelings');
    const asked = new Set();
    for (let k = 0; k < 300; k++) for (const lv of [1, 2]) for (const r of window.FE.dbg.plan(lv)) asked.add(r.answer);
    expect(asked.size).toBe(13);
  });
});

// Shopping List (review 01-02): level 1 (two words) could read out "avocado, noodles" to a beginner: 35% of level-1 lists held a
// level-3 word, and the levels differed only in length. And the potato photo (dark purple potatoes on black) could stand beside
// the other purple things, grapes, figs or the jam jar. Now level 1's shelf and list are level-1 words, level 2's of levels 1-2.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { openGame, closeGame } from './helpers/gamePage.js';

beforeEach(() => { vi.useFakeTimers(); sessionStorage.clear(); localStorage.clear(); });
afterEach(() => { closeGame(); vi.useRealTimers(); });

describe('Shopping List: easy words on the easy levels', () => {
  it.each([[0, 1], [1, 2]])('level %i: shelf and list of word levels up to %i', (li, top) => {
    openGame('shopping-list');
    const lv = (w) => window.CDE_TOPICS.get(w).lv, bad = new Set();
    for (let k = 0; k < 400; k++) for (const r of window.SL.dbg.plan(li)) {
      for (const w of r.shelf) if (lv(w) > top) bad.add(w);
      expect(r.shelf).toHaveLength(window.SL.LEVELS[li].shelf);
      expect(r.list).toHaveLength(window.SL.LEVELS[li].n);
    }
    expect([...bad]).toEqual([]);
  });
  it('level 3 still brings the hard words', () => {
    openGame('shopping-list');
    const seen = new Set();
    for (let k = 0; k < 200; k++) for (const r of window.SL.dbg.plan(2)) r.shelf.forEach((w) => seen.add(window.CDE_TOPICS.get(w).lv));
    expect(seen.has(3)).toBe(true);
  });
});

describe('Shopping List: the purple potatoes never stand beside other purple food', () => {
  it('every level', () => {
    openGame('shopping-list');
    const bad = new Set();
    for (let k = 0; k < 3000; k++) for (const li of [0, 1, 2]) for (const r of window.SL.dbg.plan(li)) if (r.shelf.includes('potato')) for (const w of ['grapes', 'fig', 'jam']) if (r.shelf.includes(w)) bad.add(w);
    expect([...bad]).toEqual([]);
  });
});

// Beginning Sounds (review 01-02): the widened word pool brought back photos a child names with another word that starts with
// another letter: asked for B, a golf club with a ball (ball) or a ladybug (bug); asked for T, a forest (trees). Looked at one by one;
// they go to OTHER_NAME (public/games/topic-words.js), like the pictures the data file had left out on purpose.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { openGame, closeGame } from './helpers/gamePage.js';

beforeEach(() => { vi.useFakeTimers(); sessionStorage.clear(); localStorage.clear(); });
afterEach(() => { closeGame(); vi.useRealTimers(); });

const UNCLEAR = 'golf wall farm ladybug fly forest jungle park meadow garden desert beach wave rock trophy meat flashlight volleyball tennis soccer mechanic smile path'.split(' ');

describe('Beginning Sounds: no picture that is plainly called something else', () => {
  it.each([[''], ['?topic=nature'], ['?topic=sports'], ['?topic=everyday'], ['?topic=animals'], ['?topic=food']])('%s', (q) => {
    openGame('beginning-sounds', q);
    const met = new Set();
    for (let k = 0; k < 300; k++) for (const lv of [0, 1, 2]) {
      const p = window.BS.dbg.plan(lv);
      expect(p).toHaveLength(8);
      for (const r of p) for (const w of r.opts) if (UNCLEAR.includes(w)) met.add(w);
    }
    expect([...met]).toEqual([]);
  });
});

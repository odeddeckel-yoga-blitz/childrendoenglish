import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// Spelling Forge with a practice set (?words=) that has no word of the level's length crashed at the start of the level.
const src = readFileSync('public/games/spelling-forge/game.js', 'utf8');
const poolFor = (words, level) => new Function('WORDS', 'level', `${/function poolFor\(level\)\{[\s\S]*?\n\}/.exec(src)[0]} return poolFor(level);`)(words, level);
const w = (...a) => a.map((en) => ({ id: en, en }));

it('every level has words, whatever lengths the set has; the closest lengths are used', () => {
  const long = w('airplane', 'calendar', 'monkey', 'pencil', 'horse'), short = w('cat', 'dog', 'sun', 'bed');
  for (let level = 1; level <= 8; level++) for (const set of [long, short]) expect(poolFor(set, level).length, `level ${level}`).toBeGreaterThan(0);
  expect(poolFor(long, 1)[0].en).toBe('horse');
});

it('a set with the right length is used as before', () => {
  expect(poolFor(w('cat', 'moon', 'horse', 'pencil', 'airplane'), 1).map((x) => x.en)).toEqual(['cat']);
  expect(poolFor(w('cat', 'moon', 'horse', 'pencil', 'airplane'), 7).map((x) => x.en)).toEqual(['pencil', 'airplane']);
});

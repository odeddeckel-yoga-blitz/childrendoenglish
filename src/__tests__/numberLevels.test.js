// Number words sit in the age group of their size (scripts/number-levels.mjs).
import { describe, it, expect } from 'vitest';
import { WORDS } from '../data/words';
import { LESSONS } from '../data/lessons';
import { NUMBER_VALUE, numberMoves } from '../../scripts/number-levels.mjs';

describe('number words by age group', () => {
  it('0-10 beginner, 11-20 intermediate, 30 and up advanced: nothing left to move', () => {
    expect(numberMoves(WORDS)).toEqual([]);
  });
  it('the numbers lessons never teach a bigger group before a smaller one', () => {
    const top = { beginner: 10, intermediate: 20, advanced: Infinity };
    for (const l of LESSONS.filter((x) => x.category === 'numbers')) for (const id of l.wordIds) expect(NUMBER_VALUE[id], `${id} in ${l.id}`).toBeLessThanOrEqual(top[l.level]);
  });
});

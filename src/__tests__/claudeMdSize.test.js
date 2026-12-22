import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// CLAUDE.md is read into every session, so it holds the live rules only; history goes to LEARN.md (owner 12-22, A2409: another
// app's file had grown to 50,000 words). Over the limit: move something out, don't raise the number.
export const MAX_WORDS = 1500;
const words = (t) => t.split(/\s+/).filter(Boolean).length;

describe('CLAUDE.md size', () => {
  it(`stays under ${MAX_WORDS} words`, () => {
    expect(words(readFileSync('CLAUDE.md', 'utf8'))).toBeLessThanOrEqual(MAX_WORDS);
  });
});

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { SPOTLIGHT_GAMES, HUB_ONLY_GAMES } from '../data/arcadeGames';

// Wave 2 went live 11-08 as hub-only games: not a spotlight candidate. (The separate next-game circles that kept the waves
// apart for the reads of 11-28 and 12-23 ended 12-25: any game may lead to any other, src/__tests__/nextGame.test.js.)
const WAVE2 = ['opposites', 'true-or-false', 'feelings', 'sentence-builder', 'beginning-sounds', 'simon-says'];

describe('games wave 2: hub-only', () => {
  it('wave 2 games are hub-only, never spotlight candidates', () => {
    for (const id of WAVE2) expect(HUB_ONLY_GAMES.some((g) => g.id === id)).toBe(true);   // + wave 3 (wave3Hold.test.js)
    for (const id of WAVE2) expect(SPOTLIGHT_GAMES.some((g) => g.id === id)).toBe(false);
  });
  it('the committed spotlight pick is not a wave 2 game', () => {
    const spot = JSON.parse(readFileSync(resolve(import.meta.dirname, '../data/spotlight.json'), 'utf-8'));
    expect(WAVE2).not.toContain(spot.game?.id);
  });
});

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { SPOTLIGHT_GAMES, HUB_ONLY_GAMES } from '../data/arcadeGames';

// Wave 3 (Letter Drop, Shopping List, Blend It; owner OK 11-12) ships hub-only like wave 2: never a spotlight candidate.
// (Its own next-game circle ended 12-25, after the date of its read, 12-23: src/__tests__/nextGame.test.js.)
// Blend It is held (owner 11-12: whole-word sound only, decided 11-07); it stays on branch games-wave3.
const WAVE3 = ['letter-drop', 'shopping-list'];
const WAVE2 = ['opposites', 'true-or-false', 'feelings', 'sentence-builder', 'beginning-sounds', 'simon-says'];

describe('games wave 3 hold', () => {
  it('wave 3 games are hub-only, never spotlight candidates; the hub-only list is wave 2 + wave 3', () => {
    expect(HUB_ONLY_GAMES.map((g) => g.id).sort()).toEqual([...WAVE2, ...WAVE3].sort());
    for (const id of WAVE3) expect(SPOTLIGHT_GAMES.some((g) => g.id === id)).toBe(false);
  });
  it('the committed spotlight pick is not a wave 3 game', () => {
    const spot = JSON.parse(readFileSync(resolve(import.meta.dirname, '../data/spotlight.json'), 'utf-8'));
    expect(WAVE3).not.toContain(spot.game?.id);
  });
  it('each wave-3 game page exists with its scripts and the shared end card', () => {
    for (const id of WAVE3) {
      const html = readFileSync(resolve(import.meta.dirname, `../../public/games/${id}/index.html`), 'utf-8');
      for (const s of ['../cde-l10n.js', '../word-audio.js', '../next-game.js', '../end-card.js', './l10n.js', './game.js']) expect(html).toContain(`src="${s}"`);
      expect(html).not.toMatch(/<script>(?!\s*$)|\son[a-z]+=/i);   // CSP: no inline scripts or handlers
    }
  });
});

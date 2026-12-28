// Start screens (12-25): Play is the first thing under the name of the game and the largest button, topics under it, every text
// below. Before, one to nine lines of text stood above the button.
import { describe, it, expect } from 'vitest';
import { GAME_TOPICS } from '../data/gameTopics.js';
import { withRow } from '../../scripts/gen-word-bank.mjs';
import { gameIds, read } from './helpers/gamePage.js';

describe('start screens', () => {
  it.each(gameIds)('%s', (id) => {
    const html = read(`${id}/index.html`), doc = new DOMParser().parseFromString(html, 'text/html'), menu = doc.getElementById('menu'), btn = doc.getElementById('startBtn');
    const kids = [...menu.children].filter((k) => k.tagName !== 'SCRIPT');   // go-on.js stands right after Play
    expect(kids[0].className).toBe('stk'); expect(kids[1].tagName).toBe('H1'); expect(kids[2]).toBe(btn);
    expect(btn.hasAttribute('data-l10n')).toBe(true);
    if (GAME_TOPICS[id] && !['feelings', 'shopping-list', 'robot-chef'].includes(id)) {
      expect(kids.find((k) => k.classList.contains('cde-topics'))).toBe(kids[3]);
      expect(withRow(html, id, GAME_TOPICS[id]) === html, 'stale: node scripts/gen-word-bank.mjs').toBe(true);
    }
  });
  it('Play is the largest button of the look', () => {
    const css = read('sticker.css'), sizes = [...css.matchAll(/[;{]min-height:(\d+)px/g)].map((m) => Number(m[1]));
    expect(css).toMatch(/#startBtn\{[^}]*min-height:72px[^}]*font-size:26px/);
    expect(sizes.filter((n) => n > 72)).toEqual([96]);   // only the bins of Category Conveyor, which are answers
  });
});

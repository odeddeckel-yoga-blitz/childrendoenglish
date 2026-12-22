// Grade pages 3-6: the big game card plus three more games (A2577).
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

describe.runIf(existsSync('dist/he/grade-3/index.html'))('games on the grade pages', () => {
  for (let n = 1; n <= 6; n++) it(`grade ${n}`, () => {
    const d = new JSDOM(readFileSync(`dist/he/grade-${n}/index.html`, 'utf8')).window.document;
    const big = d.querySelectorAll('[data-game-first]'), row = [...d.querySelectorAll('[data-shelf]')];
    expect(big).toHaveLength(1);
    expect(row).toHaveLength(n > 2 ? 3 : 0);
    const ids = [big[0].dataset.gameFirst, ...row.map((a) => a.dataset.shelf)];
    expect(new Set(ids).size).toBe(ids.length); // four different games
    for (const id of ids) { expect(existsSync(`public/games/${id}/index.html`), id).toBe(true); expect(existsSync(`public/games/${id}/shot.webp`), id).toBe(true); }
    for (const a of row) expect(a.getAttribute('href')).toMatch(/\?lang=he&/);
    expect(d.title).toContain('משחקים'); // the title says games only where there are games
  });
});

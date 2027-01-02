// Hebrew grade pages 3-6: four games that fit the grade (scripts/game-first.mjs gradeShelf). The big card's game is one of
// the four where it fits; no game twice; every game is live; every Hebrew line is one the Hebrew home page already shows.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { GRADE_SHELF, GRADE_SHELF_N, bigFits, gradeShelf } from '../../scripts/game-first.mjs';
import { GAME_HUB } from '../data/gameHub.js';
import { T } from '../../scripts/hub/text.mjs';

const ROOT = join(import.meta.dirname, '..', '..');
// The span each game's levels really cover: [lowest grade of the first level, highest grade the hardest level still serves].
const SPAN = {
  'read-it': [1, 3], 'sound-pairs': [3, 6], 'word-memory': [1, 4], 'three-blue-cats': [2, 5], 'robot-chef': [2, 6],
  'treasure-map': [2, 6], 'spelling-forge': [2, 6], 'word-zapper': [1, 4], 'category-conveyor': [1, 3],
};
const fits = (id, n) => SPAN[id][0] <= n && n <= SPAN[id][1];
const row = (n, big) => [...new JSDOM(gradeShelf(n, big)).window.document.querySelectorAll('a[data-shelf]')];

describe('games on the Hebrew grade pages', () => {
  for (const n of [3, 4, 5, 6]) for (const big of ['word-zapper', 'spelling-forge', '']) {
    it(`grade ${n}, big card ${big || 'none'}: four different games that fit`, () => {
      const links = row(n, big), ids = links.map((a) => a.dataset.shelf);
      const four = [...(big && bigFits(n, big) ? [big] : []), ...ids];
      expect(four).toHaveLength(GRADE_SHELF_N);
      expect(new Set(four).size).toBe(GRADE_SHELF_N);
      expect(ids).not.toContain(big);
      for (const id of four) {
        expect(fits(id, n), `${id} in grade ${n}`).toBe(true);
        expect(GAME_HUB[id].grades[0] <= n && n <= GAME_HUB[id].grades[1], `${id}: the hub's own label`).toBe(true);
        for (const f of ['index.html', 'shot.webp']) expect(existsSync(join(ROOT, 'public/games', id, f)), `${id}/${f}`).toBe(true);
      }
      for (const a of links) {
        expect(a.getAttribute('href')).toBe(`/games/${a.dataset.shelf}/?lang=he&utm_source=seo&utm_medium=game_shelf&utm_content=grade_${n}`);
        expect(a.querySelector('small').textContent).toBe(GAME_HUB[a.dataset.shelf].he);
        expect(a.querySelector('bdi').getAttribute('dir')).toBe('ltr');
      }
    });
  }
  it('the big card counts only where its game fits: Word Zapper up to grade 4', () => {
    for (const n of [3, 4, 5, 6]) expect(bigFits(n, 'word-zapper')).toBe(fits('word-zapper', n));
    for (const n of [3, 4, 5, 6]) expect(bigFits(n, 'spelling-forge')).toBe(true);
    expect(row(5, 'word-zapper')).toHaveLength(4);
    expect(row(3, 'word-zapper')).toHaveLength(3);
  });
  it('grades 1 and 2 have no row; the heading is a text the site already has; no emoji, no maqaf', () => {
    expect(gradeShelf(1, 'word-zapper') + gradeShelf(2, 'word-zapper')).toBe('');
    expect(Object.keys(GRADE_SHELF)).toEqual(['3', '4', '5', '6']);
    const html = gradeShelf(5, 'word-zapper');
    expect(html).toContain(`<strong class="gfs-h">${T.he.mixH}</strong>`);
    expect(html).not.toMatch(/\p{Extended_Pictographic}|־/u);
  });
  it('the grade page builder puts the row under the big card', () => {
    const src = readFileSync(join(ROOT, 'scripts/build-grade-pages.mjs'), 'utf8');
    expect(src).toMatch(/gameFirst: withShelf\(g\.n, gameFirstFor\(/);
  });
});

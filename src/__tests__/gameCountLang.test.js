// A game counts in the language it is shown in: ?lang= wins over the saved language (public/games/cde-l10n.js, window.CDE_LANG).
// Category Conveyor, Word Zapper and Spelling Forge read only the saved language, so a game opened with ?lang=es counted as 'en'
// (A2659 fixed the same fault in the page counter).
import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';

const L10N = fs.readFileSync('public/games/cde-l10n.js', 'utf8');
const games = fs.readdirSync('public/games', { withFileTypes: true })
  .filter((d) => d.isDirectory() && fs.existsSync(`public/games/${d.name}/game.js`)).map((d) => d.name);
const source = (id) => fs.readFileSync(`public/games/${id}/game.js`, 'utf8');

function countedAs(id, url, saved) {
  localStorage.clear(); if (saved) localStorage.setItem('cde_lang', saved);
  history.replaceState(null, '', url);
  const sent = []; navigator.sendBeacon = vi.fn((u, b) => { sent.push(JSON.parse(b)); return true; });
  const fn = source(id).match(/function learnBeacon\([^)]*\)\{\n[\s\S]*?\n\}/)[0];
  new Function(L10N)(); new Function(`${fn}\nlearnBeacon('g_open');`)();
  return sent[0].l;
}

describe('a game counts in the language it shows', () => {
  for (const id of ['category-conveyor', 'word-zapper', 'spelling-forge']) {
    it.each([['?lang=es', null, 'es'], ['?lang=he', 'es', 'he'], ['?lang=en', 'he', 'en'], ['', 'he', 'he'], ['', null, 'en']])(
      `${id} %s (saved: %s) counts as %s`, (q, saved, want) => { expect(countedAs(id, `/games/${id}/${q}`, saved)).toBe(want); });
  }
  it('no game reads the saved language by itself', () => {
    expect(games.length).toBeGreaterThan(15);
    expect(games.filter((id) => /cde_lang/.test(source(id)))).toEqual([]);
  });
});

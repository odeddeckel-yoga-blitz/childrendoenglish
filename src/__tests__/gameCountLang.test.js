// A game's own counts (opens, starts, levels) are in the language it is shown in: the ?lang= mark of the address wins over the
// saved language (public/games/cde-l10n.js, window.CDE_LANG). Category Conveyor, Word Zapper and Spelling Forge read only the
// saved language, so a game opened from a Hebrew page counted as English. Every other game already used the shown language.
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
    it.each([['?lang=es', null, 'es'], ['?lang=he', 'es', 'he'], ['?lang=en', 'he', 'en'], ['?lang=he', null, 'he'], ['', 'he', 'he'], ['', null, 'en'],
      ['', 'ar', 'ar'], ['?lang=he', 'ar', 'he']])(
      `${id} %s (saved: %s) counts as %s`, (q, saved, want) => { expect(countedAs(id, `/games/${id}/${q}`, saved)).toBe(want); });
  }
  it('no game decides its counting language from the saved choice alone', () => {
    expect(games.length).toBeGreaterThan(15);
    expect(games.filter((id) => /\['he','es','ar'\]\.indexOf\(sl\)/.test(source(id)))).toEqual([]);
    for (const id of games.filter((g) => /cde_lang/.test(source(g)))) expect(source(id), id).toMatch(/var l = window\.CDE_LANG \|\| 'en';/);
  });
});

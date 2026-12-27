// "Juegos" in the menu of the Spanish pages opened the English list of games. It leads to the games part of /es/primaria/, which
// names every game in Spanish.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const read = (f) => readFileSync(f, 'utf8');
describe('the Spanish menu', () => {
  it('"Juegos" leads to the Spanish list of games', () => {
    const menu = read('scripts/generate-seo-pages.js').match(/^ {2}es: \{ dir: 'ltr', links: (.+)\] \},$/m)[1];
    expect(menu).toContain("['/es/primaria/#games-h', 'Juegos']"); expect(menu).not.toContain("'/games/'");
    expect(read('scripts/build-es-hub.mjs')).toMatch(/<h2 id="games-h"[^>]*>Juegos en inglés/);
  });
  it.runIf(existsSync('dist/es/primaria/index.html'))('on the built pages', () => {
    const doc = (p) => new JSDOM(read(`dist${p}index.html`)).window.document;
    const a = [...doc('/es/').querySelectorAll('header a, nav a')].find((x) => x.textContent.trim() === 'Juegos');
    const [path, id] = a.getAttribute('href').split('#');
    expect(doc(path).getElementById(id).closest('section').querySelectorAll('a[href^="/games/"][href$="?lang=es"]').length).toBeGreaterThan(15);
  });
});

// A565: the top-left "Children Do English" pill on every game page must be a 44 px tap target (kids' fingers).
// 18 of 24 game pages shipped it ~35-40 px tall; this pins the min-height on all of them.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const GAMES = join(process.cwd(), 'public', 'games');
const pages = readdirSync(GAMES).map((d) => join(GAMES, d, 'index.html')).filter(existsSync);

describe('game page home pill tap target', () => {
  it('finds the game pages', () => { expect(pages.length).toBeGreaterThan(18); });
  for (const f of pages) {
    // the grammar games share ../grammar.css, so their rule is there
    const page = readFileSync(f, 'utf8'), html = page.includes('../grammar.css') ? page + readFileSync(join(GAMES, 'grammar.css'), 'utf8') : page;
    if (!/id="homePill"/.test(html)) continue;
    it(`${f.split('/games/')[1]} keeps #homePill at min-height 44px`, () => {
      const look = /sticker\.css/.test(html) ? readFileSync(join(GAMES, 'sticker.css'), 'utf8') : '';
      const rules = [...(html + look).matchAll(/#homePill\{[^}]*\}/g)].map((m) => m[0]).join('');
      expect(rules).toMatch(/min-height:\s*4[4-9]px/);
    });
  }
});

// Desktop/Chromebook fit (kit check desktop-chromebook-fit, 12-15): six games drew a 560 px column on a 1366 px
// classroom screen. Each now widens its column on a large screen; phone widths keep the 560 px column.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import process from 'node:process';
import { join } from 'node:path';

const GAMES = ['odd-one-out', 'word-memory', 'feelings', 'read-it', 'letter-twins', 'sound-pairs'];

describe('game pages on a classroom screen', () => {
  for (const g of GAMES) {
    it(`${g}: phone column kept, wider column from 900 px wide and 600 px tall`, () => {
      const html = readFileSync(join(process.cwd(), `public/games/${g}/index.html`), 'utf8');
      expect(html).toContain('main{max-width:560px;margin:0 auto;');
      const m = html.match(/@media \(min-width:900px\) and \(min-height:600px\)\{main\{max-width:min\((\d+)px,94vw\)/);
      expect(m, 'desktop rule missing').toBeTruthy();
      expect(Number(m[1])).toBeGreaterThan(560);
      // the wide rule must come after the base rule or it never wins
      expect(html.indexOf('@media (min-width:900px) and (min-height:600px)')).toBeGreaterThan(html.indexOf('main{max-width:560px'));
    });
  }
});

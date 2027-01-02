// Opposites (/games/opposites/), level 3 "What is the opposite of loud?": a wrong option must never be a real opposite of the
// asked word too ("soft" for loud). Every level-3 round the game can deal is collected from its real plan() code and compared
// with the words a child could rightly call the opposite, written out by hand. Looks and the rest of the oracle:
// e2e/opposites.spec.js.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const G = join(process.cwd(), 'public', 'games', 'opposites');
const html = readFileSync(join(G, 'index.html'), 'utf8');
document.body.innerHTML = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>')).replace(/<script[\s\S]*?<\/script>/g, '');
for (const f of ['l10n.js', 'game.js']) (0, eval)(readFileSync(join(G, f), 'utf8'));
const OPP = window.OPP;

// Written by hand, not taken from game.js: every word of the game and what a child can call its opposite.
const OPPOSITE = {
  hot: ['cold'], cold: ['hot'], full: ['empty'], empty: ['full'], loud: ['quiet', 'soft'], quiet: ['loud'], heavy: ['light'], light: ['heavy'],
  hard: ['soft'], soft: ['hard', 'loud'], wet: ['dry'], dry: ['wet'], big: ['small', 'short'], small: ['big', 'tall'], tall: ['short', 'small'], short: ['tall', 'big'],
  happy: ['sad'], sad: ['happy'],
};

describe('Opposites level 3', () => {
  it('the hand list knows every word of the game', () => {
    expect(OPP.PAIRS.flat().sort()).toEqual(Object.keys(OPPOSITE).sort());
    for (const [a, b] of OPP.PAIRS) { expect(OPPOSITE[a]).toContain(b); expect(OPPOSITE[b]).toContain(a); }
  });

  it('no wrong option is a real opposite of the asked word, and every other word still comes up as a wrong option', () => {
    const seen = {}, bad = new Set();
    for (let k = 0; k < 6000; k++) {
      for (const r of OPP.dbg.plan(2)) {
        expect(r.answer).toBe(OPP.dbg.partner(r.word));
        for (const o of r.opts.filter((x) => x !== r.answer)) {
          (seen[r.word] ||= new Set()).add(o);
          if (OPPOSITE[r.word].includes(o) || o === r.word) bad.add(`${r.word}: ${o}`);
        }
      }
    }
    expect([...bad].sort()).toEqual([]);
    // enumeration: the wrong options of each asked word are exactly the words that are not its opposite (so the rule does not
    // starve the rounds, and the check above saw every word the game can deal)
    for (const w of Object.keys(OPPOSITE)) {
      const may = Object.keys(OPPOSITE).filter((x) => x !== w && !OPPOSITE[w].includes(x));
      expect([...seen[w]].sort(), w).toEqual(may.sort());
    }
  });
});

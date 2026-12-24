// Odd One Out shows one kind of picture per question (owner 12-24): photos, and drawings only for colours and numbers.
// Before, rounds with two photos and two drawings were dealt on purpose.
/* global process */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';

const G = join(process.cwd(), 'public', 'games'), rd = (f) => readFileSync(join(G, f), 'utf8');

describe('odd one out pictures', () => {
  it('deals one picture style per round, drawings only for colours and numbers', () => {
    const d = new JSDOM('<body><div id="menu"><button id="startBtn"></button></div><div id="app"></div></body>', { runScripts: 'outside-only', url: 'https://example.test/games/odd-one-out/' });
    Object.defineProperty(d.window.navigator, 'webdriver', { value: true });
    d.window.eval(rd('image-style.js')); d.window.eval(rd('odd-one-out/game.js'));
    const OO = d.window.OO, bad = [];
    let n = 0;
    for (let lv = 0; lv < 3; lv++) for (let k = 0; k < 120; k++) for (const r of OO.dbg.plan(lv)) {
      n++;
      const drawn = r.cards.filter((w) => d.window.CDE_DRAWN.includes(w)).length;
      if (drawn !== (r.pair === 'colors-numbers' ? 4 : 0)) bad.push(`${r.pair}: ${r.cards.join(' ')}`);
    }
    expect(n).toBe(2880);
    expect(bad.slice(0, 5)).toEqual([]);
  });
});

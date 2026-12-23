// Feelings, levels 1 and 2: two faces a child can take for each other are never offered together (A2659, 12-22).
// Runs the real game.js + data.js in jsdom, so it needs no browser (the 1,000-deal check is also in e2e/feelings.spec.js).
import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';

const read = (f) => fs.readFileSync(`public/games/feelings/${f}`, 'utf8');
// the pairs that were missed most, written here too, so an emptied list in data.js fails
const MUST = [['worried', 'sad'], ['worried', 'scared'], ['worried', 'shy'], ['shy', 'surprised'], ['tired', 'sad'], ['excited', 'happy']];
let FE;

beforeAll(() => {
  document.body.innerHTML = '<div id="menu"></div><button id="startBtn"></button><div id="app"></div>';
  new Function(read('data.js'))();
  new Function(read('game.js'))();
  FE = window.FE;
});

describe('Feelings: look-alike faces', () => {
  it('names real words, and leaves every word enough other faces', () => {
    for (const p of FE.D.ALIKE) for (const w of p) expect(FE.D.WORDS).toContain(w);
    for (const w of FE.D.WORDS) {
      const near = FE.D.ALIKE.filter((p) => p.includes(w)).length;
      expect(FE.D.WORDS.length - 1 - near, w).toBeGreaterThanOrEqual(5);
    }
  });
  it('never offers a look-alike next to the answer on levels 1 and 2', () => {
    const bad = new Set();
    for (const lv of [0, 1]) for (let i = 0; i < 400; i++) for (const r of FE.dbg.plan(lv)) {
      expect(new Set(r.opts).size).toBe(3);
      for (const [a, b] of [...MUST, ...(FE.D.ALIKE || [])]) if (r.opts.includes(a) && r.opts.includes(b) && (r.answer === a || r.answer === b)) bad.add(`${a}+${b}`);
    }
    expect([...bad]).toEqual([]);
  });
});

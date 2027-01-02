// True or False (review 01-02). A child was marked wrong for tapping True on "A bicycle is a toy." or "A horse is a vehicle.";
// the curtain photo (a window with curtains) came with "This is a window." marked false, the bookshelf photo (full of books)
// with "This is a book."; and in Hebrew the praise after a right "לא נכון" read "נכון!", the True button's own word.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'fs';
import { openGame, closeGame } from './helpers/gamePage.js';

vi.setConfig({ testTimeout: 60000 });   // 4,000 dealt levels took 5 to 7 s in the full run: over the 5 s default
beforeEach(() => { vi.useFakeTimers(); sessionStorage.clear(); localStorage.clear(); });
afterEach(() => { closeGame(); vi.useRealTimers(); });

const VEHICLES = ['car', 'bus', 'bicycle', 'airplane', 'train', 'boat', 'helicopter', 'motorcycle', 'submarine', 'ambulance', 'tractor', 'van', 'truck', 'ship', 'taxi', 'sailboat', 'firetruck', 'jet', 'jeep', 'kayak', 'rocket'];
const RIDDEN = ['horse', 'camel', 'donkey', 'elephant'];

describe('True or False level 2: no false sentence a child may fairly call true', () => {
  it('a vehicle is never called a toy, a horse or camel never a vehicle, in a false sentence', () => {
    openGame('true-or-false');
    const bad = new Set(); let falses = 0;
    for (let k = 0; k < 3000; k++) for (const r of window.TF.dbg.plan(1)) {
      if (r.truth) continue; falses++;
      if ((r.said === 'toy' && VEHICLES.includes(r.word)) || (r.said === 'vehicle' && RIDDEN.includes(r.word))) bad.add(r.sentence);
    }
    expect([...bad]).toEqual([]);
    expect(falses).toBe(3000 * 4);   // still 4 false sentences a level
  });
});

describe('True or False: a photo that shows two things is never called the other one', () => {
  it.each([[0], [2]])('level %i', (lv) => {
    openGame('true-or-false');
    const bad = new Set();
    for (let k = 0; k < 4000; k++) for (const r of window.TF.dbg.plan(lv)) {
      if ((r.word === 'curtain' && r.said === 'window') || (r.word === 'bookshelf' && r.said === 'book')) bad.add(`${r.word}: ${r.sentence}`);
    }
    expect([...bad]).toEqual([]);
  });
});

describe('True or False: the praise is not the True button\'s word', () => {
  it.each([['en'], ['he'], ['es']])('%s', (lang) => {
    openGame('true-or-false');
    const S = window.CDE_STRINGS[lang], strip = (s) => s.replace(/<[^>]*>/g, '').replace(/[!¡.]/g, '').trim();
    expect(strip(S.right)).not.toContain(strip(S.true));
  });
  it('Hebrew uses the site\'s own "well done" (src/utils/i18n-he.js demoCorrect)', () => {
    openGame('true-or-false');
    const demo = fs.readFileSync('src/utils/i18n-he.js', 'utf8').match(/demoCorrect: '([^']+)'/)[1];
    expect(window.CDE_STRINGS.he.right.endsWith(' ' + demo)).toBe(true);
  });
});

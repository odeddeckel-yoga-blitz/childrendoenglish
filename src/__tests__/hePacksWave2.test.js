import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  wave2Packs, earlyPackData, letterPackData, circleRow, earlyBlank,
  EARLY_GRADES, EARLY_WORDS, EARLY_MATCH, TOPIC_PACKS, LETTER_GROUPS, LETTER_FIRST, LETTER_SORT, CIRCLE_ROW,
} from '../../scripts/build-he-packs-wave2.mjs';
import { packData, PACK_WORDS, PACK_SIDE } from '../../scripts/build-week-packs.mjs';
import { audioKey } from '../../scripts/build-unit-pages.mjs';
import { WORDS, CATEGORIES } from '../data/words';
import { BAND1_BY_ID } from '../data/band1';
import { HE_TOPICS } from '../data/heTopics';

// Printable packs wave 2 (idea I559): every pack the build makes, checked the way a teacher would: the key matches each
// sheet, nothing gives the answer away, and the same pack comes out of every build.
const ROOT = join(import.meta.dirname, '..', '..');
const IMAGE_SOURCES = JSON.parse(readFileSync(join(ROOT, 'scripts', 'IMAGE_SOURCES.json'), 'utf8'));
const hasAudio = (en) => existsSync(join(ROOT, 'public', 'audio', `${audioKey(en)}.mp3`));
const PACKS = wave2Packs({ WORDS, BAND1_BY_ID, IMAGE_SOURCES, HE_TOPICS, hasAudio });
const known = new Set(WORDS.map((w) => w.word.toLowerCase()));

describe('he packs wave 2', () => {
  it('2 grade packs, 12 topic packs (live categories, no repeats), 5 letter packs covering a–z once', () => {
    expect(PACKS.filter((p) => p.kind === 'early')).toHaveLength(EARLY_GRADES.length);
    expect(TOPIC_PACKS).toHaveLength(12);
    expect(new Set(TOPIC_PACKS).size).toBe(12);
    for (const c of TOPIC_PACKS) expect(CATEGORIES).toContain(c);
    expect(LETTER_GROUPS.join('')).toBe('abcdefghijklmnopqrstuvwxyz');
    expect(new Set(PACKS.map((p) => p.path)).size).toBe(PACKS.length);
  });

  for (const pk of PACKS.filter((p) => p.kind === 'early')) {
    it(`${pk.id}: pictured words only, key matches match / circle / missing letter`, () => {
      const d = earlyPackData(pk.id, pk.items, pk.n);
      expect(d.words).toHaveLength(EARLY_WORDS);
      for (const w of d.words) expect(w.img).toBeTruthy();   // every picture has a licence on record
      expect(new Set(d.words.map((w) => w.gloss)).size).toBe(EARLY_WORDS);
      // match: 6 rows, pictures deranged
      expect(d.match).toHaveLength(EARLY_MATCH);
      d.match.forEach((w, i) => expect(d.right[i]).not.toBe(w));
      expect(new Set(d.right)).toEqual(new Set(d.match));
      // circle: 3 different options, the marked one is the word
      for (const c of d.circle) {
        expect(new Set(c.opts).size).toBe(3);
        expect(c.opts[c.ok]).toBe(c.en.toLowerCase());
      }
      expect(new Set(d.circle.map((c) => c.en))).toEqual(new Set(d.words.map((w) => w.en)));
      // missing letter: exactly one blank, grade 1 the first letter, grade 2 never the first; the rest is the word
      for (const m of d.missing) {
        const k = m.en.toLowerCase();
        expect(m.shown.filter((c) => c === null)).toHaveLength(1);
        expect(m.shown[m.pos]).toBeNull();
        expect(pk.n === 1 ? m.pos === 0 : m.pos > 0).toBe(true);
        m.shown.forEach((c, i) => c && expect(c).toBe(k[i]));
      }
      expect(earlyPackData(pk.id, pk.items, pk.n)).toEqual(d);
    });
  }

  for (const pk of PACKS.filter((p) => p.kind === 'topic')) {
    it(`${pk.id}: a full wave 1 pack whose key matches its sheets`, () => {
      const d = packData(pk.id, pk.items);
      expect(d.words).toHaveLength(PACK_WORDS);
      expect(new Set(d.words.map((w) => w.gloss)).size).toBe(PACK_WORDS);
      expect(d.match).toHaveLength(PACK_SIDE);
      d.match.forEach((w, i) => expect(d.right[i]).not.toBe(w));
      expect(d.search.placed.length).toBeGreaterThanOrEqual(PACK_WORDS - 1);
      for (const p of d.search.placed) expect(p.cells.map(([y, x]) => d.search.grid[y][x]).join('')).toBe(p.word.toUpperCase());
      for (const l of d.letters) l.shown.forEach((c, i) => c && expect(c).toBe(l.en.toLowerCase()[i]));
      expect(d.draw.length).toBeGreaterThanOrEqual(2);
      for (const s of d.draw) expect(s.ex.toLowerCase()).toContain(s.en.toLowerCase());
      expect(packData(pk.id, pk.items)).toEqual(d);
    });
  }

  for (const pk of PACKS.filter((p) => p.kind === 'letters')) {
    it(`${pk.id}: our words with audio, key matches capitals / circle counts / first letter / sort`, () => {
      expect(pk.per.map((x) => x.L).join('')).toBe(pk.g);
      for (const x of pk.per) {
        expect(x.words.length).toBeGreaterThanOrEqual(1);
        for (const w of x.words) {
          expect(w.en[0]).toBe(x.L);
          expect(known.has(w.en)).toBe(true);   // no invented word
          expect(hasAudio(w.en)).toBe(true);
        }
      }
      const d = letterPackData(pk.id, pk.per);
      // capital ↔ small: the same letters, none on its own row
      expect([...d.small].sort()).toEqual([...d.letters].sort());
      d.small.forEach((s, i) => expect(s).not.toBe(d.letters[i]));
      // circle the letter: 3–4 targets in a row of 12
      for (const c of d.circle) {
        expect(c.row).toHaveLength(CIRCLE_ROW);
        const n = c.row.filter((x) => x === c.L).length;
        expect(n >= 3 && n <= 4).toBe(true);
      }
      // the first letter: one blank, the first; the answer is a letter of the group
      expect(d.first.length).toBe(Math.min(LETTER_FIRST, pk.per.reduce((a, x) => a + Math.min(2, x.words.length), 0)));
      for (const f of d.first) {
        expect(f.shown[0]).toBeNull();
        expect(f.shown.slice(1).join('')).toBe(f.en.slice(1));
        expect(pk.g).toContain(f.en[0]);
      }
      // sort: no word from the first-letter rows (it would print its own answer), the key holds exactly the bank
      expect(d.bank.length).toBeLessThanOrEqual(LETTER_SORT);
      for (const w of d.bank) expect(d.first.map((f) => f.en)).not.toContain(w.en);
      expect(d.sortKey.flatMap((s) => s.words).sort()).toEqual(d.bank.map((w) => w.en).sort());
      for (const s of d.sortKey) for (const w of s.words) expect(w[0]).toBe(s.L);
      expect(letterPackData(pk.id, pk.per)).toEqual(d);
    });
  }

  it('helpers: grade 2 blanks a vowel inside the word; a circle row is seeded', () => {
    expect('aeiou').toContain('cat'[earlyBlank('cat', 2, 5)]);
    expect(earlyBlank('cat', 1, 5)).toBe(0);
    expect(circleRow('b', 9)).toEqual(circleRow('b', 9));
  });
});

import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { DECODABLE_READERS, SIGHT_WORDS } from '../data/decodableReaders';
import { loadPhonicsUnits, verifyStory, verifyAll } from '../../scripts/verify-decodable.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');
const units = loadPhonicsUnits();
const check = (story) => verifyStory(story, { units, sightWords: SIGHT_WORDS });
const base = { slug: 't', title: 'T', upTo: 'a', sight: ['a', 'the', 'has'], text: ['A man has a cat.', 'The cat has a hat.'] };

describe('decodable readers', () => {
  it('reads the Read It! units in game order', () => {
    expect(units.map((u) => u.id)).toEqual(['a', 'i', 'o', 'u', 'e', 'a_e', 'i_e', 'o_e', 'sh_ch', 'th_ck']);
    expect(units[0].words.has('cat')).toBe(true);
    expect(units[0].words.has('cut')).toBe(false); // a hear neighbour, not a short-a word
  });

  it('every example story passes, with unique slugs', () => {
    const results = verifyAll(DECODABLE_READERS, { units, sightWords: SIGHT_WORDS });
    for (const r of results) expect({ slug: r.slug, offending: r.offending, errors: r.errors }).toEqual({ slug: r.slug, offending: [], errors: [] });
    expect(results.every((r) => r.pass)).toBe(true);
    expect(new Set(DECODABLE_READERS.map((s) => s.slug)).size).toBe(DECODABLE_READERS.length);
    expect(DECODABLE_READERS.length).toBeGreaterThanOrEqual(2);
  });

  it('rejects a story with one off-pattern word and names it', () => {
    const r = check({ ...base, text: [...base.text, 'The cat has a ball.'] });
    expect(r.pass).toBe(false);
    expect(r.offending.map((o) => o.word)).toEqual(['ball']);
  });

  it('rejects a unit word past the story\'s upTo unit', () => {
    const r = check({ ...base, text: ['A dog has a hat.'] });
    expect(r.pass).toBe(false);
    expect(r.offending).toEqual([{ word: 'dog', why: 'unit o is past upTo a' }]);
    expect(check({ ...base, upTo: 'o', text: ['A dog has a hat.'] }).pass).toBe(true);
  });

  it('accepts a flagged sight word, rejects an unflagged one', () => {
    expect(check({ ...base, sight: [...base.sight, 'is'], text: ['The cat is big.'], upTo: 'i' }).pass).toBe(true);
    const r = check({ ...base, text: ['The cat is big.'], upTo: 'i' });
    expect(r.pass).toBe(false);
    expect(r.offending).toEqual([{ word: 'is', why: 'sight word not flagged in this story' }]);
  });

  it('a word flagged as sight but missing from SIGHT_WORDS is an error', () => {
    const r = check({ ...base, sight: [...base.sight, 'said'], text: ['The man said a cat.'] });
    expect(r.pass).toBe(false);
    expect(r.errors[0]).toMatch(/"said".*not in SIGHT_WORDS/);
    expect(r.offending.map((o) => o.word)).toEqual(['said']);
  });

  it('level badge = the highest unit actually used', () => {
    expect(check(base).badge).toMatchObject({ unit: 'a', n: 1 });
    expect(check({ ...base, upTo: 'th_ck', text: ['A cat has a duck.', 'The man has a kite.'] }).badge).toMatchObject({ unit: 'th_ck', n: 10 });
    const byslug = Object.fromEntries(verifyAll(DECODABLE_READERS, { units, sightWords: SIGHT_WORDS }).map((r) => [r.slug, r.badge.unit]));
    // one story per Read It! sound pattern, each one really using its pattern (12-22)
    expect(Object.values(byslug).sort()).toEqual(units.map((u) => u.id).sort());
    for (const s of DECODABLE_READERS) expect(byslug[s.slug], s.slug).toBe(s.upTo);
  });

  it('only the first-reading page uses the stories (12-22), and that page refuses a story that is not decodable', () => {
    const SELF = new Set(['src/data/decodableReaders.js', 'src/__tests__/decodableReaders.test.js', 'src/__tests__/firstReading.test.js', 'scripts/verify-decodable.mjs', 'src/data/firstReadingUi.js']);
    const users = [];
    const walk = (dir) => {
      for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
        const rel = `${dir}/${e.name}`;
        if (e.isDirectory()) walk(rel);
        else if (/\.(m?js|jsx)$/.test(e.name) && !SELF.has(rel) && /decodableReaders|verify-decodable/.test(fs.readFileSync(path.join(ROOT, rel), 'utf8'))) users.push(rel);
      }
    };
    for (const d of ['src', 'scripts']) walk(d);
    expect(users).toEqual(['scripts/build-first-reading-page.mjs', 'scripts/hub/he-home.mjs']); // the Hebrew home only says how many there are
    expect(fs.readFileSync(path.join(ROOT, 'scripts/build-first-reading-page.mjs'), 'utf8')).toMatch(/not decodable/);
  });
});

// The daily Spotlight job tests its own change before it commits (A2877): the data check, and the order of the job's steps.
/* global process */
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { checkSpotlight } from '../../tools/spotlight/check.mjs';
import { WORDS } from '../data/words';
import { SPOTLIGHT_GAMES } from '../data/arcadeGames';

const read = (f) => JSON.parse(readFileSync(join(process.cwd(), f), 'utf8'));
const fileSize = (p) => { const f = join(process.cwd(), 'public', p); return existsSync(f) ? statSync(f).size : 0; };
const real = () => ({ spot: read('src/data/spotlight.json'), stats: read('src/data/cde-stats.json'), prevStats: read('src/data/cde-stats.json'), flags: read('tools/spotlight/flags.json'), words: WORDS, games: SPOTLIGHT_GAMES, fileSize, now: Date.now() });

describe('spotlight data check', () => {
  it('the committed files pass', () => expect(checkSpotlight(real())).toEqual([]));
  const cases = {
    'a word we do not have': [(d) => { d.spot.word.id = 'nosuchword'; }, /not one of our words/],
    'another word\'s translation': [(d) => { d.spot.word.he = 'x'; }, /he is "x"/],
    'a picture that is missing': [(d) => { d.fileSize = (p) => (p.endsWith('.webp') ? 0 : 9999); }, /missing or empty/],
    'no word at all': [(d) => { d.spot.word = null; }, /not one of our words/],
    'a game we do not have': [(d) => { d.spot.game.id = 'nosuchgame'; }, /not one of the spotlight games/],
    'a start date in the future': [(d) => { d.spot.game.since = '2999-01-01T00:00:00Z'; }, /not a past date/],
    'a broken history': [(d) => { d.spot.history.push({ lane: 'word' }); }, /history/],
    'more right answers than answers': [(d) => { d.stats.words.apple = [3, 9]; }, /impossible counts, e\.g\. apple/],
    'most of the statistics gone': [(d) => { d.stats.words = { apple: [3, 2] }; }, /1 words, \d+ before/],
    'a broken flag': [(d) => { d.flags.push({ lane: 'word' }); }, /flags\.json/],
  };
  for (const [name, [breakIt, says]] of Object.entries(cases)) {
    it(`stops ${name}`, () => { const d = real(); breakIt(d); expect(checkSpotlight(d).join('\n')).toMatch(says); });
  }
});

describe('the daily job', () => {
  const yml = readFileSync(join(process.cwd(), '.github/workflows/spotlight-hourly.yml'), 'utf8');
  const at = (s) => { const i = yml.indexOf(s); expect(i, s).toBeGreaterThan(0); return i; };
  it('checks and tests before it commits, and a red check cannot be skipped over', () => {
    expect(at('run: node tools/spotlight/hourly.mjs')).toBeLessThan(at('node tools/spotlight/check.mjs'));
    expect(at('node tools/spotlight/check.mjs')).toBeLessThan(at('npx vitest run spotlight'));
    expect(at('npx vitest run spotlight')).toBeLessThan(at('git commit -m "spotlight'));
    expect(yml).not.toMatch(/continue-on-error|vitest run[^\n]*\|\|/);
    const commit = yml.slice(at('- name: Commit if changed'), at('- name: Delete expired'));
    expect(commit).not.toMatch(/if:.*(always|cancelled|failure)\(\)/);
  });
});

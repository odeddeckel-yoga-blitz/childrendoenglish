import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { WORDS } from '../data/words';
import { YEAR_PAGES, yearAnchor, yearWords } from '../../scripts/build-age-feelings.mjs';

// The five one-year pages were merged into the two age pages (owner 12-22).
const redirects = JSON.parse(readFileSync('vercel.json', 'utf8')).redirects;

describe('one-year word pages merged into the age pages', () => {
  it('both forms of every old address go, permanently, to the page that holds its words', () => {
    for (const y of YEAR_PAGES) for (const slash of ['', '/']) {
      expect(redirects.filter((r) => r.source === `/vocabulary/words-for-${y.n}-year-olds${slash}`)).toEqual([
        { source: `/vocabulary/words-for-${y.n}-year-olds${slash}`, destination: `/vocabulary/${y.bracket}/`, permanent: true }]);
    }
  });
  it('no word is lost: the sections of an age page together hold its whole level, once each', () => {
    for (const [bracket, level] of [['ages-6-8', 'beginner'], ['ages-9-10', 'intermediate']]) {
      const ids = YEAR_PAGES.filter((y) => y.bracket === bracket).flatMap((y) => yearWords(y, WORDS).map((w) => w.id));
      expect([...ids].sort()).toEqual(WORDS.filter((w) => w.level === level).map((w) => w.id).sort());
    }
  });
  it.runIf(existsSync('dist/vocabulary/ages-6-8/index.html'))('the build has the sections, not the old pages, and the sitemap leaves them out', () => {
    for (const y of YEAR_PAGES) {
      expect(readFileSync(`dist/vocabulary/${y.bracket}/index.html`, 'utf8')).toContain(`id="${yearAnchor(y.n)}"`);
      expect(existsSync(`dist/vocabulary/words-for-${y.n}-year-olds`)).toBe(false);
    }
    expect(readFileSync('dist/sitemap.xml', 'utf8')).not.toMatch(/year-olds/);
  });
});

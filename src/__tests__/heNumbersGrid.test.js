// A024 (12-12): /he/english-words/numbers-1-100/ carried 29 numbers while searches are for 11, 19 and 50: it now lists all 100 and takes the head-term title.
import { describe, it, expect, beforeAll } from 'vitest';
import { execFileSync } from 'child_process';
import process from 'process';
import { mkdtempSync, readFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { numberWord } from '../../scripts/build-he-topic-pages.mjs';

const ROOT = join(import.meta.dirname, '..', '..');
let html;
beforeAll(() => {
  const dist = mkdtempSync(join(tmpdir(), 'cde-numgrid-'));
  execFileSync('node', [join(ROOT, 'scripts', 'generate-seo-pages.js')], { cwd: ROOT, env: { ...process.env, CDE_SEO_DIST: dist }, stdio: 'pipe' });
  html = readFileSync(join(dist, 'he', 'english-words', 'numbers-1-100', 'index.html'), 'utf8');
  rmSync(dist, { recursive: true, force: true });
}, 300000);

describe('he numbers 1-100', () => {
  it('spells the numbers right', () => {
    expect([1, 11, 13, 19, 20, 21, 40, 50, 70, 80, 99, 100].map(numberWord))
      .toEqual(['one', 'eleven', 'thirteen', 'nineteen', 'twenty', 'twenty-one', 'forty', 'fifty', 'seventy', 'eighty', 'ninety-nine', 'one hundred']);
  });
  it('the page lists all 100 numbers and has the new title', () => {
    expect((html.match(/<li><span class="num"/g) || []).length).toBe(100);
    expect(html).toContain('<span class="num" dir="ltr">53</span> <span lang="en" dir="ltr">fifty-three</span>');
    expect(html).toMatch(/<title>מספרים באנגלית: איך אומרים וכותבים \| Children Do English<\/title>/);
  });
});

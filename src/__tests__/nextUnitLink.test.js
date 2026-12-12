import { describe, it, expect } from 'vitest';
import { mkdtempSync, readFileSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { WORDS, collides } from '../data/words';
import { UNITS, BOOKS } from '../data/units';
import { buildUnitPages } from '../../scripts/build-unit-pages.mjs';

// Teacher track T2 (12-12): a live unit page ends with a link to the book's next live unit, so a teacher's weekly pacing brings them back.
const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const publicDir = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'public');
const mk = (unit, extra = {}) => ({ ...UNITS[0], book: 'jet-2', unit, test: false, source: 'https://example.com/list.pdf', ...extra });

function build(units) {
  const distDir = mkdtempSync(join(tmpdir(), 'nextunit-'));
  buildUnitPages({
    SITE: 'https://childrendoenglish.com', distDir, publicDir, escapeHtml, WORDS, collides, BOOKS, UNITS: units,
    writePage: (p, html) => writeFileSync(p, html, 'utf-8'),
  });
  return (path) => readFileSync(join(distDir, ...path.split('/').filter(Boolean), 'index.html'), 'utf-8');
}

describe('next-unit link', () => {
  it('links each live unit to the next live unit of the same book, with a measurable utm', () => {
    const read = build([mk(1), mk(2), mk(4)]);
    expect(read('/units/jet-2/unit-1/')).toContain('href="/units/jet-2/unit-2/?utm_source=seo&amp;utm_medium=next_unit"');
    expect(read('/units/jet-2/unit-2/')).toContain('/units/jet-2/unit-4/?utm_source=seo');
  });
  it('the last live unit has no next link, and a test unit is never linked to', () => {
    const read = build([mk(1), mk(2), mk(3, { test: true })]);
    expect(read('/units/jet-2/unit-2/')).not.toContain('next-unit');
    expect(read('/units/jet-2/unit-1/')).not.toContain('unit-3');
  });
});

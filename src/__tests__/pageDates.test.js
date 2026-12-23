// The sitemap gives a page's real change date, or none (A2618; it said "today" for all 853 pages on every build).
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { dateFor, loadDates, pageHash, updateDates } from '../../scripts/page-dates.mjs';

const page = (text, extra = '') => `<html><head><title>T</title></head><body><h1>H</h1><p>${text}</p>${extra}</body></html>`;

describe('page dates', () => {
  it('same text keeps its date, changed or new text gets the release date, a page that is gone is dropped', () => {
    const old = { '/a/': ['1', '2026-12-01'], '/b/': ['2', null], '/gone/': ['3', '2026-12-01'] };
    expect(updateDates(old, { '/a/': '1', '/b/': '2x', '/new/': '9' }, '2026-12-30')).toEqual({ '/a/': ['1', '2026-12-01'], '/b/': ['2x', '2026-12-30'], '/new/': ['9', '2026-12-30'] });
  });
  it('a page newer than the record has no date (never a wrong one)', () => {
    expect(dateFor({ '/a/': ['1', '2026-12-01'] }, '/a/', '1')).toBe('2026-12-01');
    expect(dateFor({ '/a/': ['1', '2026-12-01'] }, '/a/', '2')).toBeNull();
    expect(dateFor({}, '/a/', '1')).toBeNull();
  });
  it('a new script file name or year is not a content change; a new word or title is', () => {
    const h = pageHash(page('cat © 2026', '<script src="/assets/a-1.js"></script>'));
    expect(pageHash(page('cat © 2027', '<script src="/assets/a-2.js"></script>'))).toBe(h);
    expect(pageHash(page('dog © 2026'))).not.toBe(h);
    expect(pageHash(page('cat © 2026').replace('<title>T', '<title>U'))).not.toBe(h);
  });
  it('the record is well formed', () => {
    const d = loadDates();
    expect(Object.keys(d).length).toBeGreaterThan(800);
    for (const [p, [h, day]] of Object.entries(d)) { expect(p).toMatch(/^\/([\w-]+\/)*$/); expect(h).toMatch(/^[0-9a-f]{12}$/); if (day !== null) expect(day).toMatch(/^20\d\d-\d\d-\d\d$/); }
  });
  it.runIf(existsSync('dist/sitemap.xml'))('the built sitemap: every date is the recorded one, and they are not all the same day', () => {
    const d = loadDates(), rows = [...readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>https:\/\/childrendoenglish\.com([^<]*)<\/loc>(?:\s*<lastmod>([^<]*)<\/lastmod>)?/g)];
    expect(rows.length).toBeGreaterThan(800);
    const dated = rows.filter((r) => r[2]);
    for (const [, p, day] of dated) expect(day, p).toBe(d[p][1]);
    expect(dated.length).toBeLessThan(rows.length);
    expect(new Set(dated.map((r) => r[2])).size).toBeGreaterThan(1);
  });
});

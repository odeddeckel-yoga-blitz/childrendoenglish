// The sitemap's <lastmod> must be the day a page's own words last changed. It used to be the build day for every
// page on every build, which tells a search engine nothing, so a page that really changed was not fetched again.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execFileSync } from 'child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, copyFileSync } from 'fs';
import { tmpdir } from 'os';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import process from 'node:process';
import { pageFingerprint, cleanLedger, lastmodFor, fetchLiveLedger } from '../../scripts/sitemap-lastmod.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const SITE = 'https://childrendoenglish.com';

const html = ({ title = 'Unit 2', body = '<h1>Unit 2</h1><p>54 words</p>', asset = 'app-1a2b.js', robots = 'index, follow' } = {}) =>
  `<!doctype html><html lang="he"><head><title>${title}</title><meta name="description" content="All the words">` +
  `<meta name="robots" content="${robots}"><script src="/assets/${asset}"></script></head><body>${body}</body></html>`;

describe('sitemap lastmod', () => {
  let dist;
  const put = (path, page) => {
    mkdirSync(join(dist, path), { recursive: true });
    writeFileSync(join(dist, path, 'index.html'), page);
  };
  const build = (today, prev) => execFileSync('node', [join(ROOT, 'scripts/generate-sitemap.js')], {
    cwd: ROOT, stdio: 'pipe', env: { ...process.env, CDE_SEO_DIST: dist, CDE_SITEMAP_TODAY: today, CDE_SITEMAP_PREV: prev },
  }).toString();
  const lastmod = (path) => {
    const map = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
    const at = map.indexOf(`<loc>${SITE}${path}</loc>`);
    return at < 0 ? null : map.slice(at).match(/<lastmod>([^<]+)<\/lastmod>/)[1];
  };
  const keepLedger = () => {
    const to = join(dist, '..', 'earlier.json');
    copyFileSync(join(dist, 'sitemap-dates.json'), to);
    return to;
  };

  beforeAll(() => {
    dist = join(mkdtempSync(join(tmpdir(), 'cde-sitemap-')), 'dist');
    put('units/jet-2/unit-2', html());
    put('units/jet-2/unit-3', html({ title: 'Unit 3', body: '<h1>Unit 3</h1>' }));
    put('units/template-test', html({ robots: 'noindex, nofollow' }));
  });
  afterAll(() => rmSync(join(dist, '..'), { recursive: true, force: true }));

  it('a page keeps its date on a later build when its words are the same, and takes the build day when they change', () => {
    build('2027-01-10', 'none');
    expect(lastmod('/units/jet-2/unit-2/')).toBe('2027-01-10');
    expect(lastmod('/units/jet-2/unit-3/')).toBe('2027-01-10');

    const earlier = keepLedger();
    put('units/jet-2/unit-3', html({ title: 'Unit 3 grade 4: practice for the test', body: '<h1>Unit 3</h1>' }));
    put('units/jet-2/unit-4', html({ title: 'Unit 4' }));
    const log = build('2027-01-20', earlier);
    expect(lastmod('/units/jet-2/unit-2/'), 'unchanged page').toBe('2027-01-10');
    expect(lastmod('/units/jet-2/unit-3/'), 'new title').toBe('2027-01-20');
    expect(lastmod('/units/jet-2/unit-4/'), 'new page').toBe('2027-01-20');
    expect(log).toContain('1 keep an earlier date');
  });

  it('a new asset file name alone is not a change; a page that asks not to be indexed stays out', () => {
    const earlier = keepLedger();
    put('units/jet-2/unit-2', html({ asset: 'app-9z8y.js' }));
    build('2027-02-01', earlier);
    expect(lastmod('/units/jet-2/unit-2/')).toBe('2027-01-10');
    expect(lastmod('/units/template-test/')).toBe(null);
    expect(Object.keys(JSON.parse(readFileSync(join(dist, 'sitemap-dates.json'), 'utf8')).pages)).not.toContain('/units/template-test/');
  });

  it('with no earlier dates, or a file that cannot be read, every page takes the build day', () => {
    build('2027-02-02', 'none');
    expect(lastmod('/units/jet-2/unit-2/')).toBe('2027-02-02');
    build('2027-02-03', join(dist, 'no-such-file.json'));
    expect(lastmod('/units/jet-2/unit-2/')).toBe('2027-02-03');
  });

  it('the fingerprint reads the title, the description and the body text only', () => {
    const base = pageFingerprint(html());
    expect(pageFingerprint(html({ asset: 'other.js' }))).toBe(base);
    expect(pageFingerprint(html().replace('<h1>', '<h1 class="big">'))).toBe(base);
    expect(pageFingerprint(html({ title: 'Unit 2 grade 4' }))).not.toBe(base);
    expect(pageFingerprint(html({ body: '<h1>Unit 2</h1><p>55 words</p>' }))).not.toBe(base);
    expect(pageFingerprint(html().replace('All the words', 'All 54 words'))).not.toBe(base);
  });

  it('earlier dates that are malformed or in the future are dropped', () => {
    const h = 'a'.repeat(16);
    const clean = cleanLedger({ pages: { '/a/': [h, '2027-01-05'], '/b/': [h, '2027-03-01'], '/c/': ['short', '2027-01-05'], '/d/': [h, 'yesterday'], '/e/': 'x' } }, '2027-01-20');
    expect(clean).toEqual({ '/a/': [h, '2027-01-05'] });
    expect(cleanLedger(null, '2027-01-20')).toEqual({});
    expect(cleanLedger({ pages: [] }, '2027-01-20')).toEqual({});
    expect(lastmodFor('/a/', h, clean, '2027-01-20')).toBe('2027-01-05');
    expect(lastmodFor('/a/', 'b'.repeat(16), clean, '2027-01-20')).toBe('2027-01-20');
    expect(lastmodFor('/b/', h, clean, '2027-01-20')).toBe('2027-01-20');
  });

  it('reading the live dates never throws: a missing file, a failing network and a server error all give no dates', async () => {
    const ok = await fetchLiveLedger(SITE, { fetchImpl: async () => ({ status: 200, ok: true, json: async () => ({ v: 1, pages: {} }) }) });
    expect(ok.raw).toEqual({ v: 1, pages: {} });
    const missing = await fetchLiveLedger(SITE, { fetchImpl: async () => ({ status: 404, ok: false }) });
    expect(missing.raw).toBe(null);
    let calls = 0;
    const down = await fetchLiveLedger(SITE, { tries: 3, fetchImpl: async () => { calls++; throw new Error('offline'); } });
    expect(down.raw).toBe(null);
    expect(down.note).toMatch(/^WARNING/);
    expect(calls).toBe(3);
    const broken = await fetchLiveLedger(SITE, { tries: 2, fetchImpl: async () => ({ status: 500, ok: false }) });
    expect(broken.raw).toBe(null);
  });
});

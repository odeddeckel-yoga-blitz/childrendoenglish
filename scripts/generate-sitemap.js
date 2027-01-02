/**
 * generate-sitemap.js
 *
 * Scans dist/ for all index.html files and generates a complete sitemap.xml.
 * Run AFTER vite build + generate-seo-pages.js so all static pages exist.
 *
 * <lastmod> is the day a page's own words last changed, not the build day (scripts/sitemap-lastmod.mjs).
 */

import { readdirSync, statSync, writeFileSync, readFileSync } from 'fs';
import { join, dirname, relative } from 'path';
import { fileURLToPath } from 'url';
import { LEDGER_FILE, pageFingerprint, cleanLedger, buildLedger, fetchLiveLedger } from './sitemap-lastmod.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const DIST = process.env.CDE_SEO_DIST || join(ROOT, 'dist'); // the tests build into a folder of their own
const SITE = 'https://childrendoenglish.com';
// CDE_SITEMAP_TODAY and CDE_SITEMAP_PREV are for the tests: a fixed build day, and the earlier dates from a file
// ("none" = no earlier dates). A test build (CDE_SEO_DIST) never reads the live site.
const today = process.env.CDE_SITEMAP_TODAY || new Date().toISOString().split('T')[0];

async function earlierDates() {
  const from = process.env.CDE_SITEMAP_PREV;
  if (from === 'none' || (!from && process.env.CDE_SEO_DIST)) return { raw: null, note: 'no earlier dates given' };
  if (from) {
    try {
      return { raw: JSON.parse(readFileSync(from, 'utf-8')), note: 'earlier dates read from a file' };
    } catch {
      return { raw: null, note: 'WARNING: the earlier dates file could not be read' };
    }
  }
  return fetchLiveLedger(SITE);
}

function findHtmlFiles(dir, results = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      findHtmlFiles(full, results);
    } else if (entry === 'index.html') {
      results.push(full);
    }
  }
  return results;
}

function getPriority(urlPath) {
  if (urlPath === '/') return '1.0';
  if (urlPath === '/he/') return '0.9';
  if (urlPath === '/vocabulary/') return '0.8';
  if (urlPath === '/about/') return '0.5';
  if (urlPath === '/printable-flashcards/') return '0.7';
  if (urlPath.startsWith('/printable-flashcards/')) return '0.6';
  if (urlPath.startsWith('/guides/')) return '0.7';
  if (/^\/vocabulary\/[^/]+\/$/.test(urlPath)) return '0.7';
  if (urlPath.startsWith('/vocabulary/')) return '0.5';
  return '0.5';
}

function getChangefreq(urlPath) {
  if (urlPath === '/') return 'weekly';
  if (urlPath === '/vocabulary/') return 'weekly';
  if (urlPath === '/about/') return 'yearly';
  return 'monthly';
}

const htmlFiles = findHtmlFiles(DIST);

// A page that tells search engines not to index it (e.g. a /units/ template-test
// page) must not be offered in the sitemap either.
const isNoindex = (html) => /<meta name="robots" content="noindex/.test(html);

const pages = htmlFiles
  .map((f) => ({ f, html: readFileSync(f, 'utf-8') }))
  .filter(({ html }) => !isNoindex(html))
  .map(({ f, html }) => {
    const rel = relative(DIST, dirname(f));
    return { path: rel === '' ? '/' : `/${rel.replace(/\\/g, '/')}/`, hash: pageFingerprint(html) };
  })
  .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
const urlPaths = pages.map((p) => p.path);

const { raw, note } = await earlierDates();
const ledger = buildLedger(pages, cleanLedger(raw, today), today);
const kept = urlPaths.filter((p) => ledger[p][1] !== today).length;

const urlEntries = urlPaths
  .map(
    (p) => `  <url>
    <loc>${SITE}${p}</loc>
    <lastmod>${ledger[p][1]}</lastmod>
    <changefreq>${getChangefreq(p)}</changefreq>
    <priority>${getPriority(p)}</priority>
  </url>`
  )
  .join('\n');

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlEntries}
</urlset>
`;

writeFileSync(join(DIST, 'sitemap.xml'), sitemap, 'utf-8');
writeFileSync(join(DIST, LEDGER_FILE), `${JSON.stringify({ v: 1, pages: ledger })}\n`, 'utf-8');
console.log(`Sitemap: ${urlPaths.length} URLs written to dist/sitemap.xml (${kept} keep an earlier date, ${urlPaths.length - kept} dated ${today}; ${note})`);

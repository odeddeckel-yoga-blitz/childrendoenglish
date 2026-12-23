/**
 * generate-sitemap.js
 *
 * Scans dist/ for all index.html files and generates a complete sitemap.xml.
 * Run AFTER vite build + generate-seo-pages.js so all static pages exist.
 */

import { readdirSync, statSync, writeFileSync, readFileSync } from 'fs';
import { join, dirname, relative } from 'path';
import { fileURLToPath } from 'url';
import { dateFor, loadDates, pageHash } from './page-dates.mjs';
import { sitemapImage } from './sitemap-images.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const DIST = join(ROOT, 'dist');
const SITE = 'https://childrendoenglish.com';
const dates = loadDates(); // real change dates; a page without a known one gets no <lastmod> (scripts/page-dates.mjs)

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
const isNoindex = (f) => /<meta name="robots" content="noindex/.test(readFileSync(f, 'utf-8'));

const urlPaths = htmlFiles
  .filter((f) => !isNoindex(f))
  .map((f) => {
    const rel = relative(DIST, dirname(f));
    return rel === '' ? '/' : `/${rel.replace(/\\/g, '/')}/`;
  })
  .sort();

const lastmod = (p) => {
  const d = dateFor(dates, p, pageHash(readFileSync(join(DIST, p, 'index.html'), 'utf-8')));
  return d ? `\n    <lastmod>${d}</lastmod>` : '';
};
const urlEntries = urlPaths
  .map(
    (p) => `  <url>
    <loc>${SITE}${p}</loc>${lastmod(p)}
    <changefreq>${getChangefreq(p)}</changefreq>
    <priority>${getPriority(p)}</priority>${sitemapImage(p, readFileSync(join(DIST, p, 'index.html'), 'utf-8'), SITE)}
  </url>`
  )
  .join('\n');

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urlEntries}
</urlset>
`;

writeFileSync(join(DIST, 'sitemap.xml'), sitemap, 'utf-8');
console.log(`Sitemap: ${urlPaths.length} URLs written to dist/sitemap.xml`);

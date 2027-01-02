// English print pages carry no Hebrew: not on the bingo call list, not in the word search, not in the page
// data. Hebrew pages keep it. Plus the picture entry of a word page in the sitemap.
/* global process */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { JSDOM } from 'jsdom';
import { sheetData } from '../../scripts/build-unit-pages.mjs';
import { sitemapImage } from '../../scripts/sitemap-images.mjs';
import { WORDS } from '../data/words';

const SRC = readFileSync(join(process.cwd(), 'public/unit-sheets.js'), 'utf8');
const FOOD = WORDS.filter((w) => w.category === 'food');
const HEB = /[֐-׿]/;

function sheet(kind, lang, data) {
  const dom = new JSDOM(`<body><button data-sheet="${kind}"></button><div id="sheets-out" data-name="Food" data-lang="${lang}"></div>${data}</body>`, { runScripts: 'outside-only', url: 'https://example.test/x/' });
  dom.window.print = () => {};
  dom.window.eval(SRC);
  dom.window.document.querySelector('button').click();
  return dom.window.document.getElementById('sheets-out');
}

describe('English card pages without Hebrew', () => {
  it('the page data drops the Hebrew only when asked', () => {
    expect(sheetData(FOOD, { def: true, he: false })).not.toMatch(HEB);
    expect(sheetData(FOOD)).toMatch(HEB);
  });
  for (const kind of ['bingo', 'search']) {
    it(`${kind}: English page prints English only, Hebrew page keeps the Hebrew`, () => {
      const en = sheet(kind, 'en', sheetData(FOOD, { def: true, he: false }));
      expect(en.querySelectorAll('.call-en').length).toBeGreaterThanOrEqual(8);
      expect(en.textContent).not.toMatch(HEB);
      expect(en.querySelectorAll('.call-he')).toHaveLength(0);
      const he = sheet(kind, 'he', sheetData(FOOD));
      expect(he.querySelectorAll('.call-he').length).toBe(he.querySelectorAll('.call-en').length);
    });
  }
});

describe('sitemap picture entry', () => {
  const html = '<img src="/logo.png"><img src="/images/cow.webp" alt="cow"><img src="/images/pig.webp">';
  it('a word page lists its own picture, other pages none', () => {
    expect(sitemapImage('/vocabulary/animals/cow/', html, 'https://x.test')).toContain('<image:loc>https://x.test/images/cow.webp</image:loc>');
    for (const p of ['/vocabulary/animals/', '/vocabulary/animals/spanish/', '/vocabulary/animals/hebrew/', '/he/']) expect(sitemapImage(p, html, 'https://x.test')).toBe('');
  });
  it('a word page without its own photo lists none: the first photo on it belongs to another word', () => {
    expect(sitemapImage('/vocabulary/animals/owl/', html, 'https://x.test')).toBe('');
  });
});

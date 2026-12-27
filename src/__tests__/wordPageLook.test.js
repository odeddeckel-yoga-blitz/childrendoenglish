// The word page in the look of the hub (scripts/word-page-look.mjs): the switch, every word page in it before the switch goes
// to 'all', and the English of the category links. The built page in a browser: e2e/word-page-look.spec.js.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { WORDS, CATEGORIES } from '../data/words.js';
import { PAGES_HOLD } from '../data/pagesHold.js';
import { buildWordPageABody, categoryPhrase } from '../../scripts/word-page-a.mjs';
import { buildWordPageLookBody, hasNewLook, lookHead, WORD_PAGE_LOOK } from '../../scripts/word-page-look.mjs';
import { header } from '../../scripts/hub/shell.mjs';

const LIVE = WORDS.filter((w) => !PAGES_HOLD.has(w.id));
const NAMES = Object.fromEntries(CATEGORIES.map((c) => [c, c]));
const page = (build, word) => build({
  word, categorySlug: word.category, categoryDisplayName: 'Food & Drinks', categoryNames: NAMES, categoryWords: LIVE.filter((w) => w.category === word.category),
  allWords: LIVE, esGloss: 'x', audioFile: `${word.id}.mp3`, pic: 'photo', prev: null, next: LIVE[1],
  enrichment: '<div class="about-word"><p><a href="/a/" style="color:#2563eb">a</a></p></div>', faq: '<div class="wa-faq"><h2>Questions</h2></div>', below: '',
});

describe('word page in the look of the hub', () => {
  it('one constant switches it: the cat page now, every word page with "all"', () => {
    expect(WORD_PAGE_LOOK).toEqual(['cat']);
    expect(LIVE.filter((w) => hasNewLook(w.id)).map((w) => w.id)).toEqual(['cat']);
    expect(LIVE.every((w) => hasNewLook(w.id, 'all'))).toBe(true);
  });

  it('every live word: shared header, "Hear" first, then the quick check, then the big link; no emoji, no inline code', () => {
    for (const word of LIVE) {
      const html = page(buildWordPageLookBody, word);
      expect(html, word.id).toContain(header('en'));
      const at = ['data-say=', 'class="mini-quiz"', 'class="wa-cta"'].map((s) => html.indexOf(s));
      expect(at[0], word.id).toBeGreaterThan(0);
      expect([...at].sort((a, b) => a - b), word.id).toEqual(at);
      expect(html.match(/class="mq-opt"/g), word.id).toHaveLength(3);
      expect(html, word.id).not.toMatch(/Practise|undefined|\son[a-z]+="|<script(?! defer src="\/vocab-quiz\.js")/);
      expect(html.replace(/&copy;/g, ''), word.id).not.toMatch(/\p{Extended_Pictographic}/u);
      expect(html, word.id).not.toContain('#2563eb'); // the blue of the plain page
    }
  });

  it('keeps the words, clip, credit and counting names of the plain page', () => {
    const cat = LIVE.find((w) => w.id === 'cat');
    const [plain, look] = [page(buildWordPageABody, cat), page(buildWordPageLookBody, cat)];
    const pick = (html) => [/data-say="[^"]+"/, /computer voice/, /Photo: <a [^>]+>[^<]+<\/a>/, /<span lang="he" dir="rtl">[^<]+/, /<span lang="es">[^<]+/, /<h2>Quick check[^<]+/, /The <strong>cat<\/strong> sat on the mat\./,
      /data-wv="a" data-pic="photo"/, /\/new-player\?[^"]*utm_medium=cta[^"]*/, /\/new-player\?[^"]*utm_medium=miniquiz[^"]*/].map((re) => html.match(re)?.[0]);
    expect(pick(plain)).not.toContain(undefined);
    expect(pick(look)).toEqual(pick(plain));
    expect(lookHead()).toContain('/fonts/fredoka-latin.woff2');
  });
});

describe('American spelling and correct English on the plain pages', () => {
  it('"Practice Food", and "food and drink words" for every category', () => {
    expect(page(buildWordPageABody, LIVE.find((w) => w.category === 'food'))).toContain('>Practice Food ');
    expect(Object.fromEntries(CATEGORIES.map((c) => [c, categoryPhrase(c)]))).toEqual({
      animals: 'animal', food: 'food and drink', home: 'home and furniture', transport: 'transport and vehicle', nature: 'nature', colors: 'color', numbers: 'number',
      clothing: 'clothing', school: 'school', sports: 'sports and activity', feelings: 'feeling and emotion', everyday: 'everyday object', toys: 'toy and game',
    });
    expect(() => categoryPhrase('new')).toThrow();
    expect(readFileSync(join(import.meta.dirname, '../../scripts/generate-seo-pages.js'), 'utf8')).toContain('Or practice ${escapeHtml(categoryPhrase(slug))} words in the app');
  });
});

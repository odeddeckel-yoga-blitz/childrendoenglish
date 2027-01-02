// The word page in the look of the hub (scripts/word-page-look.mjs): the switch, every word page in it, the quick check of every
// word, and American spelling. The built pages in a browser: e2e/word-page-look.spec.js (cat), e2e/word-page-fit.spec.js (all).
import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { WORDS, CATEGORIES } from '../data/words.js';
import { PAGES_HOLD } from '../data/pagesHold.js';
import { buildWordPageABody, categoryPhrase, creditHtml, pickQuizRound, twoAnswers } from '../../scripts/word-page-a.mjs';
import { buildWordPageLookBody, hasNewLook, hubCssFor, lookHead, WORD_PAGE_LOOK } from '../../scripts/word-page-look.mjs';
import { CSS, header } from '../../scripts/hub/shell.mjs';

const ROOT = join(import.meta.dirname, '../..');
const LIVE = WORDS.filter((w) => !PAGES_HOLD.has(w.id));
const NAMES = Object.fromEntries(CATEGORIES.map((c) => [c, c]));
const page = (build, word) => build({
  word, categorySlug: word.category, categoryDisplayName: 'Food & Drinks', categoryNames: NAMES, categoryWords: LIVE.filter((w) => w.category === word.category),
  allWords: LIVE, esGloss: 'x', audioFile: `${word.id}.mp3`, pic: 'photo', prev: null, next: LIVE[1],
  enrichment: '<div class="about-word"><p><a href="/a/" style="color:#2563eb">a</a></p></div>', faq: '<div class="wa-faq"><h2>Questions</h2></div>', below: '',
});

describe('word page in the look of the hub', () => {
  it('one constant switches it: every word page; a list of ids switches only those', () => {
    expect(WORD_PAGE_LOOK).toBe('all');
    expect(LIVE.length).toBeGreaterThan(500);
    expect(LIVE.filter((w) => !hasNewLook(w.id))).toEqual([]);
    expect(LIVE.filter((w) => hasNewLook(w.id, ['cat'])).map((w) => w.id)).toEqual(['cat']);
  });

  it('every live word: shared header, "Hear" first, then the quick check, then the big link; no emoji, no inline code', () => {
    for (const word of LIVE) {
      const html = page(buildWordPageLookBody, word);
      expect(html, word.id).toContain(header('en'));
      expect(html.match(/<h1[ >]/g), word.id).toHaveLength(1);
      expect(html, word.id).toContain(`<figcaption class="wa-credit">${creditHtml(word.id)}</figcaption>`);
      expect(html.match(/<span class="wa-voice">computer voice<\/span>/g), word.id).toHaveLength(1);
      const at = ['data-say=', 'class="mini-quiz"', 'class="wa-cta"'].map((s) => html.indexOf(s));
      expect(at[0], word.id).toBeGreaterThan(0);
      expect([...at].sort((a, b) => a - b), word.id).toEqual(at);
      expect(html.match(/class="mq-opt"/g), word.id).toHaveLength(3);
      expect(html, word.id).not.toMatch(/Practise|undefined|\son[a-z]+="|<script(?! defer src="\/vocab-quiz\.js")/);
      expect(html.replace(/&copy;/g, ''), word.id).not.toMatch(/\p{Extended_Pictographic}/u);
      expect(html, word.id).not.toContain('#2563eb'); // the blue of the plain page
    }
  });

  it('every live word: one picture of the quick check shows the word, and no other picture shows it too', () => {
    const faults = [];
    for (const word of LIVE) {
      const round = pickQuizRound(word, LIVE.filter((w) => w.category === word.category), WORDS);
      if (round.length !== 3 || round.filter((w) => w.id === word.id).length !== 1) faults.push(`${word.id}: ${round.map((w) => w.id)}`);
      for (const o of round) if (o.id !== word.id && (twoAnswers(word, o) || twoAnswers(o, word))) faults.push(`${word.id}: ${o.id} also shows it`);
    }
    expect(faults).toEqual([]);
    // found by eye on 12-28: the family next to "dad" and "mom", a meadow with trees next to "tree", a tennis match next to "stadium"
    const by = Object.fromEntries(LIVE.map((w) => [w.id, w]));
    for (const [a, b] of [['dad', 'family'], ['mom', 'family'], ['tree', 'meadow'], ['stadium', 'tennis'], ['violet', 'indigo']]) expect(twoAnswers(by[a], by[b]), a).toBe(true);
  });

  it('the styles of the hub come without the parts no word page has, and nothing a word page uses is lost', () => {
    const head = lookHead();
    expect(head.length).toBeLessThan(14000);
    for (const [, cls] of CSS.matchAll(/\.([a-z][\w-]*)/g)) {
      if (new RegExp(`\\.${cls}(?![\\w-])`).test(hubCssFor(CSS))) continue;
      for (const id of ['cat', 'nervous', 'seven']) expect(page(buildWordPageLookBody, LIVE.find((w) => w.id === id)), cls).not.toMatch(new RegExp(`class="([^"]* )?${cls}[ "]`));
    }
  });

  it('the foot of every word page links About, Privacy, Terms and Image credits, in one row', () => {
    for (const word of LIVE) {
      const foot = page(buildWordPageLookBody, word).match(/<div class="wl-foot">(.*?)<\/div>/)[1];
      expect([...foot.matchAll(/href="([^"]+)"/g)].map((m) => m[1]), word.id).toEqual(['/about/', '/privacy/', '/terms/', '/image-credits/']);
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
const src = readFileSync(join(ROOT, 'scripts/generate-seo-pages.js'), 'utf8');
    for (const s of ['Or practice ${escapeHtml(phrase)} words in the app', 'Play 10 more ${escapeHtml(phrase)} words free', 'Practice ${wordCount} ${categoryPhrase(slug)} words in English']) expect(src).toContain(s);
  });
  it('no British spelling in the English texts: practise, mum, maths, travelling, licences, colours', () => {
    const games = readdirSync(join(ROOT, 'public/games')).map((g) => `public/games/${g}/index.html`).filter((f) => existsSync(join(ROOT, f)));
    expect(games.length).toBeGreaterThan(20);
    const british = /\b(practis\w*|mum|maths|travelling|under their licences|colours,)/i;
    const faults = [...games, 'scripts/generate-seo-pages.js', 'scripts/build-teachers-page.mjs', 'scripts/build-llms.mjs', 'scripts/hub/game-cards.mjs', 'scripts/hub/text.mjs', 'scripts/trust-copy.mjs',
      'scripts/build-credits-page.mjs', 'src/utils/i18n.js', 'src/data/readingUi.js', 'src/data/word-enrichments.js']
      .flatMap((f) => readFileSync(join(ROOT, f), 'utf8').split('\n').filter((l) => british.test(l)).map((l) => `${f}: ${l.trim().slice(0, 90)}`));
    // the one line left: a question on the word lists for Hebrew speakers (/vocabulary/<topic>/hebrew/)
    expect(faults).toEqual([expect.stringContaining("q: 'Is there a game to practise these words?'")]);
  });
});

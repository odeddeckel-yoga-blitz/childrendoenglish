// Hebrew and English texts repaired after a read of the site's texts beside the English (2 January 2027). Each repaired line is
// pinned word for word, and two rules hold for every source file: no Hebrew maqaf (the site writes a plain hyphen: "ב-", "ו-",
// "ל-"; a number such as "אחת עשרה" takes a space), and no damaged word from the list below.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import he from '../utils/i18n-he.js';
import { UNITS } from '../data/units.js';
import { FIRST_READING_UI, PATTERN_SHOW } from '../data/firstReadingUi.js';

const ROOT = process.cwd();
const read = (f) => readFileSync(join(ROOT, f), 'utf8');
const SEO = read('scripts/generate-seo-pages.js');
const RLM = '‏';
const MAQAF = '־';

// every text source of the site: the app, the page builders, the games and the scripts beside them (tests are left out: they
// may name the old text)
function sources() {
  const out = [];
  const walk = (dir) => {
    for (const name of readdirSync(join(ROOT, dir))) {
      if (name === 'node_modules' || name === '__tests__' || name.startsWith('.')) continue;
      const rel = `${dir}/${name}`;
      if (statSync(join(ROOT, rel)).isDirectory()) walk(rel);
      else if (/\.(js|mjs|jsx|json|html)$/.test(name)) out.push(rel);
    }
  };
  ['src', 'scripts', 'api', 'public/games'].forEach(walk);
  for (const name of readdirSync(join(ROOT, 'public'))) if (/\.(js|html|json)$/.test(name)) out.push(`public/${name}`);
  return out;
}
const unitWord = (en) => {
  const all = UNITS.flatMap((u) => u.words).filter((w) => w.en === en);
  expect(all.length, en).toBeGreaterThan(0);
  return all.map((w) => w.he);
};
const twins = (() => { const w = { CDE_IC: () => '' }; new Function('window', read('public/games/letter-twins/l10n.js'))(w); return w.CDE_STRINGS; })();

describe('rules for every source file', () => {
  const files = sources();
  it('finds the sources', () => {
    expect(files.length).toBeGreaterThan(300);
    for (const f of ['src/utils/i18n-he.js', 'src/data/units.js', 'src/data/readingGlosses.js', 'scripts/trust-copy.mjs', 'public/games/three-blue-cats/data.js', 'public/unit-sheets.js']) expect(files).toContain(f);
  });
  it('no Hebrew maqaf anywhere: a plain hyphen after a prefix, a space inside a number', () => {
    const bad = files.filter((f) => read(f).includes(MAQAF));
    expect(bad).toEqual([]);
  });
  it('no damaged word', () => {
    const bad = files.filter((f) => /ממעוזר/.test(read(f)));
    expect(bad).toEqual([]);
  });
});

describe('the app, Hebrew', () => {
  it('privacy: the visit sources read "from an AI assistant"', () => {
    expect(he.privacyCookieDesc).toContain('כמה ביקורים הגיעו מעוזר AI, ממנוע חיפוש, מאתר אחר');
  });
  it('privacy: a plain hyphen before Sentry, COPPA and the email address', () => {
    expect(he.privacyThirdPartyDesc).toContain('נשלח ל-Sentry כדי שנוכל לתקן');
    expect(he.privacyDeleteDesc).toContain('לכל דבר אחר כתבו ל-info@childrendoenglish.com.');
    expect(he.privacyRightsTitle).toBe('הזכויות שלכם (GDPR ו-COPPA)');
    expect(he.privacyRightsErrors).toContain('דוחות שגיאה נשלחים ל-Sentry רק כשמשהו נשבר.');
    expect(he.privacyRightsWho).toContain('כתבו ל-info@childrendoenglish.com.');
    expect(he.privacyRightsRetention).toContain('דוחות שגיאה ב-Sentry נמחקים אחרי 90 יום.');
  });
  it('privacy: the sentence before the email address ends in a whole word, not in a loose letter', () => {
    expect(he.privacyContactDesc).toMatch(/, שלחו מייל אל$/);
  });
  it('word search box: the three dots come after the words', () => {
    expect(he.searchPlaceholder).toBe('חיפוש מילים...');
  });
  it('the bonus game line: one plays "in" a game', () => {
    expect(he.resultTryGame).toBe('בונוס: שחקו ב-{{name}}!');
  });
});

describe('textbook units, Hebrew meanings', () => {
  it('eleven to nineteen: two words with a space, as everywhere else on the site', () => {
    const want = { eleven: 'אחת עשרה', twelve: 'שתים עשרה', thirteen: 'שלוש עשרה', fourteen: 'ארבע עשרה', fifteen: 'חמש עשרה', sixteen: 'שש עשרה', seventeen: 'שבע עשרה', eighteen: 'שמונה עשרה', nineteen: 'תשע עשרה' };
    for (const [en, heWord] of Object.entries(want)) for (const got of unitWord(en)) expect(got, en).toBe(heWord);
  });
  it('because: the prefix carries its hyphen, as the other prefixes in the lists', () => {
    expect(unitWord('because')).toContain('כי, מפני ש-');
  });
});

describe('static pages', () => {
  it('Hebrew topic page: the link to the full list does not glue "the" onto a name of two words', () => {
    expect(SEO).toContain('listLabel: `לרשימה המלאה: כל <bdi dir="ltr">${words.length}</bdi> המילים בנושא ${hebrewName}, באנגלית ובעברית`');
    expect(SEO).not.toContain('מילות ה${hebrewName}');
  });
  it('Hebrew age page: the word-list links say English and Hebrew, and the level agrees with its adjective', () => {
    expect(SEO).toContain('} — רשימת מילים באנגלית ובעברית</a>`');
    expect(SEO).not.toContain('— רשימת מילים בעברית</a>');
    expect(SEO).toContain('רמת ${age.levelHe}, מותאמת לכיתות ${age.grades}');
  });
  it('Hebrew games page, Letter Twins: the letter pairs keep their order in a right-to-left line', () => {
    expect(SEO).toContain("desc: 'b או d?\\u200F m או w? רואים תמונה");
    expect(twins.he.sub.startsWith(`b או d?${RLM} m או w? <b>`)).toBe(true);
  });
  it('guide for Hebrew speakers: the fish example and the shared sport words are true', () => {
    expect(SEO).toContain('The Hebrew word <span lang="he" dir="rtl">דג</span> ("dag") sounds almost like the English "dog", but it means "fish"!');
    expect(SEO).not.toContain('Hebrew "dog"');
    expect(SEO).toContain('Shared vocabulary (tennis, golf, hockey)');
    expect(SEO).not.toContain('football, basketball, tennis');
  });
  it('unit pages and printed sheets: the bingo list is a list to call out, not a reading list', () => {
    for (const f of ['scripts/build-unit-pages.mjs', 'public/unit-sheets.js']) {
      expect(read(f), f).toContain('רשימת הקראה למורה');
      expect(read(f), f).not.toContain('רשימת קריאה');
    }
  });
  it('first reading: a story with two new sounds says so and gives a word for each', () => {
    expect(FIRST_READING_UI.sound).toBe('הצליל החדש: {s}, כמו ב-{w}');
    expect(FIRST_READING_UI.sounds).toBe('הצלילים החדשים: {s}, כמו ב-{w}');
    expect(PATTERN_SHOW.sh_ch).toEqual(['sh, ch', 'ship, chat']);
    expect(PATTERN_SHOW.th_ck).toEqual(['th, ck', 'bath, duck']);
    for (const [letters, words] of Object.values(PATTERN_SHOW)) expect(words.split(', ').length, letters).toBe(letters.split(', ').length);
    expect(read('scripts/build-first-reading-page.mjs')).toContain("letters.includes(',') ? U.sounds : U.sound");
  });
});

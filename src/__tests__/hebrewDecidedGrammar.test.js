// The Hebrew of the three grammar games and their rule pages as the owner decided it (2 January 2027): each changed line, word for
// word, so a later edit cannot bring back the old wording without this file failing; the grade label everywhere it stands; and no
// Hebrew maqaf after ו/ב/ל in any Hebrew string of these games and pages (a plain hyphen, as on the rest of the site).
// Who Is It? and Word in the Wall: hebrewDecidedWhoWall.test.js.
import { describe, it, expect } from 'vitest';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import vm from 'node:vm';
import { buildGrammarPages, GRAMMAR_TOPICS, grammarPath, UI } from '../../scripts/build-grammar-pages.mjs';

const ROOT = resolve(import.meta.dirname, '../..');
const PUB = join(ROOT, 'public');
const src = (f) => readFileSync(join(ROOT, f), 'utf8');
const strings = (g) => { const box = { window: {} }; vm.runInNewContext(src(`public/games/${g}/l10n.js`), box); return box.window.CDE_STRINGS; };
const topic = (id) => GRAMMAR_TOPICS.find((t) => t.id === id);
const GRADE = 'לכיתות ג׳–ו׳', OLD_GRADE = 'ד׳–ו׳';
// the three topics the owner read; later topics have their own grades (am / is / are: ד׳–ה׳)
const DECIDED = GRAMMAR_TOPICS.filter((t) => ['prepositions', 'pronouns', 'past-simple'].includes(t.id));

const dist = mkdtempSync(join(tmpdir(), 'cde-grammar-he-'));
const pages = new Map();
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
buildGrammarPages({ distDir: dist, publicDir: PUB, escapeHtml: esc, es: false, writePage: (path, html) => pages.set(path.slice(dist.length).replace(/index\.html$/, ''), html) });
rmSync(dist, { recursive: true, force: true });
const hePage = (id) => pages.get(grammarPath(topic(id), 'he'));
const B = (s) => `<bdi dir="ltr" lang="en">${s}</bdi>`;

describe('row 12: the grade label is ג׳–ו׳ wherever it stands', () => {
  it('the label of the three Hebrew rule pages, their titles and descriptions', () => {
    expect(UI.he.grade).toBe(GRADE); expect(DECIDED).toHaveLength(3);
    for (const t of DECIDED) {
      expect(t.he.title).toContain(`${GRADE}:`);
      expect(t.he.description).toContain(`${GRADE}:`);
      const html = hePage(t.id);
      expect(html).toContain(`<p class="lead">${GRADE}</p>`);
      expect(html).not.toContain(OLD_GRADE);
    }
  });
  it('the line under the grammar links on the Hebrew home page', () => {
    expect(src('scripts/hub/he-home.mjs')).toContain("'דקדוק לכיתות ג׳–ו׳: משחק ודף עבודה'");
  });
  it('no Hebrew text of these games, their pages or the home page line still says ד׳–ו׳', () => {
    for (const f of ['scripts/build-grammar-pages.mjs', 'scripts/hub/he-home.mjs', 'public/games/grammar-engine.js',
      ...['where-is-it', 'pronoun-swap', 'yesterday-i'].flatMap((g) => [`public/games/${g}/l10n.js`, `public/games/${g}/items.js`])]) {
      expect(src(f), f).not.toContain(OLD_GRADE);
    }
  });
});

describe('rows 13-17: the rule pages and the worksheet', () => {
  it('row 13: the word box of the worksheet', () => {
    expect(UI.he.sheet.wordBox).toBe('מחסן מילים:');
    expect(hePage('prepositions')).toContain('מחסן מילים:');
  });
  it('row 14: a plain hyphen (ו-, ב-, ל-) in the rule lines, glosses and descriptions', () => {
    expect(topic('prepositions').he.gloss.find(([en]) => en === 'under')[1]).toBe('מתחת ל-');
    expect(topic('pronouns').he.description).toBe(`כינויי גוף באנגלית (he, she, it, they ו-him, her, them) ${GRADE}: כלל קצר בעברית, משחק חינמי ודף עבודה להדפסה עם פתרונות.`);
    expect(topic('pronouns').he.rule[3]).toBe(`לחפצים: ${B('it')} (אחד) ו-${B('they / them')} (כמה): ${B('The car is new. → <b>It</b> is new.')}`);
    expect(topic('past-simple').he.description).toBe(`זמן עבר באנגלית (Past Simple) ${GRADE}: פעלים עם ed, שינויי כתיב, was ו-were. כלל קצר בעברית, משחק חינמי ודף עבודה להדפסה עם פתרונות.`);
  });
  it('row 15: Where Is It?, rule sentence 1', () => {
    expect(topic('prepositions').he.rule[0]).toBe(`מילת יחס של מקום אומרת <b>איפה</b> משהו נמצא. היא באה לפני שם העצם: ${B('The cat is <b>under</b> the table.')}`);
  });
  it('row 16: Where Is It?, rule sentence 2', () => {
    expect(topic('prepositions').he.rule[1]).toBe(`ב-${B('between')} משתמשים כשמשהו נמצא בין שני דברים: ${B('The ball is between the chair and the table.')}`);
  });
  it('row 17: Pronoun Swap, rule sentence 1', () => {
    expect(topic('pronouns').he.rule[0]).toBe(`כינוי גוף בא במקום שם עצם, כדי לא לחזור עליו: ${B('Tom is funny. → <b>He</b> is funny.')}`);
  });
  it('the words of the rules stand on the built pages as decided', () => {
    const text = (id) => hePage(id).replace(/<[^>]+>/g, '');
    expect(text('prepositions')).toContain('מילת יחס של מקום אומרת איפה משהו נמצא. היא באה לפני שם העצם: The cat is under the table.');
    expect(text('prepositions')).toContain('ב-between משתמשים כשמשהו נמצא בין שני דברים: The ball is between the chair and the table.');
    expect(text('pronouns')).toContain('כינוי גוף בא במקום שם עצם, כדי לא לחזור עליו: Tom is funny. → He is funny.');
  });
});

describe('rows 18-19: the games', () => {
  it('row 18: Pronoun Swap, the start screen and both task lines', () => {
    const he = strings('pronoun-swap').he;
    expect(he.sub).toBe('החליפו את המילים המסומנות בצבע בכינוי גוף: <bdi dir="ltr"><b>Tom</b> is tall → <b>He</b> is tall</bdi>. אחר כך מצאו את המילים שכינוי הגוף מחליף.');
    expect(he.sub.replace(/<[^>]+>/g, '')).toBe('החליפו את המילים המסומנות בצבע בכינוי גוף: Tom is tall → He is tall. אחר כך מצאו את המילים שכינוי הגוף מחליף.');
    expect(he.ask_subject).toBe('הקישו על כינוי הגוף שמחליף את המילים המסומנות בצבע');
    expect(he.ask_object).toBe('הקישו על כינוי הגוף שמחליף את המילים המסומנות בצבע');
    expect(JSON.stringify(he)).not.toContain('הצבועות');
  });
  it('row 19: Yesterday I, the end title', () => {
    const he = strings('yesterday-i').he;
    expect(he.allDone.replace(/<svg[\s\S]*?<\/svg>/g, '').trim()).toBe('אלופי ה-<bdi dir="ltr">Past Simple</bdi>!');
    expect(he.allDone.replace(/<[^>]+>/g, '').trim()).toBe('אלופי ה-Past Simple!');
  });
  it('row 14: Yesterday I, the tip with a plain hyphen', () => {
    expect(strings('yesterday-i').he.tip).toBe('טיפ: <bdi dir="ltr">yesterday</bdi>, <bdi dir="ltr">last week</bdi> ו-<bdi dir="ltr">two days ago</bdi> מסמנים עבר, ו-<bdi dir="ltr">now</bdi> מסמן הווה.');
  });
});

describe('no Hebrew maqaf after ו/ב/ל in any Hebrew string of the grammar games and pages (row 14)', () => {
  it.each(GRAMMAR_TOPICS.map((t) => t.game))('%s: every Hebrew string of the game', (g) => {
    for (const [k, v] of Object.entries(strings(g).he)) expect(String(v), `${g} ${k}`).not.toMatch(/[ובל]־/);
  });
  it('the three Hebrew rule pages as built, and the page texts', () => {
    for (const t of GRAMMAR_TOPICS) expect(hePage(t.id), t.id).not.toMatch(/[ובל]־/);
    expect(JSON.stringify(UI.he) + JSON.stringify(GRAMMAR_TOPICS.map((t) => t.he))).not.toMatch(/[ובל]־/);
    expect(src('scripts/build-grammar-pages.mjs')).not.toMatch(/[ובל]־/);
  });
});

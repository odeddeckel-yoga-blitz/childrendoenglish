// Grade pages /he/grade-1/ … /he/grade-6/ ("אנגלית לכיתה א׳–ו׳": every grade shows
// autocomplete demand, 10-31). Each maps OUR material to the grade: a practice set
// of our words at the matching Band I level (src/data/band1.js is a mapping of our
// words — the Ministry list is never reproduced), the textbook units tagged with
// that grade, the topic pages and games that fit, and the age page. Same body as
// the unit pages (wordSetKit).
import { wordSetKit } from './build-unit-pages.mjs';
import { join } from 'path';
import process from 'process';
import { gameForWordIds, gameFirstCard, gradeShelf, GRADE_SHELF_CSS } from './game-first.mjs';
import { HE_GAMEFIRST_HOLD } from './he-gamefirst-hold.mjs';
import { TNUFA6_HOLD, TNUFA_PATH } from '../src/data/tnufa6.js';
import { FIRST_READING_PATH, FIRST_READING_UI } from '../src/data/firstReadingUi.js';
const ROOT = new URL('..', import.meta.url).pathname;
// the same Hebrew 'play with these words' card the unit pages carry; none on pages whose title test is still reading (see the hold file)
const gameFirstFor = (path, ids, content, root = ROOT, opts) => HE_GAMEFIRST_HOLD.has(path) && process.env.CDE_GAMEFIRST_NOHOLD !== '1' ? '' : gameFirstCard(gameForWordIds(root, ids.filter(Boolean), opts), { lang: 'he', scope: 'category', content });

// grades 3-6: more games that fit the grade under the big card, four in all (see GRADE_SHELF)
const withShelf = (n, card) => { const row = gradeShelf(n, card.match(/data-game-first="([^"]+)"/)?.[1] || ''); return row ? `${card}<style>${GRADE_SHELF_CSS}</style>${row}` : card; };
const FIRST_READING = [FIRST_READING_PATH, FIRST_READING_UI.card]; // grades 1-2: ten stories a child can sound out
const GRADES = [
  { n: 1, he: 'א׳', band: 'pre', half: 0, age: 'ages-6-8', note: 'בכיתה א׳ מכירים את האותיות ואת המילים הראשונות באנגלית: שומעים, מצביעים על תמונה ומשחקים. אין צורך לקרוא כדי להתחיל.',
    links: [['/he/english-words/abc/', 'אותיות ה-ABC'], ['/he/english-words/numbers-1-100/', 'מספרים באנגלית'], ['/he/english-games/colors/', 'צבעים'], ['/he/english-games/animals/', 'חיות'], ['/games/sound-pairs/?lang=he', 'משחק: Sound Pairs'], FIRST_READING] },
  { n: 2, he: 'ב׳', band: 'pre', half: 1, age: 'ages-6-8', note: 'בכיתה ב׳ ממשיכים לבנות אוצר מילים בסיסי ומתחילים לחבר בין אותיות לצלילים — קוראים מילים קצרות כמו cat ו-dog.',
    links: [FIRST_READING, ['/games/read-it/?lang=he', 'משחק: Read It!'], ['/he/english-words/days-of-the-week/', 'ימות השבוע'], ['/he/english-words/family/', 'בני המשפחה'], ['/he/english-games/food/', 'אוכל'], ['/he/english-words/abc/', 'אותיות ה-ABC']] },
  { n: 3, he: 'ג׳', band: 'c1', half: 0, age: 'ages-9-10', note: 'בכיתה ג׳ לומדים אנגלית בבית הספר באופן מסודר: מילים מנושאים קרובים לילד, קריאה ראשונה וכתיבה של מילים.',
    links: [['/he/english-words/months/', 'חודשי השנה'], ['/he/english-games/school/', 'בית הספר'], ['/band-1/', 'רשימת Band I לפי נושאים'], ['/games/spelling-forge/?lang=he', 'משחק: Spelling Forge']] },
  { n: 4, he: 'ד׳', band: 'c1', half: 1, age: 'ages-9-10', note: 'בכיתה ד׳ אוצר המילים גדל, ומתרגלים מילים בתוך משפטים — הבנה, איות ושימוש.',
    links: [['/band-1/reading/', 'קטעי קריאה קצרים'], ['/band-1/', 'רשימת Band I לפי נושאים'], ['/he/english-games/sports/', 'ספורט'], ['/he/english-games/feelings/', 'רגשות'], ['/games/word-zapper/?lang=he', 'משחק: Word Zapper']] },
  { n: 5, he: 'ה׳', band: 'c2', half: 0, age: 'ages-11-12', note: 'בכיתה ה׳ מרחיבים את אוצר המילים לנושאים חדשים ומתרגלים קריאה וכתיבה של משפטים שלמים.',
    links: [['/band-1/reading/', 'קטעי קריאה קצרים'], ['/band-1/review/', 'מסלול חזרה על Band I'], ['/band-1/', 'רשימת Band I לפי נושאים'], ['/he/english-games/nature/', 'טבע'], ['/games/category-conveyor/?lang=he', 'משחק: Category Conveyor']] },
  { n: 6, he: 'ו׳', band: 'c2', half: 1, age: 'ages-11-12', note: 'בכיתה ו׳ סוגרים את אוצר המילים של בית הספר היסודי לקראת חטיבת הביניים — זה הזמן לחזרה מסודרת.',
    links: [['/band-1/reading/', 'קטעי קריאה קצרים'], ['/band-1/review/', 'מסלול חזרה על Band I'], ['/band-1/', 'רשימת Band I לפי נושאים'], ['/he/english-games/everyday/', 'חפצים יומיומיים'], ['/battle/', 'קרב כיתתי']] },
];
const PER_PAGE = 20;
export const GRADE_FOOTER_NOTE = 'ההתאמה לכיתות היא שלנו, לפי רמות Band I של המילים שלנו ולפי הכיתה של כל יחידה בספר. רשימת Band I של משרד החינוך אינה מועתקת לכאן.';
export const GRADE_LIST = GRADES.map(({ n, he }) => ({ n, he }));

// The grade page's word set (also the grade's printable week pack, scripts/build-week-packs.mjs).
export function gradeWords(n, { WORDS, BAND1_BY_ID }) {
  const g = GRADES.find((x) => x.n === n);
  const words = WORDS.filter((w) => BAND1_BY_ID[w.id] && w.exampleSentence);
  const level = words.filter((w) => BAND1_BY_ID[w.id] === g.band);
  const half = Math.ceil(level.length / 2);
  return (g.half ? level.slice(half) : level.slice(0, half)).slice(0, PER_PAGE);
}

export function buildGradePages({ SITE, distDir, writePage, escapeHtml, WORDS, collides, BAND1_BY_ID, BAND_CHIPS, UNITS, BOOKS, headterm, root }) {
  const kit = wordSetKit({ SITE, writePage, escapeHtml, WORDS, collides });
  const footerNote = GRADE_FOOTER_NOTE;
  const pages = [];
  for (const [i, g] of GRADES.entries()) {
    const path = `/he/grade-${g.n}/`;
    const set = gradeWords(g.n, { WORDS, BAND1_BY_ID })
      .map((w) => ({ en: w.word, he: w.hebrewTranslation, wordId: w.id, ex: w.exampleSentence, chip: BAND_CHIPS[g.band] }));
    const units = UNITS.filter((u) => !u.test && u.grade === g.he);
    const unitLinks = units.map((u) => `<a href="/units/${u.book}/unit-${u.unit}/"><bdi lang="en" dir="ltr">${escapeHtml(BOOKS[u.book].name)} Unit ${u.unit}${u.title ? `: ${escapeHtml(u.title)}` : ''}</bdi></a>`);
    const more = g.links.map(([href, label]) => `<a href="${href}">${escapeHtml(label).replace(/[A-Za-z][A-Za-z !]*[A-Za-z!]/g, (m) => `<bdi lang="en" dir="ltr">${m}</bdi>`)}</a>`);
    const nextG = GRADES[i + 1];
    // he-headterms test: headterm() returns these unchanged unless HE_HEADTERM_TEST is on (generate-seo-pages.js)
    const head = (headterm || ((p, title, description) => ({ title, description })))(path,
      `אנגלית לכיתה ${g.he} — מילים, תרגול ומשחקים בחינם | Children Do English`,
      `אנגלית לכיתה ${g.he}: ${set.length} מילים מותאמות לכיתה עם הגייה, תרגום ותרגול${units.length ? ', יחידות מהספר' : ''}, ומשחקים בעברית. חינם, בלי פרסומות ובלי הרשמה.`,
      { n: set.length });
    kit.setPage({
      dir: join(distDir, 'he', `grade-${g.n}`), path, test: false, footerNote,
      title: head.title,
      description: head.description,
      crumbItems: [['עברית', '/he/'], [`אנגלית לכיתה ${g.he}`, path]],
      navHtml: `<a href="/he/">עברית</a> › אנגלית לכיתה ${g.he}`,
      h1Html: `אנגלית לכיתה ${g.he}`,
      answer: `${g.note} למטה: ${set.length} מילים לכיתה ${g.he} עם הגייה ותרגום, ותרגול.`,
      listHeading: `מילים באנגלית לכיתה ${g.he}`,
      words: set,
      afterTable: `<div class="aligned grade-more">
        ${units.length ? `<p><strong>יחידות מהספר לכיתה ${g.he}:</strong> ${unitLinks.join(' · ')}</p>` : ''}
        ${g.n === 6 && !TNUFA6_HOLD ? `<p><a href="${TNUFA_PATH}">תרגול למבחן תנופה באנגלית</a></p>` : ''}
        <p><strong>עוד לכיתה ${g.he}:</strong> ${more.join(' · ')} · <a href="/he/english-games/${g.age}/">משחקים לפי גיל</a></p>
        <p class="grade-nav">${GRADES.map((x) => x.n === g.n ? `<strong>כיתה ${x.he}</strong>` : `<a href="/he/grade-${x.n}/">כיתה ${x.he}</a>`).join(' · ')}</p>
      </div>`,
      gameFirst: withShelf(g.n, gameFirstFor(path, set.map((w) => w.wordId), `grade_${g.n}`, root, { spelling: g.n > 2 })), // grade 1 says "no reading needed"
      practiceKey: `grade-${g.n}`,
      faqPairs: [
        [`מה לומדים באנגלית בכיתה ${g.he}?`, g.note],
        [`אילו מילים באנגלית מתאימות לכיתה ${g.he}?`, `למשל: ${set.slice(0, 8).map((w) => `${w.en} (${w.he})`).join(', ')}. כל המילים בטבלה בעמוד, עם הגייה ותרגול.`],
        ['האם זה בחינם?', 'כן. בלי הרשמה, בלי פרסומות ובלי להוריד אפליקציה — עובד בדפדפן במחשב, בטאבלט ובטלפון.'],
      ],
      sheetsName: `אנגלית לכיתה ${g.he}`,
      shareTitle: `אנגלית לכיתה ${g.he} — מילים עם הגייה ותרגול`,
      ctaUtm: `utm_medium=grade&amp;utm_content=${g.n}`,
      afterPractice: nextG ? `<p class="center"><a class="cta" href="/he/grade-${nextG.n}/">לכיתה ${nextG.he} ←</a></p>` : `<p class="center"><a class="cta" href="/band-1/review/">מסלול חזרה לפני חטיבת הביניים ←</a></p>`,
    });
    pages.push(path);
  }
  return pages.length;
}

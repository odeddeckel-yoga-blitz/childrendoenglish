// /he/: the hub in Hebrew. Title, description, heading and every text below the hub part are the ones the page had before
// 12-25 (it is found with them); the topics now open the Hebrew topic pages, and the word lists have their own row.
import { WORD_COUNT } from '../../src/data/wordCount.js';
import { STEP_COUNT } from '../../src/data/stepCount.js';
import { CATEGORIES } from '../../src/data/words.js';
import { HE_SEASONAL } from '../../src/data/heTopics.js';
import { TNUFA6_HOLD, TNUFA_PATH, TNUFA_UI } from '../../src/data/tnufa6.js';
import { FIRST_READING_PATH, FIRST_READING_UI } from '../../src/data/firstReadingUi.js';
import { DECODABLE_READERS } from '../../src/data/decodableReaders.js';
import { hubPage, esc, heb, breadcrumbLd, faqLd } from './shell.mjs';
import { homeBody } from './home.mjs';
import { grammarLinks } from '../build-grammar-pages.mjs';

const TITLE = 'לימוד אנגלית לילדים בחינם | Children Do English - אוצר מילים, חידונים ומשחקים';
const DESC = 'אפליקציה חינמית ללימוד אנגלית לילדים בגילאי 6-12. למעלה מ-500 מילים באנגלית עם תמונות, הגייה, משפטים ותרגום לעברית. ללא פרסומות, ללא רישום.';
const FAQ = [
  { q: 'האם האפליקציה באמת בחינם?', a: 'כן! Children Do English היא אפליקציה חינמית לחלוטין, ללא פרסומות, ללא רכישות בתוך האפליקציה וללא צורך בהרשמה.' },
  { q: 'לאיזה גיל מתאימה האפליקציה?', a: 'האפליקציה מתאימה לילדים בגילאי 6-12. המילים מחולקות לשלוש רמות קושי (מתחילים, ביניים ומתקדמים) כך שכל ילד יכול להתקדם בקצב שלו.' },
  { q: 'כמה מילים יש באפליקציה?', a: `האפליקציה כוללת למעלה מ-${WORD_COUNT} מילים באנגלית ב-13 קטגוריות שונות, כולל חיות, אוכל, צבעים, ביגוד, רגשות, טבע, ספורט ועוד.` },
  { q: 'האם יש תמיכה בעברית?', a: 'כן! כל מילה כוללת תרגום לעברית, וממשק האפליקציה זמין בעברית מלאה. האפליקציה נבנתה במיוחד עבור ילדים דוברי עברית שלומדים אנגלית.' },
  { q: 'איך הלמידה עובדת?', a: 'הילדים לומדים דרך חידוני תמונות, כרטיסיות, אתגרי שמע ומשחקי התאמה. האפליקציה משתמשת בשיטת חזרה מרווחת כדי לוודא שהמילים נשמרות בזיכרון לטווח ארוך.' },
  { q: 'האם האפליקציה עובדת ללא אינטרנט?', a: 'חלקית. אחרי הביקור הראשון האפליקציה נפתחת גם בלי אינטרנט, ואפשר לתרגל מילים שכבר תרגלתם במכשיר הזה. תמונות וצלילים חדשים, ורוב הדפים האחרים, צריכים חיבור.' },
  { q: 'אפשר ללמוד אנגלית במחשב?', a: 'כן. האתר עובד בדפדפן — במחשב, בטאבלט ובטלפון — בלי להוריד ובלי להתקין כלום. במחשב רואים את התמונות בגדול ושומעים את ההגייה ברמקולים.' },
  { q: 'האם כמה ילדים יכולים להשתמש באותו מכשיר?', a: 'כן! האפליקציה תומכת בפרופילים מרובים כך שכל אח או אחות יכולים לעקוב אחרי ההתקדמות שלהם בנפרד באותו מכשיר.' },
];
const HOW = [
  ['למידה עם תמונות', 'כל מילה מלווה בתמונה צבעונית שעוזרת לילדים לזכור את המשמעות בצורה ויזואלית.'],
  ['חידונים מהנים', 'חידוני תמונות, האזנה וקריאה, איות עם אותיות חסרות ומשחקי ארקייד — שהופכים את הלמידה למשחק.'],
  ['כרטיסיות לימוד', 'כרטיסיות אינטראקטיביות עם תמונה, הגייה, הגדרה ותרגום לעברית.'],
  ['חזרה מרווחת', 'מערכת חכמה שמחזירה מילים בדיוק לפני ששוכחים אותן, לשמירה בזיכרון לטווח ארוך.'],
  ['מסלול למידה מותאם', `כל קבוצה של 10 מילים עולה בסולם תרגול בן ${STEP_COUNT} שלבים, מכרטיסייה ראשונה ועד משחקי ארקייד, וכל ילד מתקדם בקצב שלו.`],
  ['תגים והישגים', 'הילדים אוספים תגים ועוקבים אחרי ההתקדמות, מה שמעודד אותם להמשיך ללמוד.'],
];
const STEPS = [
  ['בחרו קטגוריה', 'בחרו מתוך 13 קטגוריות כמו חיות, אוכל, צבעים, ספורט ועוד.'],
  ['למדו מילים חדשות', 'כל מילה מוצגת עם תמונה, הגייה, הגדרה, משפט לדוגמה ותרגום לעברית.'],
  ['התקדמו ואספו תגים', 'תרגלו עם חידונים, עקבו אחרי ההתקדמות ואספו תגים על ההישגים.'],
];
const COMPUTER = 'האתר עובד ישר מהדפדפן — בלי להוריד אפליקציה ובלי להתקין כלום. במחשב הילדים רואים את התמונות בגדול ושומעים את ההגייה ברמקולים; בטלפון ובטאבלט נוגעים בתמונה כדי לשמוע את המילה. ההתקדמות נשמרת במכשיר.';

/** ages: [{ slug, ages, grades }], names: Hebrew category names. */
export function heHomePage(ctx, { ages, names, site }) {
  const cards = (list) => `<div class="links">${list.map(([href, name, line]) => `<a href="${href}"><b>${heb(name)}</b><small>${heb(line)}</small></a>`).join('')}</div>`;
  const below = `<h2>אנגלית לילדים לפי גיל</h2>
<div class="chips" style="margin-top:12px">${ages.map((a) => `<a class="chip" href="/he/english-games/${a.slug}/"><span>${heb(`גילאי ${a.ages}`)}</span>&nbsp;<small>(${esc(a.grades)})</small></a>`).join('')}</div>
<h2>חומרים לכיתה ולבית</h2>
${cards([
    ['/units/', 'מילים לפי ספר ויחידה', 'Jet 1, Jet 2, Fantastic Five'],
    ['/band-1/', 'מילים לפי Band I', 'לפי נושאים, עם הגייה ותרגול'],
    ['/printable-flashcards/hebrew/', 'כרטיסיות להדפסה', 'עם תמונות ותרגום לעברית'],
    [FIRST_READING_PATH, FIRST_READING_UI.card, FIRST_READING_UI.cardSub.replace('{n}', DECODABLE_READERS.length)],
    ...(TNUFA6_HOLD ? [] : [[TNUFA_PATH, TNUFA_UI.landingName, TNUFA_UI.homeCardSub]]),
    ...HE_SEASONAL.map((t) => [`/he/english-words/${t.slug}/`, t.query, `${t.words.length} מילים לחג, עם הגייה ותרגול`]),
    ...grammarLinks('he').map((g) => [g.href, g.name, g.homeLine || 'דקדוק לכיתות ג׳–ו׳: משחק ודף עבודה']),
  ])}
<h2>רשימות מילים באנגלית ובעברית</h2>
<div class="mini">${CATEGORIES.map((c) => `<a href="/vocabulary/${c}/hebrew/">${heb(names[c])}</a>`).join('')}</div>
<div class="prose"><h2>איך הילדים שלכם ילמדו אנגלית?</h2>
<p>אפליקציה חינמית ללימוד אוצר מילים באנגלית לילדים בגילאי 6-12. עם תמונות, הגייה, משפטים לדוגמה ותרגום לעברית.</p>
${HOW.map(([h, p]) => `<h3>${heb(h)}</h3><p>${heb(p)}</p>`).join('\n')}
<h2>איך זה עובד?</h2>
${STEPS.map(([h, p], i) => `<h3><bdi dir="ltr">${i + 1}</bdi>. ${heb(h)}</h3><p>${heb(p)}</p>`).join('\n')}
<h2>לימוד אנגלית לילדים במחשב, בטאבלט ובטלפון</h2><p>${heb(COMPUTER)}</p>
<p><a class="btn" href="/new-player?lang=he&amp;utm_source=seo&amp;utm_medium=cta&amp;utm_content=hebrew_landing">התחילו ללמוד עכשיו</a></p></div>`;
  return hubPage({
    lang: 'he', path: '/he/', title: TITLE, description: DESC, first: 'row',
    alternates: [['en', '/'], ['he', '/he/'], ['es', '/es/'], ['x-default', '/']],
    schemas: [
      breadcrumbLd([['Home', '/'], ['עברית', '/he/']]),
      { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Children Do English', url: site, description: 'אפליקציה חינמית ללימוד אוצר מילים באנגלית לילדים בגילאי 6-12 עם חידוני תמונות, כרטיסיות ואתגרי שמע', applicationCategory: 'EducationalApplication', operatingSystem: 'Any', inLanguage: ['en', 'he'], offers: { '@type': 'Offer', price: '0', priceCurrency: 'ILS' }, audience: { '@type': 'EducationalAudience', educationalRole: 'student', suggestedMinAge: 6, suggestedMaxAge: 12 } },
      faqLd(FAQ),
    ],
    body: homeBody({
      ...ctx, lang: 'he', h1: 'לימוד אנגלית <span style="white-space:nowrap">לילדים —</span> בחינם ובכיף!', sharePath: '/he/', shareTitle: 'לימוד אנגלית לילדים', wordCount: WORD_COUNT,
      faq: FAQ.map((f) => ({ q: heb(f.q), a: heb(f.a) })), below,
      teachersNav: `<nav class="mini six" aria-label="לפי כיתה"><span><strong>לפי כיתה:</strong></span>${[1, 2, 3, 4, 5, 6].map((n) => `<a href="/he/grade-${n}/">${'אבגדהו'[n - 1]}׳</a>`).join('')}</nav><nav class="mini" id="teachers" aria-label="למורים"><span><strong>למורים:</strong></span><a href="/band-1/"><span>${heb('רשימת Band I')}</span></a><a href="/units/">יחידות לימוד</a><a href="/battle/?lang=he">קרב כיתתי</a><a href="/he/printables/">דפי עבודה</a><a href="/printable-flashcards/hebrew/">כרטיסיות להדפסה</a></nav>`,
    }),
  });
}

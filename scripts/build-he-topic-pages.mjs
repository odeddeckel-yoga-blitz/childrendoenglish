// Hebrew topic word pages: /he/english-words/ hub + /he/english-words/<slug>/
// (src/data/heTopics.js). Topics Hebrew searchers type as "<topic> באנגלית"
// that had no CDE page (autocomplete 10-31): days, months, family, numbers to
// 100, ABC. Same page body as the unit and Band I pages (wordSetKit): word table
// with 🔊, practice (hear / spell / dictation / sentence modes), cards, sheets.
import { join } from 'path';
import process from 'process';
import { mkdirSync } from 'fs';
import { wordSetKit } from './build-unit-pages.mjs';
import { gameForWordIds, gameFirstCard } from './game-first.mjs';
import { HE_GAMEFIRST_HOLD } from './he-gamefirst-hold.mjs';
const ROOT = new URL('..', import.meta.url).pathname;
// the same Hebrew 'play with these words' card the unit pages carry; none on pages whose title test is still reading (see the hold file)
const gameFirstFor = (path, ids, content) => HE_GAMEFIRST_HOLD.has(path) && process.env.CDE_GAMEFIRST_NOHOLD !== '1' ? '' : gameFirstCard(gameForWordIds(ROOT, ids.filter(Boolean)), { lang: 'he', scope: 'category', content });

// A024 (12-12): the page listed 29 numbers while people search for 11, 19, 50: a compact 1-100 grid (digits + English words), no new Hebrew beyond its heading.
const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
export const numberWord = (n) => (n === 100 ? 'one hundred' : n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : ''));
export function numbersGrid() {
  const items = Array.from({ length: 100 }, (_, i) => i + 1).map((n) => `<li><span class="num" dir="ltr">${n}</span> <span lang="en" dir="ltr">${numberWord(n)}</span></li>`).join('');
  return `<section class="aligned numbers-grid"><h2>כל המספרים מ-1 עד 100 באנגלית</h2><ol class="numbers-100" style="list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(9.5rem,1fr));gap:.35rem .75rem">${items}</ol></section>`;
}
import { LETTER_GROUPS, letterPackPath, groupName } from './build-he-packs-wave2.mjs';

// ABC page → the 5 printable letter packs (wave 2, idea I559)
const LETTER_PACK_ROW = `
      <p class="center pack-row">דפי עבודה לאותיות להדפסה, <bdi dir="ltr">4</bdi> עמודים עם דף פתרון: ${LETTER_GROUPS.map((g) => `<a href="${letterPackPath(g)}"><bdi lang="en" dir="ltr">${groupName(g)}</bdi></a>`).join(' · ')}</p>`;

export function heTopicWords(topic, byId) {
  return topic.words.map((w) => {
    const base = w.wordId ? byId.get(w.wordId) : null;
    if (w.wordId && !base) throw new Error(`heTopics ${topic.slug}: wordId '${w.wordId}' is not in words.js`);
    const en = w.en || base.word;
    const ex = w.ex || base.exampleSentence;
    const word = { en, he: w.he || base.hebrewTranslation, wordId: w.wordId, ex };
    // ABC: lead each sentence with its letter ("A is for apple."), our own line
    if (topic.letters) word.ex = `${en[0].toUpperCase()} is for ${en}.`;
    return word;
  });
}

// English names inside a Hebrew link label run LTR (same rule as the grade pages' "more" row)
const ltrNames = (escapeHtml, label) => escapeHtml(label).replace(/[A-Za-z][A-Za-z !]*[A-Za-z!]/g, (m) => `<bdi lang="en" dir="ltr">${m}</bdi>`);

// HE_SEASONAL (C028 Hanukkah): built like a topic, outside the "next topic" chain, listed first on the hub.
export function buildHeTopicPages({ SITE, distDir, writePage, escapeHtml, WORDS, collides, HE_TOPICS, HE_SEASONAL = [], headterm }) {
  const kit = wordSetKit({ SITE, writePage, escapeHtml, WORDS, collides });
  const { byId } = kit;
  const footerNote = 'רשימות המילים, התרגום והמשפטים הם שלנו. ההשמעה היא קול ממוחשב (TTS), אחיד לכל המילים.';
  const hubPath = '/he/english-words/';
  const pages = [...HE_SEASONAL.map((t) => [t, null, true]), ...HE_TOPICS.map((t, i) => [t, HE_TOPICS[i + 1], false])];
  for (const [t, nt, seasonal] of pages) {
    const path = `${hubPath}${t.slug}/`;
    const words = heTopicWords(t, byId);
    const sample = words.slice(0, 6).map((w) => w.en).join(', ');
    // he-headterms test: headterm() returns these unchanged unless HE_HEADTERM_TEST is on (generate-seo-pages.js)
    const head = (headterm || ((p, title, description) => ({ title, description })))(path,
      `${t.query} — ${words.length} מילים עם הגייה, תרגום ותרגול לילדים | Children Do English`,
      `${t.query} לילדים: ${words.length} מילים (${sample}…) עם הגייה, תרגום לעברית, משפט לדוגמה ותרגול. חינם, בלי פרסומות ובלי הרשמה.`,
      { n: words.length });
    kit.setPage({
      dir: join(distDir, 'he', 'english-words', t.slug), path, test: false, footerNote,
      title: head.title,
      description: head.description,
      crumbItems: [['עברית', '/he/'], ['מילים באנגלית לפי נושא', hubPath], [t.name, path]],
      navHtml: `<a href="/he/">עברית</a> › <a href="${hubPath}">מילים באנגלית לפי נושא</a> › ${escapeHtml(t.name)}`,
      h1Html: escapeHtml(t.query),
      answer: `${t.intro} לוחצים על כפתור ההשמעה כדי לשמוע, ומתרגלים למטה.`,
      listHeading: `${t.name} באנגלית: ${words.length} מילים`,
      words,
      afterTable: (t.slug === 'numbers-1-100' ? numbersGrid(escapeHtml) : '') + (t.games?.length
        ? `<div class="aligned grade-more"><p><strong>${t.gamesLabel || 'עוד משחקים לחופשה'}:</strong> ${t.games.map(([href, label]) => `<a href="${href}">${ltrNames(escapeHtml, label)}</a>`).join(' · ')}</p></div>`
        : ''),
      gameFirst: gameFirstFor(path, words.map((w) => w.wordId), `he_${t.slug}`),
      practiceKey: `he-${t.slug}`,
      faqPairs: [
        [`איך אומרים ${t.name} באנגלית?`, words.slice(0, 8).map((w) => `${w.he} = ${w.en}`).join(', ') + (words.length > 8 ? '… הרשימה המלאה בטבלה.' : '.')],
        ['איך מתרגלים?', 'לוחצים על כפתור ההשמעה ליד כל מילה כדי לשמוע אותה, ואז בוחרים תרגול: שומעים ובוחרים את הפירוש, כותבים מה ששומעים, הכתבה, משלימים משפט או בונים משפט.'],
        ['האם זה בחינם?', 'כן. בלי הרשמה, בלי פרסומות ובלי להוריד אפליקציה — עובד בדפדפן במחשב, בטאבלט ובטלפון.'],
      ],
      sheetsName: t.name,
      packRow: t.letters ? LETTER_PACK_ROW : '',
      shareTitle: `${t.query} — מילים עם הגייה ותרגול`,
      ctaUtm: `utm_medium=he_topic&amp;utm_content=${t.slug}`,
      afterPractice: nt
        ? `<p class="center"><a class="cta" href="${hubPath}${nt.slug}/">הנושא הבא: ${escapeHtml(nt.name)} ←</a></p>`
        : seasonal
          ? `<p class="center"><a class="cta" href="${hubPath}">עוד מילים באנגלית לפי נושא ←</a></p>`
          : `<p class="center"><a class="cta" href="/he/english-games/">עוד נושאים ומשחקים ←</a></p>`,
    });
  }
  // hub
  const dir = join(distDir, 'he', 'english-words');
  mkdirSync(dir, { recursive: true });
  const cards = [...HE_SEASONAL, ...HE_TOPICS].map((t) => `
        <a class="unit-card" href="${hubPath}${t.slug}/"><strong>${escapeHtml(t.query)}</strong><span>${t.words.length} מילים · ${escapeHtml(heTopicWords(t, byId).slice(0, 4).map((w) => w.en).join(', '))}…</span></a>`).join('');
  writePage(join(dir, 'index.html'), kit.shell({
    path: hubPath, test: false, footerNote,
    title: 'מילים באנגלית לפי נושא — ימות השבוע, חודשים, משפחה, מספרים ו-ABC | Children Do English',
    description: 'מילים באנגלית לילדים לפי נושא: ימות השבוע, חודשי השנה, בני המשפחה, מספרים עד 100 ואותיות ה-ABC, עם הגייה, תרגום ותרגול. חינם.',
    schemas: [kit.crumbs([['עברית', '/he/'], ['מילים באנגלית לפי נושא', hubPath]])],
    body: `
  <nav class="breadcrumb" aria-label="breadcrumb"><a href="/he/">עברית</a> › מילים באנגלית לפי נושא</nav>
  <header class="hero"><h1>מילים באנגלית לפי נושא</h1>
    <p class="answer">ימות השבוע, חודשי השנה, בני המשפחה, מספרים עד 100 ואותיות ה-<span lang="en" dir="ltr">ABC</span> — כל מילה עם הגייה, תרגום לעברית ומשפט לדוגמה, ותרגול בסוף כל עמוד.</p></header>
  <main class="container"><section class="section">
  <div class="unit-grid">${cards}
  </div>
  <p class="aligned">עוד נושאים עם תמונות ומשחקים: <a href="/he/english-games/">משחקים ללימוד אנגלית לילדים</a> · <a href="/band-1/">רשימת <bdi>Band I</bdi> לפי נושאים</a> · <a href="/units/">יחידות לימוד</a>.</p>
  </section></main>`,
  }));
  return HE_SEASONAL.length + HE_TOPICS.length + 1;
}

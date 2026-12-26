// Arabic trial (owner 12-22): /ar/units/<book>/unit-<n>/ for three textbook units. Arabic-speaking pupils in Israel use the
// same books and search for them ("امتحان انجليزي للصف الثالث jet 1 unit 2": 70 impressions in 28 days, no Arabic on the page).
// Own small shell and script (public/ar-unit.js): the Hebrew pages, their practice script and their reads stay untouched.
// Same content rules as units.js: the word list only, our own meanings, sentences, audio and pictures.
// The Arabic is machine-drafted and machine-checked; the page says so and gives an address for corrections.
import { join } from 'node:path';
import { existsSync, mkdirSync } from 'node:fs';
import { audioKey, ltrRun, UNIT_CSS } from './build-unit-pages.mjs';
import { clipFile } from '../src/data/clipVersions.js';
import { UNIT_GLOSSES_AR } from '../src/data/unit-glosses-ar.js';

export const AR_UNITS = [['jet-1', 1], ['jet-1', 2], ['fantastic-five', 1]];
export const arUnitPath = (book, unit) => `/ar/units/${book}/unit-${unit}/`;
const GRADE = { 'jet-1': 'للصف الثالث', 'fantastic-five': 'للصف الخامس' };

// Every Arabic sentence of the page and its script, in one place, so one check run can read them all. {x} = filled in.
export const AR = {
  // The title and description name the grade and call it practice for the exam: never the exam itself, never the book's or the school's.
  title: '{unit} {grade} – الكلمات وتدريب لامتحان الإنجليزية',
  heading: '{unit} – كلمات بالإنجليزية مع اللفظ والمعنى بالعربية',
  description: 'تدريب لامتحان الإنجليزية {grade}: كلمات {unit} مع اللفظ والمعنى بالعربية، واختبار قصير من إعدادنا للطباعة. ليس امتحان المدرسة. مجانًا وبدون تسجيل.',
  answer: 'كل كلمات الوحدة {grade} مع اللفظ بالإنجليزية والمعنى بالعربية. اضغطوا على زر الصوت لسماع الكلمة، ثم تدرّبوا في الأسفل.',
  units: 'وحدات الكتب', words: 'كلمات الوحدة', thPic: 'صورة', thSay: 'صوت', thAr: 'بالعربية', say: 'اسمعوا:',
  practice: 'تدريب: اسمعوا واختاروا', start: 'ابدؤوا', ask: 'ما معنى الكلمة التي سمعتموها؟', hear: 'اسمعوا مرة أخرى',
  right: 'صحيح!', wrong: 'الإجابة الصحيحة:', next: 'التالي', done: 'أحسنتم! عدد الإجابات الصحيحة: {a} من {b}', again: 'جولة أخرى',
  noscript: 'يلزم تفعيل JavaScript في المتصفح لاستخدام التدريب.',
  test: 'الاستعداد للامتحان: {unit}', testText: 'اختبار قصير من 10 أسئلة عن كلمات الوحدة. في كل طباعة أسئلة مختلفة، وورقة الإجابات منفصلة.',
  testBtn: 'طباعة اختبار قصير مع ورقة إجابات', testNote: 'هذا تدريب من إعدادنا، وليس امتحان المدرسة أو الكتاب.',
  sheet: 'اختبار قصير', key: 'ورقة الإجابات', partA: 'أ. اكتبوا الكلمة بالإنجليزية', partB: 'ب. ضعوا دائرة حول الكلمة الصحيحة',
  faqH: 'أسئلة شائعة', q1: 'ما الكلمات الموجودة في {unit}؟', a1: 'عدد الكلمات: {n}. من بينها: {list}. القائمة كاملة في الجدول.',
  q2: 'كيف نستعد لامتحان الإنجليزية في {unit}؟', a2: 'نسمع الكلمات في الجدول، ثم نتدرّب على "اسمعوا واختاروا"، ثم نطبع الاختبار القصير ونتحقق من الإجابات بورقة الإجابات.',
  q3: 'هل الموقع مجاني؟', a3: 'نعم. بدون تسجيل وبدون إعلانات، ويعمل في المتصفح على الحاسوب والجهاز اللوحي والهاتف.',
  q4: 'هل الموقع تابع لدار النشر {publisher}؟', a4: 'لا. موقع Children Do English غير تابع لدار النشر. نعرض قائمة الكلمات فقط للتدريب، بدون تمارين أو نصوص أو امتحانات من الكتاب.',
  more: 'وحدات أخرى', made: 'المعاني بالعربية تُرجمت آليًا وقد تحتوي على أخطاء. إذا وجدتم خطأ، اكتبوا إلينا: {mail}',
  about: 'عن الموقع', privacy: 'الخصوصية',
};
const SCRIPT_KEYS = ['start', 'ask', 'hear', 'right', 'wrong', 'next', 'done', 'again', 'sheet', 'key', 'partA', 'partB'];
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
// Latin runs inside Arabic text keep their own direction.
// Entities (&quot;) are left whole: wrapping their letters showed the code on the page (12-22, seen on a screenshot).
const bidi = (escaped) => escaped.replace(/&[a-z0-9#]+;|[A-Za-z0-9][A-Za-z0-9@.,'’ -]*[A-Za-z0-9]|[A-Za-z0-9]/gi, (m) => (m[0] === '&' ? m : ltrRun(m)));

/** Three wrong meanings per word, from the same unit: never one that shares a meaning with the right one. */
export function arOptions(words, collides, asWord) {
  const parts = (s) => s.replace(/\(.*?\)/g, '').split('،').map((x) => x.trim()).filter(Boolean);
  const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  return words.map((w) => {
    const ok = words.filter((o) => o !== w && !parts(o.ar).some((p) => parts(w.ar).includes(p)) && !collides(asWord(w), asWord(o)));
    return ok.sort((a, b) => hash(w.en + a.en) - hash(w.en + b.en)).filter((o, i, a) => a.findIndex((x) => x.ar === o.ar) === i).slice(0, 3).map((o) => o.ar);
  });
}

export function buildArUnits({ SITE, distDir, publicDir, writePage, escapeHtml: esc, WORDS, collides, BOOKS, UNITS }) {
  const byId = new Map(WORDS.map((w) => [w.id, w])), urls = [];
  const units = AR_UNITS.map(([book, unit]) => UNITS.find((u) => u.book === book && u.unit === unit));
  const nameOf = (u) => `${BOOKS[u.book].name} Unit ${u.unit}`;
  const icon = (n) => `<svg class="ic" aria-hidden="true" focusable="false" style="width:1.15em;height:1.15em;vertical-align:-.2em;flex:none"><use href="/icons.svg#i-${n}"/></svg>`;
  for (const u of units) {
    const unit = nameOf(u), path = arUnitPath(u.book, u.unit), grade = GRADE[u.book], publisher = BOOKS[u.book].publisher;
    const words = u.words.map((w) => {
      const ar = UNIT_GLOSSES_AR[w.en], audio = `/audio/${clipFile(audioKey(w.en))}`;
      if (!ar) throw new Error(`ar-units: no Arabic meaning for "${w.en}" (${unit})`);
      if (!existsSync(join(publicDir, audio.split('?')[0]))) throw new Error(`ar-units: no audio for "${w.en}"`);
      return { ...w, ar, audio, img: byId.get(w.wordId)?.imageUrl || null };
    });
    const asWord = (w) => (w.wordId ? byId.get(w.wordId) : { id: `u-${audioKey(w.en)}`, word: w.en, hebrewTranslation: w.he });
    const opts = arOptions(words, collides, asWord);
    const T = (k, v = {}) => fill(AR[k], { unit, grade, publisher, ...v });
    const H = (k, v) => bidi(esc(T(k, v)));
    const list = words.slice(0, 8).map((w) => `${w.en} (${w.ar})`).join('، ');
    const faq = [[T('q1'), T('a1', { n: words.length, list })], [T('q2'), T('a2')], [T('q3'), T('a3')], [T('q4'), T('a4')]];
    const schema = (o) => `  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...o }).replace(/</g, '\\u003c')}</script>`;
    const data = { t: Object.fromEntries(SCRIPT_KEYS.map((k) => [k, AR[k]])), unit, words: words.map((w, i) => ({ en: w.en, ar: w.ar, a: w.audio, id: w.wordId || null, o: opts[i] })) };
    const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(T('title'))}</title>
  <meta name="description" content="${esc(T('description'))}" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="${SITE}${path}" />
  <link rel="icon" type="image/png" href="/favicon.png" />
  <meta property="og:locale" content="ar_AR" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Children Do English" />
  <meta property="og:url" content="${SITE}${path}" />
  <meta property="og:title" content="${esc(T('title'))}" />
  <meta property="og:description" content="${esc(T('description'))}" />
  <meta property="og:image" content="${SITE}/og-image.png" />
${schema({ '@type': 'BreadcrumbList', itemListElement: [['Children Do English', '/'], [unit, path]].map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}${p}` })) })}
${schema({ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })}
  <style>${UNIT_CSS}
    #ar-sheet { display: none; }
    @media print { body.sheet > *:not(#ar-sheet) { display: none !important; } body.sheet #ar-sheet { display: block; } .ars-page { break-after: page; font-size: 13pt; } .ars-row { display: flex; gap: 0.4cm; margin-bottom: 0.5cm; align-items: baseline; } .ars-line { flex: 1; border-bottom: 1px solid #000; height: 0.7cm; } .ars-ar { min-width: 4cm; } .ars-en { direction: ltr; font-weight: 700; } .ars-opts { display: flex; gap: 0.9cm; direction: ltr; font-weight: 700; } }
  </style>
</head>
<body>
  <nav class="breadcrumb" aria-label="breadcrumb"><a href="/">${ltrRun('Children Do English')}</a> › ${ltrRun(esc(unit))}</nav>
  <header class="hero"><h1>${H('heading')}</h1><p class="answer">${H('answer')}</p>
    <p class="jump-row"><a class="jump-btn" href="#practice-h">${icon('play')} ${H('practice')}</a></p></header>
  <main class="container">
    <section class="section" aria-labelledby="words-h"><h2 id="words-h" class="section-title">${H('words')}</h2>
      <table class="words"><thead><tr><th scope="col"><span class="sr">${H('thPic')}</span></th><th scope="col">${ltrRun('English')}</th><th scope="col"><span class="sr">${H('thSay')}</span></th><th scope="col">${H('thAr')}</th></tr></thead><tbody>${words.map((w) => `
        <tr><td class="col-img">${w.img ? `<img src="${w.img}" alt="" width="56" height="56" loading="lazy" />` : ''}</td><td class="col-en" lang="en" dir="ltr">${esc(w.en)}${w.ex ? `<span class="ex">${esc(w.ex)}</span>` : ''}</td><td class="col-say"><button type="button" class="say" data-say="${w.audio}" aria-label="${esc(AR.say)} ${esc(w.en)}">${icon('volume-2')}</button></td><td class="col-ar">${esc(w.ar)}</td></tr>`).join('')}
      </tbody></table></section>
    <section class="section" aria-labelledby="practice-h"><h2 id="practice-h" class="section-title">${H('practice')}</h2>
      <div id="ar-practice" class="practice" aria-live="polite"><noscript><p>${H('noscript')}</p></noscript></div></section>
    <section class="section" aria-labelledby="test-h"><h2 id="test-h" class="section-title">${H('test')}</h2>
      <p class="center">${H('testText')}</p><p class="center"><button type="button" class="print-btn" id="ar-print">${icon('printer')} ${H('testBtn')}</button></p><p class="center sheet-hint">${H('testNote')}</p></section>
    <section class="section" aria-labelledby="faq-h"><h2 id="faq-h" class="section-title">${H('faqH')}</h2>
      <div class="faq">${faq.map(([q, a]) => `<div class="faq-item"><h3>${bidi(esc(q))}</h3><p>${bidi(esc(a))}</p></div>`).join('')}</div></section>
    <section class="section more" aria-labelledby="more-h"><h2 id="more-h" class="section-title">${H('more')}</h2>
      <div class="unit-grid">${units.filter((o) => o !== u).map((o) => `<a class="unit-card" href="${arUnitPath(o.book, o.unit)}"><strong>${ltrRun(esc(nameOf(o)))}</strong><span>${esc(GRADE[o.book])}</span></a>`).join('')}</div></section>
  </main>
  <footer class="footer"><p>${H('made', { mail: 'info@childrendoenglish.com' })}</p><p>${ltrRun(`&copy; ${new Date().getFullYear()} Children Do English`)} &middot; <a href="/about/" hreflang="en">${H('about')}</a> &middot; <a href="/privacy/" hreflang="en">${H('privacy')}</a> &middot; <a href="/image-credits/" hreflang="en" lang="en" dir="ltr">Image credits</a></p></footer>
  <div id="ar-sheet" aria-hidden="true"></div>
  <script type="application/json" id="ar-unit-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
  <script defer src="/ar-unit.js"></script>
</body>
</html>`;
    const dir = join(distDir, ...path.split('/').filter(Boolean));
    mkdirSync(dir, { recursive: true });
    writePage(join(dir, 'index.html'), html);
    urls.push(path);
  }
  return urls;
}

// Printable packs WAVE 2 under /he/printables/ (idea I559, 11-27), on wave 1's engine (scripts/build-week-packs.mjs):
//   (a) /he/printables/grade-1/, grade-2/ — the grade page's word set, simpler layout: 8 words, big type, every task
//       with a licensed picture (scripts/IMAGE_SOURCES.json), no tracing. 5 pages: cards · match word to picture ·
//       circle the word · the missing letter · answer key.
//   (b) /he/printables/<category>/ — 12 topic packs, wave 1's 5-page pack (cards, matching + letters, word search,
//       read and draw, key). The 12 = the live /he/english-games/<topic>/ topics ranked by 28-day app plays
//       (src/data/cde-stats.json, 11-26); colors is kept for its Hebrew search demand ("צבעים באנגלית", GSC 11-18),
//       clothing (lowest plays, no search demand) is left out. Each has a true Spanish twin (/es/fichas/<category>/,
//       the same topic pack in Spanish): reciprocal hreflang he ↔ es, no English twin exists.
//   (c) /he/printables/letters-a-e/ … letters-u-z/ — the alphabet in 5 groups, picture-free: letter cards, capital ↔
//       small letter, circle the letter, the first letter, sort the words; 4 pages with the key. Our own words (the
//       /he/english-words/abc/ word first, then our beginner words), each with its Piper clip (the build fails if a clip
//       is missing: a pack sends the child to the ABC page to hear them).
// Everything is built at build time with seeded shuffles, so each answer key comes from the same data as its sheets.
// Words, glosses and sentences are ours; no textbook exercise is copied. Wave 1 pages are not changed (the hub and the
// link lists aside). $0: no LLM call.
import { join } from 'path';
import { mkdirSync, existsSync } from 'fs';
import { heBidi, ltrRun, audioKey } from './build-unit-pages.mjs';
import { shuffle } from './build-worksheets.mjs';
import { printQrBlock } from './qr-svg.mjs';
import { gradeWords, GRADE_LIST, GRADE_FOOTER_NOTE } from './build-grade-pages.mjs';
import { packPage, pickPackWords, PACK_CSS, PACK_WORDS, hashOf, rng, derangeIdx, LETTERS } from './build-week-packs.mjs';

// ONE switch for every wave 2 page: false → noindex (so out of the sitemap too) and no hreflang lines.
export const HE_PACKS_WAVE2_INDEX = true;
// /es is frozen to 2026-12-31 (owner): no hreflang pair, and no head change on any /es page, until it is lifted.
// Restore (set true) after 12-31: both the he head and the es head lines come back together.
export const HE_PACKS_ES_HREFLANG = false;

export const EARLY_GRADES = [1, 2];
export const EARLY_WORDS = 8;     // cards, circle the word, the missing letter
export const EARLY_MATCH = 6;     // match word → picture
export const TOPIC_PACKS = ['animals', 'everyday', 'food', 'home', 'toys', 'transport', 'school', 'sports', 'feelings', 'nature', 'numbers', 'colors'];
export const LETTER_GROUPS = ['abcde', 'fghij', 'klmno', 'pqrst', 'uvwxyz'];
export const LETTER_FIRST = 8;    // "the first letter" rows
export const LETTER_SORT = 10;    // words to sort
export const CIRCLE_ROW = 12;     // letters in a "circle the letter" row
export const topicPackPath = (cat) => `/he/printables/${cat}/`;
export const letterPackPath = (g) => `/he/printables/letters-${g[0]}-${g[g.length - 1]}/`;
export const earlyPackPath = (n) => `/he/printables/grade-${n}/`;
export const groupName = (g) => `${g[0].toUpperCase()}–${g[g.length - 1].toUpperCase()}`;
const LEVEL_RANK = { beginner: 0, intermediate: 1, advanced: 2 };
// words a letter card should not lead with on a class sheet (they stay in the app)
const LETTER_SKIP = new Set(['underwear']);

// ---------- data (all pure; src/__tests__/hePacksWave2.test.js runs them for every pack) ----------

// (a) the grade's word set as pack items; a picture only when its licence is on record
export function earlyItems(n, { WORDS, BAND1_BY_ID, IMAGE_SOURCES }) {
  return gradeWords(n, { WORDS, BAND1_BY_ID }).map((w) => ({ en: w.word, gloss: w.hebrewTranslation, img: IMAGE_SOURCES[w.id] ? w.imageUrl : null, ex: w.exampleSentence }));
}
// grade 1: the first letter (the beginning sound, the picture says which word); grade 2: a vowel inside the word
// (or another inner letter when it has none). Never the whole word, always one blank.
export function earlyBlank(word, grade, seed) {
  if (grade === 1) return 0;
  const inner = [...word].map((c, i) => [c, i]).filter(([, i]) => i > 0);
  const vowels = inner.filter(([c]) => 'aeiou'.includes(c));
  const pool = vowels.length ? vowels : inner;
  return pool[Math.floor(rng(seed)() * pool.length)][1];
}
export function earlyPackData(id, items, grade) {
  const words = pickPackWords(items.filter((it) => it.img), EARLY_WORDS);
  if (words.length < EARLY_WORDS) throw new Error(`pack ${id}: only ${words.length} pictured words (needs ${EARLY_WORDS})`);
  const seed = hashOf(id);
  const match = shuffle(words, seed).slice(0, EARLY_MATCH);
  const right = derangeIdx(match.length, seed + 7).map((i) => match[i]);   // the pictures column, no picture on its word's row
  const circle = shuffle(words, seed + 13).map((w, i) => {
    const others = shuffle(words.filter((o) => o !== w), seed + 50 + i).slice(0, 2);
    const opts = shuffle([w, ...others], seed + 80 + i);
    return { ...w, opts: opts.map((o) => o.en.toLowerCase()), ok: opts.indexOf(w) };
  });
  const missing = shuffle(words, seed + 23).map((w, i) => {
    const k = w.en.toLowerCase(), pos = earlyBlank(k, grade, seed + 90 + i);
    return { ...w, pos, shown: [...k].map((c, j) => (j === pos ? null : c)) };
  });
  return { words, match, right, circle, missing };
}

// (b) a topic's items: our words of that category, easiest first (the Spanish twin's order), the set's order kept
export function topicItems(cat, WORDS) {
  return WORDS.filter((w) => w.category === cat && w.hebrewTranslation)
    .map((w, i) => ({ w, i })).sort((a, b) => LEVEL_RANK[a.w.level] - LEVEL_RANK[b.w.level] || a.i - b.i)
    .map(({ w }) => ({ en: w.word, gloss: w.hebrewTranslation, img: w.imageUrl, ex: w.exampleSentence }));
}

// (c) the words of a letter group: the ABC page's word first, then our beginner, then intermediate words that start with
// the letter (single words, 2–9 letters, no repeated word or gloss in the pack), up to 3 a letter. hasAudio(en) must be
// true for every word (a pack whose words have no clip is not built).
export function letterWords(group, { WORDS, abcIds, hasAudio }) {
  const byId = new Map(WORDS.map((w) => [w.id, w]));
  const seenW = new Set(), seenG = new Set();
  return [...group].map((L) => {
    const lead = abcIds.map((id) => byId.get(id)).filter((w) => w && w.word[0].toLowerCase() === L);
    const rest = WORDS.filter((w) => w.word[0] === L && w.level !== 'advanced').map((w, i) => ({ w, i }))
      .sort((a, b) => LEVEL_RANK[a.w.level] - LEVEL_RANK[b.w.level] || a.i - b.i).map(({ w }) => w);
    const words = [];
    for (const w of [...lead, ...rest]) {
      const en = w.word.toLowerCase();
      if (words.length >= 3 || !/^[a-z]{2,9}$/.test(en) || LETTER_SKIP.has(en) || seenW.has(en) || !w.hebrewTranslation || seenG.has(w.hebrewTranslation)) continue;
      if (!hasAudio(en)) continue;
      seenW.add(en); seenG.add(w.hebrewTranslation);
      words.push({ en, gloss: w.hebrewTranslation });
    }
    if (!words.length) throw new Error(`letters pack ${group}: no word with audio for ${L}`);
    return { L, words };
  });
}
// letters that look alike, so "circle the b" really asks the child to tell b from d
const LOOKALIKE = { b: 'dp', d: 'bq', p: 'qb', q: 'pg', m: 'nw', n: 'mh', u: 'nv', v: 'uy', w: 'mv', i: 'jl', j: 'ig', l: 'it', h: 'nb', a: 'oe', e: 'ca', o: 'ac', c: 'oe', g: 'qy', y: 'vg', t: 'fl', f: 'tk', k: 'hx', r: 'nv', s: 'zc', z: 'sx', x: 'kz' };
export function circleRow(L, seed) {
  const rnd = rng(seed);
  const count = 3 + Math.floor(rnd() * 2);   // 3 or 4 targets
  const at = new Set(shuffle([...Array(CIRCLE_ROW).keys()], seed + 1).slice(0, count));
  const pool = [...(LOOKALIKE[L] || '').repeat(3), ...'abcdefghijklmnopqrstuvwxyz'].filter((c) => c !== L);
  return [...Array(CIRCLE_ROW).keys()].map((i) => (at.has(i) ? L : pool[Math.floor(rnd() * pool.length)]));
}
export function letterPackData(id, per) {
  const seed = hashOf(id);
  const letters = per.map((x) => x.L);
  const small = derangeIdx(letters.length, seed + 7).map((i) => letters[i]);   // small letters column, none on its capital's row
  const circle = per.map((x, i) => ({ L: x.L, row: circleRow(x.L, seed + 100 + i * 7) }));
  // the first letter: one word a letter, then second words until LETTER_FIRST
  const firstPick = [...per.map((x) => x.words[0]), ...per.flatMap((x) => x.words.slice(1, 2))].slice(0, LETTER_FIRST);
  const first = shuffle(firstPick, seed + 13).map((w) => ({ ...w, shown: [null, ...w.en.slice(1)] }));
  // sort: only words the first-letter rows don't use (a word in both would print its own answer), every letter that
  // has one at least once; a letter with a single word (x) gets no box
  const rest = per.flatMap((x) => x.words).filter((w) => !firstPick.includes(w));
  const must = per.map((x) => rest.find((w) => w.en[0] === x.L)).filter(Boolean);
  const bank = shuffle([...must, ...rest.filter((w) => !must.includes(w))].slice(0, LETTER_SORT), seed + 29);
  const sortKey = letters.filter((L) => bank.some((w) => w.en[0] === L)).map((L) => ({ L, words: bank.filter((w) => w.en[0] === L).map((w) => w.en) }));
  return { per, letters, small, circle, first, bank, sortKey };
}

// ---------- pages ----------

const W2 = {
  print5: 'הדפסת החבילה (5 עמודים)', print4: 'הדפסת החבילה (4 עמודים)', practice: 'תרגול המילים באתר', tocH: 'מה יש בחבילה',
  name: 'שם:', date: 'תאריך:', keyH: 'דף פתרון', credit: 'תמונות: childrendoenglish.com/image-credits',
  qr: 'סרקו כדי לשמוע את המילים ולתרגל באתר — חינם, בלי הרשמה',
  early: {
    toc: ['כרטיסיות גדולות לגזירה', 'מתאימים מילה לתמונה', 'מקיפים את המילה הנכונה', 'האות החסרה', 'דף פתרון'],
    cardsH: 'כרטיסיות', cardsTask: 'גוזרים לאורך הקווים המקווקווים. מסתכלים על התמונה ואומרים את המילה באנגלית.',
    matchH: 'מתאימים מילה לתמונה', matchTask: 'מותחים קו מכל מילה באנגלית אל התמונה שלה.',
    circleH: 'מקיפים את המילה', circleTask: 'מסתכלים על התמונה ומקיפים את המילה הנכונה.',
    missH: 'האות החסרה', missTask1: 'מסתכלים על התמונה וכותבים את האות הראשונה של המילה.', missTask2: 'מסתכלים על התמונה וכותבים את האות החסרה.',
  },
  letters: {
    toc: ['כרטיסיות אותיות לגזירה', 'אות גדולה ואות קטנה, מקיפים את האות', 'האות הראשונה, ממיינים מילים', 'דף פתרון'],
    cardsH: 'כרטיסיות אותיות', cardsTask: 'גוזרים לאורך הקווים המקווקווים. בכל כרטיס: האות הגדולה, האות הקטנה ומילים שמתחילות בה.',
    matchH: 'אות גדולה ואות קטנה', matchTask: 'מותחים קו מכל אות גדולה אל אותה אות קטנה.',
    circleH: 'מקיפים את האות', circleTask: 'בכל שורה מקיפים את האות שבתחילת השורה, בכל פעם שהיא מופיעה.',
    firstH: 'האות הראשונה', firstTask: 'קוראים את המילה בעברית וכותבים באנגלית את האות הראשונה שחסרה.',
    sortH: 'ממיינים מילים', sortTask: 'כותבים כל מילה בתיבה של האות שבה היא מתחילה.',
    times: 'פעמים', hint: 'האותיות בחבילה:',
  },
};

const EARLY_CSS = `
    .ek-cards { display: grid; grid-template-columns: repeat(2, 1fr); border-top: 1.5px dashed #64748b; border-inline-start: 1.5px dashed #64748b; }
    .ek-card { border-bottom: 1.5px dashed #64748b; border-inline-end: 1.5px dashed #64748b; padding: 0.6rem; text-align: center; min-height: 11rem; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.3rem; break-inside: avoid; }
    .ek-card img { width: 110px; height: 110px; object-fit: cover; border-radius: 0.5rem; }
    .ek-en { font-size: 1.9rem; font-weight: 800; letter-spacing: 0.02em; } .ek-gl { color: #475569; font-size: 1.05rem; }
    .ek-cols { display: flex; justify-content: space-between; gap: 2rem; direction: ltr; }
    .ek-col { display: flex; flex-direction: column; gap: 0.7rem; }
    .ek-col.r { align-items: flex-end; }
    .ek-item { display: flex; align-items: center; gap: 0.6rem; font-size: 1.6rem; font-weight: 800; min-height: 84px; }
    .ek-item img { width: 84px; height: 84px; object-fit: cover; border-radius: 0.4rem; }
    .ek-item b { color: #2563eb; font-size: 1.1rem; min-width: 1.3rem; text-align: center; }
    .ek-grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem 1.5rem; }
    .ek-row { display: flex; align-items: center; gap: 0.7rem; break-inside: avoid; }
    .ek-row img { width: 80px; height: 80px; object-fit: cover; border-radius: 0.4rem; flex: none; }
    .ek-opts { display: flex; flex-wrap: wrap; gap: 0.3rem 1.1rem; direction: ltr; font-size: 1.5rem; font-weight: 700; }
    .ek-word { display: flex; gap: 0.25rem; direction: ltr; }
    .ek-lt { width: 2.1rem; height: 2.6rem; border-bottom: 2.5px solid #334155; text-align: center; font: 700 1.7rem/2.6rem ui-monospace, Menlo, monospace; }
    .ek-key li { font-size: 1.05rem; }
    @media (max-width: 560px) {
      .ek-grid2 { grid-template-columns: 1fr; } .ek-cols { gap: 0.75rem; } .ek-item { font-size: 1.25rem; }
      .ek-item img { width: 64px; height: 64px; } .ek-en { font-size: 1.5rem; }
    }
    @media print {
      .ek-card { min-height: 4.9cm; padding: 0.15cm; gap: 0.05cm; } .ek-card img { width: 2.7cm; height: 2.7cm; }
      .ek-en { font-size: 24pt; line-height: 1.15; } .ek-gl { font-size: 11pt; line-height: 1.3; }
      .ek-item { min-height: 2.6cm; font-size: 22pt; gap: 0.3cm; } .ek-item img { width: 2.5cm; height: 2.5cm; }
      .ek-col { gap: 0.45cm; }
      .ek-grid2 { grid-template-columns: 1fr 1fr; gap: 0.7cm 0.8cm; }
      .ek-row img { width: 2.6cm; height: 2.6cm; }
      .ek-opts { font-size: 20pt; } .ek-lt { font-size: 22pt; width: 1.1cm; height: 1.3cm; line-height: 1.3cm; }
      .ek-key ol { columns: 2; font-size: 12pt; } .ek-key li { break-inside: avoid; }
    }
`;
const LETTER_CSS = `
    .lk-cards { display: grid; grid-template-columns: repeat(3, 1fr); border-top: 1.5px dashed #64748b; border-inline-start: 1.5px dashed #64748b; }
    .lk-card { border-bottom: 1.5px dashed #64748b; border-inline-end: 1.5px dashed #64748b; padding: 0.6rem; text-align: center; min-height: 12rem; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.25rem; break-inside: avoid; }
    .lk-big { font: 800 3.6rem/1 ui-rounded, system-ui, sans-serif; direction: ltr; letter-spacing: 0.06em; color: #1e3a8a; }
    .lk-w { font-size: 1.05rem; } .lk-w b { font-weight: 800; }
    .lk-cols { display: flex; justify-content: space-around; gap: 2rem; direction: ltr; }
    .lk-col { display: flex; flex-direction: column; gap: 0.55rem; }
    .lk-col.r { align-items: flex-end; }
    .lk-item { display: flex; align-items: center; gap: 0.6rem; font: 800 1.8rem/1.2 ui-rounded, system-ui, sans-serif; }
    .lk-dot { width: 12px; height: 12px; border-radius: 50%; background: #1e293b; flex: none; }
    .lk-rows { display: flex; flex-direction: column; gap: 0.35rem; margin-top: 0.3rem; }
    .lk-key ul.lk-kc { list-style: none; padding: 0; } .lk-kc li { display: flex; align-items: center; gap: 1rem; }
    .lk-crow { display: flex; align-items: center; gap: 0.5rem; direction: ltr; flex-wrap: wrap; }
    .lk-crow .lk-t { font: 800 1.45rem ui-rounded, system-ui, sans-serif; color: #1e40af; min-width: 2.2rem; border-inline-end: 2px solid #94a3b8; }
    .lk-crow span.c { font: 700 1.35rem ui-monospace, Menlo, monospace; width: 1.7rem; text-align: center; }
    .lk-crow span.c.on { border: 2px solid #b45309; border-radius: 50%; background: #fde68a; }
    .lk-hint { direction: rtl; color: #334155; margin-bottom: 0.4rem; } .lk-hint bdi { font-weight: 800; letter-spacing: 0.25em; }
    .lk-first { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem 1.5rem; }
    .lk-frow { display: flex; align-items: center; gap: 0.6rem; } .lk-frow .gl { min-width: 5.5rem; color: #334155; }
    .lk-sort { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.6rem; direction: ltr; margin-top: 0.5rem; }
    .lk-box { border: 1.5px solid #64748b; border-radius: 0.5rem; min-height: 6.2rem; padding: 0.3rem 0.5rem; }
    .lk-box b { font: 800 1.4rem ui-rounded, system-ui, sans-serif; color: #1e40af; }
    .lk-bank { display: flex; flex-wrap: wrap; gap: 0.35rem 1.1rem; justify-content: center; direction: ltr; font-weight: 700; font-size: 1.15rem; margin: 0.3rem 0 0.2rem; }
    .lk-key ol, .lk-key ul { padding-inline-start: 1.5rem; margin-bottom: 0.5rem; } .lk-key h3 { font-size: 1rem; margin: 0.5rem 0 0.2rem; }
    .lk-key .lk-crow span.c { font-size: 1rem; width: 1.3rem; } .lk-key .lk-crow .lk-t { font-size: 1.05rem; }
    @media (max-width: 560px) {
      .lk-cards { grid-template-columns: repeat(2, 1fr); } .lk-first { grid-template-columns: 1fr; } .lk-sort { grid-template-columns: repeat(2, 1fr); }
      .lk-crow span.c { width: 1.1rem; font-size: 1rem; } .lk-crow { gap: 0.1rem; flex-wrap: nowrap; } .lk-crow .lk-t { min-width: 1.6rem; font-size: 1.2rem; } .lk-big { font-size: 2.8rem; }
    }
    @media print {
      .lk-card { min-height: 7.6cm; } .lk-big { font-size: 64pt; }
      .lk-item { font-size: 26pt; } .lk-col { gap: 0.3cm; }
      .lk-crow span.c { font-size: 18pt; width: 0.95cm; } .lk-crow .lk-t { font-size: 20pt; }
      .lk-first { grid-template-columns: 1fr 1fr; } .lk-sort { grid-template-columns: repeat(3, 1fr); } .lk-box { min-height: 3.6cm; }
      .lk-key .lk-crow span.c { font-size: 11pt; width: 0.6cm; } .lk-key .lk-crow .lk-t { font-size: 12pt; }
      .lk-crow span.c.on { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
`;

// Shared page frame for the (a) and (c) packs: the same hero, tools, contents list and shell as wave 1's packPage.
function framePage(kit, p, sheets, toc, printLabel, css) {
  const body = `
  <nav class="breadcrumb" aria-label="breadcrumb">${p.navHtml}</nav>
  <header class="hero"><h1>${p.h1Html}</h1>
    <p class="answer">${heBidi(p.intro)}</p></header>
  <main class="container">
    <div class="pk-tools"><button type="button" class="print-btn" data-print><svg class="ic" aria-hidden="true" focusable="false" style="width:1.15em;height:1.15em;vertical-align:-.2em;flex:none"><use href="/icons.svg#i-printer"/></svg> ${printLabel}</button><a class="cta" href="${p.backHref}">${W2.practice}</a></div>
    <div class="pk-toc"><h2>${W2.tocH}</h2><ol>${toc.map((x) => `<li>${x}</li>`).join('')}</ol></div>
${sheets}
  </main>
  <script defer src="/print-btn.js"></script>`;
  const dir = join(p.distDir, ...p.path.split('/').filter(Boolean));
  mkdirSync(dir, { recursive: true });
  kit.writePage(join(dir, 'index.html'), kit.shell({
    path: p.path, title: p.title, description: p.description, test: !HE_PACKS_WAVE2_INDEX, footerNote: p.footerNote, lang: 'he',
    schemas: [kit.crumbs(p.crumbItems)], body, css: PACK_CSS + css,
  }));
}
const sheetHead = (labelHtml, h, task, first = false) => `<div class="pk-head"><span class="pk-label">${labelHtml}</span><span lang="en" dir="ltr">childrendoenglish.com</span></div>
    ${first ? '' : `<div class="pk-name"><span>${W2.name}</span><span>${W2.date}</span></div>`}
    <h2>${h}</h2><p class="pk-task">${task}</p>`;
const num = (n) => `<bdi dir="ltr">${n}</bdi>.`; // the dot stays outside, or it lands on the wrong side of the number

function earlyPage(kit, escapeHtml, SITE, p, grade) {
  const t = W2.early, d = earlyPackData(p.id, p.items, grade);
  const en = (s) => `<bdi lang="en" dir="ltr">${escapeHtml(s)}</bdi>`;
  const img = (it, w) => `<img src="${it.img}" alt="${escapeHtml(it.en)}" width="${w}" height="${w}" loading="lazy" />`;
  const cards = d.words.map((it) => `<div class="ek-card">${img(it, 110)}<span class="ek-en" lang="en" dir="ltr">${escapeHtml(it.en.toLowerCase())}</span><span class="ek-gl">${escapeHtml(it.gloss)}</span></div>`).join('');
  const left = d.match.map((it, i) => `<div class="ek-item" data-n="${i + 1}" data-word="${escapeHtml(it.en)}"><b>${i + 1}</b><span lang="en">${escapeHtml(it.en.toLowerCase())}</span><span class="pk-dot"></span></div>`).join('');
  const right = d.right.map((it, i) => `<div class="ek-item" data-letter="${LETTERS[i]}" data-word="${escapeHtml(it.en)}"><span class="pk-dot"></span>${img(it, 84)}<b>${LETTERS[i]}</b></div>`).join('');
  const circle = d.circle.map((it, i) => `<div class="ek-row" data-word="${escapeHtml(it.en.toLowerCase())}" data-ok="${it.ok}"><b>${i + 1}.</b>${img(it, 80)}<span class="ek-opts">${it.opts.map((o) => `<span>${escapeHtml(o)}</span>`).join('')}</span></div>`).join('');
  const missing = d.missing.map((it, i) => `<div class="ek-row" data-word="${escapeHtml(it.en.toLowerCase())}" data-pos="${it.pos}"><b>${i + 1}.</b>${img(it, 80)}<span class="ek-word">${it.shown.map((ch) => `<span class="ek-lt">${ch || ''}</span>`).join('')}</span></div>`).join('');
  const keyMatch = d.match.map((it, i) => `<li data-n="${i + 1}" data-letter="${LETTERS[d.right.indexOf(it)]}">${en(it.en.toLowerCase())} → <b>${LETTERS[d.right.indexOf(it)]}</b></li>`).join('');
  const keyCircle = d.circle.map((it) => `<li>${en(it.opts[it.ok])}</li>`).join('');
  const keyMissing = d.missing.map((it) => `<li>${en(`${it.en.toLowerCase()} (${it.en.toLowerCase()[it.pos]})`)}</li>`).join('');
  const sheets = `
    <section class="pk-sheet first" id="pk-cards">${sheetHead(p.labelHtml, `${num(1)} ${t.cardsH}`, t.cardsTask, true)}
      ${printQrBlock(`${SITE}${p.backHref}`, W2.qr, 'rtl')}
      <div class="ek-cards">${cards}</div>
      <p class="pk-credit">${W2.credit}</p>
    </section>
    <section class="pk-sheet" id="pk-match">${sheetHead(p.labelHtml, `${num(2)} ${t.matchH}`, t.matchTask)}
      <div class="ek-cols"><div class="ek-col l">${left}</div><div class="ek-col r">${right}</div></div>
    </section>
    <section class="pk-sheet" id="pk-circle">${sheetHead(p.labelHtml, `${num(3)} ${t.circleH}`, t.circleTask)}
      <div class="ek-grid2">${circle}</div>
    </section>
    <section class="pk-sheet" id="pk-missing">${sheetHead(p.labelHtml, `${num(4)} ${t.missH}`, grade === 1 ? t.missTask1 : t.missTask2)}
      <div class="ek-grid2">${missing}</div>
    </section>
    <section class="pk-sheet pk-key ek-key" id="pk-key"><div class="pk-head"><span class="pk-label">${p.labelHtml}</span><span lang="en" dir="ltr">childrendoenglish.com</span></div>
      <h2>${W2.keyH}</h2>
      <h3>${num(2)} ${t.matchH}</h3><ol>${keyMatch}</ol>
      <h3>${num(3)} ${t.circleH}</h3><ol>${keyCircle}</ol>
      <h3>${num(4)} ${t.missH}</h3><ol>${keyMissing}</ol>
    </section>`;
  framePage(kit, p, sheets, t.toc, W2.print5, EARLY_CSS);
  return d;
}

function letterPage(kit, escapeHtml, SITE, p) {
  const t = W2.letters, d = letterPackData(p.id, p.per);
  const en = (s) => `<bdi lang="en" dir="ltr">${escapeHtml(s)}</bdi>`;
  const pair = (L) => `${L.toUpperCase()}${L}`;
  const cards = d.per.map((x) => `<div class="lk-card"><span class="lk-big">${pair(x.L)}</span>${x.words.slice(0, 2).map((w) => `<span class="lk-w"><b lang="en" dir="ltr">${escapeHtml(w.en)}</b> · ${escapeHtml(w.gloss)}</span>`).join('')}</div>`).join('');
  const left = d.letters.map((L, i) => `<div class="lk-item" data-n="${i + 1}" data-cap="${L.toUpperCase()}">${L.toUpperCase()}<span class="lk-dot"></span></div>`).join('');
  const right = d.small.map((L) => `<div class="lk-item" data-small="${L}"><span class="lk-dot"></span>${L}</div>`).join('');
  const crow = (c, key) => `<div class="lk-crow" data-letter="${c.L}" data-count="${c.row.filter((x) => x === c.L).length}"><span class="lk-t">${c.L}</span>${c.row.map((ch) => `<span class="c${key && ch === c.L ? ' on' : ''}">${ch}</span>`).join('')}</div>`;
  const hint = `<p class="lk-hint">${t.hint} <bdi dir="ltr">${d.letters.join(' ')}</bdi></p>`;
  const first = d.first.map((w, i) => `<div class="lk-frow" data-word="${escapeHtml(w.en)}"><b>${i + 1}.</b><span class="gl">${escapeHtml(w.gloss)}</span><span class="pk-word">${w.shown.map((ch) => `<span class="pk-lt">${ch || ''}</span>`).join('')}</span></div>`).join('');
  const bank = `<div class="lk-bank">${d.bank.map((w) => `<span>${escapeHtml(w.en)}</span>`).join('')}</div>`;
  const boxes = `<div class="lk-sort">${d.sortKey.map(({ L }) => `<div class="lk-box" data-letter="${L}"><b>${pair(L)}</b></div>`).join('')}</div>`;
  const keyMatch = d.letters.map((L) => `<li>${en(`${L.toUpperCase()} → ${L}`)}</li>`).join('');
  const keyFirst = d.first.map((w) => `<li data-word="${escapeHtml(w.en)}">${en(`${w.en} (${w.en[0]})`)}</li>`).join('');
  const keySort = d.sortKey.map((s) => `<li data-letter="${s.L}">${en(`${pair(s.L)}: ${s.words.join(', ')}`)}</li>`).join('');
  const keyCircle = d.circle.map((c) => `<li>${crow(c, true)} <span>${heBidi(`${c.row.filter((x) => x === c.L).length} ${t.times}`)}</span></li>`).join('');
  const sheets = `
    <section class="pk-sheet first" id="pk-cards">${sheetHead(p.labelHtml, `${num(1)} ${t.cardsH}`, t.cardsTask, true)}
      ${printQrBlock(`${SITE}${p.backHref}`, W2.qr, 'rtl')}
      <div class="lk-cards">${cards}</div>
    </section>
    <section class="pk-sheet" id="pk-match">${sheetHead(p.labelHtml, `${num(2)} ${t.matchH}`, t.matchTask)}
      <div class="lk-cols"><div class="lk-col l">${left}</div><div class="lk-col r">${right}</div></div>
      <h2>${num(3)} ${t.circleH}</h2><p class="pk-task">${t.circleTask}</p>
      <div class="lk-rows">${d.circle.map((c) => crow(c, false)).join('')}</div>
    </section>
    <section class="pk-sheet" id="pk-first">${sheetHead(p.labelHtml, `${num(4)} ${t.firstH}`, t.firstTask)}
      ${hint}<div class="lk-first">${first}</div>
      <h2>${num(5)} ${t.sortH}</h2><p class="pk-task">${t.sortTask}</p>
      ${bank}${boxes}
    </section>
    <section class="pk-sheet pk-key lk-key" id="pk-key"><div class="pk-head"><span class="pk-label">${p.labelHtml}</span><span lang="en" dir="ltr">childrendoenglish.com</span></div>
      <h2>${W2.keyH}</h2>
      <h3>${num(2)} ${t.matchH}</h3><ul>${keyMatch}</ul>
      <h3>${num(3)} ${t.circleH}</h3><ul class="lk-kc">${keyCircle}</ul>
      <h3>${num(4)} ${t.firstH}</h3><ol>${keyFirst}</ol>
      <h3>${num(5)} ${t.sortH}</h3><ul>${keySort}</ul>
    </section>`;
  framePage(kit, p, sheets, t.toc, W2.print4, LETTER_CSS);
  return d;
}

// The pack set every build makes (also what the unit test walks): [{ kind, id, path, ... }]
export function wave2Packs({ WORDS, BAND1_BY_ID, IMAGE_SOURCES, HE_TOPICS, hasAudio }) {
  const abcIds = HE_TOPICS.find((t) => t.slug === 'abc').words.map((w) => w.wordId);
  return [
    ...EARLY_GRADES.map((n) => ({ kind: 'early', n, id: `he-early-${n}`, path: earlyPackPath(n), items: earlyItems(n, { WORDS, BAND1_BY_ID, IMAGE_SOURCES }) })),
    ...TOPIC_PACKS.map((cat) => ({ kind: 'topic', cat, id: `he-topic-${cat}`, path: topicPackPath(cat), items: topicItems(cat, WORDS) })),
    ...LETTER_GROUPS.map((g) => ({ kind: 'letters', g, id: `he-letters-${g}`, path: letterPackPath(g), per: letterWords(g, { WORDS, abcIds, hasAudio }) })),
  ];
}

export function buildHePacksWave2({ SITE, distDir, publicDir, writePage, escapeHtml, WORDS, collides, BAND1_BY_ID, IMAGE_SOURCES, HE_TOPICS, CATEGORY_NAMES_HE, HE_TOPIC_QUERY, wordSetKit }) {
  const kit = { ...wordSetKit({ SITE, writePage, escapeHtml, WORDS, collides }), writePage };
  const hasAudio = (en) => existsSync(join(publicDir, 'audio', `${audioKey(en)}.mp3`));
  const hubHe = '/he/printables/', hubHeName = 'דפי עבודה להדפסה';
  const out = { early: [], topics: [], letters: [] };
  const twin = (cat) => `  <link rel="alternate" hreflang="he" href="${SITE}${topicPackPath(cat)}" />\n  <link rel="alternate" hreflang="es" href="${SITE}/es/fichas/${cat}/" />\n`;
  const topicNote = 'המילים, התרגום, המשפטים והתמונות הם של Children Do English.';
  const lettersNote = 'המילים והתרגום הם של Children Do English. ההשמעה באתר היא קול ממוחשב (TTS).';

  for (const pk of wave2Packs({ WORDS, BAND1_BY_ID, IMAGE_SOURCES, HE_TOPICS, hasAudio })) {
    if (pk.kind === 'early') {
      const g = GRADE_LIST.find((x) => x.n === pk.n);
      const d = earlyPage(kit, escapeHtml, SITE, {
        id: pk.id, path: pk.path, distDir, items: pk.items, footerNote: GRADE_FOOTER_NOTE,
        labelHtml: `כיתה ${g.he} · אנגלית`,
        title: `דפי עבודה באנגלית לכיתה ${g.he} להדפסה – עם תמונות | Children Do English`,
        description: `דפי עבודה באנגלית לכיתה ${g.he}: ${EARLY_WORDS} מילים עם תמונות גדולות — כרטיסיות, מתאימים מילה לתמונה, מקיפים את המילה והאות החסרה, עם דף פתרון. 5 עמודים, חינם, בלי הרשמה.`,
        h1Html: `דפי עבודה באנגלית לכיתה ${g.he} – חבילה לשבוע`,
        intro: `${EARLY_WORDS} מילים באנגלית לכיתה ${g.he}, עם תמונה גדולה לכל מילה, ב-5 עמודים להדפסה: כרטיסיות לגזירה, מתאימים מילה לתמונה, מקיפים את המילה הנכונה, משלימים את האות החסרה, ודף פתרון. אותיות גדולות ומעט מילים בכל עמוד.`,
        crumbItems: [['עברית', '/he/'], [hubHeName, hubHe], [`כיתה ${g.he}`, pk.path]],
        navHtml: `<a href="/he/">עברית</a> › <a href="${hubHe}">${hubHeName}</a> › כיתה ${g.he}`,
        backHref: `/he/grade-${pk.n}/`,
      }, pk.n);
      out.early.push({ path: pk.path, grade: g.he, n: d.words.length, sample: d.words.slice(0, 4).map((w) => w.en.toLowerCase()) });
    } else if (pk.kind === 'topic') {
      const name = CATEGORY_NAMES_HE[pk.cat] || pk.cat, query = HE_TOPIC_QUERY[pk.cat] || name;
      const all = WORDS.filter((w) => w.category === pk.cat).length;
      const d = packPage(kit, escapeHtml, SITE, {
        lang: 'he', id: pk.id, path: pk.path, distDir, items: pk.items, footerNote: topicNote, test: !HE_PACKS_WAVE2_INDEX,
        head: HE_PACKS_WAVE2_INDEX && HE_PACKS_ES_HREFLANG ? twin(pk.cat) : '',
        label: `נושא · ${name}`,
        title: `${query} באנגלית – דפי עבודה ותפזורת להדפסה, עם דף פתרון | Children Do English`,
        description: `דפי עבודה באנגלית בנושא ${name}: ${PACK_WORDS} מילים עם תמונות — כרטיסיות, התאמה, השלמת אותיות, תפזורת וקוראים ומציירים, עם דף פתרון. 5 עמודים, חינם, בלי הרשמה.`,
        h1Html: `${escapeHtml(query)} באנגלית – דפי עבודה להדפסה`,
        intro: `${PACK_WORDS} מילים באנגלית בנושא ${name}, עם התרגום לעברית, ב-5 עמודים להדפסה: כרטיסיות לגזירה, התאמה, השלמת אותיות, תפזורת, קוראים ומציירים, ודף פתרון למורה או להורה. את כל ${all} מילות הנושא, עם הגייה ומשחקים, יש בעמוד הנושא.`,
        crumbItems: [['עברית', '/he/'], [hubHeName, hubHe], [name, pk.path]],
        navHtml: `<a href="/he/">עברית</a> › <a href="${hubHe}">${hubHeName}</a> › ${escapeHtml(name)}`,
        backHref: `/he/english-games/${pk.cat}/`,
      });
      out.topics.push({ path: pk.path, cat: pk.cat, name, n: d.words.length, sample: d.words.slice(0, 4).map((w) => w.en) });
    } else {
      const gn = groupName(pk.g);
      const d = letterPage(kit, escapeHtml, SITE, {
        id: pk.id, path: pk.path, distDir, per: pk.per, footerNote: lettersNote,
        labelHtml: `אותיות · ${ltrRun(gn)}`,
        title: `אותיות באנגלית ${gn} – דפי עבודה להדפסה | Children Do English`,
        description: `דפי עבודה לאותיות באנגלית ${gn}: כרטיסיות אותיות, אות גדולה ואות קטנה, מקיפים את האות, האות הראשונה וממיינים מילים, עם דף פתרון. 4 עמודים בלי תמונות, חינם, בלי הרשמה.`,
        h1Html: `אותיות באנגלית ${ltrRun(gn)} – דפי עבודה להדפסה`,
        intro: `האותיות \u2066${gn}\u2069 באנגלית ב-4 עמודים להדפסה, בלי תמונות: כרטיסיות אותיות לגזירה, אות גדולה ואות קטנה, מקיפים את האות, האות הראשונה, ממיינים מילים, ודף פתרון. לכל אות מילים שלנו שמתחילות בה, עם התרגום לעברית; את ההגייה שומעים בעמוד האותיות.`,
        crumbItems: [['עברית', '/he/'], [hubHeName, hubHe], [`אותיות ${gn}`, pk.path]],
        navHtml: `<a href="/he/">עברית</a> › <a href="${hubHe}">${hubHeName}</a> › אותיות ${ltrRun(gn)}`,
        backHref: '/he/english-words/abc/',
      });
      out.letters.push({ path: pk.path, g: pk.g, name: gn, sample: d.per.map((x) => x.words[0].en) });
    }
  }

  // what the /he/printables/ hub shows (scripts/build-week-packs.mjs writes the hub)
  const card = (href, strong, span) => `
        <a class="unit-card" href="${href}"><strong>${strong}</strong><span>${span}</span></a>`;
  out.hubSections = (wave1Count) => ({
    title: 'דפי עבודה באנגלית להדפסה – לכל כיתה, יחידה, נושא ואות | Children Do English',
    description: `דפי עבודה באנגלית להדפסה לכיתות א׳–ו׳: ${wave1Count + out.early.length + out.topics.length + out.letters.length} חבילות — לפי כיתה, לפי יחידה בספר, לפי נושא ולפי אותיות, כל אחת עם דף פתרון. חינם, בלי הרשמה.`,
    answer: 'לכל כיתה מ-א׳ עד ו׳, לכל יחידה מהספר, ל-12 נושאים ולאותיות ABC: חבילה להדפסה עם כרטיסיות, תרגילים ודף פתרון. בכיתות א׳–ב׳ יש תמונות גדולות ומעט מילים בכל עמוד. מדפיסים מהדפדפן, בלי הרשמה.',
    before: `<h2 class="section-title" id="grades-1-2">כיתות א׳–ב׳: תמונות גדולות ומעט מילים</h2><div class="unit-grid">${out.early.map((x) => card(x.path, `חבילה לכיתה ${x.grade}`, heBidi(`${x.n} מילים: ${x.sample.join(', ')}…`))).join('')}
      </div>`,
    after: `<h2 class="section-title" id="topics">לפי נושא</h2><div class="unit-grid">${out.topics.map((x) => card(x.path, escapeHtml(x.name), heBidi(`${x.n} מילים: ${x.sample.join(', ')}…`))).join('')}
      </div>
  <h2 class="section-title" id="letters">אותיות באנגלית</h2><div class="unit-grid">${out.letters.map((x) => card(x.path, `אותיות ${ltrRun(x.name)}`, heBidi(`4 עמודים, בלי תמונות: ${x.sample.join(', ')}…`))).join('')}
      </div>`,
  });
  // reciprocal hreflang on the Spanish twin of a topic pack (only while the packs are indexable)
  out.esHead = (cat) => (HE_PACKS_WAVE2_INDEX && HE_PACKS_ES_HREFLANG && TOPIC_PACKS.includes(cat) ? twin(cat) : '');
  return out;
}

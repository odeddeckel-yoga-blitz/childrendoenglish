// I482: practice for the grade 6 national English test ("Tnufa", RAMA, 5 May 2027), Hebrew pages:
//   /he/tnufa-6-english/                 landing: what the test has (from the public spec), the 19 practices,
//                                        and this device's first-try score per practice (public/tnufa6.js)
//   /he/tnufa-6-english/words-<topic>/   8 picture → word items + 2 sentence gaps, our Band I words (word list after)
//   /he/tnufa-6-english/reading-<…>/     a 150-230-word text + 5 inference questions + a short writing task with
//                                        one model answer (owner 12-02), printable with a key
// Held (TNUFA6_HOLD): every page noindex,nofollow and linked from nowhere until the owner's Hebrew read + push OK.
//   /he/tnufa-6-english/phrases-<…>/     10 lexical-chunk gaps
// Data and every Hebrew line: src/data/tnufa6.js. Questions run on public/reading.js (the graded readers'
// runtime: wrong picks stay marked, the score counts first tries); data-keep="t6" makes it remember the score.
// The page shell, word table and Band I chips are the unit/Band I pages' own (wordSetKit, BAND_CHIPS).
import { join } from 'path';
import { mkdirSync, existsSync } from 'fs';
import { wordSetKit, heBidi, audioKey } from './build-unit-pages.mjs';
import { READING_CSS } from './build-reading-pages.mjs';
import { BAND_CHIPS } from './build-band1-pages.mjs';
import { printQrBlock } from './qr-svg.mjs';
import { clipFile } from '../src/data/clipVersions.js';
import { TNUFA6_HOLD, TNUFA_PATH, TNUFA_SPEC_URL, TNUFA_WORD_CHECKS, TNUFA_READINGS, TNUFA_PHRASE_SETS, TNUFA_UI as U } from '../src/data/tnufa6.js';

const hashOf = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const fill = (s, vars) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
const LETTERS = 'abcd';
export const t6WordCount = (r) => r.text.join(' ').split(/\s+/).filter((t) => /[A-Za-z0-9]/.test(t)).length;
// Options in a fixed hashed order (a rebuild keeps it, so the printed key always matches the page).
export const t6Order = (key, opts) => opts.map((o, j) => ({ o, ok: j === 0 })).sort((a, b) => hashOf(key + a.o) - hashOf(key + b.o));
const icon = (n) => `<svg class="ic" aria-hidden="true" focusable="false" style="width:1.15em;height:1.15em;vertical-align:-.2em;flex:none"><use href="/icons.svg#i-${n}"/></svg>`;

// The practice order: words, then readings, then phrases. kind + slug + Hebrew name + path.
export function t6Practices() {
  return [
    ...TNUFA_WORD_CHECKS.map((c) => ({ kind: 'words', item: c, slug: c.slug, name: fill(U.checkName, { name: c.he }) })),
    ...TNUFA_READINGS.map((r) => ({ kind: 'reading', item: r, slug: r.slug, name: fill(U.readingName, { title: r.title }) })),
    ...TNUFA_PHRASE_SETS.map((p) => ({ kind: 'phrases', item: p, slug: p.slug, name: fill(U.phrasesName, { name: p.he }) })),
  ].map((p) => ({ ...p, path: `${TNUFA_PATH}${p.slug}/` }));
}

// Throws on data a page can't be built from (run before anything is written).
export function t6Validate({ WORDS, BAND1_BY_ID, publicDir }) {
  const byId = new Map(WORDS.map((w) => [w.id, w]));
  const seen = new Set();
  const fail = (m) => { throw new Error(`tnufa6.js: ${m}`); };
  for (const c of TNUFA_WORD_CHECKS) {
    if (c.pics.length !== 8 || c.gaps.length !== 2) fail(`${c.slug}: needs 8 pictures + 2 gaps`);
    for (const id of [...c.pics, ...c.gaps.map((g) => g.id)]) {
      const w = byId.get(id);
      if (!w) fail(`${c.slug}: '${id}' is not in words.js`);
      if (!BAND1_BY_ID[id]) fail(`${c.slug}: '${id}' is not a Band I word`);
      if (seen.has(id)) fail(`${c.slug}: '${id}' is in two checks`);
      seen.add(id);
      if (publicDir && !existsSync(join(publicDir, w.imageUrl || '-'))) fail(`${c.slug}: no picture for '${id}'`);
    }
    for (const g of c.gaps) {
      if (g.s.split('___').length !== 2) fail(`${c.slug}: '${g.s}' needs exactly one ___`);
      if (g.opts[0] !== byId.get(g.id).word || new Set(g.opts).size !== 3) fail(`${c.slug}: gap '${g.id}' options`);
    }
  }
  for (const r of TNUFA_READINGS) {
    const n = t6WordCount(r);
    if (!((n >= 150 && n <= 180) || (n >= 200 && n <= 230))) fail(`${r.slug}: ${n} words (the spec's lengths are 150-180 or 200-230)`);
    if (r.questions.length !== 5) fail(`${r.slug}: needs 5 questions`);
    for (const q of r.questions) if (q.answer !== 0 || q.options.length !== 4 || new Set(q.options).size !== 4) fail(`${r.slug}: '${q.q}' needs 4 different options, answer 0`);
  }
  for (const p of TNUFA_PHRASE_SETS) {
    if (p.items.length !== 10) fail(`${p.slug}: needs 10 items`);
    for (const it of p.items) if (it.s.split('___').length !== 2 || it.opts.length !== 3 || new Set(it.opts).size !== 3) fail(`${p.slug}: '${it.s}'`);
  }
}

export function buildTnufa6Pages({ SITE, distDir, publicDir, writePage, escapeHtml, WORDS, collides, BAND1_BY_ID }) {
  t6Validate({ WORDS, BAND1_BY_ID, publicDir });
  const kit = wordSetKit({ SITE, writePage, escapeHtml, WORDS, collides });
  const byId = new Map(WORDS.map((w) => [w.id, w]));
  // Hebrew text → HTML: every English or number run sits in an LTR isolate (the graded readers' rule).
  const he = (s) => String(s).split(/([A-Za-z0-9](?:[A-Za-z0-9'’\-–]|[ ,.:·/&+](?=[ ,.:·/&+]*[A-Za-z0-9]))*)/)
    .map((p, i) => (i % 2 ? `<bdi dir="ltr">${escapeHtml(p)}</bdi>` : escapeHtml(p))).join('');
  const en = (s) => `<bdi lang="en" dir="ltr">${escapeHtml(s)}</bdi>`;
  // An English line with a gap: '___' → an underlined blank.
  const gapHtml = (s) => s.split('\n').map((line) => escapeHtml(line).replace('___', '<span class="gap"><span class="sr">___</span></span>')).join('<br>');
  const practices = t6Practices();
  const landingCrumb = [U.crumbHe, '/he/'];
  const crumbNav = (name) => `<a href="/he/">${U.crumbHe}</a> › <a href="${TNUFA_PATH}">${he(U.landingName)}</a> › ${name}`;
  const uiAttrs = (tryKey) => `data-lang="he" data-keep="t6" data-t-ok="${escapeHtml(U.right)}" data-t-try="${escapeHtml(U[tryKey])}" data-t-all="${escapeHtml(U.scoreAll)}" data-t-some="${escapeHtml(U.scoreSome)}"`;
  const optButtons = (key, opts) => `<div class="opts" lang="en" dir="ltr">${t6Order(key, opts).map((x) => `<button type="button" class="opt"${x.ok ? ' data-ok="1"' : ''}>${escapeHtml(x.o)}</button>`).join('')}</div>`;
  const nextLink = (i) => {
    const p = practices[i], nx = practices[i + 1];
    return nx && nx.kind === p.kind
      ? `<a class="cta" href="${nx.path}">${he(fill(U.next, { name: nx.name }))}</a>`
      : `<a class="cta" href="${TNUFA_PATH}">${he(U.backToLanding)}</a>`;
  };
  const write = (p, { title, description, body, css = '' }) => {
    mkdirSync(join(distDir, ...p.path.split('/').filter(Boolean)), { recursive: true });
    writePage(join(distDir, ...p.path.split('/').filter(Boolean), 'index.html'), kit.shell({
      path: p.path, test: TNUFA6_HOLD, footerNote: U.footerNote, title, description, css: T6_CSS + css,
      schemas: [kit.crumbs([landingCrumb, [U.landingName, TNUFA_PATH], [p.name, p.path]])],
      body,
    }));
  };
  const scoreLine = '<p class="score center" id="read-score" aria-live="polite" hidden></p>';

  practices.forEach((p, i) => {
    if (p.kind === 'words') {
      const c = p.item;
      const setIds = [...c.pics, ...c.gaps.map((g) => g.id)];
      // 3 options per picture: the word + 2 from the same check that can't be mixed up with it (collides())
      const picOpts = (id) => {
        const w = byId.get(id);
        const others = setIds.filter((o) => o !== id && !collides(w, byId.get(o))).sort((a, b) => hashOf(id + a) - hashOf(id + b)).slice(0, 2);
        return [w.word, ...others.map((o) => byId.get(o).word)];
      };
      const picQs = c.pics.map((id, n) => `<li class="q pic" data-q="${n}">
          <p class="qh">${he(U.picQ)}</p>
          <img src="${byId.get(id).imageUrl}" alt="${escapeHtml(fill(U.picAlt, { n: n + 1 }))}" width="200" height="200" loading="${n < 2 ? 'eager' : 'lazy'}" />
          ${optButtons(c.slug + id, picOpts(id))}
          <p class="fb" aria-live="polite"></p>
        </li>`);
      const gapQs = c.gaps.map((g, k) => `<li class="q" data-q="${c.pics.length + k}">
          <p class="qh">${he(U.gapQ)}</p>
          <p class="qt" lang="en" dir="ltr">${gapHtml(g.s)}</p>
          ${optButtons(c.slug + g.id, g.opts)}
          <p class="fb" aria-live="polite"></p>
        </li>`);
      const rows = setIds.map((id) => {
        const w = byId.get(id), chip = BAND_CHIPS[BAND1_BY_ID[id]];
        return `
            <tr>
              <td class="col-img"><img src="${w.imageUrl}" alt="${escapeHtml(w.word)}" width="56" height="56" loading="lazy" /></td>
              <td class="col-en" lang="en" dir="ltr">${escapeHtml(w.word)} <span class="chip ${chip.cls}" lang="en" dir="ltr">${escapeHtml(chip.label)}</span></td>
              <td class="col-say"><button type="button" class="say" data-say="/audio/${clipFile(audioKey(w.word))}" aria-label="השמעה: ${escapeHtml(w.word)}">${icon('volume-2')}</button></td>
              <td class="col-he">${escapeHtml(w.hebrewTranslation)}</td>
            </tr>`;
      }).join('');
      write(p, {
        title: fill(U.checkTitle, { name: c.he }),
        description: fill(U.checkDesc, { name: c.he }),
        body: `
  <nav class="breadcrumb" aria-label="breadcrumb">${crumbNav(he(c.he))}</nav>
  <header class="hero"><h1>${he(p.name)}</h1>
    <p class="answer">${he(U.checkAnswer)}</p></header>
  <main class="container"><section class="section reading t6" data-reading="t6-${c.slug}" ${uiAttrs('tryWords')}>
    <ol class="qs">${[...picQs, ...gapQs].join('')}</ol>
    ${scoreLine}
    <details class="t6-list"><summary>${he(U.listH)}</summary>
      <table class="words">
        <thead><tr><th scope="col"><span class="sr">תמונה</span></th><th scope="col"><bdi lang="en" dir="ltr">English</bdi></th><th scope="col"><span class="sr">השמעה</span></th><th scope="col">עברית</th></tr></thead>
        <tbody>${rows}
        </tbody>
      </table>
      <p class="aligned">${heBidi(U.listNote)}</p>
    </details>
    <p class="center"><a class="cta alt" href="/band-1/${c.band1}/">${he(U.moreWords)}</a></p>
    <p class="center">${nextLink(i)}</p>
  </section></main>
  <script src="/reading.js" defer></script>`,
      });
    } else if (p.kind === 'reading') {
      const r = p.item, w = t6WordCount(r);
      const qs = r.questions.map((q, n) => `<li class="q" data-q="${n}">
          <p class="qt" lang="en" dir="ltr"><span class="qn">${n + 1}.</span> ${escapeHtml(q.q)}</p>
          ${optButtons(r.slug + n, q.options)}
          <p class="fb" aria-live="polite"></p>
        </li>`).join('');
      const pq = r.questions.map((q, n) => `<li><p>${escapeHtml(q.q)}</p><p class="popts">${t6Order(r.slug + n, q.options).map((x, j) => `<span><b>${LETTERS[j]})</b> ${escapeHtml(x.o)}</span>`).join('')}</p></li>`).join('');
      const pkey = r.questions.map((q, n) => { const j = t6Order(r.slug + n, q.options).findIndex((x) => x.ok); return `<li data-key="${LETTERS[j]}"><b>${LETTERS[j]})</b> ${escapeHtml(q.options[0])}</li>`; }).join('');
      const paras = r.text.map((t) => `<p>${escapeHtml(t)}</p>`).join('');
      write(p, {
        title: fill(U.readingTitle, { title: r.title, tr: r.he }),
        description: fill(U.readingDesc, { type: r.typeHe, w }),
        css: READING_CSS,
        body: `
  <nav class="breadcrumb" aria-label="breadcrumb">${crumbNav(en(r.title))}</nav>
  <header class="hero"><h1>${en(r.title)} · ${escapeHtml(r.he)}</h1>
    <p class="answer">${he(fill(U.readingAnswer, { type: r.typeHe, w }))}</p></header>
  <main class="container"><section class="section reading t6" data-reading="t6-${r.slug}" ${uiAttrs('tryReading')}>
    <article class="rtext t6-text" lang="en" dir="ltr"><h2>${escapeHtml(r.title)}</h2>${paras}</article>
    <h2 class="section-title">${he(U.questionsH)}</h2>
    <ol class="qs">${qs}</ol>
    ${scoreLine}
    <section class="t6-write" aria-labelledby="t6-write-h">
      <h2 id="t6-write-h" class="section-title">${he(U.writeH)}</h2>
      <p class="t6-intro">${he(U.writeIntro)}</p>
      <p class="qt" lang="en" dir="ltr">${escapeHtml(r.write.task)}</p>
      <label class="sr" for="t6-w">${escapeHtml(U.writeLabel)}</label>
      <textarea id="t6-w" lang="en" dir="ltr" rows="3" autocomplete="off" spellcheck="false"></textarea>
      <details class="t6-model"><summary>${he(U.modelBtn)}</summary>
        <p class="qt" lang="en" dir="ltr">${escapeHtml(r.write.model)}</p>
        <p class="t6-note">${he(U.modelNote)}</p>
      </details>
    </section>
    <p class="center"><button type="button" class="print-btn" data-print>${icon('printer')} ${he(U.printBtn)}</button></p>
    <p class="center">${nextLink(i)}</p>
  </section></main>
  <div class="print-only">
    <section class="sheet psheet">
      <div class="name-line" dir="rtl"><span>${he(U.printName)}</span><span>${he(U.printDate)}</span></div>
      <div lang="en" dir="ltr"><h2>${escapeHtml(r.title)}</h2><div class="ptext">${paras}</div></div>
      <p class="task" dir="rtl">${he(U.printTask)}</p>
      <ol class="pq" lang="en" dir="ltr">${pq}</ol>
      <p class="task" dir="rtl">${he(U.printWrite)}</p>
      <p lang="en" dir="ltr"><b>${escapeHtml(r.write.task)}</b></p>
      <div class="wlines" aria-hidden="true"><span></span><span></span></div>
      ${printQrBlock(`${SITE}${p.path}`, he(U.printQr), 'rtl')}
    </section>
    <section class="sheet psheet key"><h2 dir="rtl">${he(U.answerKey)}: ${en(r.title)}</h2><ol lang="en" dir="ltr">${pkey}</ol><p dir="rtl"><b>${he(U.modelBtn)}:</b> ${en(r.write.model)}</p></section>
  </div>
  <script src="/reading.js" defer></script>
  <script src="/print-btn.js" defer></script>`,
      });
    } else {
      const s = p.item;
      const qs = s.items.map((it, n) => `<li class="q" data-q="${n}">
          <p class="qt" lang="en" dir="ltr"><span class="qn">${n + 1}.</span> ${gapHtml(it.s)}</p>
          ${optButtons(s.slug + n, it.opts)}
          <p class="fb" aria-live="polite"></p>
        </li>`).join('');
      write(p, {
        title: fill(U.phrasesTitle, { name: s.he }),
        description: fill(U.phrasesDesc, { name: s.he }),
        body: `
  <nav class="breadcrumb" aria-label="breadcrumb">${crumbNav(he(s.he))}</nav>
  <header class="hero"><h1>${he(p.name)}</h1>
    <p class="answer">${he(U.phrasesAnswer)}</p></header>
  <main class="container"><section class="section reading t6" data-reading="t6-${s.slug}" ${uiAttrs('tryPhrases')}>
    <ol class="qs">${qs}</ol>
    ${scoreLine}
    <p class="center">${nextLink(i)}</p>
  </section></main>
  <script src="/reading.js" defer></script>`,
      });
    }
  });

  // --- landing ---
  const card = (p, sub) => `
        <a class="unit-card t6-card" href="${p.path}" data-t6="t6-${p.slug}" data-name="${escapeHtml(p.name)}"><strong>${p.kind === 'reading' ? `${en(p.item.title)} · ${escapeHtml(p.item.he)}` : he(p.item.he)}</strong><span>${sub}</span><span class="t6-score" hidden></span></a>`;
  const group = (kind) => practices.filter((p) => p.kind === kind);
  const cards = {
    words: group('words').map((p) => card(p, `${he(fill(U.questionsN, { n: 10 }))} · ${heBidi(p.item.pics.slice(0, 4).map((id) => byId.get(id).word).join(', ') + '…')}`)).join(''),
    reading: group('reading').map((p) => card(p, `${escapeHtml(p.item.typeHe)} · ${he(fill(U.wordsN, { n: t6WordCount(p.item) }))}`)).join(''),
    phrases: group('phrases').map((p) => card(p, he(fill(U.questionsN, { n: p.item.items.length })))).join(''),
  };
  const li = (xs) => xs.map((x) => `<li>${he(x)}</li>`).join('');
  mkdirSync(join(distDir, ...TNUFA_PATH.split('/').filter(Boolean)), { recursive: true });
  writePage(join(distDir, ...TNUFA_PATH.split('/').filter(Boolean), 'index.html'), kit.shell({
    path: TNUFA_PATH, test: TNUFA6_HOLD, footerNote: U.footerNote, css: T6_CSS,
    title: U.landingTitle,
    description: U.landingDesc,
    schemas: [kit.crumbs([landingCrumb, [U.landingName, TNUFA_PATH]]), kit.faq(U.faq)],
    body: `
  <nav class="breadcrumb" aria-label="breadcrumb"><a href="/he/">${U.crumbHe}</a> › ${he(U.landingName)}</nav>
  <header class="hero"><h1>${he(U.landingH1)}</h1>
    <p class="answer">${he(U.landingAnswer)}</p>
    <p class="t6-cover">${he(U.coverLine)}</p></header>
  <main class="container">
  <p class="center t6-status" id="t6-status" data-t-done="${escapeHtml(U.doneLine)}" data-t-weak="${escapeHtml(U.weakLine)}" hidden></p>
  <section class="section" aria-labelledby="t6-words-h">
    <h2 id="t6-words-h" class="section-title">${he(U.wordsH)}</h2>
    <p class="t6-intro">${he(U.wordsIntro)}</p>
    <div class="unit-grid">${cards.words}
    </div>
  </section>
  <section class="section" aria-labelledby="t6-reading-h">
    <h2 id="t6-reading-h" class="section-title">${he(U.readingH)}</h2>
    <p class="t6-intro">${he(U.readingIntro)}</p>
    <div class="unit-grid">${cards.reading}
    </div>
  </section>
  <section class="section" aria-labelledby="t6-phrases-h">
    <h2 id="t6-phrases-h" class="section-title">${he(U.phrasesH)}</h2>
    <p class="t6-intro">${he(U.phrasesIntro)}</p>
    <div class="unit-grid">${cards.phrases}
    </div>
  </section>
  <section class="section t6-box" aria-labelledby="t6-verbs-h">
    <h2 id="t6-verbs-h" class="section-title">${he(U.verbsH)}</h2>
    <p>${he(U.verbsIntro)}</p>
    <p class="center"><a class="cta alt" href="/games/simon-says/">${he(U.verbsGame)}</a> <a class="cta alt" href="/printable-worksheets/action-verbs/">${he(U.verbsSheet)}</a></p>
  </section>
  <section class="section t6-box" aria-labelledby="t6-spec-h">
    <h2 id="t6-spec-h" class="section-title">${he(U.specH)}</h2>
    <p>${he(U.specIntro)}</p>
    <ul>${li(U.specItems)}</ul>
    <p class="center"><a class="cta alt" href="${TNUFA_SPEC_URL}" target="_blank" rel="noopener">${icon('file-text')} ${he(U.specLink)}</a></p>
  </section>
  <section class="section t6-box" aria-labelledby="t6-plan-h">
    <h2 id="t6-plan-h" class="section-title">${he(U.planH)}</h2>
    <ul>${li(U.planItems)}</ul>
  </section>
  <section class="section" aria-labelledby="faq-h">
    <h2 id="faq-h" class="section-title">שאלות נפוצות</h2>
    <div class="faq">${U.faq.map(([q, a]) => `
      <div class="faq-item"><h3>${he(q)}</h3><p>${he(a)}</p></div>`).join('')}
    </div>
  </section>
  </main>
  <script src="/tnufa6.js" defer></script>`,
  }));
  return practices.length + 1;
}

const T6_CSS = `
  .t6 .qs { list-style: none; padding: 0; display: grid; gap: 1rem; max-width: 640px; margin: 0 auto; }
  .t6 .q { background: #fff; border-radius: .9rem; padding: 1rem; box-shadow: 0 1px 3px rgba(0,0,0,.08); text-align: center; }
  .t6 .qh { font-weight: 700; color: #334155; margin-bottom: .5rem; }
  .t6 .qt { font-size: 1.15rem; font-weight: 700; text-align: left; margin-bottom: .6rem; line-height: 1.8; }
  .t6 .qn { color: #475569; margin-right: .25rem; }
  .t6 .pic img { display: block; width: 200px; height: 200px; max-width: 100%; object-fit: contain; background: #f8fafc; border-radius: .75rem; margin: 0 auto .7rem; }
  .t6 .gap { display: inline-block; min-width: 4.5em; border-bottom: 3px solid #6366f1; height: 1.2em; vertical-align: baseline; }
  .t6 .opts { display: grid; grid-template-columns: 1fr; gap: .5rem; }
  .t6 .opt { min-height: 48px; font-size: 1.1rem; font-weight: 600; text-align: left; padding: .5rem 1rem; border-radius: .7rem; border: 2px solid #cbd5e1; background: #f8fafc; color: #1e293b; cursor: pointer; font-family: inherit; }
  .t6 .pic .opt { text-align: center; }
  .t6 .opt.good { border-color: #059669; background: #d1fae5; }
  .t6 .opt.bad { border-color: #e11d48; background: #ffe4e6; }
  .t6 .opt:focus-visible { outline: 3px solid #f59e0b; outline-offset: 2px; }
  .t6 .fb { min-height: 1.4em; margin-top: .4rem; font-weight: 700; }
  .t6 .score { font-size: 1.2rem; font-weight: 900; margin: 1rem 0; }
  .t6-text h2 { font-size: 1.25rem; margin-bottom: .4rem; }
  .t6-text p { margin-bottom: .55rem; }
  .rtext.t6-text { font-size: 1.12rem; line-height: 1.75; }
  .t6-list { max-width: 640px; margin: 1.2rem auto 0; }
  .t6-list summary { font-weight: 800; color: #1e40af; cursor: pointer; justify-content: center; }
  .t6-list table { margin-top: .5rem; }
  .cta.alt { background: #fff; color: #1e40af; border: 2px solid #2563eb; }
  .t6-intro { text-align: center; color: #475569; max-width: 640px; margin: -.4rem auto 1rem; }
  .t6-card { position: relative; } .t6-card span { display: block; }
  .t6-card .t6-score { display: inline-block; margin-top: .3rem; font-weight: 800; color: #166534; background: #dcfce7; border-radius: 999px; padding: 0 .6rem; }
  .t6-card .t6-score[hidden] { display: none; }
  .t6-card.weak .t6-score { color: #9a3412; background: #ffedd5; }
  .t6-status { background: #fff; border-radius: .9rem; padding: .8rem 1rem; margin: 1.25rem auto 0; max-width: 640px; box-shadow: 0 1px 3px rgba(0,0,0,.08); font-weight: 700; }
  .t6-box { max-width: 720px; margin: 0 auto; }
  .t6-box ul { background: #fff; border-radius: .9rem; padding: 1rem 2.2rem 1rem 1.2rem; box-shadow: 0 1px 3px rgba(0,0,0,.08); }
  .t6-box li { margin-bottom: .45rem; }
  .t6-box > p { text-align: center; margin-bottom: .6rem; }
  .t6-cover { font-size: .95rem; color: #334155; margin-top: .5rem; }
  .hero .t6-cover { color: #fff; opacity: .95; } /* it sits on the blue header: grey was unreadable (seen 12-22) */
  .t6-write { max-width: 640px; margin: 1.5rem auto 0; }
  .t6-write textarea { width: 100%; font: inherit; font-size: 1.1rem; padding: .6rem .8rem; border: 2px solid #cbd5e1; border-radius: .7rem; background: #fff; color: #1e293b; }
  .t6-write textarea:focus-visible { outline: 3px solid #f59e0b; outline-offset: 2px; }
  .t6-model { margin-top: .7rem; background: #fff; border-radius: .9rem; padding: .7rem 1rem; box-shadow: 0 1px 3px rgba(0,0,0,.08); }
  .t6-model summary { font-weight: 800; color: #1e40af; cursor: pointer; min-height: 44px; display: flex; align-items: center; }
  .t6-note { color: #475569; font-size: .95rem; }
  .wlines span { display: block; border-bottom: 1px solid #94a3b8; height: 2.2em; }
`;

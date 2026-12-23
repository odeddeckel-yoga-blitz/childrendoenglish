// /he/first-reading/: the ten sound-it-out stories (src/data/decodableReaders.js) on ONE page, in the order of the Read It!
// sounds. One page, not ten: a story is about 30 words. Every word is checked by verify-decodable.mjs at build time.
// Tap a word = hear it (its /audio/cvc/ clip, else its sentence). Runtime: public/first-reading.js. No new beacon item.
import { join } from 'node:path';
import { existsSync, mkdirSync } from 'node:fs';
import { wordSetKit } from './build-unit-pages.mjs';
import { sentenceAudio } from './sentence-audio.mjs';
import { READING_CSS } from './build-reading-pages.mjs';
import { loadPhonicsUnits, verifyAll } from './verify-decodable.mjs';
import { DECODABLE_READERS, SIGHT_WORDS } from '../src/data/decodableReaders.js';
import { FIRST_READING_PATH, FIRST_READING_HOLD, FIRST_READING_UI as U, PATTERN_SHOW } from '../src/data/firstReadingUi.js';

export function storiesInOrder(units = loadPhonicsUnits()) {
  const at = (s) => units.findIndex((u) => u.id === s.upTo);
  return [...DECODABLE_READERS].sort((a, b) => at(a) - at(b));
}

const CSS = `${READING_CSS}
  .fr { background: #fff; border-radius: .9rem; padding: 1rem 1.1rem; margin: 0 auto 1.2rem; max-width: 640px; box-shadow: 0 1px 3px rgba(0,0,0,.08); scroll-margin-top: 1rem; }
  .fr h2 { text-align: left; font-size: 1.35rem; margin: 0 0 .2rem; }
  .fr .rtext { box-shadow: none; padding: .4rem 0; font-size: 1.55rem; }
  .fr .snt { display: block; }
  .fr .w { border-bottom: 0; } .fr .w.sel { background: #fde68a; }
  .fr .sub { color: #475569; margin: .15rem 0; }
  .fr-print { break-inside: avoid; margin-bottom: 8mm; } .fr-print p { font-size: 17pt; line-height: 1.7; margin: 1mm 0 2mm; }
  .fr-print h2, .fr-print p { text-align: left; } /* English on an RTL page printed right-aligned */
  .fr-draw { border: 1.5px solid #64748b; border-radius: 3mm; height: 58mm; }
  @media print { .fr-print:nth-of-type(2n+1):not(:first-of-type) { break-before: page; } }
`;

export function buildFirstReadingPage({ SITE, distDir, writePage, escapeHtml, WORDS, collides }) {
  const units = loadPhonicsUnits();
  const bad = verifyAll(DECODABLE_READERS, { units, sightWords: SIGHT_WORDS }).filter((r) => !r.pass);
  if (bad.length) throw new Error(`first-reading: not decodable: ${bad.map((r) => r.slug).join(', ')}`);
  const kit = wordSetKit({ SITE, writePage, escapeHtml, WORDS, collides });
  const stories = storiesInOrder(units), n = stories.length;
  const icon = (i) => `<svg class="ic" aria-hidden="true" focusable="false" style="width:1.15em;height:1.15em;vertical-align:-.2em;flex:none"><use href="/icons.svg#i-${i}"/></svg>`;
  const en = (s) => `<bdi lang="en" dir="ltr">${escapeHtml(s)}</bdi>`;
  const fill = (s, v = {}) => s.split(/(\{\w+\}|Read It!)/).map((p) => (p === 'Read It!' ? en(p) : /^\{/.test(p) ? v[p.slice(1, -1)] ?? '' : escapeHtml(p))).join('');
  const plain = (s) => s.replace('{n}', n);
  const wordSrc = (w) => (existsSync(join('public', 'audio', 'cvc', `${w}.mp3`)) ? `/audio/cvc/${w}.mp3` : null);
  const sentence = (s) => `<span class="snt" data-src="${sentenceAudio(s) || ''}">${s.split(/([A-Za-z]+)/).map((p, i) => (i % 2
    ? `<button type="button" class="w"${wordSrc(p.toLowerCase()) ? ` data-w="${wordSrc(p.toLowerCase())}"` : ''}>${escapeHtml(p)}</button>` : escapeHtml(p))).join('')}</span>`;
  const sections = stories.map((s) => {
    const [letters, word] = PATTERN_SHOW[s.upTo];
    return `
    <article class="fr" id="${s.slug}">
      <h2 lang="en" dir="ltr">${escapeHtml(s.title)}</h2>
      <p class="sub">${fill(U.sound, { s: en(letters), w: en(word) })}</p>
      <p class="sub">${fill(U.sight, { list: en(s.sight.join(', ')) })}</p>
      <div class="rtext" lang="en" dir="ltr">${s.text.map(sentence).join(' ')}</div>
      <button type="button" class="play-all" data-play>${icon('play')} <span>${escapeHtml(U.listen)}</span></button>
    </article>`;
  }).join('');
  const chips = stories.map((s) => `<a class="lvl" href="#${s.slug}" lang="en" dir="ltr">${escapeHtml(PATTERN_SHOW[s.upTo][0])}</a>`).join('');
  const print = stories.map((s) => `<section class="fr-print"><h2 lang="en" dir="ltr">${escapeHtml(s.title)}</h2><p lang="en" dir="ltr">${escapeHtml(s.text.join(' '))}</p><div dir="rtl">${escapeHtml(U.printDraw)}</div><div class="fr-draw"></div></section>`).join('');
  mkdirSync(join(distDir, 'he', 'first-reading'), { recursive: true });
  writePage(join(distDir, 'he', 'first-reading', 'index.html'), kit.shell({
    path: FIRST_READING_PATH, test: FIRST_READING_HOLD, footerNote: U.footerNote, lang: 'he', title: plain(U.title), description: plain(U.description),
    schemas: [kit.crumbs([['עברית', '/he/'], [U.h1, FIRST_READING_PATH]])], css: CSS,
    body: `
  <nav class="breadcrumb" aria-label="breadcrumb"><a href="/he/">עברית</a> › ${escapeHtml(U.h1)}</nav>
  <header class="hero"><h1>${escapeHtml(U.h1)}</h1><p class="answer">${fill(U.intro, { n: `<bdi dir="ltr">${n}</bdi>` })}</p></header>
  <main class="container"><section class="section" id="first-reading" data-t-play="${escapeHtml(U.listen)}" data-t-stop="${escapeHtml(U.stop)}">
    <p class="center"><strong>${escapeHtml(U.how)}</strong></p>
    <nav class="levels" aria-label="${escapeHtml(U.pick)}">${chips}</nav>
    <div class="read-tools"><button type="button" class="slow-tog" data-slow aria-pressed="false">${icon('turtle')} ${escapeHtml(U.slow)}</button></div>${sections}
    <p class="center"><a class="cta" href="/games/read-it/?lang=he">${fill(U.game)}</a></p>
    <p class="center"><button type="button" class="print-btn" data-print>${icon('printer')} ${escapeHtml(U.print)}</button></p>
    <p class="center"><a href="/band-1/reading/">${escapeHtml(U.more)}</a></p>
  </section></main>
  <div class="print-only"><div class="name-line" dir="rtl"><span>${escapeHtml(U.printName)}</span></div>${print}</div>
  <script src="/first-reading.js" defer></script>
  <script src="/print-btn.js" defer></script>`,
  }));
  return n;
}

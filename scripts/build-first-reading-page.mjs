// /he/first-reading/: the ten sound-it-out stories (src/data/decodableReaders.js) on ONE page, in the order of the Read It!
// sounds. One page, not ten: a story is about 30 words. Every word is checked by verify-decodable.mjs at build time. The look
// is the hub's (scripts/hub/shell.mjs). Tap a word = hear it (its /audio/cvc/ clip, else its sentence): public/first-reading.js.
import { join } from 'node:path';
import { existsSync, mkdirSync } from 'node:fs';
import { sentenceAudio } from './sentence-audio.mjs';
import { clipFile } from '../src/data/clipVersions.js';
import { loadPhonicsUnits, verifyAll } from './verify-decodable.mjs';
import { hubPage, esc, heb, crumbs, breadcrumbLd } from './hub/shell.mjs';
import { DECODABLE_READERS, SIGHT_WORDS } from '../src/data/decodableReaders.js';
import { FIRST_READING_PATH, FIRST_READING_UI as U, PATTERN_SHOW } from '../src/data/firstReadingUi.js';

export function storiesInOrder(units = loadPhonicsUnits()) {
  const at = (s) => units.findIndex((u) => u.id === s.upTo);
  return [...DECODABLE_READERS].sort((a, b) => at(a) - at(b));
}

const COLORS = ['#ffe9a3', '#c9efb8', '#d6ccff', '#ffc9b8', '#bfe6ff'];
const F = 'Fredoka,"Fredoka F","Trebuchet MS",Arial,sans-serif';
const CSS = `
.fr{background:var(--c);border-radius:24px;padding:16px 14px 18px;margin:18px 0 0;max-width:720px;scroll-margin-top:10px}
.fr h2{margin:0;font-size:26px}.fr .sub{margin:4px 0 0;color:var(--ink);font-size:16px}
.fr .txt{background:var(--card);border-radius:18px;padding:8px 8px 10px;margin:12px 0 14px;text-align:left}
.fr .snt{display:block;border-radius:12px;padding:0 2px}.fr .snt.on{background:#ffefb0}
.fr .fw{font:500 26px/1.15 ${F};color:var(--ink);background:none;border:0;border-radius:10px;min-width:30px;min-height:46px;padding:4px 3px;cursor:pointer}
.fr .fw:hover{background:#fff3cf}.fr .fw.sel{background:var(--sun)}
.fr .btn{width:100%;gap:10px;font-size:20px;min-height:52px}.btn .ic{width:1em;height:1em;flex:none}.playing .ic{display:none}
.fr-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;max-width:720px;margin:0 0 8px}.fr-tools p{margin:0;font-weight:500}.chips a.chip{min-width:52px;padding:0 14px;justify-content:center}
.fr-end{display:flex;flex-direction:column;align-items:flex-start;gap:14px;margin-top:26px}
@media(max-width:359px){main h1{font-size:27px;margin-top:4px}main .lead{margin-bottom:10px}.fr{margin-top:12px}}
.print-only{display:none}
@media print{.wrap{padding:0}main>:not(.print-only),.skip{display:none!important}body{background:#fff}.print-only{display:block}@page{size:A4 portrait;margin:12mm}
.fr-name{margin-bottom:6mm;border-bottom:1.5px solid #64748b;width:70mm}.fr-print{break-inside:avoid;margin-bottom:8mm}.fr-print h2{margin:0;font-size:18pt}.fr-print h2,.fr-print .en{text-align:left}.fr-print .en{font:500 17pt/1.6 ${F};margin:1mm 0 2mm;color:#000}.fr-draw{border:1.5px solid #64748b;border-radius:3mm;height:56mm}.fr-print:nth-of-type(2n+1):not(:first-of-type){break-before:page}}`;

export function buildFirstReadingPage({ distDir, writePage }) {
  const units = loadPhonicsUnits();
  const bad = verifyAll(DECODABLE_READERS, { units, sightWords: SIGHT_WORDS }).filter((r) => !r.pass);
  if (bad.length) throw new Error(`first-reading: not decodable: ${bad.map((r) => r.slug).join(', ')}`);
  const stories = storiesInOrder(units), n = stories.length;
  const plain = (s) => s.replace('{n}', n);
  const icon = (i) => `<svg class="ic" aria-hidden="true" focusable="false"><use href="/icons.svg#i-${i}"/></svg>`;
  const en = (s) => `<bdi lang="en" dir="ltr">${esc(s)}</bdi>`;
  // the parts around {s} {w} {list} are Hebrew; what goes in is English and keeps its own direction
  const fill = (s, v) => s.split(/(\{\w+\})/).map((p) => (/^\{/.test(p) ? en(v[p.slice(1, -1)]) : heb(p))).join('');
  const clip = (w) => (existsSync(join(import.meta.dirname, '..', 'public', 'audio', 'cvc', `${w}.mp3`)) ? `/audio/${clipFile(`cvc/${w}`)}` : null);
  // a word is a button together with the full stop after it, so no gap opens before the stop
  const word = (p) => { const src = clip(p.toLowerCase().replace(/[^a-z]/g, '')); return `<button type="button" class="fw"${src ? ` data-w="${src}"` : ''}>${esc(p)}</button>`; };
  const sentence = (s) => { const src = sentenceAudio(s); if (!src) throw new Error(`first-reading: no recording of "${s}"`); return `<span class="snt" data-src="${src}">${s.split(' ').map(word).join(' ')}</span>`; };
  const cards = stories.map((s, i) => {
    const [letters, example] = PATTERN_SHOW[s.upTo];
    return `<article class="fr" id="${s.slug}" style="--c:${COLORS[i % COLORS.length]}"><h2 lang="en" dir="ltr" style="text-align:left">${esc(s.title)}</h2>
<p class="sub">${fill(letters.includes(',') ? U.sounds : U.sound, { s: letters, w: example })}</p>
<p class="sub">${fill(U.sight, { list: s.sight.join(', ') })}</p>
<div class="txt" lang="en" dir="ltr">${s.text.map(sentence).join(' ')}</div>
<button type="button" class="btn" data-play>${icon('play')}<span>${esc(U.listen)}</span></button></article>`;
  }).join('\n');
  const chips = stories.map((s) => `<a class="chip" href="#${s.slug}" lang="en" dir="ltr">${esc(PATTERN_SHOW[s.upTo][0])}</a>`).join('');
  const print = stories.map((s) => `<section class="fr-print"><h2 lang="en" dir="ltr">${esc(s.title)}</h2><p class="en" lang="en" dir="ltr">${esc(s.text.join(' '))}</p><div>${esc(U.printDraw)}</div><div class="fr-draw"></div></section>`).join('');
  mkdirSync(join(distDir, 'he', 'first-reading'), { recursive: true });
  writePage(join(distDir, 'he', 'first-reading', 'index.html'), hubPage({
    lang: 'he', path: FIRST_READING_PATH, title: plain(U.title), description: plain(U.description), head: `  <style>${CSS}\n  </style>\n`,
    schemas: [breadcrumbLd([['עברית', '/he/'], [U.h1, FIRST_READING_PATH]])],
    body: `${crumbs('he', [['/he/', 'עברית'], [null, heb(U.h1)]])}
<h1>${heb(U.h1)}</h1>
<p class="lead">${heb(U.how)}</p>
<div id="first-reading" data-t-play="${esc(U.listen)}" data-t-stop="${esc(U.stop)}">
<div class="fr-tools"><p id="fr-pick">${heb(U.pick)}:</p><button type="button" class="chip" data-slow aria-pressed="false">${heb(U.slow)}</button></div>
<nav class="chips" aria-labelledby="fr-pick">${chips}</nav>
${cards}
</div>
<div class="fr-end"><a class="btn" href="/games/read-it/?lang=he"><span>${heb(U.game)}</span></a>
<button type="button" class="btn alt" data-print>${icon('printer')}&nbsp;<span>${heb(U.print)}</span></button>
<a class="share" href="/band-1/reading/">${heb(U.more)}</a></div>
<div class="prose" style="margin-top:22px"><p>${heb(plain(U.intro))}</p><p>${heb(U.footerNote)}</p></div>
<div class="print-only"><div class="fr-name">${esc(U.printName)}</div>${print}</div>
<script src="/first-reading.js" defer></script>
<script src="/print-btn.js" defer></script>`,
  }));
  return n;
}

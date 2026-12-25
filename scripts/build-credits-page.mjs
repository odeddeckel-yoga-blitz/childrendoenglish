#!/usr/bin/env node
// /image-credits/ (owner 11-04: the site credited none of its Wikimedia Commons photos; CC BY / BY-SA require the
// author, the licence and a link). Built from scripts/IMAGE_SOURCES.json — one row per word image:
//   { source: 'wikimedia-commons', title, url, author, licence, licenceUrl }   a Commons file
//   { source: 'twemoji', licence: 'CC BY 4.0', author: 'Twitter, Inc and other contributors' }
//   { source: 'fluent-emoji', licence: 'MIT', author: 'Microsoft' }               Fluent Emoji 3D (owner 11-07)
//   { source: 'own', licence: 'own work' }                                       drawn/generated here
//   { source: 'pixabay', title: tags, url: photo page, author, licence: 'Pixabay Content License', licenceUrl }  (owner 11-08)
// Also credits the computer voices (Jenny (Dioco) + public-domain Piper voices, public/audio/VOICE-LICENCES.md) and the Lucide interface icons (ISC). Runs in `npm run build` after generate-seo-pages.js.
// `html` and `counts` are exported so src/__tests__/imageCredits.test.js can check the page without a dist build;
// the file is written only when this script is run directly.
import { readFileSync, writeFileSync, mkdirSync, existsSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { WORDS } from '../src/data/words.js';
import { PAGES_HOLD } from '../src/data/pagesHold.js';

const SITE = 'https://childrendoenglish.com';
import { pageLd } from './page-ld.mjs';
// a path, not a URL object: vitest's jsdom environment swaps the global URL class (imageCredits.test.js imports this)
const SRC = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'IMAGE_SOURCES.json'), 'utf8'));
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const safeUrl = (u) => (/^https:\/\//.test(u || '') ? esc(u) : '');
const words = [...WORDS].sort((a, b) => a.word.localeCompare(b.word));

const commons = words.filter((w) => SRC[w.id]?.source === 'wikimedia-commons');
const twemoji = words.filter((w) => SRC[w.id]?.source === 'twemoji');
const own = words.filter((w) => SRC[w.id]?.source === 'own');
const fluent = words.filter((w) => SRC[w.id]?.source === 'fluent-emoji');
const pixabay = words.filter((w) => SRC[w.id]?.source === 'pixabay');
// Photos added before sources were recorded (source 'unknown', the frozen 11-05 legacy list) have no row below, so
// the intro gives their count instead of implying that every picture is covered.
const untraced = words.filter((w) => SRC[w.id]?.source === 'unknown');
const one = untraced.length === 1;
// A held word has no /vocabulary/ page yet (pagesHold.js): name it without a link.
const wordLink = (w) => (PAGES_HOLD.has(w.id) ? `<span class="w">${esc(w.word)}</span>` : `<a class="w" href="/vocabulary/${esc(w.category)}/${esc(w.id)}/">${esc(w.word)}</a>`);

const row = (w) => {
  const s = SRC[w.id];
  const title = esc(String(s.title || '').replace(/^File:/, ''));
  const file = safeUrl(s.url) ? `<a href="${safeUrl(s.url)}" rel="nofollow">${title}</a>` : title;
  const lic = safeUrl(s.licenceUrl) ? `<a href="${safeUrl(s.licenceUrl)}" rel="nofollow license">${esc(s.licence)}</a>` : esc(s.licence);
  return `<li>${wordLink(w)}: ${file} by ${esc(s.author) || 'unknown author'}, ${lic}</li>`;
};
const list = (ws) => ws.map((w) => (PAGES_HOLD.has(w.id) ? esc(w.word) : `<a href="/vocabulary/${esc(w.category)}/${esc(w.id)}/">${esc(w.word)}</a>`)).join(', ');
const pxRow = (w) => {
  const s = SRC[w.id], page = safeUrl(s.url);
  return `<li>${wordLink(w)}: ${page ? `<a href="${page}" rel="nofollow">photo</a>` : 'photo'} by ${esc(s.author) || 'unknown author'} on Pixabay</li>`;
};

// No word has an emoji picture since 12-25 (owner). Were one added again, it must still be credited.
const emojiHtml = twemoji.length + fluent.length === 0 ? '' : `    <h2>Emoji artwork (${twemoji.length + fluent.length})</h2>
    <p><a href="https://github.com/twitter/twemoji" rel="nofollow">Twemoji</a> by Twitter, Inc and other contributors, licensed under
      <a href="https://creativecommons.org/licenses/by/4.0/" rel="nofollow license">CC BY 4.0</a>: ${list(twemoji)}.
      <a href="https://github.com/microsoft/fluentui-emoji" rel="nofollow">Fluent Emoji</a> (3D) by Microsoft, licensed under the MIT License: ${list(fluent)}.</p>

`;
export const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Image Credits | Children Do English</title>
  <meta name="description" content="Credits and licences for the photos, illustrations and icons used on Children Do English." />
  <meta name="robots" content="noindex, follow" />
  <link rel="canonical" href="${SITE}/image-credits/" />
  <link rel="icon" type="image/png" href="/favicon.png" />
  <script defer src="/land-beacon.js"></script>
  ${pageLd({ name: 'Image Credits | Children Do English', description: 'Credits and licences for the photos, illustrations and icons used on Children Do English.', path: '/image-credits/', kids: false })}
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, sans-serif; background: #eff6ff; color: #1e293b; line-height: 1.6; }
    .header { background: #2563eb; color: #fff; padding: 2rem 1rem; text-align: center; }
    .header h1 { font-size: 1.6rem; }
    .container { max-width: 960px; margin: 0 auto; padding: 1.5rem 1rem 2.5rem; }
    h2 { font-size: 1.15rem; margin: 1.75rem 0 0.5rem; }
    p { margin-bottom: 0.75rem; color: #334155; }
    a { color: #1d4ed8; }
    .credits { list-style: none; background: #fff; border-radius: 0.75rem; box-shadow: 0 1px 3px rgba(0,0,0,0.08); padding: 0.25rem 0; font-size: 0.9rem; }
    .credits li { padding: 0.45rem 0.9rem; border-bottom: 1px solid #e2e8f0; overflow-wrap: anywhere; color: #334155; }
    .credits li:last-child { border-bottom: 0; }
    .credits .w { font-weight: 700; }
    footer { text-align: center; font-size: 0.85rem; color: #5b6779; padding: 1.5rem 1rem; }
    footer a { color: #5b6779; }
  </style>
</head>
<body>
  <div class="header"><h1>Image credits</h1></div>
  <main class="container">
    <p><a href="/">Children Do English</a> uses photos from <a href="https://commons.wikimedia.org/" rel="nofollow">Wikimedia Commons</a>
      under their authors' free licences, photos from <a href="https://pixabay.com/" rel="nofollow">Pixabay</a>, illustrations we made ourselves, and the Lucide icon set.
      Each photo below is shown resized and cropped to a square; the file page has the original.</p>
${untraced.length ? `    <p class="untraced">${untraced.length} older ${one ? 'photo is' : 'photos are'} not listed on this page: we did not record ${one ? 'its' : 'their'} source when ${one ? 'it was' : 'they were'} added, so we are replacing ${one ? 'it' : 'them'} with photos whose source and licence we record.</p>
` : ''}
    <h2>Photos from Wikimedia Commons (${commons.length})</h2>
    <ul class="credits">${commons.map(row).join('\n')}</ul>

    <h2>Photos from Pixabay (${pixabay.length})</h2>
    <p>Free to use under the <a href="https://pixabay.com/service/license-summary/" rel="nofollow license">Pixabay Content License</a>; we credit each photographer anyway.</p>
    <ul class="credits">${pixabay.map(pxRow).join('\n')}</ul>

${emojiHtml}    <h2>Pictures in three games</h2>
    <p>The pictures in the Opposites, Feelings and Simon Says games, and on the printable worksheets made from them, are
      <a href="https://github.com/microsoft/fluentui-emoji" rel="nofollow">Fluent Emoji</a> (3D) by Microsoft, licensed under the
      <a href="https://github.com/microsoft/fluentui-emoji/blob/main/LICENSE" rel="nofollow license">MIT License</a>.</p>

    <h2>Our own illustrations (${own.length})</h2>
    <p>Drawn or generated by Children Do English (colours, numbers, feelings, people and simple illustrations): ${list(own)}.</p>

    <h2>Voices</h2>
    <p>Spoken words are computer-generated (Piper text-to-speech), not recorded by a native speaker. Most clips use the voice
      &ldquo;Jenny (Dioco)&rdquo;, from the <a href="https://github.com/dioco-group/jenny-tts-dataset" rel="nofollow">Jenny dataset</a> by Dioco
      (commercial use permitted with this credit); the Piper model was fine-tuned from the Hi-Fi TTS reader 92 base model
      (<a href="https://www.openslr.org/109/" rel="nofollow">Hi-Fi TTS</a> by NVIDIA, <a href="https://creativecommons.org/licenses/by/4.0/" rel="nofollow license">CC BY 4.0</a>).
      A few clips use the public-domain Piper voices Kristin (LibriVox recordings) and LJ Speech.
      Licence texts: <a href="/audio/VOICE-LICENCES.md">voice licences</a>.</p>

    <h2>Interface icons</h2>
    <p>Icons from <a href="https://lucide.dev/" rel="nofollow">Lucide</a>, ISC License. Copyright (c) for portions of Lucide are held by
      Cole Bemis 2013-2026 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2026.</p>

    <p>Is your work here and something is wrong or missing? Write to <a href="mailto:info@childrendoenglish.com">info@childrendoenglish.com</a> and we will fix it.</p>
  </main>
  <footer><a href="/">Children Do English</a> &middot; <a href="/about/">About</a> &middot; <a href="/privacy/">Privacy</a></footer>
</body>
</html>
`;
export const counts = { commons: commons.length, pixabay: pixabay.length, twemoji: twemoji.length, fluent: fluent.length, own: own.length, untraced: untraced.length };

if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1])) {
  const out = new URL('../dist/image-credits/', import.meta.url);
  if (!existsSync(new URL('../dist/', import.meta.url))) { console.error('build-credits-page: dist/ missing — run after vite build'); process.exit(1); }
  mkdirSync(out, { recursive: true });
  writeFileSync(new URL('index.html', out), html);
  console.log(`image-credits: ${commons.length} Commons · ${pixabay.length} Pixabay · ${twemoji.length} Twemoji · ${fluent.length} Fluent · ${own.length} own · ${WORDS.length - commons.length - pixabay.length - twemoji.length - fluent.length - own.length} not listed (${untraced.length} untraced)`);
}

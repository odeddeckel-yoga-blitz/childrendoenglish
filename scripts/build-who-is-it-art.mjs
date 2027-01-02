#!/usr/bin/env node
// Writes public/games/who-is-it/art.js (window.WI_ART) from our drawings in scripts/art/: kid.mjs + who-is-it.mjs, joined in one
// plain script, because the game page loads no modules. Run it after changing either file; src/__tests__/whoIsIt.test.js fails
// when the written file is behind.  --cover also draws shot.webp (1200 x 630), the small picture of the game on the lists.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (f) => fileURLToPath(new URL(f, import.meta.url));
const plain = (f) => readFileSync(here(f), 'utf8').replace(/^import [^;]*;\n/gm, '').replace(/^export (?=const|function)/gm, '').replace(/^\s*\/\/.*\n/gm, '').replace(/(\w+) \?\? (\w+)/g, '$1 == null ? $2 : $1').trim();   // older tablets: no ?? on a page
export const build = () => `/* Who Is It?: the drawings. Written by scripts/build-who-is-it-art.mjs from scripts/art/kid.mjs and who-is-it.mjs: change those. */
window.WI_ART = (function () {
'use strict';
${plain('./art/kid.mjs')}
${plain('./art/who-is-it.mjs')}
return { child, childSvg, ui, PLACE, COLORS, HAIRC, THING };
})();
`;
const K = (o) => ({ g: 'she', skin: 0, hc: 'black', hl: 'long', hs: 0, gl: false, hat: null, hatk: 0, top: 'shirt', tc: 'red', thing: null, feel: null, low: 0, ...o });
export const COVER_KIDS = [K({ g: 'he', skin: 1, hl: 'short', hs: 1, gl: true, tc: 'green', thing: 'book' }), K({ skin: 2, hc: 'brown', hs: 2, hat: 'yellow', top: 'dress', tc: 'blue', thing: 'balloon' }),
  K({ hc: 'red', hs: 1, tc: 'white', feel: 'happy' }), K({ g: 'he', skin: 3, hl: 'short', hat: 'red', hatk: 1, tc: 'yellow', thing: 'cat', low: 2 }), K({ hc: 'blond', hl: 'short', gl: true, tc: 'red', thing: 'flower', low: 1 })];
export async function cover() {
  const A = await import('./art/who-is-it.mjs');
  const kids = COVER_KIDS.map((k, i) => `<svg x="${8 + i * 93}" y="${i === 2 ? 78 : 96}" width="96" height="128" viewBox="-4 -12 108 144">${A.child(k, i === 2 ? 'wave' : 'stand')}</svg>`).join('');
  const ask = `<path d="M204 8 H276 Q288 8 288 20 V52 Q288 64 276 64 H250 L240 76 L230 64 H204 Q192 64 192 52 V20 Q192 8 204 8Z" fill="#fff"/><path d="M226 27 Q228 14 240 14 Q254 14 254 27 Q254 35 246 38 Q240 41 240 47" fill="none" stroke="#18203a" stroke-width="7" stroke-linecap="round"/><circle cx="240" cy="57" r="4.4" fill="#18203a"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 480 252">${A.PLACE.replace('<svg', '<svg width="480" height="252"')}${kids}${ask}</svg>`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { writeFileSync(here('../public/games/who-is-it/art.js'), build()); console.log('art.js written');
  if (process.argv.includes('--cover')) { const { default: sharp } = await import('sharp'); await sharp(Buffer.from(await cover())).webp({ quality: 86 }).toFile(here('../public/games/who-is-it/shot.webp')); console.log('shot.webp written'); }
}

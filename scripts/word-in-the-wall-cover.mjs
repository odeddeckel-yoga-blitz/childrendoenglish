#!/usr/bin/env node
// The small picture of Word in the Wall on the lists and on the next-game card (public/games/word-in-the-wall/shot.webp, 480 x 300):
// the word "cut" on its legs in the hole of the wall, from the game's own drawings. The three letters are drawn, so no font is needed.
//   node scripts/word-in-the-wall-cover.mjs
import { Buffer } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'games', 'word-in-the-wall');
export function cover() {
  const box = {};
  new Function('window', readFileSync(join(DIR, 'art.js'), 'utf8'))(box);
  const A = box.WITW_ART, W = 480, H = 300, b = 76, floor = 284, w = b * 5.4, h = w * 330 / 540;
  const at = (svg, x, y, ww, hh) => svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${ww}" height="${hh}" `);
  const LETTER = ['M66 36 Q58 26 46 28 Q28 32 28 52 Q28 72 46 76 Q58 78 66 68', 'M30 28 V56 Q30 76 48 76 Q66 76 66 56 V28 M66 56 V76', 'M46 14 V62 Q46 78 62 76 M30 32 H62'];
  const word = ['#ffe27a', '#ffc794', '#a9dcff'].map((c, i) => `<g transform="translate(${W / 2 - b * 1.53 + i * b * 1.03} ${floor - b * 1.91}) scale(${b / 100})"><rect width="100" height="100" rx="22" fill="${c}"/><path d="${LETTER[i]}" fill="none" stroke="#18203a" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/></g>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${at(A.back(), 0, -40, W, H + 60)}${at(A.wall(2), (W - w) / 2, floor - h, w, h)}${at(A.head('wow'), W / 2 - b * 0.55, floor - b * 2.34, b * 1.1, b * 0.484)}${word}${at(A.legs(), W / 2 - b * 0.95, floor - b * 0.91, b * 1.9, b * 0.91)}</svg>`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { default: sharp } = await import('sharp');
  await sharp(Buffer.from(cover())).webp({ quality: 86 }).toFile(join(DIR, 'shot.webp'));
  console.log('word-in-the-wall/shot.webp');
}

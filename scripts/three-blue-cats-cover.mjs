#!/usr/bin/env node
// The small picture of Three Blue Cats on the lists and on the next-game card (public/games/three-blue-cats/shot.webp, 480 x 300):
// three blue cats from the game's own drawings (art.js). They stand in the middle square, because the card shows only that.
//   node scripts/three-blue-cats-cover.mjs
import { Buffer } from 'node:buffer';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'games', 'three-blue-cats');

export function cover() {
  const win = {};
  new Function('window', readFileSync(join(DIR, 'art.js'), 'utf8'))(win);
  const cat = (x, y, w) => win.TBC_ART.draw('cat', 'blue').replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${w * 1.04}" overflow="visible" `);
  const shadow = (x) => `<ellipse cx="${x}" cy="277" rx="62" ry="9" fill="#18203a" opacity=".16"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300" viewBox="0 0 480 300"><rect width="480" height="300" fill="#fff1c9"/>`
    + `<path fill="#7ccf6a" d="M0 224 Q120 196 250 214 T480 206 V300 H0Z"/>${shadow(165)}${shadow(317)}`
    + `${cat(166, 26, 148)}${cat(92, 128, 148)}${cat(244, 128, 148)}</svg>`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { default: sharp } = await import('sharp');
  writeFileSync(join(DIR, 'shot.webp'), await sharp(Buffer.from(cover())).webp({ quality: 86 }).toBuffer());
  console.log('three-blue-cats/shot.webp');
}

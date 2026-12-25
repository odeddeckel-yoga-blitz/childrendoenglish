#!/usr/bin/env node
// Writes our own drawings (scripts/art/) as files. They replaced the emoji pictures on 12-25 (owner).
//   node scripts/draw-own-art.mjs                       public/images/<word>.webp (512 px) and public/images/avatars/<id>.svg
//   node scripts/draw-own-art.mjs --sheet=<file.png>    one picture with all of them, at 90 px and large, to look at
//   node scripts/draw-own-art.mjs --out=<dir> --only=happy,sad,sick,silly [--size=512]
//        the same drawings somewhere else, e.g. for the Feelings game (it has two more: sick, silly)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORD_ART, GAME_EXTRA } from './art/words.mjs';
import { AVATARS } from './art/avatars.mjs';

export const svg = (body, px = 512) => `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 100 100">${body}</svg>`;
const ALL = { ...WORD_ART, ...GAME_EXTRA };

async function main(argv) {
  const { default: sharp } = await import('sharp');
  const opt = (k) => argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  const webp = (id, file, px) => sharp(Buffer.from(svg(ALL[id], px))).webp({ quality: 88 }).toFile(file);
  if (opt('sheet')) return sheet(sharp, opt('sheet'));
  if (opt('out')) {
    const ids = (opt('only') || Object.keys(ALL).join()).split(',');
    const unknown = ids.filter((i) => !ALL[i]);
    if (unknown.length) throw new Error(`no drawing: ${unknown.join(', ')}. There are: ${Object.keys(ALL).join(', ')}`);
    mkdirSync(opt('out'), { recursive: true });
    for (const id of ids) await webp(id, join(opt('out'), `${id}.webp`), Number(opt('size') || 512));
    return console.log(`${ids.length} drawings in ${opt('out')}`);
  }
  for (const id of Object.keys(WORD_ART)) await webp(id, `public/images/${id}.webp`, 512);
  mkdirSync('public/images/avatars', { recursive: true });
  for (const [id, body] of Object.entries(AVATARS)) writeFileSync(`public/images/avatars/${id}.svg`, `${svg(body, 100)}\n`);
  return console.log(`${Object.keys(WORD_ART).length} word pictures, ${Object.keys(AVATARS).length} avatars`);
}

async function sheet(sharp, file) {
  const cols = 8, cell = 200, w = cols * cell + 40;
  const block = (title, set, y, round) => {
    const ids = Object.keys(set);
    let out = `<text x="20" y="${y + 34}" font-family="Arial" font-weight="700" font-size="28" fill="#18203a">${title}</text>`;
    ids.forEach((id, i) => {
      const x = 20 + (i % cols) * cell, yy = y + 52 + Math.floor(i / cols) * 224;
      out += `<svg x="${x + 6}" y="${yy}" width="186" height="186" viewBox="0 0 100 100"><clipPath id="c${title.length}${i}"><rect width="100" height="100" rx="${round ? 50 : 9}"/></clipPath><g clip-path="url(#c${title.length}${i})">${set[id]}</g></svg><text x="${x + 99}" y="${yy + 208}" text-anchor="middle" font-family="Arial" font-size="20" fill="#18203a">${id}</text>`;
    });
    return [out, y + 52 + Math.ceil(ids.length / cols) * 224 + 20];
  };
  let y = 10, body = '';
  const { FEELINGS, PEOPLE, THINGS, SECOND } = await import('./art/words.mjs');
  for (const [t, s, r] of [['Feelings', FEELINGS], ['People, and the hand', PEOPLE], ['Toys and stories', THINGS], ['Player pictures (round)', AVATARS, true], ['Two more for the Feelings game', GAME_EXTRA], ['Second round', SECOND]]) { const [b, ny] = block(t, s, y, r); body += b; y = ny; }
  // the feelings again at the size a small phone shows them
  body += `<text x="20" y="${y + 34}" font-family="Arial" font-weight="700" font-size="28" fill="#18203a">Feelings at 90 px, as on a small phone</text>`;
  Object.values(FEELINGS).forEach((s, i) => { body += `<svg x="${20 + (i % 16) * 100}" y="${y + 52 + Math.floor(i / 16) * 100}" width="90" height="90" viewBox="0 0 100 100">${s}</svg>`; });
  y += 52 + Math.ceil(Object.keys(FEELINGS).length / 16) * 100 + 20;
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${y}"><rect width="100%" height="100%" fill="#fff8e8"/>${body}</svg>`)).png().toFile(file);
  console.log(`${file}: ${w} x ${y}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await main(process.argv.slice(2));

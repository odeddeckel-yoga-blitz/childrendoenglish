#!/usr/bin/env node
// Writes the pictures of six games from our own drawings: Opposites and Simon Says (scripts/art/games.mjs), Feelings, which uses
// the same drawings as the feeling words (scripts/art/words.mjs), and the three grammar games (scripts/art/grammar.mjs) → public/games/<game>/img/<name>.webp, 320 px.
//   node scripts/draw-game-art.mjs [--game=a,b]        write all pictures (or those of some games)
//   node scripts/draw-game-art.mjs --sheet=<file.png>  one picture with all of them, large and at 90 px, to look at
import { Buffer } from 'node:buffer';
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { OPPOSITES, ACTIONS } from './art/games.mjs';
import { FEELINGS, GAME_EXTRA } from './art/words.mjs';
import { WHERE_ART, PRONOUN_ART, YESTERDAY_ART, BE_ART, HAVE_ART } from './art/grammar.mjs';

const FEEL = ['happy', 'sad', 'angry', 'scared', 'surprised', 'tired', 'bored', 'excited', 'sick', 'worried', 'shy', 'silly', 'hungry'];
export const GAME_ART = { opposites: OPPOSITES, 'simon-says': ACTIONS, feelings: Object.fromEntries(FEEL.map((f) => [f, { ...FEELINGS, ...GAME_EXTRA }[f]])),
  'where-is-it': WHERE_ART, 'pronoun-swap': PRONOUN_ART, 'yesterday-i': YESTERDAY_ART, 'am-is-are': BE_ART, 'have-or-has': HAVE_ART };
// The small picture of these games on the lists and in shared links
// (public/games/<game>/shot.webp, 1200 x 630): their cards on the page colour of
// the game. (The other games keep a screenshot, which needs a browser.)
const COVER = { opposites: ['#B9DBFF', 'hot', 'cold'], 'simon-says': ['#9FE0C6', 'clap', 'run', 'sleep'], feelings: ['#FFD23F', 'happy', 'surprised', 'sad'],
  'where-is-it': ['#B9DBFF', 'cat-in-box', 'ball-under-table', 'book-on-chair'], 'pronoun-swap': ['#9FE0C6', 'tom', 'anna', 'kite'], 'yesterday-i': ['#FFB7A1', 'play', 'paint', 'plant'],
  'am-is-are': ['#FFD23F', 'school', 'cats', 'beach'], 'have-or-has': ['#E0CCFF', 'kite', 'dog', 'balloon'] };
export const cover = (game) => {
  const [page, ...pics] = COVER[game], w = pics.length === 2 ? 190 : 136, gap = 18, x0 = (480 - pics.length * w - (pics.length - 1) * gap) / 2, y = (252 - w) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 480 252"><rect width="480" height="252" fill="${page}"/>${pics.map((p, i) => {
    const x = x0 + i * (w + gap), t = `rotate(${[-3, 2, 3][i]} ${x + w / 2} 126)`;
    return `<g transform="${t}"><rect x="${x}" y="${y + 5}" width="${w}" height="${w}" rx="20" fill="#18203a" opacity=".18"/><rect x="${x}" y="${y}" width="${w}" height="${w}" rx="20" fill="#fff"/><svg x="${x + 9}" y="${y + 9}" width="${w - 18}" height="${w - 18}" viewBox="0 0 100 100"><clipPath id="c${i}"><rect width="100" height="100" rx="9"/></clipPath><g clip-path="url(#c${i})">${GAME_ART[game][p]}</g></svg></g>`;
  }).join('')}</svg>`;
};
export const svg = (body, px = 320) => `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 100 100">${body}</svg>`;

async function main(argv) {
  const { default: sharp } = await import('sharp');
  const file = argv.find((a) => a.startsWith('--sheet='))?.slice(8);
  const only = argv.find((a) => a.startsWith('--game='))?.slice(7).split(',');   // --game=a,b: these games only (the others keep their bytes)
  if (!file) {
    let n = 0;
    if (only) for (const g of [...Object.keys(GAME_ART), ...Object.keys(COVER)]) if (!only.includes(g)) { delete GAME_ART[g]; delete COVER[g]; }
    for (const game of Object.keys(GAME_ART)) mkdirSync(`public/games/${game}/img`, { recursive: true });
    for (const [game, set] of Object.entries(GAME_ART)) for (const [id, body] of Object.entries(set)) { if (!body) throw new Error(`no drawing: ${game}/${id}`); writeFileSync(`public/games/${game}/img/${id}.webp`, await sharp(Buffer.from(svg(body))).webp({ quality: 88 }).toBuffer()); n++; }
    for (const game of Object.keys(COVER)) writeFileSync(`public/games/${game}/shot.webp`, await sharp(Buffer.from(cover(game))).webp({ quality: 86 }).toBuffer());
    return console.log(`${n} pictures, ${Object.keys(COVER).length} covers`);
  }
  const C = 9, z = 170, h = 196; let y = 10, out = '', k = 0;
  const cell = (body, x, yy, px) => `<svg x="${x}" y="${yy}" width="${px}" height="${px}" viewBox="0 0 100 100"><clipPath id="k${k}"><rect width="100" height="100" rx="9"/></clipPath><g clip-path="url(#k${k++})">${body}</g></svg>`;
  for (const [t, set] of [['Opposites: each pair differs in one thing only', OPPOSITES], ['Simon Says: the whole action, no words', ACTIONS], ['Feelings: the drawings of the feeling words', GAME_ART.feelings],
    ['Where Is It?: the pictures of the start screen', WHERE_ART], ['Pronoun Swap: who and what', PRONOUN_ART], ['Yesterday I: what, never when', YESTERDAY_ART], ['Have or Has?: the thing (Am, Is or Are? has pictures of the games above)', HAVE_ART]]) {
    out += `<text x="16" y="${y + 28}" font-family="Arial" font-weight="700" font-size="25" fill="#18203a">${t}</text>`; y += 42;
    Object.entries(set).forEach(([id, body], i) => { const x = 16 + (i % C) * z, yy = y + Math.floor(i / C) * h; out += `${cell(body, x, yy, 158)}<text x="${x + 79}" y="${yy + 178}" font-family="Arial" font-size="17" fill="#18203a" text-anchor="middle">${id}</text>`; });
    y += Math.ceil(Object.keys(set).length / C) * h + 8;
  }
  out += `<text x="16" y="${y + 28}" font-family="Arial" font-weight="700" font-size="25" fill="#18203a">At 90 px, as on a small phone</text>`; y += 42;
  [...Object.values(OPPOSITES), ...Object.values(ACTIONS)].forEach((body, i) => { out += cell(body, 16 + (i % 16) * 95, y + Math.floor(i / 16) * 96, 90); });
  y += 3 * 96 + 10;
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${C * z + 24}" height="${y}"><rect width="100%" height="100%" fill="#fff8e8"/>${out}</svg>`)).png().toFile(file);
  console.log(`${file}: ${C * z + 24} x ${y}`);
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await main(process.argv.slice(2));

// The three pictures of Ask It! (/games/ask-it/), 100 x 100, from drawings the site already has: a child of Who Is It?, a room of
// Where Is It?, apples of Three Blue Cats, each with a question bubble. scripts/draw-game-art.mjs writes them to
// public/games/ask-it/img/<name>.webp. No emojis, no letters (a question mark is neither).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { child } from './who-is-it.mjs';

const load = (file, name) => { const box = { window: {} }; vm.runInNewContext(readFileSync(join(fileURLToPath(import.meta.url), '..', '..', '..', 'public', 'games', file), 'utf8'), box); return box.window[name]; };
const TBC = load('three-blue-cats/art.js', 'TBC_ART'), scene = load('where-is-it/scene.js', 'WI_SCENE');
const K = '#18203a';
const thing = (name, x, y, w, color) => TBC.draw(name, color).replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${(w * 1.04).toFixed(1)}" overflow="visible" `);
/** the question bubble: a dark round with a white question mark, r wide, its middle at (x, y) */
export const ask = (x, y, r, f = K) => `<g transform="translate(${x - r} ${y - r}) scale(${(r / 50).toFixed(3)})"><circle cx="50" cy="50" r="50" fill="${f}"/><path d="M14 84 L8 108 L36 94Z" fill="${f}"/><path d="M34 40 Q35 20 50 20 Q68 20 68 38 Q68 48 58 53 Q50 57 50 66" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><circle cx="50" cy="82" r="7" fill="#fff"/></g>`;
const room = (sc, x) => scene(sc).replace(/^<svg class="scene" viewBox="[^"]+" width="\d+" height="\d+"/, `<svg width="100" height="100" viewBox="${x} 16 144 144"`).replace(' xmlns="http://www.w3.org/2000/svg"', '');
export const ASK_ART = {
  who: `<rect width="100" height="100" fill="#ffe27a"/><svg x="-8" y="6" width="100" height="104" viewBox="0 -10 100 104">${child({ g: 'she', skin: 1, hc: 'black', hl: 'long', hs: 0, low: 0, hatk: 0, hat: null, top: 'dress', tc: 'red', feel: 'happy' })}</svg>${ask(78, 24, 18)}`,
  where: room({ obj: 'ball', ref: 'table', rel: 'under' }, 48) + ask(78, 24, 18),
  'how-many': `<rect width="100" height="100" fill="#cdeaff"/><rect y="78" width="100" height="22" fill="#a5de73"/>${thing('apple', 4, 50, 34, 'red')}${thing('apple', 33, 50, 34, 'red')}${thing('apple', 62, 50, 34, 'red')}${ask(74, 24, 18)}`,
};

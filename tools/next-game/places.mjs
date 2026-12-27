// Where a new game must be registered. One list: new.mjs prints it, check.mjs says what is still missing, and
// src/__tests__/gameStarter.test.js proves it on the games that are live (a place that is no longer true fails there).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const has = (re) => (src, id, key) => re(esc(id), esc(key)).test(src);
const quoted = has((id) => new RegExp(`'${id}'`));

/** [file, what goes there, is it there?] key = the name of the save on the device */
export const PLACES = [
  ['src/data/arcadeGames.js', 'the list of games: name and drawn icon (makes it a game of the site: hub, game of the day, counts)', has((id) => new RegExp(`id: '${id}'`))],
  ['src/data/gameHub.js', 'hub card: since (the day it goes live), skill, grades, hard, color, pics, en and he line', quoted],
  ['scripts/hub/game-cards.mjs', '/games/ page: icon, description, skill, ages, alt text of its picture', quoted],
  ['scripts/generate-seo-pages.js', 'Hebrew games page: HE_ARCADE_GAMES', quoted],
  ['scripts/build-es-hub.mjs', 'Spanish games page: GAME_ES', quoted],
  ['public/games/next-game.js', 'next game: picture, name, s and e as in gameHub.js, one true line in en, he, es', quoted],
  ['api/land.js', 'counts: GE_GAMES (the end card, pause and offers)', quoted],
  ['src/__tests__/storageKeys.test.js', 'privacy: the save on the device, in its group. A NEW kind of data also needs the privacy page in every language', has((id, key) => new RegExp(`\\b${key}: '`))],
  ['src/__tests__/gamePageFacts.test.js', 'the true number of levels, when it is not 3', quoted, 'only if it does not have 3 levels'],
  ['e2e/lib/child-view.mjs', 'the child-view walk: GAMES, one word for a game on game-shell.js: onShell', quoted],
  ['e2e/drawn-icons.spec.js', 'the page is looked at for icons that do not draw', has((id) => new RegExp(`'/games/${id}/'`))],
  ['src/data/gameTopics.js', 'only when it takes ?topic= (written by scripts/gen-word-bank.mjs)', quoted, 'only if it plays by topic'],
];
/** Files of the game itself that the script cannot make */
export const FILES = [
  ['shot.webp', 'its picture on the lists and cards: 480 x 300 or larger, drawn or our own'],
];
// Nothing to do for the sitemap: it is made from the built pages. A new icon name also goes into scripts/build-icon-sprite.mjs.

export function missing(root, id, key) {
  const open = [];
  for (const [file, what, there, only] of PLACES) if (!there(readFileSync(join(root, file), 'utf8'), id, key)) open.push({ file, what, optional: !!only, only });
  for (const [f, what] of FILES) if (!existsSync(join(root, 'public/games', id, f))) open.push({ file: `public/games/${id}/${f}`, what, optional: false });
  return open;
}
export const line = (p) => `  ${p.optional ? '(' + p.only + ') ' : ''}${p.file}: ${p.what}`;

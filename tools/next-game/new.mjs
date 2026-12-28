#!/usr/bin/env node
// A new game from the starter: node tools/next-game/new.mjs <id> "<Name>"   e.g. picnic-time "Picnic Time"
// Copies templates/next-game to public/games/<id>, moves the shared shell to public/games the first time (it is one file,
// never two), and lists the places to register the game in. It never writes over a game.
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { PLACES, line, missing } from './places.mjs';

export const SHARED = ['game-shell.js', 'game-shell.css'];
export const keyOf = (id) => `cde_${id.replace(/-/g, '_')}`;

export function create(root, id, name) {
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(id || '') || id.length > 30) throw new Error(`"${id}" is not an id: small letters, digits and single hyphens, at most 30`);
  if (!/^[A-Za-z0-9][A-Za-z0-9 !?'-]{1,30}$/.test(name || '')) throw new Error('a name is needed: letters, digits, spaces, ! ? \' -');
  const to = join(root, 'public/games', id), from = join(root, 'templates/next-game');
  if (existsSync(to)) throw new Error(`${id} exists already: public/games/${id}`);
  // a topic page of the hub has an address of the same kind (/games/animals/)
  const topics = readFileSync(join(root, 'public/land-beacon.js'), 'utf8').match(/var TOPIC_PAGE = \/(.+)\/;/);
  if (topics && new RegExp(topics[1]).test(`/games/${id}/`)) throw new Error(`${id} is taken: a topic page has this address`);
  const used = PLACES.filter(([file, , there]) => there(readFileSync(join(root, file), 'utf8'), id, keyOf(id))).map(([file]) => file);
  if (used.length) throw new Error(`${id} is taken: it stands in ${used.join(', ')}`);

  mkdirSync(to);
  for (const f of readdirSync(from).filter((x) => x !== 'GUIDE.md')) {
    writeFileSync(join(to, f), readFileSync(join(from, f), 'utf8').replaceAll('cde_starter_game', keyOf(id)).replaceAll('starter-game', id).replaceAll('Starter Game', name));
  }
  const moved = SHARED.filter((f) => !existsSync(join(root, 'public/games', f)));
  for (const f of moved) renameSync(join(root, 'templates/shared', f), join(root, 'public/games', f));
  return { dir: to, moved, open: missing(root, id, keyOf(id)) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [id, name] = process.argv.slice(2);
  try {
    const r = create(resolve(import.meta.dirname, '../..'), id, name);
    console.log(`public/games/${id}: a game that runs, with the starter's mechanic. Now make it yours (templates/next-game/GUIDE.md).`);
    if (r.moved.length) console.log(`moved to public/games, for this and every later game: ${r.moved.join(', ')}`);
    console.log(`\nRegister it when it is ready to be seen:\n${r.open.map(line).join('\n')}\n\nCheck: node tools/next-game/check.mjs ${id} --draft`);
  } catch (e) { console.error(e.message); process.exit(1); }
}

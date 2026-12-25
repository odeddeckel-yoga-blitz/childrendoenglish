#!/usr/bin/env node
// dist/games/today.json = the game of the day ({"id":"sound-pairs"}), for the pause card of the static games
// (public/games/next-game.js). Same pick as the home and /games/: src/data/spotlight.json. Runs in `npm run build`.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const at = (p) => new URL(`../${p}`, import.meta.url);
const id = JSON.parse(readFileSync(at('src/data/spotlight.json'), 'utf8')).game?.id || '';
if (id && !existsSync(at(`dist/games/${id}/index.html`))) throw new Error(`today.json: game of the day "${id}" has no page in dist/games/`);
writeFileSync(at('dist/games/today.json'), JSON.stringify({ id }));
console.log(`games/today.json: ${id || 'none'}`);

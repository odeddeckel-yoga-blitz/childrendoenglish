// Everything the hub pages share, read from the site's data once per build.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { WORDS as ALL_WORDS, CATEGORIES } from '../../src/data/words.js';
import { PAGES_HOLD } from '../../src/data/pagesHold.js';
import { SPOTLIGHT_GAMES, HUB_ONLY_GAMES } from '../../src/data/arcadeGames.js';
import { gameWords } from '../game-first.mjs';

const WORDS = ALL_WORDS.filter((w) => !PAGES_HOLD.has(w.id)); // a held batch is on no generated page

/** Everything the hub pages share. root = the repo. */
export function hubContext(root) {
  const read = (f) => { try { return JSON.parse(readFileSync(join(root, f), 'utf8')); } catch { return null; } };
  const sources = read('scripts/IMAGE_SOURCES.json') || {};
  const slug = (w) => w.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-');
  const emoji = (id) => /emoji/.test((sources.images || sources)[id]?.source || '');
  const byTopic = Object.fromEntries(CATEGORIES.map((c) => [c, WORDS.filter((w) => w.category === c && existsSync(join(root, 'public/audio', `${slug(w.word)}.mp3`)))
    .map((w) => ({ id: w.id, word: w.word, he: w.hebrewTranslation, level: w.level, audio: slug(w.word), photo: !!w.imageUrl && existsSync(join(root, 'public', w.imageUrl)) && !emoji(w.id) }))]));
  return {
    root,
    games: [...SPOTLIGHT_GAMES, ...HUB_ONLY_GAMES],
    snap: read('src/data/cde-stats.json'),
    dayId: read('src/data/spotlight.json')?.game?.id || null,
    byTopic,
    counts: Object.fromEntries(CATEGORIES.map((c) => [c, byTopic[c].length])),
    idsOf: (game, topic) => { const known = gameWords(root, game); return byTopic[topic].map((w) => w.id).filter((id) => known.has(id)); },
  };
}

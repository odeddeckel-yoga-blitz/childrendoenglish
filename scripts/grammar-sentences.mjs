// Every sentence a grammar game can say: says() in public/games/<game>/items.js. One list for the clips
// (scripts/grammar-audio.py) and for the tests, which also deal thousands of rounds and look for a sentence that is not on it.
//   node scripts/grammar-sentences.mjs            → JSON [{game, text, slug}]
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';

export const GRAMMAR_GAMES = ['where-is-it', 'pronoun-swap', 'yesterday-i', 'am-is-are', 'have-or-has'];
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

export function loadBank(game, publicDir = join(ROOT, 'public')) {
  const sb = { window: {} };
  vm.runInNewContext(readFileSync(join(publicDir, 'games', game, 'items.js'), 'utf-8'), sb);
  return sb.window.GR_BANK;
}
// the slug of grammar-engine.js clip()
export const clipSlug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const grammarSentences = (publicDir) => GRAMMAR_GAMES.flatMap((game) => [...loadBank(game, publicDir).says()].map((text) => ({ game, text, slug: clipSlug(text) })));

/** The same random numbers every time (the tests and the worksheets). */
export function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.stdout.write(JSON.stringify(grammarSentences()));

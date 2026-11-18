// Every sentence a grammar pilot game says (public/games/<game>/items.js through the engine's rules): the sentence read
// at the start of a pick / swap / find round, and the full sentence after every answer. One list for the clip renderer
// (scripts/grammar-audio.py), the clip test (src/__tests__/grammarItems.test.js) and the worksheets.
//   node scripts/grammar-sentences.mjs            → JSON [{game, text, slug}]
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';
import { fullSentence } from './grammar-gate.mjs';

export const GRAMMAR_GAMES = ['where-is-it', 'pronoun-swap', 'yesterday-i', 'is-are-can', 'what-are-they-doing'];
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

export function loadBank(game, publicDir = join(ROOT, 'public')) {
  const sb = { window: {} };
  vm.runInNewContext(readFileSync(join(publicDir, 'games', game, 'items.js'), 'utf-8'), sb);
  return sb.window.GR_BANK;
}
// same slug as grammar-engine.js clip()
export const clipSlug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function grammarSentences(publicDir) {
  const out = [], seen = new Set();
  for (const game of GRAMMAR_GAMES) {
    for (const L of loadBank(game, publicDir).levels) {
      for (const it of L.items) {
        const texts = [fullSentence(it, L.mode)];
        if (L.mode !== 'gap') texts.unshift(it.s.replace(/\[|\]/g, ''));
        for (const text of texts) {
          const key = game + '|' + clipSlug(text);
          if (seen.has(key)) continue;
          seen.add(key);
          out.push({ game, text, slug: clipSlug(text) });
        }
      }
    }
  }
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.stdout.write(JSON.stringify(grammarSentences()));
}

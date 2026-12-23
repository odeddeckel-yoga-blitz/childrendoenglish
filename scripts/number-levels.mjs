// Number words in counting order across the age groups (owner 11-27 A489, 12-22 A2663): 0-10 at ages 6-8 (beginner), 11-20 and a
// dozen at 9-10 (intermediate), 30 and up at 11-12 (advanced). Before this "ten" was for ages 11-12 and "eleven" for 6-8.
// Changes only the `level:` value of number words in src/data/words.js: no id, address, picture or sound.
//   node scripts/number-levels.mjs          say what would change
//   node scripts/number-levels.mjs --apply  write it (a second run changes nothing)
// From fix/relevel-1127 (scripts/relevel-words.mjs) without its second part, a new word order for every lesson: that was not asked for.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const NUMBER_VALUE = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, dozen: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70,
  eighty: 80, ninety: 90, hundred: 100, thousand: 1000, million: 1000000,
};
export const numberLevel = (v) => (v <= 10 ? 'beginner' : v <= 20 ? 'intermediate' : 'advanced');

export function numberMoves(words) {
  const unknown = words.filter((w) => w.category === 'numbers' && !(w.id in NUMBER_VALUE)).map((w) => w.id);
  if (unknown.length) throw new Error(`number-levels: no value for ${unknown.join(', ')}`);
  return words.filter((w) => w.category === 'numbers' && w.level !== numberLevel(NUMBER_VALUE[w.id]))
    .map((w) => ({ id: w.id, from: w.level, to: numberLevel(NUMBER_VALUE[w.id]) }));
}

export function applyMoves(src, moves) {
  return moves.reduce((out, { id, from, to }) => {
    const re = new RegExp(`(\\{ id: '${id}', word: '[^']*', level: ')${from}(')`);
    if (!re.test(out)) throw new Error(`number-levels: no line for ${id} at level ${from}`);
    return out.replace(re, `$1${to}$2`);
  }, src);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const file = join(resolve(import.meta.dirname, '..'), 'src/data/words.js');
  const moves = numberMoves((await import(pathToFileURL(file).href)).WORDS);
  console.log(moves.length ? moves.map((m) => `${m.id}: ${m.from} -> ${m.to}`).join('\n') : 'nothing to change');
  if (moves.length && process.argv.includes('--apply')) { writeFileSync(file, applyMoves(readFileSync(file, 'utf8'), moves)); console.log(`wrote ${moves.length} levels`); }
}

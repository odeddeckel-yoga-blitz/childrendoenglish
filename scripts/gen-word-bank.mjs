#!/usr/bin/env node
// The full word list for the static games: src/data/words.js → public/games/word-bank.js (id, word, he, es, topic, level,
// drawn or photo, plus which words must never stand side by side), → public/games/missing-letter/items.js (gaps whose wrong
// letters make no English word), → src/data/gameTopics.js + public/games/game-topics.js (which game can be played with which
// topic: DECIDED BY public/games/topic-words.js `fit`, never by hand).
//   node scripts/gen-word-bank.mjs           write
// src/__tests__/gameTopics.test.js fails when a file is stale and plays every game with every topic in the table.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { WORDS, CATEGORIES, collides } from '../src/data/words.js';
import ES from '../src/data/word-glosses-es.js';
import { DRAWN } from '../src/data/imageStyle.js';
import { REMOVED, BODY } from '../e2e/lib/game-checks.mjs';   // the site's lists of words that never come into a game

const at = (p) => join(dirname(fileURLToPath(import.meta.url)), '..', p);
// No emoji picture in a game (owner 12-25): such a word waits, out of picture rounds, until it has a drawing or photo of its own.
const EMOJI = new Set(Object.entries(JSON.parse(readFileSync(at('scripts/IMAGE_SOURCES.json'), 'utf8'))).filter(([, v]) => /emoji/.test(v?.source)).map(([k]) => k));
const list = (s) => s.trim().split(/\s+/);

// Pictures looked at one by one (12-25). Left out of picture rounds: the subject is unclear, or it is a flat symbol among photos.
export const UNCLEAR = list(`quilt carpet whiteboard drawer locker iron mirror wheel can city paper goal paint_verb climb_verb read_verb
  star teacher question yoga helmet underwear cannon insect zoo aquarium drawing`);
// A picture that shows a body part although the word is not one (x-ray: the bones of a hand): out of picture rounds like the
// body words (review 01-02). The word itself stays in the word lists.
export const BODY_PICTURE = list(`x-ray`);
// A picture that a child may rightly call by the other word too: never side by side (on top of CONFUSABLE_PAIRS in words.js).
// Each line: every word clashes with every other word of the line.
export const LOOK_ALIKE = `
wolf dog|wolf fox|yak cow|gorilla monkey|dolphin whale|shark fish|whale fish|dolphin fish|quail hen|goose duck|caterpillar worm|beetle ladybug
panda bear polar-bear|koala bear|crocodile lizard dinosaur|alligator lizard dinosaur|farm house|nest egg|nest bird|teddy bear|cage bird
tomato cherry|pear mango avocado|jam strawberry|muffin cake|pancake pie|pizza pie|soup noodles|bread sandwich|bread honey|bread flour|cereal yogurt|water ice
orange juice|chicken meat|coconut nut|ketchup tomato|jam jar
boat ship sailboat submarine|kayak canoe boat|van car taxi cab jeep|ambulance van car truck|firetruck truck|tractor truck|motorcycle bicycle scooter|tricycle bicycle|kite parachute|drone helicopter
window house|chimney house|fence gate|fence house|kitchen fridge|kitchen oven|bathroom shower|lock door|lock gate|garden flower|living-room chair sofa|dining-room chair table
bookshelf book library|lighthouse house|hose rope|table drawer|lamp bedroom|gate garden|castle house|dollhouse house|street house|bookstore library book|key lock
mountain volcano|mountain lake|mountain cliff|mountain glacier|river lake waterfall|lake ocean|ocean beach|forest tree jungle|path tree|meadow grass|leaf plant|leaf tree|earth moon|earth globe|glacier ice snow
snow tree|snow forest|storm cloud|cloud sun|rain cloud|island beach|island ocean|island lake|rock cliff|sand rock|cave rock|rainbow mountain|rainbow cloud|sandbox sand|fountain park|park tree|park path|candle fire|fireplace fire
blue navy indigo|navy black|indigo purple violet magenta|beige cream peach golden|cream white|cream yellow|peach orange_color|peach pink|maroon brown|maroon red|scarlet orange_color
magenta pink|magenta purple|turquoise blue|turquoise green|golden yellow orange_color|golden brown|silver white|beige gray|beige silver|lime turquoise
happy proud|happy calm|happy excited|sad nervous|sad lonely worried|surprised scared|surprised embarrassed|embarrassed shy|embarrassed worried|bored jealous|bored calm|jealous angry|tired calm|tired yawn|tired bored|confused worried|hungry calm|quiet surprised
dozen twelve
notebook book|notebook paper|classroom library|paintbrush painting|newspaper paper|pen pencil|crayons pencil|violin guitar ukulele|glue bottle
ball basketball volleyball|soccer ball|stadium soccer|stadium goal|net tennis|net volleyball|badminton tennis-racket|golf ball|bowling ball|trophy medal|skates shoes|marble ball|marble bubbles|baseball golf
doll baby|jump-rope run|unicorn horse|fairy angel|slide playground|skateboard skates|puzzle board-game
sweater hoodie|sweater shirt|jacket raincoat|jacket shirt|vest shirt|boot shoes sandals|uniform shirt|uniform dress|necklace ring|backpack bag|button zipper
hand finger thumb|foot hand|write book|write notebook|magnifier glasses|king crown|queen crown|boy dad|girl mom|dad family|mom family|boy family|girl family|boy girl|doctor nurse vet|king queen|grandma mom|grandpa dad|astronaut doctor
computer radio|phone camera|gift box|flag kite|circle ring`.split(/[|\n]/).map((s) => s.trim()).filter(Boolean).map(list);

// Sorting (Category Conveyor, Odd One Out): words that also fit another group, or no group clearly, stay out of these two games.
export const SORT_OUT = new Set(list(`nest zoo aquarium cage farm fish hen insect
  water can chicken milk juice lemonade honey nut olive jelly chocolate
  anchor wheel parachute wagon scooter
  backpack umbrella zipper button ring necklace helmet uniform underwear
  tent igloo lighthouse windmill garden hammer nail yarn quilt carpet drawer bottle box jar hose elevator hammock wall gate fence mirror clock lock house apartment iron chimney
  whiteboard teacher question violin xylophone newspaper map bell locker drawing painting paper compass alphabet glue library classroom
  drum ukulele cannon skateboard trampoline frisbee jump-rope drone tricycle slide sandbox seesaw bubbles arrow mask unicorn dragon fairy ghost knight mermaid ninja pirate wizard balloon
  ball rope net goal whistle trophy medal skates stadium bat baseball basketball tennis-racket badminton fishing yoga
  ice feather seashell acorn path sand earth star snow beach
  lime peach cream
  yawn smile quiet brave`));
const SMALL = { animals: { farm: 'cow pig sheep horse goat donkey rooster', sea: 'dolphin whale shark octopus jellyfish' },
  food: { fruit: 'apple banana pear watermelon strawberry pineapple cherry mango kiwi grapes lemon fig', veg: 'carrot potato broccoli onion pea bean' },
  transport: { land: 'car bus train truck taxi van tractor jeep motorcycle bicycle ambulance firetruck', water: 'boat ship submarine kayak canoe sailboat', air: 'airplane helicopter jet rocket' } };

const OUT = (id) => UNCLEAR.includes(id) || BODY_PICTURE.includes(id) || EMOJI.has(id) || REMOVED.includes(id) || BODY.includes(id);
const LV = { beginner: 1, intermediate: 2, advanced: 3 };
const he = (w) => w.hebrewTranslation || '';
export function clashes() {
  const look = new Set(); for (const g of LOOK_ALIKE) for (const a of g) for (const b of g) if (a !== b) look.add(`${a} ${b}`);
  const ids = new Set(WORDS.map((w) => w.id));
  for (const a of LOOK_ALIKE.flat().concat(UNCLEAR, BODY_PICTURE, [...SORT_OUT])) if (!ids.has(a)) throw new Error(`gen-word-bank: "${a}" is not a word of words.js`);
  const out = {};
  WORDS.forEach((a, i) => WORDS.slice(i + 1).forEach((b) => {
    if (look.has(`${a.id} ${b.id}`) || collides(a, b) || collides(a, b, (w) => ES[w.id])) (out[a.id] = out[a.id] || []).push(b.id);
  }));
  return out;
}
export function renderBank() {
  const rows = WORDS.map((w) => [w.id, w.word, he(w), ES[w.id] || '', CATEGORIES.indexOf(w.category), LV[w.level], (DRAWN.has(w.id) ? 1 : 0) + (OUT(w.id) ? 2 : 0) + (SORT_OUT.has(w.id) ? 4 : 0)]);
  return `/* GENERATED by scripts/gen-word-bank.mjs from src/data/words.js — do not edit by hand. Used by topic-words.js.\n` +
    ` * words: [id, word, he, es, topic, level, marks]; marks: 1 = drawn picture, 2 = not in picture rounds, 4 = not in sorting games. */\n` +
    `window.CDE_BANK={topics:${JSON.stringify(CATEGORIES)},words:[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}],\n` +
    `clash:${JSON.stringify(clashes())},\nsmall:${JSON.stringify(Object.fromEntries(Object.entries(SMALL).map(([t, g]) => [t, Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v.split(' ')]))])))}};\n`;
}

// Missing Letter: a gap in a word, and the wrong letters that make no English word there (dictionary of this machine, so nothing
// a child writes with a wrong letter is another right answer, or rude).
const DICT = '/usr/share/dict/words';
export const canRenderItems = () => existsSync(DICT);
export function renderItems() {
  const dict = new Set(readFileSync(DICT, 'utf8').toLowerCase().split('\n').concat(WORDS.map((w) => w.word)));
  const real = (w) => dict.has(w) || ['s', 'es', 'ed', 'd', 'ing', 'y', 'er'].some((e) => w.endsWith(e) && w.length - e.length >= 2 && dict.has(w.slice(0, -e.length)));
  const rude = /fuc|fuk|shi|cun|dic|coc|cum|tit|ass|pis|pee|poo|sex|fag|nig|hoe|bum|kkk|wop|jap|spic|slut|dik|kok|kuk/;
  const G = { V: 'aeiou', B: 'bdp', M: 'mnw', C: 'cksg' };
  const items = [];
  for (const w of WORDS) {
    const s = w.word; if (w.id !== s || !/^[a-z]{3,8}$/.test(s) || OUT(w.id)) continue;
    for (let i = 0; i < s.length; i++) {
      const c = s[i], g = Object.keys(G).find((k) => G[k].includes(c)), a = s[i - 1] || '', b = s[i + 1] || '', edge = i === 0 || i === s.length - 1;
      if (!g || a === c || b === c || (g === 'V' && (edge || /[aeiouyw]/.test(a) || /[aeiouywr]/.test(b)))) continue;   // one short clear vowel, no pair of vowels
      if (g === 'C' && (/[ck]/.test(a) || /[ckh]/.test(b) || (/[cs]/.test(c) && /[eiy]/.test(b)))) continue;                     // no ck / ch / sh / sk, no c / s that sound the same
      if ((g === 'B' && (b === 'h' || a === 'm')) || (g === 'M' && (/[wkm]/.test(b) || a === 'k' || a === 'o' && c === 'w' || b === 'r' || b === 'h'))) continue;   // ph, mb, kn, ow, wr, wh
      if (c === 'k' && b === 'n') continue;   // knife: the k is not heard
      if (c === 'g' && (!/[aoulr]/.test(b) || a === 'n')) continue;   // only a hard g before a, o, u, l, r: no ge / gi / gh / gn, no ng, no last g
      // a hard c and a k sound the same, and the picture cannot tell which: never one against the other; g takes the place.
      // An s or g word may list both c and k: the game shows only one of them (missing-letter/game.js decoys), so the buttons
      // c g s and k g s come with c, k, s and g words alike and do not name the answer.
      const hardK = g === 'C' && /[ck]/.test(c);
      const wrong = [...G[g]].filter((l) => { const t = s.slice(0, i) + l + s.slice(i + 1); return l !== c && !(hardK && /[ck]/.test(l)) && !real(t) && !rude.test(t); });
      if (new Set(wrong.map((l) => (l === 'k' ? 'c' : l))).size >= 2) items.push([s, i, g, wrong.join('')]);
    }
  }
  return `/* GENERATED by scripts/gen-word-bank.mjs — do not edit by hand. Missing Letter with a topic: [word, gap, kind, wrong letters].\n` +
    ` * No wrong letter makes an English word (checked against a dictionary); kinds: V vowels, B = b d p, M = m n w, C = c k s g (a c or k sound: g and s, never the other of c / k; an s or g word: the game shows one of c / k). */\n` +
    `window.ML_ITEMS=[\n${items.map((r) => JSON.stringify(r)).join(',\n')}];\n`;
}

// the table: run the games' own word rules (topic-words.js) on this list
export function table({ bank = renderBank(), items = readFileSync(at('public/games/missing-letter/items.js'), 'utf8') } = {}) {
  const window = {}, ctx = vm.createContext({ window, document: {}, location: { search: '' } });
  for (const src of [bank, items, readFileSync(at('public/games/true-or-false/words.js'), 'utf8'), readFileSync(at('public/games/beginning-sounds/words.js'), 'utf8'), readFileSync(at('public/games/topic-words.js'), 'utf8')]) vm.runInContext(src, ctx);
  const { fit } = window.CDE_TOPICS;
  return Object.fromEntries(Object.keys(fit).map((g) => [g, CATEGORIES.filter((t) => fit[g](t))]).filter(([, t]) => t.length));
}
export const renderTable = (t) => `// Which game can be opened with ?topic=<id>: { gameId: [topicIds] }, topic ids = CATEGORIES of ./words.js.\n` +
  `// GENERATED by scripts/gen-word-bank.mjs: a topic is here when the game's own rules find enough fair words for it\n` +
  `// (public/games/topic-words.js, fit). Do not edit by hand; src/__tests__/gameTopics.test.js plays every entry.\n` +
  `export const GAME_TOPICS = {\n${Object.entries(t).map(([g, ts]) => `  '${g}': [${ts.map((x) => `'${x}'`).join(', ')}],`).join('\n')}\n};\n`;

// The topic buttons under Play, written into each game page between <!--topics--> marks (English; topic-words.js `chips` puts in the
// reader's language and the taps), so the page does not jump when the scripts arrive.
const NAME = { animals: 'Animals', food: 'Food', home: 'Home', transport: 'Transport', nature: 'Nature', colors: 'Colors', numbers: 'Numbers', clothing: 'Clothing', school: 'School', sports: 'Sports', feelings: 'Feelings', everyday: 'Everyday things', toys: 'Toys' };
const ICON = { animals: 'paw-print', food: 'apple', home: 'house', transport: 'car', nature: 'trees', colors: 'palette', numbers: 'hash', clothing: 'shirt', school: 'backpack', sports: 'volleyball', feelings: 'smile', everyday: 'package', toys: 'puzzle' };
const FIRST = { 'word-memory': 'animals' };   // the topic a page starts with when none is asked for
const ic = (n) => `<svg class="ic" aria-hidden="true" focusable="false" style="width:1.15em;height:1.15em;vertical-align:-.2em;flex:none"><use href="/icons.svg#i-${n}"/></svg>`;
export function withRow(html, game, topics) {
  const now = FIRST[game] || '', row = ['', ...topics].map((t) => `<button type="button" data-topic="${t || 'mixed'}" aria-pressed="${t === now}">${t ? ic(ICON[t]) : ''}${t ? NAME[t] : 'All topics'}</button>`).join('');
  return html.replace(/<!--topics-->.*<!--\/topics-->/, () => `<!--topics--><div class="cde-topics" role="group" aria-label="Pick a topic">${row}</div><!--/topics-->`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (canRenderItems()) writeFileSync(at('public/games/missing-letter/items.js'), renderItems());
  else console.warn(`gen-word-bank: no ${DICT}, items.js left as it is`);
  const bank = renderBank(); writeFileSync(at('public/games/word-bank.js'), bank);
  const t = table({ bank }); writeFileSync(at('src/data/gameTopics.js'), renderTable(t));
  const { render } = await import('./gen-game-topics.mjs'); writeFileSync(at('public/games/game-topics.js'), render());
  for (const [g, ts] of Object.entries(t)) { const f = at(`public/games/${g}/index.html`); writeFileSync(f, withRow(readFileSync(f, 'utf8'), g, ts)); }
  console.log(`word bank: ${WORDS.length} words, ${(bank.length / 1024).toFixed(0)} KB\n` + Object.entries(t).map(([g, ts]) => `${g} (${ts.length}): ${ts.join(' ')}`).join('\n'));
}

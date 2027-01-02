// Three Blue Cats (/games/three-blue-cats/): the child's order is turned into an English sentence, so every possible order must be
// right English; every wish must be solvable by tapping its own words; every spoken thing must have a clip in the one
// voice; and nothing in the game may be an emoji (owner rule 12-25).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import process from 'node:process';
import { Buffer } from 'node:buffer';
import sharp from 'sharp';
import { WORDS } from '../data/words';
import { cover } from '../../scripts/three-blue-cats-cover.mjs';
import { BODY } from '../../e2e/lib/game-checks.mjs';

const ROOT = process.cwd();
const DIR = path.join(ROOT, 'public/games/three-blue-cats');
const read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const win = {};
for (const f of ['data.js', 'core.js', 'art.js']) new Function('window', read(f))(win);
new Function('window', read('l10n.js'))(win);
const { TBC_DATA: D, TBC_CORE: C, TBC_ART: A, CDE_STRINGS: STR } = win;
const slug = (s) => s.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const wishes = D.LEVELS.flatMap((l, i) => l.wishes.map((w, j) => ({ ...w, l: i, j, lvl: l })));

// Written out by hand, not taken from data.js: a mistake there must not teach the test the same mistake.
const PLURAL = {
  cat: 'cats', dinosaur: 'dinosaurs', pizza: 'pizzas', rocket: 'rockets', frog: 'frogs', unicorn: 'unicorns', ball: 'balls', bee: 'bees',
  dog: 'dogs', dragon: 'dragons', cake: 'cakes', car: 'cars', bird: 'birds', octopus: 'octopuses', hat: 'hats', mouse: 'mice',
  elephant: 'elephants', robot: 'robots', apple: 'apples', balloon: 'balloons', horse: 'horses', penguin: 'penguins', star: 'stars', fish: 'fish',
  rabbit: 'rabbits', shark: 'sharks', 'ice cream': 'ice creams', book: 'books', cow: 'cows', butterfly: 'butterflies', flower: 'flowers', owl: 'owls',
  sheep: 'sheep', duck: 'ducks', egg: 'eggs', whale: 'whales', banana: 'bananas', turtle: 'turtles', hen: 'hens', mushroom: 'mushrooms',
};
const AN = new Set(['octopus', 'elephant', 'apple', 'ice', 'owl', 'egg', 'orange']);   // the word right after a / an
const VERB = { sleep: 'sleeps', dance: 'dances', jump: 'jumps', fly: 'flies', run: 'runs', swim: 'swims', eat: 'eats', sing: 'sings' };
const IN_THE = ['house', 'tree', 'bed', 'box', 'boat'];

describe('Three Blue Cats words', () => {
  it('40 things, 8 colours, 6 numbers, 2 sizes, 8 actions, 5 place words, 7 places in 3 scenes; every thing is one of our words', () => {
    const things = Object.keys(D.THINGS), ours = new Set(WORDS.map((w) => w.word));
    expect(things.length).toBe(40);
    expect(things.sort()).toEqual(Object.keys(PLURAL).sort());
    expect(things.filter((t) => !ours.has(t))).toEqual([]);
    expect([Object.keys(D.COLORS).length, Object.keys(D.NUMS).length, D.SIZES.length, Object.keys(D.ACTS).length, D.PREPS.length, Object.keys(D.PLACES).length]).toEqual([8, 6, 2, 8, 5, 7]);
    expect(new Set(Object.values(D.PLACES).map((p) => p.scene)).size).toBe(3);
    expect(D.PAGES.flat().sort()).toEqual(things.sort());
  });
  it('every thing is drawn, in every colour differently; every place has its drawing and, for "in", an open one', () => {
    for (const t of Object.keys(D.THINGS)) {
      const pics = [undefined, ...Object.keys(D.COLORS)].map((c) => A.draw(t, c));
      expect(new Set(pics.slice(1)).size, t).toBe(8);
      expect(pics.join(''), t).not.toMatch(/undefined|NaN/);
    }
    for (const [p, v] of Object.entries(D.PLACES)) { expect(A.place(p, 'full')).toMatch(/^<svg/); if (v.in) expect(A.place(p, 'back')).toMatch(/^<svg/); }
  });
});

describe('the English of every possible order', () => {
  const opt = (a) => [undefined, ...a];
  const wheres = [{}, ...D.PREPS.flatMap((prep) => Object.keys(D.PLACES).filter((at) => C.fits(prep, at)).map((at) => ({ prep, at })))];

  it('"in" only where it makes sense, every other place word everywhere', () => {
    for (const at of Object.keys(D.PLACES)) {
      expect(C.fits('in', at), `in the ${at}`).toBe(IN_THE.includes(at));
      for (const p of ['on', 'under', 'behind', 'next to']) expect(C.fits(p, at)).toBe(true);
    }
  });

  it('article, plural, verb ending, word order and full stop are right in every order', () => {
    let n = 0; const bad = [];
    for (const thing of Object.keys(PLURAL)) for (const color of opt(Object.keys(D.COLORS))) for (const num of opt(Object.keys(D.NUMS)))
      for (const size of opt(D.SIZES)) for (const act of opt(Object.keys(VERB))) {
        const many = num && num !== 'one', head = [size, color, many ? PLURAL[thing] : thing].filter(Boolean).join(' ');
        const start = num || (AN.has(head.split(' ')[0]) ? 'an' : 'a');
        const base = start[0].toUpperCase() + start.slice(1) + ' ' + head + (act ? ' ' + (many ? act : VERB[act]) : '');
        for (const w of wheres) {
          n++;
          const want = base + (w.at ? ` ${w.prep} the ${w.at}` : '') + (act ? '.' : '');
          const got = C.sentence({ thing, color, num, size, act, ...w });
          if (got !== want && bad.length < 10) bad.push(`${got} ≠ ${want}`);
        }
      }
    expect(bad).toEqual([]);
    expect(n).toBe(40 * 9 * 7 * 3 * 9 * 34);
  }, 60000);

  it('without a thing yet the sentence keeps a gap, and an empty order says nothing', () => {
    expect(C.sentence({})).toBe('');
    expect(C.sentence({ color: 'orange' })).toBe('An orange …');
    expect(C.sentence({ num: 'two', size: 'big', act: 'sleep', prep: 'on', at: 'bed' })).toBe('Two big … sleep on the bed.');
  });
});

describe('the wishes', () => {
  it('48 wishes in 8 levels of 6; each level brings one new kind of word', () => {
    expect(D.LEVELS.map((l) => l.wishes.length)).toEqual(Array(8).fill(6));
    const kinds = (l) => ['thing', 'color', 'num', 'size', 'act', 'prep'].filter((k) => l[k]);
    const need = D.LEVELS.map((l) => [...new Set(l.wishes.flatMap((w) => Object.keys(w.g)))]);
    const NEW = ['thing', 'color', 'num', 'size', 'act', 'prep'];
    NEW.forEach((k, i) => { expect(need[i], D.LEVELS[i].id).toContain(k); for (let j = 0; j < i; j++) expect(kinds(D.LEVELS[j]), D.LEVELS[j].id).not.toContain(k); });
    expect(D.LEVELS[6].wishes.every((w) => w.g.prep)).toBe(true);
    const used = (k) => new Set(wishes.map((w) => w.g[k]).filter(Boolean));
    expect([...used('color')].sort()).toEqual(Object.keys(D.COLORS).sort());
    expect([...used('act')].sort()).toEqual(Object.keys(D.ACTS).sort());
    expect([...used('prep')].sort()).toEqual([...D.PREPS].sort());
    expect([...used('at')].sort()).toEqual(['bed', 'boat', 'box', 'house', 'island', 'table', 'tree']);
  });

  const options = (g) => Object.entries(g).reduce((all, [k, v]) => all.flatMap((o) => [].concat(v).map((x) => ({ ...o, [k]: x }))), [{}]);

  it('every wish has a right answer on its tray; each right answer is solved by tapping its words in any order, and by nothing less', () => {
    const perms = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])));
    let before = {};
    const bad = [];   // thousands of orders of tapping: collected, not one expect each
    for (const w of wishes) {
      const from = w.c ? before : {}, name = `${w.lvl.id} ${w.j + 1}: ${w.en}`;
      expect(C.match(from, w.g), name + ' is already done').toBe(false);
      for (const k of Object.keys(w.g)) for (const v of [].concat(w.g[k])) expect(w.lvl[k], name).toContain(v);   // its words are on the tray
      expect(options(w.g).length, name).toBeGreaterThan(0);
      for (const goal of options(w.g)) for (const p of perms(Object.entries(goal).filter(([k, v]) => from[k] !== v))) {
        let P = from;
        p.forEach(([k, v], i) => {
          if (C.match(P, w.g)) bad.push(`${name}: done before "${v}" (${p.map((x) => x[1])})`);
          P = P[k] === v && P.auto !== k ? P : C.tap(P, k, v, { prep: w.lvl.prep, at: w.lvl.at, scene: w.lvl.scene, goal: w.g });
          if (i === p.length - 1 && !C.match(P, w.g)) bad.push(`${name}: not done after ${p.map((x) => x[1])}`);
        });
        before = P;
      }
    }
    expect(bad.slice(0, 5)).toEqual([]);
  }, 30000);

  // Facts about our things, written by hand: a wish by meaning must take EVERY right thing on its tray, and only those.
  const FACTS = {
    'something to eat': ['pizza', 'cake', 'apple', 'ice cream', 'egg', 'banana', 'mushroom'],
    bird: ['bird', 'owl', 'penguin', 'duck', 'hen'],
    animal: ['cat', 'dog', 'frog', 'bird', 'fish', 'mouse', 'owl', 'horse', 'cow', 'turtle', 'dinosaur', 'butterfly', 'bee', 'shark', 'whale', 'hen', 'sheep', 'elephant',
      'rabbit', 'octopus', 'penguin', 'duck', 'dragon', 'unicorn'],
    Meow: ['cat'],
  };
  const says = (text, forms) => forms.some((f) => ` ${text.toLowerCase().replace(/[^a-z ]/g, ' ')} `.includes(` ${f} `));
  const formsOf = (k, v) => (k === 'thing' ? [v, PLURAL[v]] : k === 'act' ? [v, VERB[v]] : [v]);

  it('from level 5 on a third of the wishes asks by meaning, and takes every right answer on the tray', () => {
    const byMeaning = wishes.filter((w) => w.k);
    expect(byMeaning.map((w) => w.l + 1)).toEqual([5, 5, 6, 6, 7, 7, 8, 8]);
    for (const w of byMeaning) {
      expect(w.en).toContain(w.k);
      // at least one word the child needs is nowhere in the sentence, not even one of its right answers
      expect(Object.entries(w.g).some(([k, v]) => [].concat(v).every((x) => !says(w.en, formsOf(k, x)))), w.en).toBe(true);
      const fact = FACTS[w.k] || FACTS[w.k.replace(/s$/, '')];
      if (fact) expect([].concat(w.g.thing).sort(), w.en).toEqual(w.lvl.thing.filter((t) => fact.includes(t)).sort());
      else expect({ tired: 'sleep', hungry: 'eat' }[w.k], w.en).toBe(w.g.act);
    }
    expect(byMeaning.filter((w) => Array.isArray(w.g.thing)).length).toBeGreaterThanOrEqual(4);
  });

  it('a wish come true is marked: its own words in the sentence, or the words that carry the meaning', () => {
    for (const w of wishes) for (const goal of options(w.g)) {
      const cut = C.pieces(w, goal), marked = cut.filter((q) => q[1]).map((q) => q[0].toLowerCase());
      expect(cut.map((q) => q[0]).join('')).toBe(w.en);
      expect(marked.length, w.en).toBeGreaterThan(0);
      if (w.k) expect(marked).toContain(w.k.toLowerCase());
    }
  });

  it('the wish says the words the child needs, and never asks for the colour a thing has anyway', () => {
    for (const w of wishes.filter((x) => !x.k)) {
      const text = ` ${w.en.toLowerCase().replace(/[^a-z ]/g, ' ')} `;
      for (const [k, v] of Object.entries(w.g)) {
        if (w.c && k === 'thing') continue;   // "Now put it under the table"
        const forms = k === 'thing' ? [v, PLURAL[v]] : k === 'act' ? [v, VERB[v]] : [v];
        expect(forms.some((f) => text.includes(` ${f} `)), `${w.en} — ${v}`).toBe(true);
      }
    }
    for (const w of wishes) if (w.g.color) for (const t of [].concat(w.g.thing)) expect(A.draw(t, w.g.color), w.en).not.toBe(A.draw(t));
  });

  it('a missing word is named in turn; a plain "a frog" wants one frog', () => {
    expect(C.missing({ thing: 'cat' }, { thing: 'frog', color: 'blue' })).toEqual({ k: 'thing', w: 'frog' });
    expect(C.missing({ thing: 'frog' }, { thing: 'frog', color: 'blue' })).toEqual({ k: 'color', w: 'blue' });
    expect(C.missing({ thing: 'frog', num: 'two' }, { thing: 'frog' })).toEqual({ k: 'num', w: 'one' });
    expect(C.missing({ thing: 'frog', num: 'one', act: 'fly' }, { thing: 'frog' })).toBe(null);
  });

  it('"Only one egg" is met by one egg on screen, also when "five" is tapped off again (and still asks while five stand)', () => {
    const w = D.LEVELS[2].wishes.find((x) => x.en === 'Oh no! Only one egg, please.'), all = { prep: D.PREPS, at: Object.keys(D.PLACES), scene: 'garden', goal: w.g };
    const five = { thing: 'egg', num: 'five' };
    expect(C.missing(five, w.g)).toEqual({ k: 'num', w: 'one' });
    const off = C.tap(five, 'num', 'five', all);
    expect(C.count(off)).toBe(1);
    expect(C.missing(off, w.g)).toBe(null);
    expect(C.missing(C.tap(five, 'num', 'one', all), w.g)).toBe(null);
    expect(C.pieces(w, off).filter((q) => q[1]).map((q) => q[0].toLowerCase())).toEqual(['one', 'egg']);
    expect(C.missing({ thing: 'egg' }, { thing: 'egg', num: 'two' })).toEqual({ k: 'num', w: 'two' });
  });

  // Written by hand: a "Can a ...?" wish is answered "Yes!" with the thing doing it, so its school answer must be yes
  // ("Can a penguin fly?" is "No, it can't."). Make-believe things may be any colour.
  const CAN_YES = ['Can a unicorn be yellow?'];
  it('every "Can a ...?" wish is one whose true answer is yes', () => {
    expect(wishes.filter((w) => /^Can an? /.test(w.en) && !CAN_YES.includes(w.en)).map((w) => w.en)).toEqual([]);
  });

  it('no wish says a body-part word (owner rule), not even in its plural', () => {
    const forms = BODY.flatMap((b) => [b, b + 's', { foot: 'feet', tooth: 'teeth' }[b]]).filter(Boolean);
    expect(wishes.filter((w) => forms.some((f) => new RegExp(`\\b${f}\\b`, 'i').test(w.en))).map((w) => w.en)).toEqual([]);
  });
});

describe('tapping', () => {
  const all = { prep: D.PREPS, at: Object.keys(D.PLACES), scene: 'garden' };
  it('a second tap takes a word away; a place word brings a place and leaves with it', () => {
    let P = C.tap({}, 'thing', 'cat', all); P = C.tap(P, 'color', 'red', all); expect(C.sentence(P)).toBe('A red cat');
    P = C.tap(P, 'color', 'red', all); expect(C.sentence(P)).toBe('A cat');
    P = C.tap(P, 'prep', 'under', all); expect(C.sentence(P)).toBe('A cat under the house');
    P = C.tap(P, 'at', 'house', all); expect(P.at).toBe('house'); expect(P.auto).toBeUndefined();   // the world's own guess, now confirmed
    P = C.tap(P, 'prep', 'under', all); expect(C.sentence(P)).toBe('A cat');
  });
  it('no tap ever ends in "in the table" or "in the island"', () => {
    for (const p1 of D.PREPS) for (const a1 of Object.keys(D.PLACES)) for (const flip of [0, 1]) {
      let P = { thing: 'cat' };
      for (const [k, w] of flip ? [['at', a1], ['prep', p1]] : [['prep', p1], ['at', a1]]) if (P[k] !== w) P = C.tap(P, k, w, all);
      expect(C.fits(P.prep, P.at), C.sentence(P)).toBe(true);
      expect(flip ? P.prep : P.at).toBe(flip ? p1 : a1);   // the last word tapped always counts
    }
  });
  it('the word the world adds by itself is never the one the wish still needs', () => {
    const g = { thing: 'book', prep: 'on', at: 'table' }, ctx = { prep: ['on', 'in', 'under'], at: ['box', 'table', 'bed'], scene: 'home', goal: g };
    expect(C.tap({ thing: 'book' }, 'prep', 'on', ctx).at).not.toBe('table');
    expect(C.tap({ thing: 'book' }, 'at', 'table', ctx).prep).not.toBe('on');
  });
});

describe('where things stand', () => {
  // the world box in pixels, as measured on phones, a tablet and a laptop, tall and short (short = a translation is open)
  const PX = [[320, 194], [320, 173], [320, 240], [390, 300], [390, 450], [768, 266], [768, 420], [1180, 276], [400, 330]];
  const BAR = 58;   // the button row
  const BOXES = PX.map(([w, h]) => { const u = Math.min(w / 100, h / 62); return [w / u, h / u, BAR / u]; });
  it('a house, a tree and every other place stands whole below the button row, on every screen', () => {
    for (const [W, H, top] of [...BOXES, [100, 62, 27]]) for (const at of Object.keys(D.PLACES)) {
      const q = C.placeAt(at, W, H, top);
      expect(q.y - q.h, `${at} on ${W.toFixed(0)}x${H.toFixed(0)}`).toBeGreaterThanOrEqual(top - 0.01);
      expect(q.x - q.w / 2, at).toBeGreaterThan(-3); expect(q.x + q.w / 2, at).toBeLessThan(W + 3);
    }
  });
  it('every order stays inside the world and shows its place word', () => {
    const bad = [];
    for (const [W, H, top] of BOXES) for (const num of Object.keys(D.NUMS)) for (const size of [undefined, ...D.SIZES]) for (const act of [undefined, 'fly', 'jump', 'dance'])
      for (const w of [{}, ...D.PREPS.flatMap((prep) => Object.keys(D.PLACES).filter((at) => C.fits(prep, at)).map((at) => ({ prep, at })))]) {
        const L = C.compose({ thing: 'cat', num, size, act, ...w }, W, H, top), name = `${W}x${H} ${num} ${size || ''} ${act || ''} ${w.prep || ''} ${w.at || ''}`;
        expect(L.items.length).toBe(D.NUMS[num]);
        for (const i of L.items) if (i.x - i.w / 2 < -1 || i.x + i.w / 2 > W + 1 || i.y > H || i.y - i.w * (1 + L.amp) < top - 0.01) bad.push(name + ' outside');
        if (L.place && L.place.y - L.place.h < top - 0.01) bad.push(name + ' place under the buttons');
        if (L.items.some((i) => i.w < 2.5)) bad.push(`${name} too small ${L.items[0].w.toFixed(1)}`);
        const p = L.place; if (!p) continue;
        const surface = p.y - C.PL[w.at].top * L.f - (C.PL[w.at].deep || 0) * L.f, mid = L.items[0];
        if (w.prep === 'on' && Math.abs(mid.y - surface) > 1) bad.push(name + ' not on top');
        if (w.prep === 'under' && !(mid.y >= p.y && mid.y - mid.w > surface - 1)) bad.push(name + ' not under');
        if (w.prep === 'next to' && L.items.some((i) => i.x < p.x + p.w / 2)) bad.push(name + ' not beside');
        if (w.prep === 'behind' && L.items.some((i) => i.z >= 3)) bad.push(name + ' not behind');
        if (w.prep === 'in' && L.items.some((i) => Math.abs(i.x - p.x) > p.w / 2 || i.z <= 3 || i.z >= 6)) bad.push(name + ' not inside');
      }
    expect(bad.slice(0, 12)).toEqual([]);
  });
  it('big is bigger than normal, normal is bigger than small, in every place', () => {
    for (const [W, H, top] of BOXES) for (const w of [{}, { prep: 'on', at: 'table' }, { prep: 'in', at: 'house' }, { prep: 'under', at: 'bed' }, { prep: 'next to', at: 'boat' }]) {
      const rel = (size) => { const L = C.compose({ thing: 'cat', size, ...w }, W, H, top); return L.place ? L.s / L.place.w : L.s; };
      expect(rel('big')).toBeGreaterThan(rel() * 1.15); expect(rel()).toBeGreaterThan(rel('small') * 1.3);
    }
  });
});

describe('sound', () => {
  it('every wish and every word has its clip', () => {
    const words = [...Object.keys(D.THINGS), ...Object.keys(D.COLORS), ...Object.keys(D.NUMS), ...D.SIZES, ...Object.keys(D.ACTS), ...D.PREPS, ...Object.keys(D.PLACES)];
    const files = [...wishes.map((w) => path.join(DIR, 'audio', slug(w.en) + '.mp3')),
      ...words.map((w) => (D.OWN.includes(w) ? path.join(DIR, 'audio', `w-${slug(w)}.mp3`) : path.join(ROOT, 'public/audio', slug(w) + '.mp3')))];
    expect(files.filter((f) => !fs.existsSync(f) || fs.statSync(f).size < 2000).map((f) => path.relative(ROOT, f))).toEqual([]);
    const used = new Set(files.map((f) => path.basename(f)));
    expect(fs.readdirSync(path.join(DIR, 'audio')).filter((f) => !used.has(f))).toEqual([]);
  });
  it('one voice: every shared clip the game plays was made in Jenny, the rest are its own', () => {
    const voice = {}, dir = path.join(ROOT, 'briefs/voice-provenance');
    for (const f of fs.readdirSync(dir).filter((x) => /^ship-\d+\.csv$/.test(x)).sort((a, b) => parseInt(a.slice(5)) - parseInt(b.slice(5))))
      for (const l of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) { const c = l.split(','); if (/^public\/audio\/[^/]+\.mp3$/.test(c[0])) voice[path.basename(c[0], '.mp3')] = c[2]; }
    const words = [...Object.keys(D.THINGS), ...Object.keys(D.COLORS), ...Object.keys(D.NUMS), ...D.SIZES, ...Object.keys(D.ACTS), ...D.PREPS, ...Object.keys(D.PLACES)].filter((w) => !D.OWN.includes(w));
    expect(words.filter((w) => !/jenny/.test(voice[slug(w)] || ''))).toEqual([]);
  });
  it("never the device's voice, and one Audio element for everything", () => {
    const src = read('game.js');
    expect(src).not.toMatch(/speechSynthesis|SpeechSynthesisUtterance|cdeSay/);
    expect(src.match(/new Audio\(/g).length).toBe(1);
  });
});

describe('text and pictures', () => {
  const files = fs.readdirSync(DIR).filter((f) => /\.(js|html)$/.test(f));
  it('no emoji in any file of the game', () => {
    expect(files.length).toBeGreaterThanOrEqual(6);
    for (const f of files) expect((read(f).match(/\p{Extended_Pictographic}|[☀-➿\u{1f1e6}-\u{1f1ff}]/gu) || []), f).toEqual([]);
  });
  it('fonts come from the look of all games (sticker.css, gameLook.test.js); only the one the first screen needs is loaded early', () => {
    const html = read('index.html');
    expect(html).toContain('<link rel="stylesheet" href="../sticker.css">'); expect(html).not.toMatch(/@font-face/);
    expect([...html.matchAll(/rel="preload"[^>]*href="([^"]+)"/g)].map((m) => m[1])).toEqual(['/fonts/fredoka-latin.woff2']);
    expect(html).not.toMatch(/fonts\.(googleapis|gstatic)/);
  });
  it('Hebrew and Spanish have every interface text and every wish, in their own language', () => {
    for (const l of ['he', 'es']) expect(Object.keys(STR[l]).sort()).toEqual(Object.keys(STR.en).sort());
    for (const [k, v] of Object.entries(STR.he)) expect(v, k).toMatch(/[֐-׿]/);
    for (const w of wishes) { expect(w.he, w.en).toMatch(/[֐-׿]/); expect(w.he).not.toMatch(/[A-Za-z]/); expect(w.es.length).toBeGreaterThan(4); expect(w.es).not.toBe(w.en); }
  });
  it('every interface text the game asks for exists', () => {
    const src = read('game.js'), keys = [...src.matchAll(/\bT\('([A-Za-z0-9_]+)'\)/g)].map((m) => m[1]).filter((k) => k !== 'k_');
    expect(keys.length).toBeGreaterThan(15);
    expect(keys.filter((k) => STR.en[k] == null)).toEqual([]);
    for (const k of C.ORDER) expect(STR.en['k_' + k]).toBeTruthy();
    for (const l of D.LEVELS) expect(STR.en[l.id === 'all' ? 'mix' : l.id]).toBeTruthy();
  });
});

describe('the name', () => {
  it('Three Blue Cats is the name everywhere: page, structured data, next-game card, hub, lists', () => {
    const html = read('index.html'), NAME = 'Three Blue Cats', src = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
    expect(html).toContain(`<h1 class="vh">${NAME}</h1>`);
    expect(html.match(/property="og:title" content="([^"]+)"/)[1]).toContain(NAME);
    const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    expect(ld[0]).toMatchObject({ name: NAME, url: 'https://childrendoenglish.com/games/three-blue-cats/' });
    expect(ld[1].mainEntity[0].name).toBe(`How do you play ${NAME}?`);
    expect(html).toContain('<link rel="canonical" href="https://childrendoenglish.com/games/three-blue-cats/">');
    for (const q of ld[1].mainEntity) { expect(html).toContain(`<h3>${q.name}</h3>`); expect(html).toContain(`<p>${q.acceptedAnswer.text}</p>`); }
    expect(src('public/games/next-game.js')).toContain(`'three-blue-cats':{p:'/games/three-blue-cats/shot',n:'${NAME}'`);
    expect(src('src/data/arcadeGames.js')).toContain(`{ id: 'three-blue-cats', name: '${NAME}'`);
  });
  it('the title says in plain words what the wishes ask for most, and every text says the same', () => {
    const html = read('index.html'), TITLE = 'Numbers, Colors and Places Game for Kids: Three Blue Cats';
    const n = (k) => wishes.filter((w) => w.g[k]).length;
    expect(Math.min(n('num'), n('color'), n('prep'))).toBeGreaterThan(Math.max(n('size'), n('act')));   // the three kinds asked for most, after the things themselves
    expect(html).toContain(`<title>${TITLE} | Children Do English</title>`); expect(html).toContain(`property="og:title" content="${TITLE}"`); expect(STR.en.title).toBe(`${TITLE} | Children Do English`);
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]), about = html.slice(html.indexOf('class="about"')).match(/<p>([\s\S]*?)<\/p>/)[1];
    for (const s of [html.match(/name="description" content="([^"]+)"/)[1], ld.description, about]) expect(s.slice(0, 140)).toMatch(/numbers, colors and place words/);
    for (const [l, words] of [['he', ['מספרים', 'צבעים', 'מילות מקום']], ['es', ['números', 'colores', 'lugares']]]) for (const x of [...words, 'Three Blue Cats']) expect(STR[l].title).toContain(x);
    for (const l of ['en', 'he', 'es']) {   // the tab and a saved link carry it in the language of the page
      const w = new JSDOM(`<title>${TITLE} | Children Do English</title>`, { runScripts: 'outside-only', url: `https://x.test/?lang=${l}` }).window;
      w.eval(read('../cde-l10n.js')); w.eval(read('l10n.js')); w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
      expect(w.document.title).toBe(STR[l].title);
    }
  });
  it('its picture is three blue cats, drawn from the game by scripts/three-blue-cats-cover.mjs', async () => {
    const px = (input) => sharp(input).resize(80, 50).removeAlpha().raw().toBuffer();
    const [a, b] = await Promise.all([px(path.join(DIR, 'shot.webp')), px(Buffer.from(cover()))]);
    let d = 0; for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - b[i]);
    expect(d / a.length).toBeLessThan(6);
    expect(cover().match(/<svg x=/g).length).toBe(3);
  });
});

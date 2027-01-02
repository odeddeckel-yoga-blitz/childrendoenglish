// Treasure Map (/games/treasure-map/): the maps are made by code, so the proof has to be too. Every way has exactly ONE
// reading (checked by a second, independent reader that understands the English sentences, not the game's own data), is
// solvable and short; left and right come one step at a time; every sentence is right English and has its clip.
import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import process from 'node:process';
import { WORDS } from '../data/words';

vi.setConfig({ testTimeout: 60000 });   // thousands of maps
const ROOT = process.cwd();
const DIR = path.join(ROOT, 'public/games/treasure-map');
const read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const win = {};
for (const f of ['data.js', 'core.js', '../three-blue-cats/art.js', 'art.js']) new Function('window', read(f))(win);
new Function('window', read('l10n.js'))(win);
const { TM_DATA: D, TM_CORE: C, TM_ART: A, CDE_STRINGS: STR } = win;
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const SPECS = [...D.LEVELS.flatMap((l, i) => l.rounds.map((s, j) => ({ s, lvl: i + 1, name: `level ${i + 1}, round ${j + 1}` }))), ...D.FREE.map((s, j) => ({ s, lvl: 8, name: `new maps ${j + 1}` }))];
const SEEDS = 150;
const maps = SPECS.map((x) => ({ ...x, rounds: Array.from({ length: SEEDS }, (_, i) => C.round(x.s, `t${i}`)) }));
const each = (f) => { for (const x of maps) x.rounds.forEach((o, i) => f(o, x, `${x.name} (${x.s.m} ${x.s.k} ${x.s.look || ''}) seed ${i}: ${o.parts.map(C.say).join(' ')}`)); };
const text = (o) => o.parts.map(C.say);

// ---- a second reader, written from the English only ----
const STEP = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
const TURN = { up: { left: 'left', right: 'right' }, right: { left: 'up', right: 'down' }, down: { left: 'right', right: 'left' }, left: { left: 'down', right: 'up' } };   // his left hand, by the way he looks on the page
const LOOKS = ['up', 'right', 'down', 'left'];
function walks(m, max = 8) {   // every walk along the streets that never comes to a crossing twice
  const out = [];
  const go = (nodes, dirs) => {
    out.push({ nodes, dirs });
    if (nodes.length > max) return;
    const n = nodes[nodes.length - 1], x = n % m.cols, y = Math.floor(n / m.cols);
    for (const [d, [dx, dy]] of Object.entries(STEP)) {
      const X = x + dx, Y = y + dy, b = Y * m.cols + X;
      if (X < 0 || Y < 0 || X >= m.cols || Y >= m.rows || b === m.pond || nodes.includes(b) || !m.edges[n < b ? `${n}-${b}` : `${b}-${n}`]) continue;
      go([...nodes, b], [...dirs, d]);
    }
  };
  go([m.start], []);
  return out;
}
function fits(m, w, said) {   // is this walk what the sentences say, and nothing more?
  let look = LOOKS[m.face]; const did = [];
  if (w.nodes.length < 2) return false;
  w.dirs.forEach((d, i) => {
    const a = w.nodes[i], b = w.nodes[i + 1], kind = m.edges[a < b ? `${a}-${b}` : `${b}-${a}`];
    if (i === 0 && d === look) did.push('Go straight.');
    if (kind === 'bridge') did.push('Cross the bridge.');
    else if (kind === 'hill') did.push(d === 'up' ? 'Go up the hill.' : '?');
    else if (d !== look) did.push(d === TURN[look].left ? `Turn left at the ${m.places[a]}.` : d === TURN[look].right ? `Turn right at the ${m.places[a]}.` : '?');
    look = d;
  });
  const end = m.places[w.nodes[w.nodes.length - 1]];
  const s = said.filter((x) => !x.startsWith('Start at') && !x.startsWith('The treasure'));
  return [`Stop at the ${end}.`, `Stop next to the ${end}.`].includes(s[s.length - 1]) && did.join(' ') === s.slice(0, -1).join(' ');
}

describe('every map', () => {
  it('has exactly one walk that fits the spoken way, and it is the one the game wants', () => {
    const bad = [];
    each((o, x, name) => {
      if (!o.map || !text(o)[0].startsWith('Start at')) return;
      if (text(o)[0] !== `Start at the ${o.map.places[o.map.start]}.`) bad.push(name + ' starts elsewhere');
      // rounds 'b' show the treasure: the child finds the words, so only the listening rounds have to be the only reading
      const ok = walks(o.map).filter((w) => fits(o.map, w, text(o)));
      if (x.s.m === 'a' ? ok.length !== 1 || ok[0].nodes.join() !== o.path.join() : !ok.some((w) => w.nodes.join() === o.path.join())) bad.push(`${name}: ${ok.length} walks`);
    });
    expect(bad).toEqual([]);
  }, 120000);

  it('the second reader notices a way that can be read twice (the check itself works)', () => {
    const o = C.round({ m: 'a', k: 'turn', side: 'left' }, 't1'), t = text(o);
    expect(walks(o.map).filter((w) => fits(o.map, w, t))).toHaveLength(1);
    const wrong = t.map((s) => s.replace('Turn left', 'Turn right'));   // the twin on the other side: another walk
    const other = walks(o.map).filter((w) => fits(o.map, w, wrong));
    expect(other).toHaveLength(1); expect(other[0].nodes.join()).not.toBe(o.path.join());
    const n = o.path[1], m = { ...o.map, places: { ...o.map.places } };   // the same place twice on the way
    m.places[n] = m.places[o.path[2]]; const k = C.follow({ ...m, places: { ...m.places, [o.path[0]]: 'x' } }, o.parts);
    expect(Array.isArray(k)).toBe(true);
  });

  it('left and right decide: with the other word the pirate ends at another place of the same name', () => {
    let n = 0;
    each((o, x) => {
      if (x.s.m !== 'a' || !['turn', 'side', 'turn2', 'down', 'down2'].includes(x.s.k)) return;
      const end = o.map.places[o.path[o.path.length - 1]], turn = o.parts.map((p) => p.t).lastIndexOf('turn');
      expect(Object.values(o.map.places).filter((p) => p === end)).toHaveLength(2);
      const flip = o.parts.map((p, i) => (i === turn ? { ...p, side: p.side === 'left' ? 'right' : 'left' } : p));
      expect(C.follow(o.map, flip)).toHaveLength(1); n++;
    });
    expect(n).toBeGreaterThan(1000);
  });

  it('is short, all crossings can be reached, and every place stands there once (but for the goal on both sides and one more pair)', () => {
    each((o, x, name) => {
      if (!o.map) return;
      expect(o.path.length - 1, name).toBeLessThanOrEqual(8); expect(o.path.length - 1, name).toBeGreaterThanOrEqual(1);
      expect(o.parts.length, name).toBeLessThanOrEqual(6);
      expect(o.map.cols, name).toBeLessThanOrEqual(4); expect(o.map.rows, name).toBe(4);
      expect(o.map.places[o.map.pond], name).toBeUndefined();
      expect(o.path, name).not.toContain(o.map.pond);
      const all = Object.values(o.map.places), twice = all.filter((p, i) => all.indexOf(p) !== i);
      const goal = o.map.places[o.path[o.path.length - 1]], both = x.s.m === 'a' && all.filter((p) => p === goal).length === 2;
      // the goal on both sides of the last turn, and then one more pair: the goal is never the only place drawn twice
      expect(twice.length, name).toBe(both ? 2 : 0); for (const p of twice) { expect(D.TWICE, name).toContain(p); expect(all.filter((q) => q === p), name).toHaveLength(2); }
      expect(all.length, name).toBeGreaterThanOrEqual(5);
      expect(Object.values(o.map.edges).filter((e) => e === 'bridge').length, name).toBe(o.map.river ? 1 : 0);
      expect(Object.values(o.map.edges).filter((e) => e === 'hill').length, name).toBe(o.map.hill ? 1 : 0);
      if (x.s.easy) for (const p of all) expect(D.EASY, name).toContain(p);
    });
  });

  it('listening maps with a turn: the goal is not the only place drawn twice, and the other pair is named by no direction', () => {
    let n = 0;
    each((o, x, name) => {
      if (x.s.m !== 'a' || !o.map || !o.parts.some((p) => p.t === 'turn') || o.map.river) return;
      const all = Object.values(o.map.places), goal = o.map.places[o.path[o.path.length - 1]];
      const pairs = [...new Set(all.filter((p, i) => all.indexOf(p) !== i))];
      expect(pairs, name).toContain(goal);
      const other = pairs.filter((p) => p !== goal);
      expect(other, name).toHaveLength(1);
      expect(o.parts.some((p) => p.p === other[0]), name).toBe(false);
      n++;
    });
    expect(n).toBeGreaterThan(1000);
  });

  it('"Go to the …": one such place, and the pirate can walk there without getting wet', () => {
    each((o, x, name) => {
      if (!['goto', 'then', 'stopat', 'stopnext'].includes(o.parts[0]?.t)) return;
      o.parts.filter((p) => p.p).forEach((p, i) => {
        const at = Object.keys(o.map.places).filter((n) => o.map.places[n] === p.p);
        expect(at, name).toHaveLength(1); expect(o.path[o.done[i]], name).toBe(+at[0]);
      });
      expect(o.map.places[o.map.start], name).toBeUndefined();
    });
  });

  it('when the child tells: the tiles on the screen can do it, in at most 8 taps', () => {
    let n = 0;
    each((o, x, name) => {
      if (x.s.m !== 'b' || !o.map) return;
      const tiles = C.tiles(o), way = C.tell(o.map, o.map.start, o.map.face, o.path[o.path.length - 1], tiles);
      expect(way, name).toBeTruthy(); expect(way.length, name).toBeLessThanOrEqual(8); expect(way[way.length - 1]).toBe('stop');
      let at = o.map.start, face = o.map.face;
      for (const w of way) { const c = C.obey(o.map, at, face, w); expect(c.ok, name).toBe(true); expect(c.n).not.toBe(o.map.pond); at = c.n; face = c.f; }
      expect(at, name).toBe(o.path[o.path.length - 1]); n++;
    });
    expect(n).toBeGreaterThan(1000);
  });

  it('left is his left, whichever way he walks on the page', () => {
    LOOKS.forEach((l, i) => { for (const s of ['left', 'right']) expect(LOOKS[C.sideDir(i, s)], `${l} ${s}`).toBe(TURN[l][s]); });
  });
});

describe('the levels', () => {
  it('7 levels of 6; level 1 only listens, from level 2 the two ways take turns', () => {
    expect(D.LEVELS.map((l) => l.rounds.length)).toEqual(Array(7).fill(6));
    expect(D.LEVELS.map((l) => l.rounds.map((r) => r.m).join(''))).toEqual(['aaaaaa', ...Array(6).fill('ababab')]);
  });
  it('one new kind of language per level: no left or right before level 4, walking up only until level 5, down from level 6', () => {
    const downAt = new Set();
    each((o, { lvl, s }, name) => {
      const t = text(o).join(' '), tiles = s.m === 'b' && o.map ? C.tiles(o) : [];
      if (lvl < 4) { expect(t, name).not.toMatch(/left|right/); expect(tiles.join(), name).not.toMatch(/left|right/); }
      if (lvl < 3) expect(t, name).not.toMatch(/straight|bridge|hill/);
      if (lvl < 2) expect(t, name).not.toMatch(/behind|front|between/);
      if (!o.map || !text(o)[0].startsWith('Start')) return;
      const dirs = o.path.slice(1).map((n, i) => LOOKS[C.dirOf(o.map, o.path[i], n)]);
      if (lvl === 4) expect(o.map.face, name).toBe(0);
      if (lvl < 6) { expect(o.map.face, name).not.toBe(2); expect(dirs, name).not.toContain('down'); }
      else if (dirs.includes('down')) downAt.add(lvl);
      if (lvl === 6) expect(o.map.face === 2 || dirs.includes('down'), name).toBe(true);
    });
    expect([...downAt].sort()).toEqual([6, 7, 8]);
  });
  it('both sides are asked about equally often', () => {
    const n = { left: 0, right: 0 }; each((o) => o.parts.forEach((p) => { if (p.t === 'turn') n[p.side]++; }));
    expect(n.left / (n.left + n.right)).toBeGreaterThan(0.45); expect(n.left / (n.left + n.right)).toBeLessThan(0.55);
  });
});

describe('the close-up (next to, behind, in front of, between)', () => {
  it('four chests, one of them fits; a chest between two places is never offered when "next to" is asked', () => {
    each((o, x, name) => {
      if (!o.scene || x.s.m !== 'a') return;
      const { goal, spots } = o.scene, id = (s) => s.prep + ' ' + s.p.join();
      expect(new Set(spots.map(id)).size, name).toBe(4);
      expect(spots.filter((s) => C.looksRight(goal, s) || id(s) === id(goal)), name).toHaveLength(1);
      if (goal.prep === 'next to') expect(spots.some((s) => s.prep === 'between'), name).toBe(false);
      expect(spots.some((s) => s !== goal && s.prep === goal.prep) || goal.prep === 'between', name).toBe(true);   // the place counts, not only the place word
      expect(spots.some((s) => s.prep !== goal.prep && s.p.includes(goal.p[0])) || goal.prep === 'between', name).toBe(true);
    });
  });
  it('all four place words come up, and the right chest is in every position', () => {
    const at = [0, 0, 0, 0], preps = new Set();
    each((o, x) => { if (!o.scene) return; preps.add(o.scene.goal.prep); if (x.s.m === 'a') at[o.scene.spots.indexOf(o.scene.goal)]++; });
    expect([...preps].sort()).toEqual([...D.PREPS].sort());
    const n = at.reduce((a, b) => a + b); at.forEach((k) => expect(k / n).toBeGreaterThan(0.18));
  });
  it('what the child tells is taken as English means it', () => {
    const g = (prep, ...p) => ({ prep, p });
    expect(C.looksRight(g('behind', 'tree'), g('behind', 'tree'))).toBe(true);
    expect(C.looksRight(g('behind', 'house'), g('behind', 'tree'))).toBe(false);
    expect(C.looksRight(g('next to', 'tree'), g('behind', 'tree'))).toBe(false);
    expect(C.looksRight(g('next to', 'house'), g('between', 'tree', 'house'))).toBe(true);   // true: it is next to both
    expect(C.looksRight(g('between', 'tree', 'house'), g('next to', 'tree'))).toBe(false);
  });
});

describe('the English', () => {
  // written out by hand, not taken from data.js
  const PLACES = ['school', 'house', 'tree', 'shop', 'bus stop', 'bank', 'hospital', 'library', 'police station', 'cinema', 'castle', 'park', 'beach'];
  const FOUND = ['a ball', 'a crown', 'a robot', 'a kite', 'a hat', 'a shell', 'a rocket', 'a teddy bear', 'an ice cream', 'a drum', 'a star', 'an umbrella', 'a balloon', 'a key', 'a cake', 'a trumpet', 'a car', 'a train', 'a book', 'a butterfly',
    'a dinosaur', 'a pizza', 'a unicorn', 'a guitar', 'a penguin', 'a dragon', 'a turtle', 'an owl', 'a duck', 'a flower', 'a rabbit', 'a fish'];
  const BETWEEN = ['the tree and the house', 'the bank and the shop', 'the school and the library', 'the hospital and the police station', 'the cinema and the bus stop', 'the castle and the tree', 'the shop and the house', 'the bank and the bus stop',
    'the school and the tree', 'the library and the cinema', 'the hospital and the shop', 'the castle and the house'];
  const FLAT = ['park', 'beach'];
  const want = [
    'Go straight.', 'Cross the bridge.', 'Go up the hill.',
    ...PLACES.flatMap((p) => [`Start at the ${p}.`, `Go to the ${p}.`, `Then go to the ${p}.`, `Stop at the ${p}.`, `Stop next to the ${p}.`, `This is the ${p}.`, `Turn left at the ${p}.`, `Turn right at the ${p}.`]),
    ...PLACES.filter((p) => !FLAT.includes(p)).flatMap((p) => ['next to', 'behind', 'in front of'].flatMap((w) => [`The treasure is ${w} the ${p}.`, `This is ${w} the ${p}.`])),
    ...BETWEEN.flatMap((b) => [`The treasure is between ${b}.`, `This is between ${b}.`]), ...FOUND.map((f) => `You found ${f}!`),
    'You turned left.', 'You turned right.', 'You went straight.', 'You went back.', 'You are in the water!', 'There is no street here.', 'There is no bridge here.', 'There is no hill here.', 'There is no treasure here.',
    'Tell the pirate the way to the treasure.', 'Tell the pirate where to look.'];

  it('the game can say these sentences and no others', () => { expect([...C.sentences()].sort()).toEqual([...want].sort()); });
  it('every round uses only sentences from that list', () => { const ok = new Set(want), bad = new Set(); each((o) => { text(o).forEach((s) => { if (!ok.has(s)) bad.add(s); }); (o.scene?.spots || []).forEach((s) => { const h = C.say({ t: 'here', w: s }); if (!ok.has(h)) bad.add(h); }); }); expect([...bad]).toEqual([]); });
  it('whatever two place tiles the child puts together, the answer to it is on the list too', () => {
    for (const q of D.PAIRS) for (const p of q) for (const prep of ['next to', 'behind', 'in front of']) expect(want).toContain(C.say({ t: 'here', w: { prep, p: [p] } }));
  });
  it('the word tiles', () => {
    expect(C.words()).toEqual(['go straight', 'turn left', 'turn right', 'cross the bridge', 'go up the hill', 'stop', 'next to', 'behind', 'in front of', 'between', ...PLACES.filter((p) => !FLAT.includes(p)).map((p) => 'the ' + p), 'left', 'right']);
  });
  it('the words are words the site teaches', () => {
    const known = new Set(WORDS.map((w) => w.word.toLowerCase())), units = fs.readFileSync(path.join(ROOT, 'src/data/units.js'), 'utf8').toLowerCase();
    const missing = [...PLACES, 'left', 'right', 'straight', 'turn', 'next to', 'behind', 'between', 'bridge', ...FOUND.map((f) => f.replace(/^an? /, ''))].filter((w) => !known.has(w) && !new RegExp(`en: ['"](the )?${w}['"]`).test(units));
    expect(missing).toEqual(['police station', 'shell', 'trumpet']);   // new here: the drawing and the voice bring them
  });
  it('every sentence and tile has its clip, and there is no clip without a use', () => {
    const files = fs.readdirSync(path.join(DIR, 'audio')).sort();
    expect(files).toEqual([...want.map((s) => slug(s) + '.mp3'), ...C.words().map((w) => 'w-' + slug(w) + '.mp3')].sort());
    for (const f of files) expect(fs.statSync(path.join(DIR, 'audio', f)).size, f).toBeGreaterThan(2500);
  });
});

describe('Hebrew and Spanish', () => {
  it('the same strings in all three, none empty but the English translate button', () => {
    const keys = Object.keys(STR.en).sort();
    for (const l of ['he', 'es']) { expect(Object.keys(STR[l]).sort()).toEqual(keys); for (const k of keys) expect(STR[l][k], `${l} ${k}`).toBeTruthy(); }
    for (const k of keys) expect(STR.he[k].replace('{n}', '').replace(' | Treasure Map', ''), k).not.toMatch(/[A-Za-z]/);
  });
  it('every direction has its translation, and Spanish joins "a el" and "de el"', () => {
    const he = new Set(), es = new Set(); each((o) => o.parts.forEach((p) => { he.add(C.tr(p, 'he')); es.add(C.tr(p, 'es')); }));
    for (const t of he) expect(t).toMatch(/^[\u0590-\u05FF ]+\.$/);
    for (const t of es) { expect(t).toMatch(/^[A-ZÁÉ][a-záéíóúñ ]+\.$/); expect(t).not.toMatch(/\b(a|de) el\b|undefined/); }
    expect(C.tr({ t: 'turn', side: 'left', p: 'bank' }, 'he')).toBe('פנו שמאלה ליד הבנק.');
    expect(C.tr({ t: 'turn', side: 'right', p: 'bank' }, 'es')).toBe('Gira a la derecha en el banco.');
  });
});

describe('the drawings', () => {
  it('every place, treasure and pirate is drawn; no letters on a picture, no emoji in the game', () => {
    expect(A.places.sort()).toEqual(Object.keys(D.PLACES).sort()); expect(A.own.sort()).toEqual([...D.OWN_ART].sort());
    const pics = [...A.places.map(A.place), ...D.TREASURES.map((t) => A.treasure(t)), ...[0, 1, 2, 3, 4].flatMap((k) => [0, 1, 2, 3].map((d) => A.pirate(k, d))), A.chest(true), A.chest(false), A.sea()];
    for (const p of pics) { expect(p).toMatch(/^<svg/); expect(p).not.toMatch(/undefined|NaN|<text/); }
    expect(new Set(pics).size).toBe(pics.length);
    for (const f of ['index.html', 'data.js', 'core.js', 'art.js', 'game.js', 'l10n.js']) expect(read(f), f).not.toMatch(/\p{Extended_Pictographic}/u);
  });
  it('the telescope is in his right hand: on the page to the right from behind, to the left from the front', () => {
    const x = (d) => +A.pirate(0, d).match(/translate\((\d+) \d+\) rotate/)[1];
    expect(x(0)).toBeGreaterThan(40); expect(x(2)).toBeLessThan(40);
  });
  it('the map draws the places of the map, with nothing else that could be "the tree" or "the house"', () => {
    each((o) => { if (o.map && o.map.pond % 3 === 0) expect((A.land(o.map).match(/data-place="[^"]+"/g) || []).length).toBe(Object.keys(o.map.places).length); });
  });
  it('the page is never mirrored', () => {
    expect(read('index.html')).toMatch(/id="world" dir="ltr"/); expect(read('index.html')).not.toMatch(/\[dir=["']?rtl[^{]*\{[^}]*scale/);
  });
});

describe('the plain title', () => {
  const TITLE = 'Giving Directions Game for Kids: Treasure Map', html = read('index.html');
  it('says what the game practises, and the description, the first sentence and the structured data say the same', () => {
    expect(html).toContain(`<title>${TITLE} | Children Do English</title>`); expect(html).toContain(`property="og:title" content="${TITLE}"`);
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]), first = html.slice(html.indexOf('class="about"')).match(/<p>([\s\S]*?)<\/p>/)[1].split('. ')[0];
    expect(ld.name).toBe('Treasure Map');
    for (const s of [html.match(/name="description" content="([^"]+)"/)[1], ld.description, first]) expect(s.slice(0, 120)).toMatch(/giving directions|giving and following directions/);
  });
  it('in Hebrew and Spanish the tab and a saved link carry it in that language', () => {
    for (const [l, word] of [['en', TITLE], ['he', 'הוראות הגעה'], ['es', 'dar direcciones']]) {
      const w = new JSDOM(`<title>${TITLE} | Children Do English</title>`, { runScripts: 'outside-only', url: `https://x.test/?lang=${l}` }).window;
      w.eval(read('../cde-l10n.js')); w.eval(read('l10n.js')); w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
      expect(w.document.title).toContain(word); expect(w.document.title).toContain('Treasure Map'); expect(w.document.title).toBe(w.CDE_STRINGS[l].title);
    }
  });
});

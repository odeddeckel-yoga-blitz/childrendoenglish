// Word in the Wall: the rules, the words and the recordings (no page). Thousands of walls per level: exactly one block changes,
// nothing outside the read-through lists can be made, about half of the later walls change the vowel, and the cheats that need
// no listening (blind, "take the only real word", hearing the consonants only) stay under their limits.
// The page itself: wordInTheWallPlay.test.js. Sizes and looks: e2e/word-in-the-wall.spec.js.
import { describe, it, expect, beforeAll, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Buffer } from 'node:buffer';
import { parseCsv } from '../../tools/voice-final-check.mjs';

vi.setConfig({ testTimeout: 30000 });
const ROOT = path.resolve(import.meta.dirname, '../..'), DIR = path.join(ROOT, 'public/games/word-in-the-wall');
let D, C, PICS;
beforeAll(() => {
  for (const f of ['data.js', 'core.js', 'pics.js']) new Function(fs.readFileSync(path.join(DIR, f), 'utf8'))();
  D = window.WITW_DATA; C = window.WITW_CORE; PICS = window.WITW_PICS;
});
// the same dice every time, so a limit can never fail by bad luck
function dice(seed) { let a = seed; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const N = 1500;
/** A child who is always right walks N walls of a level. */
function walk(L, seed, look, can) {
  const rnd = dice(seed), from = L.from.split(' '); let st = C.state(from[0]); st.can = can || null;
  for (let i = 0; i < N; i++) {
    if (i % 400 === 0) { st = C.state(from[(i / 400) % from.length]); st.can = can || null; }
    const w = C.next(st, L, rnd);
    if (!w) throw new Error(`${L.id}: no way on from ${st.w}`);
    look(w, st); C.answer(st, w, w.to, 0.4);
  }
}
const levels = () => [...D.LEVELS, D.RUN];
/** a word the child may know: on our list, or an everyday word without a recording */
const isReal = (s) => C.known(s) || (D.REAL || '').split(' ').includes(s);
const options = (w) => w.offers.flatMap((o, p) => o.map((u) => ({ p, u, s: C.swap(w.from, p, u) })));

// Strings no child may ever be able to build here, in English, and the few that are rude in Hebrew or Spanish when read aloud.
// Kept as checksums: this file is public and children look at source code too.
const NEVER = new Set(`04047abf5b 04058d7ed9 0584e4cef5 05e960c298 06bdb5dd41 0943b1bcd0 094f09b11f 0a545abbf5 0dd84e039e 0e176e8c41 0f5d1ae6b9 1100764c97 1559ea5a62 16f01574d9 1735c24d2b
  19e6c2d198 1e792b1fb3 1e7ba55f31 1f3620a5a0 202d8c6df6 20ab69a75d 219d549410 22f34a9d76 257b14c9fd 26afd9e7c7 2a1a94a26e 2dc0f2ee2a 2e02765594 2fb388963c 303aa400b6
  3068c4abac 3088e27357 30d7c4d982 323f99eb05 32bc4fa7d1 38f0959b61 3b4cae1e48 3bdaf8845a 3cf78e7bdb 4475144b28 47200f5e69 4a2c12a68b 4b2883a39d 4b85b40ffd 4f46e10024
  50168b7d27 53719a7260 53bb62b12d 5412e6c967 564cbb905f 57e97af5cd 5aefc45a90 5ee990895d 5f32483e73 5f4eb4f482 612f4490a8 63a44d5b0d 65585bc025 67c8a7bca9 694ab2a891
  6a1edd6821 6dd508ad25 6ed16ed2b7 714ab1ac37 7227d48e92 7450a6d204 749c4e129a 76f105aaf7 778c707aba 7833a29047 78c09f4120 7aedfb94c4 7b57c603a4 7eeff66e80 7f7125c212
  7ff22e7bb2 822640275f 83aa1287a8 83b9f0b503 84e19138ad 851bb4d75a 86c34036d2 8725556336 886f42b35b 88ff100e10 8a91da5664 8c8365eeb3 8eb36c509b 8ec0b9bb2b 90f988ce17
  9156f73ab8 94fa380429 972f68462e 981ecbc061 99e16cbb4c 9b183ea5ad 9be1a4e061 9c7ff8175d 9f77a76324 a077e9e4ec a082ee298a a0e9bf5f1c a1b1d137b4 a257d6ff5c a44574985c
  abd425a53d aca0688c3f af8301f2e6 b023a004e2 b38a914ca9 b3ace36965 b82132c7ae b8beaecbc0 ba0f97d899 bb5cc4ce74 bff8aed1e1 c0ae8276f3 c1059d331b c21201483c c4a76d3582
  c76269155b c904a1fbc3 c99d858666 ca4c5de119 ca6ab5f637 cafd8bf3a6 cbf941a89d cd21d2fb9e cd7c32392f cf4ac961a1 d033c1df7d d28281cec5 d30c216034 d46a0ee5ae d48d4d850e
  d544b9d0fd d59bdb887e d66849252a d6d620e29a d9cff76114 da410bd1d0 dc20215c90 dd443d24fd df9b057d30 e41f34b059 e7e7ae1120 ea55c1c099 eacb42d707 ebb18253a5 ecdb192ad8
  ed153a1caf ed2d4c31de ee17a26935 efa8789a3c f0c4ec6887 f4c042217c f795f7da73 fa17b490da fbdb722ef2 fc7edf1abf fca51e53d2 fd18f30a4b fe4a97042c ffa5c3e10a`.split(/\s+/));
const hash = (s) => crypto.createHash('sha1').update(`wall:${s}`).digest('hex').slice(0, 10);

describe('the words', () => {
  it('three blocks each, with a Hebrew and a Spanish meaning that no other word has', () => {
    const he = new Map(), es = new Map();
    expect(C.WORDS.length).toBeGreaterThanOrEqual(100);
    for (const w of C.WORDS) {
      expect(C.units(w).length, w).toBe(3); expect(C.units(w).join('')).toBe(w);
      const [h, s] = D.WORDS[w];
      expect(h, w).toMatch(/[א-ת]/); expect(s, w).toMatch(/[a-záéíóúñ]/i);
      expect(he.get(h), `${w} and ${he.get(h)}: ${h}`).toBeUndefined(); he.set(h, w);
      expect(es.get(s), `${w} and ${es.get(s)}: ${s}`).toBeUndefined(); es.set(s, w);
    }
  });
  it('no word and no harmless letter string is one that must never stand on this screen', () => {
    expect(NEVER.size).toBeGreaterThan(60);
    const all = [...new Set([...C.WORDS, ...D.REAL.split(' '), ...D.PLAIN.split(' ')])];
    expect(all.filter((s) => NEVER.has(hash(s)))).toEqual([]);
    expect(D.PLAIN.split(' ').filter((s) => C.known(s))).toEqual([]);
  });
  it('a letter string never sounds like a word of the list (c = k, ea = ee, x = ks)', () => {
    const snd = (w) => { const [a, v, z] = C.units(w); return [a === 'c' ? 'k' : a, v === 'ea' ? 'ee' : v, z].join('-'); };
    const real = new Set(C.WORDS.map(snd));
    expect([...D.PLAIN.split(' '), ...D.REAL.split(' ')].filter((s) => real.has(snd(s)))).toEqual([]);
    expect(D.PLAIN.split(' ').filter((s) => /^c(e|i)/.test(s))).toEqual([]);   // would be read with an s
  });
  it('every picture belongs to a word', () => { expect(Object.keys(PICS).filter((w) => !C.known(w))).toEqual([]); expect(Object.keys(PICS).length).toBeGreaterThanOrEqual(50); });
});

describe('the recordings', () => {
  it('every word has its clip, all in ONE voice at one speed, byte for byte the one that was heard back', () => {
    const rows = new Map(parseCsv(fs.readFileSync(path.join(ROOT, 'briefs/voice-provenance/word-in-the-wall.csv'), 'utf8')).map((r) => [path.basename(r.file, '.mp3'), r]));
    const bad = [];
    for (const w of C.WORDS) {
      const f = path.join(DIR, 'audio', `${w}.mp3`), r = rows.get(w);
      if (!r || !fs.existsSync(f)) { bad.push(`${w}: no clip or no record`); continue; }
      if (crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex') !== r.sha1) bad.push(`${w}: not the recorded bytes`);
    }
    expect(bad).toEqual([]);
    expect(new Set([...rows.values()].map((r) => r.voice)).size).toBe(1);
    // what a speech model wrote instead of the word: this list was read by a person, and nothing in it is a word children should not hear.
    // A clip recorded again that is heard in a new way fails here until somebody has read that too.
    const READ = new Set(('bat:but bead:bede bus:boss did:dead dot: fin:finn fin:fen fit:fett had:head hut:hot jog:jod jug:chilled jug:geld lid:lead lot:lut mat:matt '
      + 'math:mass meat:meet men:then moth:mos pat:hat path:past pen:pun pig:pain pig:paid pin:10 pit:pet ran:wren red:brad rich:which rip:red sad:said sat:set '
      + 'six:6 sun:son ten:10 thin:then tug:tulg vet:that wag:weg wet:what').split(' '));
    expect([...rows].flatMap(([w, r]) => [r.heard_tiny, r.heard_base, r.heard_small].map((t) => t.toLowerCase()).filter((t) => t !== w).map((t) => `${w}:${t}`)).filter((x) => !READ.has(x)), 'heard in a way nobody has read').toEqual([]);
    expect([...rows.keys()].sort()).toEqual([...C.WORDS].sort());
    expect(fs.readdirSync(path.join(DIR, 'audio')).sort()).toEqual(C.WORDS.map((w) => `${w}.mp3`).sort());
    const db = [...rows.values()].map((r) => +r.level_db);
    expect(Math.max(...db) - Math.min(...db)).toBeLessThan(3);
  });
  it('two words that the clips do not keep apart never meet: not as the next wall, not as a wrong letter beside the right one', () => {
    expect(D.CLOSE.split(' ').length).toBeGreaterThan(0);
    for (const p of D.CLOSE.split(' ')) { const [a, b] = p.split('/'); expect(isReal(a) && isReal(b), p).toBe(true); expect(C.diff(a, b), p).toBeGreaterThanOrEqual(0); expect(C.near(a), p).not.toContain(b); }
    for (const L of levels()) walk(L, 5, (w) => {
      if (C.close(w.from, w.to)) throw new Error(`${w.from} > ${w.to}`);
      for (const o of options(w)) if (o.p === w.p && o.s !== w.to && C.close(o.s, w.to)) throw new Error(`${w.to} beside ${o.s}`);
    });
  });
});

describe('the walls', () => {
  it('exactly one block changes, the right letter is offered, never the letter that is there, and only strings somebody read', () => {
    const made = new Set();
    for (const L of levels()) walk(L, 11, (w) => {   // plain ifs: a hundred thousand expects would take a minute
      const no = (why) => { throw new Error(`${L.id}: ${w.from} > ${w.to} ${JSON.stringify(w.offers)}: ${why}`); };
      if (C.diff(w.from, w.to) !== w.p) no('not exactly one block');
      if (!w.offers[w.p].includes(C.units(w.to)[w.p])) no('the right letter is missing');
      if (w.p === 1 && (w.offers[1].length < 2 || w.offers[1].some((v) => !isReal(C.swap(w.from, 1, v))))) no('a vowel that makes no real word, or one vowel only: no ear needed');
      w.offers.forEach((o, p) => { if (o.includes(C.units(w.from)[p])) no('the letter that is there'); if (new Set(o).size !== o.length) no('twice'); });
      for (const o of options(w)) { if (!isReal(o.s) && !C.plain(o.s)) no(`${o.s} can be made and is on no list`); if (L.small && o.s.length > 3) no(`${o.s} in a level of single letters`); made.add(o.s); }
    });
    expect([...made].filter((s) => NEVER.has(hash(s)))).toEqual([]);
    expect(made.size).toBeGreaterThan(250);
  });
  it('consonants first; then one pair of vowels at a time, and the wall asks for one of the pair, or for the way out of it', () => {
    expect(D.LEVELS.slice(0, 3).every((L) => L.slots[1] === 0)).toBe(true);
    for (const L of D.LEVELS.filter((x) => x.pair)) {
      let both = 0, vow = 0, astray = 0;
      walk(L, 3, (w) => {
        const mid = w.offers[1].map((v) => (v === 'ea' ? 'ee' : v)), here = L.pair.includes(C.units(w.from)[1].replace('ea', 'ee'));
        if (mid.length > 3) throw new Error(`${w.from}: ${mid}`);
        if (w.p === 1) { vow++; if (!here && !L.pair.includes(C.units(w.to)[1].replace('ea', 'ee'))) astray++; if (L.pair.every((v) => mid.includes(v) || (v === C.units(w.from)[1].replace('ea', 'ee')))) both++; }
      });
      expect(both / vow, `${L.id}: both sounds of the pair in play`).toBeGreaterThan(0.5);
      expect(astray / vow, `${L.id}: vowel walls that have nothing to do with the pair`).toBeLessThan(0.03);
    }
  });
  it('the place of the right letter is chance: always the first, the middle or the last one is no better than guessing', () => {
    const off = [];
    for (const L of levels()) {
      const at = {}, all = {};
      walk(L, 31, (w) => { const o = w.offers[w.p], k = `${w.p}/${o.length}`; (at[k] = at[k] || Array(o.length).fill(0))[o.indexOf(C.units(w.to)[w.p])]++; all[k] = (all[k] || 0) + 1; });
      for (const k in at) if (all[k] > 250) at[k].forEach((n, i) => { const want = 1 / at[k].length; if (Math.abs(n / all[k] - want) > 0.08) off.push(`${L.id}, block ${k}: place ${i + 1} is right in ${Math.round((100 * n) / all[k])}% of ${all[k]} walls`); });
    }
    expect(off).toEqual([]);
  });
  it('"red" never beside "ea": r-ea-d can be said just like it', () => {
    const met = [], rnd = dice(12);
    for (const L of levels().filter((x) => x.slots[1])) for (const from of ['rod', 'rid', 'read', 'reed'].filter(C.known)) for (let i = 0; i < 300; i++) {
      const w = C.next(C.state(from), L, rnd); if (w && w.to === 'red' && (from === 'read' || w.offers[1].includes('ea'))) met.push(`${L.id}: ${from} > red, ${w.offers[1]}`);
    }
    for (const L of levels()) walk(L, 13, (w) => { if (w.to === 'red' && (w.from === 'read' || options(w).some((o) => o.s === 'read'))) met.push(`${L.id}: ${w.from} > red`); });
    expect([...new Set(met)]).toEqual([]);
  });
  it('about half of the walls change the vowel once there are vowels', () => {
    for (const L of levels().filter((x) => x.slots[1] && x.id !== 'sh')) { let n = 0;   // 'sh' is about sh, ch and th
      walk(L, 7, (w) => { if (w.p === 1) n++; }); expect(n / N, L.id).toBeGreaterThan(0.38); expect(n / N, L.id).toBeLessThan(0.6); }
  });
  it('older children: a level that starts at ship, chip, chop and one with chip and cheap', () => {
    const at = (id) => D.LEVELS.find((L) => L.id === id);
    expect(at('sh').from).toMatch(/ship/); expect(at('ee').ex).toBe('chip, cheap');
    for (const id of ['sh', 'ee', 'mix']) { let big = 0; walk(at(id), 2, (w) => { if (w.to.length > 3) big++; }); expect(big / N, id).toBeGreaterThan(0.33); }
  });
  it('a missed word comes back after two more walls, and never as the very next one', () => {
    const L = D.LEVELS.find((x) => x.id === 'all'), rnd = dice(4); let back = 0, tries = 0;
    for (let i = 0; i < 300; i++) {
      const st = C.state('cat'); const w = C.next(st, L, rnd); C.answer(st, w, null, 1); tries++;
      for (let k = 0; k < 12; k++) { const v = C.next(st, L, rnd); if (k === 0) expect(v.to).not.toBe(w.to); if (v.to === w.to) { back++; break; } C.answer(st, v, v.to, 0.4); }
    }
    expect(back / tries).toBeGreaterThan(0.5);
  });
});

describe('the speed follows the child', () => {
  it('faster after right answers, slower after wrong ones, always inside the limits', () => {
    const L = D.LEVELS[2], st = C.state('cat'), right = () => { const w = C.next(st, L); C.answer(st, w, w.to, 0.3); }, wrong = (none) => { const w = C.next(st, L); C.answer(st, w, none ? null : 'x', 1); };
    const a = st.pace; right(); expect(st.pace).toBeLessThan(a);
    const b = st.pace; wrong(); expect(st.pace).toBeGreaterThan(b);
    for (let i = 0; i < 60; i++) right(); expect(st.pace).toBeCloseTo(C.PACE.min); expect(C.PACE.min).toBeGreaterThanOrEqual(3);
    for (let i = 0; i < 60; i++) wrong(true); expect(st.pace).toBeCloseTo(C.PACE.max);
  });
  it('wrong twice in a row: only the block that changes is open; right once: all are open again', () => {
    const L = D.LEVELS[2], st = C.state('cat'); let w;
    for (let i = 0; i < 2; i++) { w = C.next(st, L); C.answer(st, w, 'x', 0.5); }
    w = C.next(st, L); expect(w.offers.filter((o) => o.length).length).toBe(1); expect(w.offers[w.p].length).toBeGreaterThan(1);
    C.answer(st, w, w.to, 0.5); w = C.next(st, L); expect(w.offers.filter((o) => o.length).length).toBe(2);
  });
  it('after a mistake the two words said are always one block apart, both recorded, the wall first', () => {
    for (const L of levels()) walk(L, 9, (w) => { for (const o of [...options(w), { s: null }]) { if (o.s === w.to) continue; const [a, b] = C.pair(w, o.s); if (a !== w.to || !C.known(b) || C.diff(a, b) < 0) throw new Error(`${w.from} > ${w.to}, took ${o.s}: ${a}, ${b}`); } });
  });
});

describe('cheats that need no listening', () => {
  /** share of walls each cheat gets through */
  function cheats(L) {
    const r = { blind: 0, onlyReal: 0, consonants: 0, onVowelWalls: 0, consonantsAndReal: 0, knowsAllButVowel: 0, oneReal: 0 }; let vow = 0, worst = 0;
    walk(L, 21, (w) => {
      const all = options(w), real = all.filter((o) => isReal(o.s));
      r.blind += 1 / all.length; r.onlyReal += 1 / real.length; if (real.length === 1) r.oneReal++;
      if (w.p !== 1) { r.consonants++; r.consonantsAndReal++; return; }
      vow++; const mid = all.filter((o) => o.p === 1), sure = 1 / mid.filter((o) => isReal(o.s)).length; r.consonants += 1 / mid.length; r.onVowelWalls += 1 / mid.length; r.consonantsAndReal += sure; r.knowsAllButVowel += sure; worst = Math.max(worst, sure);
    });
    for (const k in r) r[k] /= /Vowel/.test(k) ? vow || 1 : N;
    r.worst = worst; return r;
  }
  // The player this game must not reward: hears every consonant, knows every word, and never hears the vowel.
  it('hears all consonants and knows all our words, but not the vowel: at most 60% of the vowel walls in every level, never sure of one', () => {
    const got = {};
    for (const L of levels().filter((x) => x.slots[1])) { const r = cheats(L); got[L.id] = `${Math.round(100 * r.knowsAllButVowel)}%`; if (r.knowsAllButVowel > 0.6 || r.worst > 0.5) got[L.id] += ` TOO SURE (worst wall ${Math.round(100 * r.worst)}%)`; }
    expect(Object.entries(got).filter(([, v]) => v.includes('TOO')).map((x) => x.join(' '))).toEqual([]);
  });
  it('the everyday words without a recording come from our own word lists', () => {
    const files = ['words.js', 'units.js', 'readings.js', 'lessons.js'].map((f) => fs.readFileSync(path.join(ROOT, 'src/data', f), 'utf8').toLowerCase()).join(' ');
    const clips = ['', 'cvc', 'pairs'].flatMap((d) => fs.readdirSync(path.join(ROOT, 'public/audio', d)));
    expect(D.REAL.split(' ').filter((w) => C.known(w) || !(new RegExp(`\\b${w}\\b`).test(files) || clips.includes(`${w}.mp3`)))).toEqual([]);
  });
  it('blind, "the only real word", and hearing only the consonants', () => {
    const seen = {};
    for (const L of levels()) {
      const r = seen[L.id] = cheats(L), later = L.slots[1] > 0;
      expect(r.blind, `${L.id} blind`).toBeLessThan(L.wait ? 0.34 : later ? 0.16 : 0.2);
      expect(r.oneReal, `${L.id}: walls with one real word only`).toBeLessThan(0.02);
      expect(r.onlyReal, `${L.id} only real`).toBeLessThan(L.wait ? 0.38 : later ? 0.24 : 0.3);
      if (later) { expect(r.onVowelWalls, `${L.id} consonants only, vowel walls`).toBeLessThan(0.6); expect(r.consonants, `${L.id} consonants only`).toBeLessThan(L.id === 'sh' ? 0.88 : 0.84); }
    }
    if (globalThis.process?.env.SHOW_CHEATS) console.log(Object.entries(seen).map(([k, r]) => `${k.padEnd(6)} ${Object.entries(r).map(([a, b]) => `${a} ${(100 * b).toFixed(0)}%`).join('  ')}`).join('\n'));
  });
});

describe('without sound', () => {
  it('only a picture to go by: no second word that fits the same picture can be made', () => {
    const TWO = { cap: 'hat', hat: 'cap', dad: 'man', man: 'dad', mad: 'bad', bad: 'mad', hot: 'heat', heat: 'hot' }, bad = {}, asked = {};
    for (const L of levels()) {
      const rnd = dice(18), from = L.from.split(' '), can = (w) => !!PICS[w]; let st = C.state(from[0]); st.can = can;
      for (let i = 0; i < 1500; i++) {
        const w = C.next(st, L, rnd); if (!w) { st = C.state(from[i % from.length]); st.can = can; continue; }
        if (TWO[w.to]) { asked[w.to] = (asked[w.to] || 0) + 1; if (options(w).some((o) => o.s === TWO[w.to])) { const k = `picture of ${w.to}, ${TWO[w.to]} on offer`; bad[k] = (bad[k] || 0) + 1; } }
        C.answer(st, w, w.to, 0.4);
      }
    }
    expect(bad).toEqual({}); for (const w of ['cap', 'hat', 'dad', 'mad', 'hot']) expect(asked[w], w).toBeGreaterThan(20);
  });
  it('English, no home language to show: the walls stay with words that have a picture, in every level, and never get stuck for long', () => {
    for (const L of levels()) {
      const rnd = dice(8), from = L.from.split(' '); let st = C.state(from[0]), stuck = 0; const can = (w) => !!PICS[w], met = new Set(); st.can = can;
      for (let i = 0; i < 400; i++) { const w = C.next(st, L, rnd); if (!w) { stuck++; st = C.state(from[i % from.length]); st.can = can; continue; } expect(can(w.to), w.to).toBe(true); expect(w.from).toBe(st.w); met.add(w.to); C.answer(st, w, w.to, 0.4); }
      expect(stuck / 400, L.id).toBeLessThan(0.1); expect(met.size, `${L.id}: different words`).toBeGreaterThanOrEqual(8);
      for (const w of from) { const b = C.state(w); b.can = can; expect(C.next(b, L, rnd), `${L.id} from ${w}`).toBeTruthy(); }   // where the page starts again
    }
  });
});

describe('the name and the page', () => {
  const NAME = 'Word in the Wall', TITLE = `Short Vowels Game for Kids: ${NAME}`, html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');
  it('the title says in plain words what it practises most: more levels are about short vowels than about anything else', () => {
    const vowels = D.LEVELS.filter((L) => L.half && L.small && L.slots[1]);
    const ends = D.LEVELS.filter((L) => !L.slots[1]), big = D.LEVELS.filter((L) => !L.small);
    expect(vowels.length).toBeGreaterThan(Math.max(ends.length, big.length));
    expect(html).toContain(`<title>${TITLE} | Children Do English</title>`); expect(html).toContain(`property="og:title" content="${TITLE}"`);
    const about = html.slice(html.indexOf('class="about"')).match(/<p>([\s\S]*?)<\/p>/)[1], ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    for (const s of [html.match(/name="description" content="([^"]+)"/)[1], ld.description, about]) expect(s.slice(0, 140)).toMatch(/short vowels and letter sounds/);
    new Function(fs.readFileSync(path.join(DIR, 'l10n.js'), 'utf8'))();
    expect(window.CDE_STRINGS.en.title).toBe(`${TITLE} | Children Do English`);
    for (const l of ['he', 'es']) expect(window.CDE_STRINGS[l].title).toContain(NAME);
  });
  it('its picture is the word "hut" in the hole of the wall, 480 x 300, drawn from the game by scripts/word-in-the-wall-cover.mjs', async () => {
    const { cover } = await import('../../scripts/word-in-the-wall-cover.mjs'), { default: sharp } = await import('sharp');
    const [a, b] = await Promise.all([sharp(Buffer.from(cover())), sharp(path.join(DIR, 'shot.webp'))].map((x) => x.resize(48, 30).removeAlpha().raw().toBuffer()));
    expect(b.length).toBe(48 * 30 * 3);
    let far = 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 24) far++;
    expect(far / a.length).toBeLessThan(0.02);
  });
  it('every level the page names is there, in the order it says', () => {
    expect(html).toContain('There are 11 levels of eight walls.'); expect(D.LEVELS.length).toBe(11); expect(D.ROUNDS).toBe(8);
    const text = html.slice(html.indexOf('Which English does it practice?'));
    let at = 0; for (const L of D.LEVELS.filter((x) => x.pair)) { const i = text.indexOf(L.ex, at); expect(i, L.ex).toBeGreaterThan(at); at = i; }
  });
});

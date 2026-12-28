// Who Is It? (/games/who-is-it/): the tiles make sentences, so every sentence they can make must be right English and must have
// its clip in the one voice; every round must be solvable with questions that split the group; and no sentence may ever be
// about skin, body or disability. The page itself: whoIsItPlay.test.js. Sizes and looks: e2e/who-is-it.spec.js.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import sharp from 'sharp';
import process from 'node:process';
import { Buffer } from 'node:buffer';
import { build } from '../../scripts/build-who-is-it-art.mjs';

const ROOT = process.cwd(), DIR = path.join(ROOT, 'public/games/who-is-it');
const read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const win = {};
for (const f of ['core.js', 'art.js', 'l10n.js']) new Function('window', read(f))(win);
const { WI_CORE: C, WI_ART: A, WI_TR: TR, CDE_STRINGS: STR } = win;
const seeded = (n) => () => { n = (n * 1103515245 + 12345) % 2147483648; return n / 2147483648; };

// Written out by hand, not taken from core.js: a mistake there must not teach the test the same mistake.
const COL = ['red', 'blue', 'green', 'yellow', 'white'], THING = ['a ball', 'a book', 'a cat', 'a flower', 'a balloon', 'an apple'], FEEL = ['happy', 'sad', 'angry', 'tired', 'surprised'];
const HC = ['black', 'brown', 'red', 'blond'], HL = ['long', 'short'];
const pairs = (l) => l.flatMap((x, i) => l.slice(i + 1).map((y) => `${x} or ${y}`));
const RIGHT = new Set(['Yes, it is.', "No, it isn't.", "That's me!", ...COL.slice(0, 4).map((c) => `It is ${c}.`),
  ...[['he', 'He', 'his', 'boy', ['shirt', 'hat']], ['she', 'She', 'her', 'girl', ['shirt', 'dress', 'hat']]].flatMap(([s, S, poss, kid, wear]) => [
    `It is a ${kid}. Who is ${s}?`, `Yes, ${s} is.`, `No, ${s} isn't.`, `Yes, ${s} does.`, `No, ${s} doesn't.`, `${S} stays.`, `${S} is a ${kid}.`,
    ...['shirt', 'hat'].flatMap((n) => COL.map((c) => `Is ${poss} ${n} ${c}?`)), ...pairs(COL.slice(0, 4)).map((c) => `Is ${poss} shirt ${c}?`),
    ...[...THING, 'glasses', ...[...HL, ...HC].map((h) => `${h} hair`), ...pairs(THING.slice(0, 4))].map((t) => `Does ${s} have ${t}?`),
    ...[...FEEL, ...pairs(FEEL.slice(0, 4))].map((f) => `Is ${s} ${f}?`),
    ...wear.flatMap((w) => COL.flatMap((c) => [`Is ${s} wearing a ${c} ${w}?`, `${S} is wearing a ${c} ${w}.`])),
    ...THING.map((t) => `${S} has ${t}.`), ...FEEL.map((f) => `${S} is ${f}.`), ...HL.flatMap((l) => HC.map((h) => `${S} has ${l} ${h} hair.`)),
    `${S} has glasses.`, `${S} doesn't have glasses.`, `${S} isn't wearing a hat.`])]);
const rounds = (at, n, seed = 7) => { const r = seeded(seed + at); return Array.from({ length: n }, (_, i) => C.round(at, i % 6, i % 2 === 0, r)); };
const standing = (R) => (R.L.mode === 'ask' ? R.kids.filter((k) => k.g === R.g) : R.kids);

describe('every sentence of the game', () => {
  it('is on the list written by hand, and nothing is missing', () => {
    expect(C.clips().filter((s) => !RIGHT.has(s))).toEqual([]);
    expect([...RIGHT].filter((s) => !C.clips().includes(s))).toEqual([]);
  });

  it('every order of taps in every level: the line shows only right English, with gaps, and ends in a sentence with a clip', () => {
    let states = 0, full = 0;
    for (let at = 0; at < 8; at++) {
      if (C.LEVELS[at].mode === 'listen') continue;
      for (const R of rounds(at, at === 7 ? 12 : 4)) {
        const tiles = R.rows.flat().flatMap(([k, ws]) => ws.map((w) => [k, w])), seen = new Set(), todo = [C.start(R.L)];
        const right = [...RIGHT].filter((s) => /\?$/.test(s) === (R.L.mode === 'ask') && !/^It is a/.test(s)).join('|');
        const WORD = { have: '(?:an? \\w+|glasses|\\w+ hair)', any: '[^|]+' }, fits = (ps) => new RegExp(`(^|\\|)${ps.map((x) => (typeof x === 'string' ? x.replace(/[?.]$/, '') : WORD[x.gap] || '\\w+')).join(' ')}[?.](\\||$)`).test(right);
        const okLine = new Map();
        while (todo.length) {
          const P = todo.pop(), key = JSON.stringify(Object.entries(P).sort()); if (seen.has(key)) continue; seen.add(key); states++;
          const ps = C.parts(P, R.L), text = C.text(P, R.L), show = ps.map((x) => (typeof x === 'string' ? x : '_')).join(' ');
          if (text) { full++; expect(RIGHT.has(text), text).toBe(true); continue; }   // asked: the line starts again
          if (!okLine.has(show)) {
            const i = ps.indexOf('or'), swap = i < 0 ? ps : [...ps.slice(0, i - 1), ps[i + 1], 'or', ps[i - 1]];   // "a flower or __": put in order when both are there
            okLine.set(show, fits(ps) || fits(swap));
          }
          expect(okLine.get(show), `${C.LEVELS[at].id}: ${show}`).toBe(true);
          for (const [k, w] of tiles) todo.push(C.tap(P, k, w, { L: R.L, g: R.g }).P);
        }
      }
    }
    expect(states).toBeGreaterThan(2000); expect(full).toBeGreaterThan(400);
  }, 60000);

  it('he, she, his, her, is, does and has are needed: the wrong one never enters the line', () => {
    const L4 = C.LEVELS[3], L6 = C.LEVELS[5], T = { ...C.LEVELS[7], tell: ['have', 'feel'], kinds: ['have', 'feel'] };
    const t = (L, g, ...taps) => taps.reduce(({ P }, [k, w]) => C.tap(P, k, w, { L, g }), { P: C.start(L) });
    expect(t(C.LEVELS[0], 'she', ['sub', 'his'])).toEqual({ P: { k: 'pos' }, err: 'gender' });
    expect(t(L4, 'she', ['have', 'a ball'], ['aux', 'Is'])).toEqual({ P: { k: 'have', a: 'a ball' }, err: 'aux' });
    expect(t(L4, 'he', ['aux', 'Does'], ['feel', 'sad'])).toEqual({ P: { k: 'feel', a: 'sad' }, err: 'aux' });
    expect(t(L6, 'he', ['sub', 'he'], ['col', 'red'])).toEqual({ P: { k: 'pos', noun: 'shirt', a: 'red' }, err: 'form' });
    expect(t(T, 'he', ['feel', 'sad'], ['aux', 'has']).err).toBe('aux');
    const line = (L, g, ...x) => C.text(t(L, g, ...x).P, L);
    expect(line(L6, 'she', ['sub', 'her'], ['col', 'blue'], ['col', 'red'], ['aux', 'Is'])).toBe('Is her shirt red or blue?');
    expect(line(L6, 'he', ['have', 'a cat'], ['aux', 'Does'], ['sub', 'he'], ['have', 'a ball'])).toBe('Does he have a ball or a cat?');
    expect(line(T, 'she', ['sub', 'she'], ['aux', 'has'], ['have', 'an apple'])).toBe('She has an apple.');
  });
});

describe('answers', () => {
  const K = { g: 'she', skin: 0, hc: 'red', hl: 'long', hs: 0, gl: false, hat: 'green', hatk: 0, top: 'dress', tc: 'blue', thing: 'cat', feel: 'sad', low: 0 };
  const a = (P) => C.answer(P, K);
  it('say what the drawing shows', () => {
    expect(a({ k: 'have', a: 'red hair' })).toBe('Yes, she does.'); expect(a({ k: 'have', a: 'short hair' })).toBe("No, she doesn't."); expect(a({ k: 'have', a: 'glasses' })).toBe("No, she doesn't.");
    expect(a({ k: 'have', a: 'a cat' })).toBe('Yes, she does.'); expect(a({ k: 'feel', a: 'sad' })).toBe('Yes, she is.'); expect(a({ k: 'feel', a: 'happy' })).toBe("No, she isn't.");
    expect(a({ k: 'wear', col: 'green', item: 'hat' })).toBe('Yes, she is.'); expect(a({ k: 'wear', col: 'blue', item: 'shirt' })).toBe("No, she isn't."); expect(a({ k: 'wear', col: 'blue', item: 'dress' })).toBe('Yes, she is.');
    expect(a({ k: 'pos', noun: 'hat', a: 'green' })).toBe('Yes, it is.'); expect(a({ k: 'pos', noun: 'hat', a: 'red' })).toBe("No, it isn't.");
    expect(a({ k: 'feel', a: 'happy', b: 'sad' })).toBe('She is sad.'); expect(a({ k: 'have', a: 'a ball', b: 'a cat' })).toBe('She has a cat.'); expect(a({ k: 'have', a: 'a ball', b: 'a book' })).toBe("No, she doesn't.");
    expect(C.answer({ k: 'pos', noun: 'shirt', a: 'red', b: 'blue' }, { ...K, top: 'shirt' })).toBe('It is blue.');
    expect(C.fact(K, { k: 'have', a: 'black hair' })).toBe('She has long red hair.'); expect(C.fact({ ...K, hat: null }, { k: 'wear', col: 'red', item: 'hat' })).toBe("She isn't wearing a hat.");
  });
  it('skin, hearing aid and wheelchair vary but change no answer and are in no sentence', () => {
    const seen = { skin: new Set(), aid: new Set(), chair: new Set() };
    for (let at = 0; at < 6; at++) for (const R of rounds(at, 40)) {
      for (const k of R.kids) for (const x of Object.keys(seen)) seen[x].add(k[x]);
      for (const q of C.all(R.L, R.rows, R.g)) for (const k of R.kids) expect(C.outcome(q, { ...k, skin: 3 - k.skin, aid: !k.aid, chair: !k.chair, low: 5 })).toBe(C.outcome(q, k));
    }
    expect([seen.skin.size, seen.aid.size, seen.chair.size]).toEqual([4, 2, 2]);
    expect([...C.clips(), ...C.TILES].join(' ')).not.toMatch(/skin|dark|light|fat|thin|big|small|tall|wheel|chair|aid|ugly|old|young/i);
  }, 60000);
});

describe('rounds', () => {
  it('8 levels of 6 rounds, 6 then 9 then 12 children (9 on a small phone); one new kind of language each', () => {
    expect(C.LEVELS.map((l) => l.id)).toEqual(['clothes', 'things', 'hair', 'feelings', 'wearing', 'or', 'listen', 'tell']); expect(C.ROUNDS).toBe(6);
    expect(C.LEVELS.map((l) => l.n)).toEqual([6, 6, 9, 9, 9, 12, 12, 12]);
    for (let at = 0; at < 8; at++) for (const [i, R] of rounds(at, 60).entries()) { expect(R.kids.length).toBeGreaterThanOrEqual(6); expect(R.kids.length).toBeLessThanOrEqual(i % 2 ? 9 : 12); }
  });

  it('question rounds: both boys and girls; the secret child can always be found; the first good question really splits; no single question ends a bigger round', () => {
    for (let at = 0; at < 6; at++) {
      const need = {};
      for (const R of rounds(at, 250)) {
        const W = R.kids[R.who], qs = C.all(R.L, R.rows, R.g); let on = standing(R), n = 0;
        expect(W.g).toBe(R.g); expect(on.length).toBeLessThan(R.kids.length); expect(on.length).toBeGreaterThanOrEqual(4);
        for (const q of qs) expect(RIGHT.has(C.text(q, R.L)), C.text(q, R.L)).toBe(true);
        const first = C.best(qs, on, W), sizes = {}; on.forEach((k) => { const x = C.outcome(first, k); sizes[x] = (sizes[x] || 0) + 1; });
        expect(on.length - Math.max(...Object.values(sizes))).toBeGreaterThanOrEqual(Math.floor(on.length * 0.34));
        if (R.kids.length > 6) for (const q of qs) expect(on.filter((k) => C.outcome(q, k) === C.outcome(q, W)).length, C.text(q, R.L)).toBeGreaterThan(1);
        while (on.length > 1) { const q = C.best(qs, on, W); expect(q, R.L.id).toBeTruthy(); on = on.filter((k) => C.outcome(q, k) === C.outcome(q, W)); n++; }
        expect(on).toEqual([W]); need[n] = (need[n] || 0) + 1; expect(n).toBeLessThanOrEqual(5);
      }
      expect(need[1] || 0, `${C.LEVELS[at].id} solved by one question`).toBeLessThan(25);
    }
  }, 60000);

  it('a question never takes something for granted: "his hat" and "his shirt" only when everybody has one', () => {
    for (const at of [0, 5]) for (const R of rounds(at, 80)) for (const k of R.kids) { expect(k.top).toBe('shirt'); if (at === 0) expect(k.hat).toBeTruthy(); }
    for (let at = 0; at < 8; at++) for (const R of rounds(at, 80)) for (const k of R.kids) {
      expect(k.g === 'he' && k.top === 'dress').toBe(false);
      if (C.words(R.rows, 'have').some((w) => /^an? /.test(w))) expect(k.thing, 'a child without a thing has no sentence').toBeTruthy();
      if (C.words(R.rows, 'feel').length) expect(k.feel).toBeTruthy();
    }
  }, 60000);

  it('listening: one child fits, and every sentence and the he / she are needed', () => {
    let pronoun = 0;
    for (const R of [...rounds(6, 300), ...rounds(6, 0), ...Array.from({ length: 200 }, (_, i) => C.round(6, i, true, seeded(i + 1), ['top', 'hat', 'thing']))]) {
      const W = R.kids[R.who];
      expect(R.kids.filter((k) => C.fits(k, W, R.facts))).toEqual([W]); expect(R.lines.length).toBe(R.facts.length); expect(R.facts.length).toBeGreaterThanOrEqual(2);
      for (const f of R.facts) expect(R.kids.filter((k) => C.fits(k, W, R.facts.filter((x) => x !== f))).length, `${f} is not needed`).toBeGreaterThan(1);
      const other = R.kids.filter((k) => k.g !== W.g && C.fits({ ...k, g: W.g }, W, R.facts)).length;
      if (C.alone(W, R.facts)) expect(other).toBe(0); else { expect(other).toBeGreaterThan(0); pronoun++; }
      for (const l of R.lines) expect(RIGHT.has(l), l).toBe(true);
      for (const k of R.kids) if (k !== W) expect(RIGHT.has(C.against(k, R))).toBe(true);
    }
    expect(pronoun).toBeGreaterThan(300);
    expect(rounds(6, 6).map((R) => R.facts.length)).toEqual([2, 2, 2, 3, 3, 3]);
  }, 60000);

  it('listening: a child who differs only in the hair can be told apart, so nobody wears a hat when the hair is told', () => {
    const hidden = []; let hair = 0, hats = 0;
    for (const R of [...rounds(6, 600), ...Array.from({ length: 300 }, (_, i) => C.round(6, i, true, seeded(i + 1), ['top', 'hat', 'thing', 'glasses', 'hair']))]) {
      if (R.facts.includes('hat')) hats++;
      if (!R.facts.includes('hair')) continue; hair++;
      const W = R.kids[R.who], rest = R.facts.filter((f) => f !== 'hair');
      for (const k of R.kids) if (k !== W && C.fits(k, W, rest) && (k.hat || W.hat)) hidden.push(`${R.lines.join(' ')} (${W.hc} hair, ${W.hat} hat; the other ${k.hc} hair, ${k.hat} hat)`);
    }
    expect(hidden.slice(0, 3)).toEqual([]); expect(hair).toBeGreaterThan(200); expect(hats).toBeGreaterThan(60);
  }, 60000);

  it('telling: true sentences find the child, one sentence alone never does', () => {
    for (const R of rounds(7, 200)) {
      const W = R.kids[R.who], qs = C.all(R.L, R.rows, R.g).filter((q) => C.holds(q, W));
      expect(R.kids.filter((k) => qs.every((q) => C.holds(q, k)))).toEqual([W]);
      for (const q of qs) expect(R.kids.filter((k) => C.holds(q, k)).length).toBeGreaterThan(1);
    }
  }, 60000);

  it('new faces every round', () => {
    const r = seeded(3), faces = Array.from({ length: 60 }, (_, i) => JSON.stringify(C.round(2, i % 6, true, r).kids));
    expect(new Set(faces).size).toBe(60);
  });

  it('help names a word of a sentence that still sends somebody away, until the sentence is whole', () => {
    for (const at of [0, 1, 2, 3, 4, 5, 7]) for (const R of rounds(at, 30)) {
      let P = C.start(R.L), n = 0; const on = standing(R);
      while (!C.done(P, R.L)) { const m = C.missing(P, R, on); expect(m, C.LEVELS[at].id).toBeTruthy(); const x = C.tap(P, m.k, m.w, { L: R.L, g: R.g }); expect(x.err).toBe(''); P = x.P; expect(++n).toBeLessThan(8); }
      const W = R.kids[R.who];
      expect(on.some((k) => (R.L.mode === 'tell' ? !C.holds(P, k) : C.outcome(P, k) !== C.outcome(P, W)))).toBe(true);
    }
  }, 60000);
});

describe('drawings', () => {
  const K = { g: 'she', skin: 0, hc: 'red', hl: 'short', hs: 0, gl: false, hat: null, hatk: 0, top: 'shirt', tc: 'blue', thing: 'cat', feel: 'sad', aid: false, chair: false, low: 0 };
  it('art.js is the written form of scripts/art (run scripts/build-who-is-it-art.mjs after a change)', () => { expect(read('art.js')).toBe(build()); });
  it('everything a sentence can say, and boy or girl, changes the picture', () => {
    const variants = { hc: HC, hl: HL, gl: [true, false], hat: [null, ...COL], tc: COL, top: ['shirt', 'dress'], thing: C.THINGS, feel: FEEL, g: ['he', 'she'], skin: [0, 1, 2, 3], aid: [true, false], chair: [true, false] };
    for (const [k, vs] of Object.entries(variants)) for (const hat of [null, 'red']) expect(new Set(vs.map((v) => A.child({ ...K, hat, [k]: v }))).size, k).toBe(vs.length);
    for (const p of ['stand', 'sit', 'wave']) for (const hs of [0, 1, 2]) for (const hl of HL) expect(A.childSvg({ ...K, hs, hl }, p)).not.toMatch(/undefined|NaN|null/);
  });
});

describe('he or she is never a guess', () => {
  const TIE = '#f7f0ff', CUE = [0xe8, 0x30, 0x8a], SKIRTS = ['#8a63c9', '#a8628f', '#7a6fa8'];
  const every = (n) => { const o = []; for (let at = 0; at < 8; at++) for (const R of rounds(at, n, 100)) o.push([at, R]); const r = seeded(5); for (let i = 0; i < n; i++) o.push([8, C.round(6, i, true, r, ['top', 'hat', 'thing'])]); return o; };
  // pixels of a colour in the finished picture, at the size of nine children on a 320 px phone: what is covered does not count
  const seen = async (k, pose, rgb) => {
    const { data } = await sharp(Buffer.from(A.childSvg(k, pose).replace('<svg', '<svg width="60" height="80"'))).flatten({ background: '#a9dd8d' }).raw().toBuffer({ resolveWithObject: true });
    let n = 0; for (let i = 0; i < data.length; i += 3) if (Math.hypot(data[i] - rgb[0], data[i + 1] - rgb[1], data[i + 2] - rgb[2]) < 45) n++;
    return n;
  };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

  it('boys: no plaits or pigtails, long hair never in levels 1 and 2 and rare after that', () => {
    let boys = 0, long = 0; const bad = [];
    for (const [at, R] of every(250)) {
      const l = R.kids.filter((k) => k.g === 'he'), n = l.filter((k) => k.hl === 'long').length; boys += l.length; long += n;
      if (n > (at < 2 || at === 8 ? 0 : 1)) bad.push(`level ${at + 1}: ${n} boys with long hair`);
      for (const k of l) for (const p of ['stand', 'sit', 'wave']) if (A.child(k, p).includes(TIE)) bad.push(`level ${at + 1}: a boy with plaits`);
    }
    expect([...new Set(bad)]).toEqual([]); expect(long / boys).toBeLessThan(0.1); expect(long).toBeGreaterThan(0);
  }, 60000);

  it('girls: a bow or earrings can be seen in every pose, with every hat, thing, hair and feeling, also in a wheelchair; boys have none', async () => {
    const list = every(12).flatMap(([, R]) => R.kids), base = list.find((k) => k.g === 'she'), few = [];
    for (const hat of [null, ...COL]) for (const hatk of [0, 1]) for (const chair of [false, true]) for (const hl of HL) for (const hs of [0, 1, 2]) list.push({ ...base, hat, hatk, chair, hl, hs, thing: 'balloon', aid: hs === 1, feel: FEEL[hs] });
    for (const [i, k] of list.entries()) {
      const pose = ['stand', 'sit', 'wave'][i % 3], n = await seen(k, pose, CUE);
      if (k.g === 'she' ? n < 14 : n > 0 || SKIRTS.some((s) => A.child(k, pose).includes(s))) few.push(`${k.g} ${pose} ${k.hat} chair ${k.chair}: ${n}`);
    }
    expect(few.slice(0, 8)).toEqual([]); expect(list.length).toBeGreaterThan(500);
  }, 120000);

  it('the skirt, the dress and the trousers can be seen on the wheelchair', async () => {
    const few = [];
    for (const low of [0, 1, 2]) for (const pose of ['stand', 'sit', 'wave']) for (const thing of [null, ...C.THINGS]) {
      const k = { g: 'she', skin: 1, hc: 'black', hl: 'long', hs: 0, gl: false, hat: null, hatk: 0, top: 'shirt', tc: 'yellow', thing, feel: null, chair: true, low };
      const n = await seen(k, pose, rgb(SKIRTS[low])); if (n < 90) few.push(`skirt ${low} ${pose} ${thing}: ${n}`);
      const b = await seen({ ...k, g: 'he', hl: 'short' }, pose, rgb(['#3a466f', '#5b5a70', '#4d6a78'][low])); if (b < 90) few.push(`trousers ${low} ${pose} ${thing}: ${b}`);
    }
    expect(few).toEqual([]);
  }, 60000);
});

describe('sound', () => {
  it('every sentence and every tile has its clip, and there is no clip too many', () => {
    const want = [...C.clips().map((s) => `${C.slug(s)}.mp3`), ...C.TILES.map((t) => `w-${C.slug(t)}.mp3`)], dir = path.join(DIR, 'audio');
    expect(new Set(want).size).toBe(want.length);
    expect(want.filter((f) => !fs.existsSync(path.join(dir, f)) || fs.statSync(path.join(dir, f)).size < 2000)).toEqual([]);
    expect(fs.readdirSync(dir).filter((f) => !want.includes(f))).toEqual([]);
    for (let at = 0; at < 8; at++) for (const R of rounds(at, 30)) for (const w of R.rows.flat().flatMap((g) => g[1])) expect(C.TILES.map(C.slug), w).toContain(C.slug(w));
  });
  it("never the device's voice, and one Audio element for everything", () => {
    const src = read('game.js');
    expect(src).not.toMatch(/speechSynthesis|SpeechSynthesisUtterance|cdeSay/); expect(src.match(/new Audio\(/g).length).toBe(1);
  });
});

describe('text', () => {
  const files = fs.readdirSync(DIR).filter((f) => /\.(js|html)$/.test(f));
  it('no emoji in any file of the game', () => {
    expect(files.length).toBeGreaterThanOrEqual(5);
    for (const f of files) expect(read(f).match(/\p{Extended_Pictographic}|[☀-➿\u{1f1e6}-\u{1f1ff}]/gu) || [], f).toEqual([]);
  });
  it('fonts and look come from sticker.css', () => { const h = read('index.html'); expect(h).toContain('<link rel="stylesheet" href="../sticker.css">'); expect(h).not.toMatch(/@font-face|fonts\.(googleapis|gstatic)/); });
  it('Hebrew and Spanish have every interface text, and a translation for every sentence', () => {
    for (const l of ['he', 'es']) expect(Object.keys(STR[l]).sort()).toEqual(Object.keys(STR.en).sort());
    for (const [k, v] of Object.entries(STR.he)) expect(v, k).toMatch(/[֐-׿]/);
    for (const s of C.clips()) {
      if (s === "That's me!") continue;
      expect(TR(s, 'he'), s).toMatch(/^[֐-׿ .,?']+$/); expect(TR(s, 'es'), s).toMatch(/^[¿A-ZÉ][^A-Z]*/); expect(TR(s, 'es'), s).not.toMatch(/undefined|[a-z]\?[a-z]|\s\?/); expect(TR(s, 'he')).not.toMatch(/\?[^$]|\s\?/); expect(TR(s, 'en')).toBe('');
    }
    expect(TR('Is she wearing a green hat?', 'he')).toBe('האם היא חובשת כובע ירוק?'); expect(TR('Is his shirt red or blue?', 'he')).toBe('האם החולצה שלו אדומה או כחולה?');
    expect(TR('She has long black hair.', 'es')).toBe('Ella tiene el pelo negro y largo.'); expect(TR('Is his hat white?', 'es')).toBe('¿El sombrero de él es blanco?'); expect(TR('He is wearing a yellow shirt.', 'es')).toBe('Él lleva una camisa amarilla.');
  });
  it('every interface text is asked for somewhere', () => {
    const code = read('game.js') + read('index.html');
    expect(Object.keys(STR.en).filter((k) => k !== 'title' && !C.LEVELS.some((l) => l.id === k) && !new RegExp(`['"]${k}['"]`).test(code))).toEqual([]);
  });
  it('every interface text the game asks for exists', () => {
    const keys = [...read('game.js').matchAll(/\bT\('([A-Za-z0-9_]+)'\)/g)].map((m) => m[1]);
    expect(keys.length).toBeGreaterThan(15); expect([...keys, ...C.LEVELS.map((l) => l.id), 'e_does', 'e_is', 'e_has', 'e_his', 'e_he', 'freeAsk', 'freeListen', 'freeTell', 'pick', 'marked'].filter((k) => STR.en[k] == null)).toEqual([]);
  });
});

describe('the plain title', () => {
  const TITLE = 'Describing People Game for Kids: Who Is It?', html = read('index.html');
  it('says what the game practises, and the description, the first sentence and the structured data say the same', () => {
    expect(html).toContain(`<title>${TITLE} | Children Do English</title>`); expect(html).toContain(`property="og:title" content="${TITLE}"`);
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]), first = html.slice(html.indexOf('class="about"')).match(/<p>([\s\S]*?)<\/p>/)[1].split('. ')[0];
    expect(ld.name).toBe('Who Is It?');
    for (const s of [html.match(/name="description" content="([^"]+)"/)[1], ld.description, first]) expect(s.slice(0, 120)).toMatch(/describing people/);
  });
  it('in Hebrew and Spanish the tab and a saved link carry it in that language', () => {
    for (const [l, word] of [['en', TITLE], ['he', 'מתארים אנשים'], ['es', 'describir personas']]) {
      const w = new JSDOM(`<title>${TITLE} | Children Do English</title>`, { runScripts: 'outside-only', url: `https://x.test/?lang=${l}` }).window;
      w.eval(read('../cde-l10n.js')); w.eval(read('l10n.js')); w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
      expect(w.document.title).toContain(word); expect(w.document.title).toContain('Who Is It?'); expect(w.document.title).toBe(w.CDE_STRINGS[l].title);
    }
  });
});

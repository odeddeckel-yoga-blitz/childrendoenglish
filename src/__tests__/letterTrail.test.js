// Letter Trail (/games/letter-trail/): the letters as data, the reader of what a child wrote, the finger on the path, and the
// tasks. The hand that writes is src/__tests__/helpers/letterTrailHand.js. The page: letterTrailPlay.test.js.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { loadGame, write, random, scribble, touch, straight } from './helpers/letterTrailHand.js';
import { clipFile } from '../data/clipVersions.js';
import { hand, dice, OKF, OTHER_WAY, TWO_PARTS, STRAY, BEGUN, HALF, APART } from './helpers/letterTrailKid.js';

const { D, C } = loadGame();
const ALL = Object.keys(D.LETTERS), SMALL = ALL.filter((c) => c === c.toLowerCase()), BIG = ALL.filter((c) => c !== c.toLowerCase());
const core = () => readFileSync('public/games/letter-trail/core.js', 'utf8'), data = () => readFileSync('public/games/letter-trail/data.js', 'utf8');
/** the game with one line of its source changed: a fault planted on purpose */
const broken = (file, from, to) => {
  const win = {}, src = { 'data.js': data(), 'core.js': core() };
  expect(src[file], `the line to break is still there: ${from}`).toContain(from);
  src[file] = src[file].replace(from, to);
  for (const f of ['data.js', 'core.js']) new Function('window', src[f])(win);
  return { D: win.CDE_DATA, C: win.CDE_RULES };
};

// ---- the school forms ----
const top = (C0, ch) => Math.min(...C0.letter(ch).s.flatMap((s) => s.p.map((p) => p[1]))), foot = (C0, ch) => Math.max(...C0.letter(ch).s.flatMap((s) => s.p.map((p) => p[1])));
const formFaults = (D0, C0) => {
  const out = [];
  for (const ch of 'abcdefghijklmnopqrstuvwxyz') {
    const tall = 'bdfhklt'.includes(ch), tail = 'gjpqy'.includes(ch), t = top(C0, ch), f = foot(C0, ch);
    if (tall ? t > 35 : ch === 'i' || ch === 'j' ? t < 40 : Math.abs(t - 100) > 4) out.push(`${ch}: its top is at ${t.toFixed(0)}`);
    if (tail ? f < 250 || f > 301 : Math.abs(f - 200) > 4) out.push(`${ch}: its foot is at ${f.toFixed(0)}`);
  }
  for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') { if (Math.abs(top(C0, ch)) > 2) out.push(`${ch}: its top is at ${top(C0, ch).toFixed(0)}`); if (foot(C0, ch) < 198 || foot(C0, ch) > 212) out.push(`${ch}: its foot is at ${foot(C0, ch).toFixed(0)}`); }
  for (const ch of Object.keys(D0.LETTERS)) C0.letter(ch).s.forEach((s, i) => {
    if (s.dot) { if (i !== C0.letter(ch).s.length - 1) out.push(`${ch}: the dot is not written last`); return; }
    const a = s.p[0], z = s.p.at(-1), ys = s.p.map((p) => p[1]), flat = Math.max(...ys) - Math.min(...ys) < 8, up = Math.abs(z[0] - a[0]) < 8 && Math.max(...s.p.map((p) => p[0])) - Math.min(...s.p.map((p) => p[0])) < 8;
    if (flat && z[0] < a[0]) out.push(`${ch}: stroke ${i + 1}, a bar, is written from right to left`);
    if (up && z[1] < a[1]) out.push(`${ch}: stroke ${i + 1}, a straight line, is written from the bottom up`);
    if (i === 0 && a[1] > (Math.min(...ys) + Math.max(...ys)) / 2 + 1 && !'adgqe'.includes(ch)) out.push(`${ch}: it starts in its lower half`);
  });
  // the round letters start at "two o'clock" and go to the left first
  for (const ch of 'acdgoqCGOQ') {
    const p = C0.letter(ch).s[0].p, round = p.slice(0, Math.min(p.length, 60)), xs = round.map((q) => q[0]), ys = round.map((q) => q[1]);
    const right = p[0][0] >= (Math.min(...xs) + Math.max(...xs)) / 2 - 1, high = p[0][1] <= Math.min(...ys) + (Math.max(...ys) - Math.min(...ys)) * 0.3;
    if (!(p[6][0] < p[0][0] && right && high)) out.push(`${ch}: the round part does not start at the top right going left`);
  }
  return out;
};

describe('the letters: one school print form each, in one grid', () => {
  it('all 52, on their lines, begun at the top, bars from left to right, dots last', () => {
    expect(ALL).toHaveLength(52); expect(SMALL.join('')).toBe('abcdefghijklmnopqrstuvwxyz'); expect(BIG.join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    expect(formFaults(D, C)).toEqual([]);
  });
  it('planted: a bar from right to left, a line from the bottom up, a letter off its line', () => {
    let b = broken('data.js', "t: ['M40,30 L40,200', 'M5,100 L78,100']", "t: ['M40,30 L40,200', 'M78,100 L5,100']"); expect(formFaults(b.D, b.C)).toEqual(['t: stroke 2, a bar, is written from right to left']);
    b = broken('data.js', "l: ['M20,0 L20,200']", "l: ['M20,200 L20,0']"); expect(formFaults(b.D, b.C)).toEqual(['l: stroke 1, a straight line, is written from the bottom up', 'l: it starts in its lower half']);
    b = broken('data.js', "p: ['M10,100 L10,300 L10,150", "p: ['M10,100 L10,200 L10,150"); expect(formFaults(b.D, b.C)).toEqual(['p: its foot is at 200']);
    b = broken('data.js', "o: ['M50,100 A50,150,50,50,-90,-450']", "o: ['M50,100 A50,150,50,50,-90,270']"); expect(formFaults(b.D, b.C)).toEqual(['o: the round part does not start at the top right going left']);
  });
  it('single-storey a and g: one stroke, a round part and a stem on its right', () => {
    for (const ch of 'ag') { const f = C.letter(ch); expect(f.s).toHaveLength(1); expect(f.s[0].p.at(ch === 'a' ? -1 : -30)[0]).toBeGreaterThan(90); }
  });
  it('the levels: every letter once, by movement, b long after d, and a word of letters already learnt with a picture and a clip', () => {
    expect(D.LEVELS.map((l) => l.letters).join('').split('').sort().join('')).toBe(ALL.slice().sort().join(''));
    const at = (ch) => D.LEVELS.findIndex((l) => l.letters.includes(ch));
    expect(at('b') - at('d')).toBeGreaterThanOrEqual(3); expect(at('q') - at('p')).toBeLessThan(0); expect(at('p') - at('q')).toBeGreaterThanOrEqual(3);
    expect(D.LEVELS.findIndex((l) => l.letters !== l.letters.toLowerCase())).toBe(8);   // capitals after all the small letters
    let have = '';
    for (const l of D.LEVELS) {
      have += l.letters;
      expect([...l.word].filter((ch) => !have.includes(ch)), `${l.word}: letters not learnt yet`).toEqual([]);
      expect([...l.letters].filter((ch) => l.word.includes(ch)).length, `${l.word} has a letter of ${l.letters}`).toBeGreaterThan(0);
      expect(l.word.length).toBeLessThanOrEqual(6); expect(l.rounds).toBe(l.plan.length); expect(l.plan.at(-1)).toEqual({ kind: 'word', word: l.word });
    }
    for (const [ch, w] of Object.entries(D.KEY)) expect(w.includes(ch), `${w} has ${ch}`).toBe(true);
    expect(Object.keys(D.KEY).join('')).toBe(SMALL.join(''));
    for (const w of [...Object.values(D.KEY), ...D.LEVELS.map((l) => l.word.toLowerCase())]) {
      expect(existsSync(`public/images/${w}.webp`), `picture of ${w}`).toBe(true);
      expect(D.WORDS[w][2], `clip of ${w}`).toBe(`/audio/${clipFile(w)}`); expect(existsSync(`public/audio/${w}.mp3`)).toBe(true);
    }
  });
});

// ---- the reader ----
// how children write a right letter. Each kind over all 52 letters, twice; the last three are past what the game must take.
const KINDS = { plain: {}, small: { scale: 0.35 }, large: { scale: 1.7 }, 'slanted right': { slant: 0.25 }, 'slanted left': { slant: -0.2 }, turned: { turn: 8 }, shaky: { shaky: 5 },
  slow: { step: 1.5, shaky: 1.2 }, fast: { step: 24 }, clumsy: { clumsy: 9 }, 'small, slanted, shaky and clumsy': { scale: 0.6, slant: 0.15, shaky: 3, clumsy: 6 } };
const HARD = { 'very shaky': { shaky: 9 }, 'very clumsy': { clumsy: 16 }, 'very slanted': { slant: 0.45 } };
const rate = (C0, kinds, seed = 7, times = 2) => Object.fromEntries(Object.entries(kinds).map(([k, o]) => {
  const rnd = random(seed); let ok = 0, n = 0; const no = [];
  for (const ch of ALL) for (let i = 0; i < times; i++) { n++; const r = C0.judge(ch, write(C0, ch, o, rnd)); if (r.ok) ok++; else no.push(`${ch}:${r.why}${r.like}`); }
  return [k, { ok, n, no }];
}));
const PAIRS = ['bd', 'db', 'pq', 'qp', 'nh', 'hn', 'ad', 'da', 'un', 'nu', 'mw', 'wm', 'il', 'li', 'ft', 'tf', 'vu', 'uv', 'ao', 'oa', 'ce', 'ec', 'rn', 'nr', 'gq', 'qg', 'bp', 'pb', 'dq', 'hb', 'bh', 'vy', 'yv', 'EF', 'FE', 'PR', 'RP', 'OQ', 'QO', 'PD', 'DP', 'VU', 'UV', 'MN', 'IT', 'TI', 'LI', 'CG', 'GC', 'KR', 'XY', 'AH'];
/** what should NOT pass, counted: { name: [passed, tried, who] } */
const wrongWriting = (C0, seed = 11) => {
  const rnd = random(seed), out = {}, add = (name, ch, strokes) => { const o = out[name] || (out[name] = [0, 0, '']); o[1]++; if (C0.judge(ch, strokes).ok) { o[0]++; o[2] += ch; } };
  for (const ch of ALL) {
    const s = C0.letter(ch).s;
    add('every stroke backwards', ch, write(C0, ch, { back: 'all', shaky: 2 }, rnd));
    s.forEach((q, i) => { if (!q.dot && C0.length(q.p) >= 60) add('one stroke backwards', ch, write(C0, ch, { back: [i], shaky: 2 }, rnd)); });
    if (s.length > 1) add('strokes in another order', ch, write(C0, ch, { order: [1, 0, ...s.slice(2).map((_, i) => i + 2)], shaky: 2 }, rnd));
    add('a scribble', ch, scribble(rnd)); add('a scribble', ch, scribble(rnd, 30)); add('a touch', ch, touch(rnd));
    if (!/[lI]/.test(ch)) for (const deg of [0, 30, 60, 90, 120, 150, 180, 270]) add('a straight line', ch, straight(rnd, deg));
  }
  for (const [asked, written] of PAIRS.map((x) => [...x])) for (let i = 0; i < 4; i++) add(`${written} for ${asked}`, asked, write(C0, written, { shaky: 3, clumsy: 4 }, rnd));
  return out;
};

describe('the reader: is what the child wrote this letter?', () => {
  it('right letters pass: small, large, slanted, turned, shaky, slow, fast and clumsy (the measured rates are printed)', { timeout: 240000 }, () => {
    const r = rate(C, KINDS), hard = rate(C, HARD);
    console.info('Letter Trail, right letters taken:\n' + [...Object.entries(r), ...Object.entries(hard)].map(([k, v]) => `  ${k}: ${v.ok}/${v.n}${v.no.length ? ' (not: ' + v.no.join(' ') + ')' : ''}`).join('\n'));
    for (const [k, v] of Object.entries(r)) expect(v.no, k).toEqual([]);
    for (const [k, v] of Object.entries(hard)) expect(v.ok / v.n, k).toBeGreaterThan(0.8);   // beyond the promise: most still pass
  });
  it('the other school forms pass too, and a pencil lifted in the middle of a stroke changes nothing', () => {
    const rnd = random(3);
    for (const ch of Object.keys(D.ALSO)) for (let f = 1; f < C.forms(ch).length; f++) expect(C.judge(ch, write(C, ch, { form: f, shaky: 2 }, rnd)).ok, `${ch}, form ${f + 1}`).toBe(true);
    for (const ch of 'adgbpnmhkR') {
      const cut = write(C, ch, { shaky: 2 }, rnd).flatMap((s) => (s.length > 12 ? [s.slice(0, Math.floor(s.length * 0.55)), s.slice(Math.floor(s.length * 0.55))] : [s]));
      expect(C.judge(ch, cut).ok, `${ch} with the pencil lifted`).toBe(true);
    }
  });
  it('what is not the letter does not pass: backwards, another order, b for d, p for q, n for h, a scribble, a touch, a line', { timeout: 240000 }, () => {
    const r = wrongWriting(C), sum = {};
    for (const [k, [pass, n]] of Object.entries(r)) { const g = / for /.test(k) ? 'another letter' : k; sum[g] = sum[g] || [0, 0]; sum[g][0] += pass; sum[g][1] += n; }
    console.info('Letter Trail, wrong writing taken as right:\n' + Object.entries(sum).map(([k, [p, n]]) => `  ${k}: ${p}/${n}`).join('\n'));
    expect(Object.entries(r).filter(([, v]) => v[0]).map(([k, v]) => `${k}: ${v[0]} of ${v[1]} (${v[2]})`)).toEqual([]);
  });
  it('says what it saw: the direction, the order, the other letter, the missing dot, or nothing it can name', () => {
    const rnd = random(5), why = (ch, s) => { const r = C.judge(ch, s); return r.why + (r.like ? ':' + r.like : ''); };
    expect(why('l', write(C, 'l', { back: 'all' }, rnd))).toBe('direction');
    expect(why('t', write(C, 't', { back: [1] }, rnd))).toBe('direction');   // the bar from right to left, as a Hebrew hand would
    expect(why('o', write(C, 'o', { back: 'all' }, rnd))).toBe('direction');
    expect(why('t', write(C, 't', { order: [1, 0] }, rnd))).toBe('order');
    expect(why('d', write(C, 'b', {}, rnd))).toBe('other:b'); expect(why('q', write(C, 'p', {}, rnd))).toBe('other:p'); expect(why('h', write(C, 'n', {}, rnd))).toBe('other:n');
    expect(why('i', write(C, 'i', {}, rnd).slice(0, 1))).toBe('dot'); expect(why('j', write(C, 'j', {}, rnd).slice(0, 1))).toBe('dot');
    expect(why('a', scribble(rnd))).toBe('unclear'); expect(why('a', touch(rnd))).toBe('unclear'); expect(why('a', [])).toBe('unclear');
    // the two cases of a letter are one shape here: a small c for C is not "another letter"
    for (const ch of 'cosvwxzp') expect(C.judge(ch.toUpperCase(), write(C, ch, {}, rnd)).why, ch).not.toBe('other');
  });
  it('planted: a reader that does not look at the direction, at the order or at the other letters lets them pass', { timeout: 240000 }, () => {
    const few = (C0) => { const rnd = random(2); return ['l', 'c', 'o', 't', 'x'].map((ch) => C0.judge(ch, write(C0, ch, { back: 'all' }, rnd)).ok); };
    expect(few(C)).toEqual([false, false, false, false, false]);
    // 1. the line is also read from its end: a letter written backwards is the letter
    let b = broken('core.js', 'kid: SLANT.map(function(k){ return shape(join(raw).map(', 'kid: SLANT.map(function(k){ return shape(join(raw).reverse().map('); expect(few(b.C).slice(0, 3)).toEqual([true, true, true]);
    // 2. no other letters are looked at: what is near enough passes (r for n, b for h, F for E); with them, none of these does
    b = broken('core.js', "if(o !== ch && M.twins.indexOf(o) < 0)", 'if(false)'); for (const [asked, written] of [['n', 'r'], ['h', 'b'], ['E', 'F'], ['u', 'v']]) { expect(b.C.judge(asked, write(b.C, written, {}, random(1))).ok, `${written} for ${asked}`).toBe(true); expect(C.judge(asked, write(C, written, {}, random(1))), `${written} for ${asked}`).toMatchObject({ ok: false, why: 'other', like: written }); }
    // 3. everything near enough passes: a scribble is a letter
    b = broken('core.js', 'var OK = 0.2,', 'var OK = 0.9,'); expect(b.C.judge('a', scribble(random(4))).why).not.toBe('unclear');
    // 4. a reader that is too strict fails the shaky hand
    b = broken('core.js', 'var OK = 0.2,', 'var OK = 0.03,'); expect(rate(b.C, { shaky: KINDS.shaky }, 7, 1).shaky.no.length).toBeGreaterThan(5);
  });
});

// ---- the second hand: letters built apart from the game's strokes (the review of 12-28) ----
const N = 20;
/** how a letter is read, N times, at clumsiness 1.3: { ok, other, said: { 'other:d': 3, ... } } */
const read = (C0, asked, strokes, o = {}, seed = 1) => {
  const d = dice(asked.charCodeAt(0) * 977 + seed), said = {}; let ok = 0, other = 0;
  for (let i = 0; i < N; i++) { const r = C0.judge(asked, hand(strokes, { lvl: 1.3, ...o }, d), 14), k = r.ok ? 'ok' : r.why + (r.like ? ':' + r.like : ''); said[k] = (said[k] || 0) + 1; if (r.ok) ok++; if (r.why === 'other') other++; }
  return { ok, other, said };
};
const kid = (C0) => {
  const out = { right: [0, 0], named: [0, 0], twoParts: [0, 0], stray: [0, 0], apart: [0, 0], small: [0, 0], begun: [0, 0], notBegun: [0, 0], who: [] };
  for (const lvl of [0.5, 1, 2]) for (const ch in OKF) { const d = dice(99 + ch.charCodeAt(0)); for (let i = 0; i < 4; i++) { out.right[1]++; if (C0.judge(ch, hand(OKF[ch], { lvl }, d), 14).ok) out.right[0]++; } }
  for (const [name, ch, st, want] of OTHER_WAY) { const r = read(C0, ch, st, {}, name.length); out.named[0] += r.other; out.named[1] += N; if (r.other > 1) out.who.push(`${name}: ${JSON.stringify(r.said)}`); if (want === 'ok' && r.ok < N) out.who.push(`${name}: taken ${r.ok}`); }
  for (const [ch, st] of TWO_PARTS) { const r = read(C0, ch, st); out.twoParts[0] += r.ok; out.twoParts[1] += N; if (r.ok < N - 1) out.who.push(`${ch} in two parts: ${r.ok}`); }
  for (const [name, ch, st] of STRAY) { const r = read(C0, ch, st, {}, name.length); out.stray[0] += r.ok; out.stray[1] += N; }
  for (const grp of APART) for (const a of grp) for (const b of grp) if (a !== b) { const r = read(C0, a, OKF[b], {}, 3); out.apart[0] += r.ok; out.apart[1] += N; if (r.ok > 1) out.who.push(`${b} taken for ${a}: ${r.ok}`); }
  for (const ch of 'cosvwxz') { const r = read(C0, ch.toUpperCase(), OKF[ch]); out.small[0] += r.ok; out.small[1] += N; }
  for (const [ch, n] of BEGUN) { const d = dice(ch.charCodeAt(0) + n); for (let i = 0; i < 10; i++) { out.begun[1]++; if (C0.begun(ch, hand(OKF[ch].slice(0, n), { lvl: 1.3 }, d), 14)) out.begun[0]++; } }
  for (const [ch, st] of HALF) { const d = dice(ch.charCodeAt(0)); for (let i = 0; i < 10; i++) { out.begun[1]++; if (C0.begun(ch, hand([st], { lvl: 1.3 }, d), 14)) out.begun[0]++; } }
  for (const [ask, wr] of [['t', 'o'], ['E', 'O'], ['a', 'x'], ['d', 'z'], ['n', 's'], ['A', 'S']]) { const d = dice(7); for (let i = 0; i < 10; i++) { out.notBegun[1]++; if (C0.begun(ask, hand(OKF[wr], { lvl: 1.3 }, d), 14)) out.notBegun[0]++; } }
  for (const ch of 'tElAH') { const d = dice(3); for (let i = 0; i < 10; i++) { out.notBegun[1]++; if (C0.begun(ch, hand([OKF[ch][0].slice().reverse()], { lvl: 1.3 }, d), 14)) out.notBegun[0]++; } }
  return out;
};
describe('the reader and a hand of its own (letters not made from the game\'s strokes)', () => {
  const r = kid(C);
  it('prints what it measured', () => {
    console.info('Letter Trail, the second hand:\n' + [['right letters taken', r.right], ['right picture written another way, CALLED another letter', r.named], ['a d g q in two parts taken', r.twoParts], ['with a stray mark taken', r.stray],
      ['another letter of the same group taken', r.apart], ['c o s v w x z small for the capital taken', r.small], ['beginnings seen as beginnings', r.begun], ['not a beginning, seen as one', r.notBegun]].map(([k, v]) => `  ${k}: ${v[0]}/${v[1]}`).join('\n'));
    expect(r.who).toEqual([]);
  });
  it('ordinary letters pass, the letters of a group stay apart (b d p q · a d q g o · b h n r ...), small for a capital is taken', () => {
    expect(r.right[0] / r.right[1]).toBeGreaterThan(0.99); expect(r.apart[0] / r.apart[1]).toBeLessThan(0.005); expect(r.small[0] / r.small[1]).toBeGreaterThan(0.97);
  });
  it('a finished picture that is the asked letter is not called another letter; o begun anywhere the right way round is simply taken', () => {
    expect(r.named[0] / r.named[1]).toBeLessThan(0.02);
    for (const [name, ch, st, want] of OTHER_WAY) if (!want) expect(read(C, ch, st, {}, name.length).ok, `${name}: it is still not the way to write it`).toBe(0);
    // and a real other letter keeps its name
    for (const [asked, written] of [['d', 'b'], ['q', 'p'], ['h', 'n'], ['a', 'd'], ['o', 'a'], ['F', 'E']]) { const said = read(C, asked, OKF[written]).said; expect((said[`other:${written}`] || 0) + (said[`other:${written.toUpperCase()}`] || 0), `${written} for ${asked}: ${JSON.stringify(said)}`).toBeGreaterThanOrEqual(N - 3); }   // the rest: "let's look at it together", when stroke and picture do not agree
  });
  it('a d g q in two parts are taken; one stray touch or short mark apart from the letter is left out, but a dot over a line is an i', () => {
    expect(r.twoParts).toEqual([4 * N, 4 * N]); expect(r.stray[0] / r.stray[1]).toBeGreaterThan(0.8);
    expect(C.judge('c', [...hand(OKF.c, {}, dice(2)), [[230, 60], [231, 62]]], 14)).toMatchObject({ ok: true, stray: true });
    expect(read(C, 'l', OKF.i).ok).toBe(0); expect(read(C, 'l', OKF.t).ok).toBe(0); expect(read(C, 'o', OKF.Q).ok + read(C, 'F', OKF.E).ok).toBe(0);
  });
  it('the first strokes of a letter, or half a stroke, are a beginning; another letter or a stroke from its end is not', () => {
    expect(r.begun).toEqual([r.begun[1], r.begun[1]]); expect(r.notBegun[0] / r.notBegun[1]).toBeLessThan(0.03);
    expect(C.begun('t', [], 14)).toBe(true);
  });
  it('the stem of a, d, g and q is one upright line, on the pad and on the sheet (both are drawn from this data)', () => {
    for (const ch of 'adgq') { const p = C.letter(ch).s[0].p, at = p.findIndex((q) => Math.abs(q[0] - 96) < 0.6 && Math.abs(q[1] - 150) < 3), rest = p.slice(at), end = rest.findIndex((q, i) => i > 30 && q[1] >= (ch === 'g' ? 249 : ch === 'q' ? 293 : 199.5)), stem = rest.slice(0, end); expect(at, ch).toBeGreaterThan(40); expect(Math.max(...stem.map((q) => Math.abs(q[0] - 96))), `${ch}: the stem leans`).toBeLessThan(1); }
  });
  it('planted: without the picture a right b is called d again; without the second form a in two parts fails; a stem that leans is seen', () => {
    let b = broken('core.js', "    if(r.why === 'other'){\n      if(pic.best === ch && (pic.sure", "    if(false){\n      if(pic.best === ch && (pic.sure");
    expect(OTHER_WAY.reduce((n, [name, ch, st]) => n + read(b.C, ch, st, {}, name.length).other, 0)).toBeGreaterThan(40);
    b = broken('data.js', "a: [[ROUND, 'M96,100 L96,200']], ", ''); expect(read(b.C, 'a', TWO_PARTS[0][1]).ok).toBeLessThan(N - 3);
    b = broken('core.js', 'if(small.length && !(pic.best !== ch', 'if(false && !(pic.best !== ch'); expect(b.C.judge('c', [...hand(OKF.c, {}, dice(2)), [[230, 60], [231, 62]]], 14).ok).toBe(false);
    b = broken('core.js', 'for(i = 0; i < starts[ch].length; i++) if(near(starts[ch][i]) <= OK) return true;', ''); expect(b.C.begun('t', hand([OKF.t[0]], {}, dice(1)), 14)).toBe(false);
    b = broken('data.js', "var BOWL = 'M87,122 A48,150,48,50,-35,-360'", "var BOWL = 'M87,122 A48,150,48,50,-35,-325'"); expect(b.C.letter('d').s[0].p.some((q) => q[1] < 90 && Math.abs(q[0] - 96) > 2)).toBe(true);
  });
});

// ---- letters come back by turns ----
describe('review: every learnt letter comes back', () => {
  /** a child who plays every task once and writes everything right: which letters were asked in a review, and the row at the end */
  const through = (C0, order = true) => {
    let known = ''; const seen = {};
    D.LEVELS.forEach((L, l) => L.plan.forEach((t, r) => {
      const R = C0.deal(l, r, random(l * 100 + r), { shaky: '', old: order ? known : '' });
      for (const st of R.steps) if (st.kind === 'mem') { if (t.kind === 'review') seen[st.ch] = (seen[st.ch] || 0) + 1; known = C0.asked(known, st.ch, t.kind === 'alone' || t.kind === 'quick'); }
    }));
    return { known, never: ALL.filter((ch) => !seen[ch]), most: Math.max(...Object.values(seen)) };
  };
  it('on the way through the 13 levels the small letters come back in the reviews, and capitals among them; no letter five times', () => {
    const r = through(C);
    expect(r.known.split('').sort().join('')).toBe(ALL.slice().sort().join(''));
    // There are fewer places in the reviews than letters: on the way all small letters but the last ones come back, and in every
    // review of a level of capitals one capital. The others are first in the row for the later days (next test).
    expect(r.never.filter((ch) => ch === ch.toLowerCase() && !D.LEVELS[7].letters.includes(ch)), `small letters never asked again: ${r.never.join('')}`).toEqual([]);
    expect(26 - r.never.filter((ch) => ch !== ch.toLowerCase()).length).toBeGreaterThanOrEqual(10);
    expect(r.most).toBeLessThanOrEqual(6);
  });
  it('on later days all 52 come round, two a day, and a hard letter comes first', () => {
    let known = through(C).known; const days = [];
    for (let day = 0; day < 26; day++) { const w = C.warmUp(known, ''); days.push(w); for (const ch of w) known = C.asked(known, ch); }
    expect(new Set(days.join('')).size).toBe(52); expect(new Set(days).size).toBe(26);
    expect(C.warmUp('cadogq', 'gq')).toBe('gq'); expect(C.warmUp('cadogq', 'q')).toBe('qc'); expect(C.asked('cad', 'c')).toBe('adc'); expect(C.asked('cad', 'x')).toBe('cad'); expect(C.asked('cad', 'x', true)).toBe('cadx');
  });
  it('planted: picked by chance, as it was, many letters never come back', () => {
    expect(through(C, false).never.length).toBeGreaterThan(8);
  });
});

// ---- the finger on the path ----
const run = (C0, ch, points, tol = 34, tr = C0.tracer(ch)) => { for (const [x, y] of points) C0.follow(tr, x, y, tol); return tr; };
/** the points of a letter's path as a finger passes them; off = a slow wander to the side of that many units, with a tremor of a sixth of it */
const along = (C0, ch, off = 0, rnd = random(9)) => C0.letter(ch).s.flatMap((s) => { const ph = rnd() * 6.3; return (s.dot ? [s.p[0], s.p[0]] : s.p.filter((_, i) => i % 2 === 0 || i === s.p.length - 1)).map(([x, y], i) => [x + off * Math.sin(i / 5 + ph) + (rnd() * 2 - 1) * off / 6, y + off * Math.cos(i / 6 + ph) + (rnd() * 2 - 1) * off / 6]); });
/** one stroke of a letter written from its end to its start, with the finger lifted before and after */
const backwards = (C0, tr, si) => { C0.lift(tr); for (const q of C0.letter(tr.ch).s[si].p.slice().reverse()) C0.follow(tr, q[0], q[1], 34); C0.lift(tr); };
describe('the trace step: the finger leads, the snail waits, and only the right direction counts', () => {
  it('every letter can be traced, also by a hand that wanders 20 units to the side and trembles; 70 units off, nothing moves', () => {
    for (const ch of ALL) { expect(C.traced(run(C, ch, along(C, ch))), ch).toBe(true); expect(C.traced(run(C, ch, along(C, ch, 20))), `${ch}, wandering`).toBe(true); }
    for (const ch of 'colsS') expect(run(C, ch, along(C, ch).map(([x, y]) => [x + 70, y + 70])), ch).toMatchObject({ s: 0, k: 0 });
  });
  it('no letter of the 52 can be traced with backward strokes, however often they are written', () => {
    const got = [];
    for (const ch of ALL) {
      const tr = C.tracer(ch), n = C.letter(ch).s.length;
      for (let round = 0; round < 8 && !C.traced(tr); round++) for (let si = 0; si < n; si++) backwards(C, tr, si);
      // Where a stroke runs back over itself, writing it from its end does go down and up the stem the right way (n, m, p, r, and a
      // few points of a): that much is traced and no more. A stroke without such a place does not get beyond its first points.
      const p = C.letter(ch).s[0].p, turns = C.piece(ch, 0, 0) < p.length - 1;
      if (tr.s > 0 || C.traced(tr) || tr.k > (turns ? p.length * 0.8 : Math.max(4, p.length / 6))) got.push(`${ch}: stroke ${tr.s + 1}, point ${tr.k} of ${p.length}`);
    }
    expect(got).toEqual([]);
  });
  it('a touch is not a stroke: one touch at the far end and still taps along the way write nothing', () => {
    for (const ch of ALL) C.letter(ch).s.forEach((s, si) => {
      if (s.dot || C.far(s.p[0], s.p.at(-1)) < 40) return;
      const tr = C.tracer(ch); tr.s = si; C.follow(tr, ...s.p.at(-1), 34); C.follow(tr, ...s.p.at(-1), 34); C.lift(tr);
      expect([tr.s, tr.k], `${ch}, stroke ${si + 1}: a touch on its far end`).toEqual([si, 0]);
    });
    for (const ch of 'tlLTcoE') { const tr = C.tracer(ch); for (let n = 0; n < 6; n++) for (const s of C.letter(ch).s) for (const f of [0, 0.5, 1]) { C.lift(tr); const q = s.p[Math.round((s.p.length - 1) * f)]; C.follow(tr, q[0], q[1], 34); C.follow(tr, q[0] + 1, q[1], 34); } expect(C.traced(tr), `${ch}: taps`).toBe(false); expect(tr.s, ch).toBe(0); }
  });
  it('a stroke against its direction is seen as that: the bar from right to left, the line from the bottom up, round with the clock', () => {
    const ends = (ch, si, a, b) => { const p = C.letter(ch).s[si].p, tr = C.tracer(ch); tr.s = si; return C.against(tr, p[Math.round((p.length - 1) * a)], p[Math.round((p.length - 1) * b)], 34); };
    for (const [ch, si] of [['t', 1], ['f', 1], ['A', 2], ['E', 1], ['E', 2], ['F', 2], ['H', 2], ['T', 1], ['I', 1], ['l', 0], ['t', 0], ['x', 0], ['H', 0], ['T', 0]]) { expect(ends(ch, si, 1, 0.4), `${ch}, stroke ${si + 1}, from its end`).toBe(true); expect(ends(ch, si, 0, 0.6), `${ch}, stroke ${si + 1}, the right way`).toBe(false); }
    for (const ch of 'oOcC') { expect(ends(ch, 0, 0.3, 0.05), `${ch} with the clock`).toBe(true); expect(ends(ch, 0, 0.05, 0.3), ch).toBe(false); }
    expect(C.against(C.tracer('t'), [300, 300], [200, 300], 34)).toBe(false);   // far from the letter: not a stroke at all
  });
  it('a crossing is no short cut, and the bar does not count before the line', () => {
    const x = run(C, 'x', [[10, 100], [30, 125], [50, 150], [30, 175], [10, 200]]); expect(x.s).toBe(0);   // down the first slope, then off to the left: still on stroke 1
    expect(C.traced(run(C, 't', [...along(C, 't').slice(-20), ...along(C, 't').slice(0, 20)]))).toBe(false);
  });
  it('a lifted finger goes on where it stopped, and nothing is lost by leaving the path', () => {
    const pts = along(C, 'm'), tr = run(C, 'm', pts.slice(0, 30)), k = tr.k;
    expect(k).toBeGreaterThan(20);
    C.lift(tr); run(C, 'm', [[300, 300], [0, 0], [200, 50]], 34, tr); expect(tr.k).toBe(k);
    C.lift(tr); expect(C.traced(run(C, 'm', pts.slice(26), 34, tr))).toBe(true);
  });
  it('planted: a path that does not ask for the direction of the movement can be written backwards', () => {
    const cheat = (C0) => { const out = []; for (const ch of 'tlEoc') { const tr = C0.tracer(ch), n = C0.letter(ch).s.length; for (let round = 0; round < 8 && !C0.traced(tr); round++) for (let si = 0; si < n; si++) backwards(C0, tr, si); if (tr.s > 0 || C0.traced(tr) || tr.k > Math.max(4, C0.letter(ch).s[0].p.length / 6)) out.push(ch); } return out; };
    expect(cheat(C)).toEqual([]);
    expect(cheat(broken('core.js', 'if(d[0] * v[0] + d[1] * v[1] > 0.5 * dl * Math.sqrt(v[0] * v[0] + v[1] * v[1])) best = j;', 'best = j;').C).length).toBeGreaterThan(0);
  });
});

// ---- the tasks ----
describe('the tasks of a level', () => {
  const rnd = () => random(1);
  it('a small letter: watch and trace, the start dot, the lines, then from memory; a capital: trace, then from memory; the word last', () => {
    const kinds = (l, r) => C.deal(l, r, rnd()).steps.map((s) => `${s.kind} ${s.ch}`);
    expect(kinds(0, 0)).toEqual(['trace c', 'dot c']); expect(kinds(0, 1)).toEqual(['copy c', 'mem c']);
    expect(D.LEVELS[0].plan.map((p) => p.kind)).toEqual(['learn', 'alone', 'learn', 'alone', 'review', 'learn', 'alone', 'review', 'word']);
    expect(kinds(0, 8)).toEqual(['mem d', 'mem a', 'mem d']);
    expect(kinds(8, 0)).toEqual(['trace L', 'mem L']); expect(kinds(8, D.LEVELS[8].rounds - 1)).toEqual(['mem T', 'mem I', 'mem E']);
  });
  it('a review asks letters that came before, never one that is still to come, and the shaky ones first', () => {
    for (let l = 0; l < D.LEVELS.length; l++) D.LEVELS[l].plan.forEach((p, r) => {
      if (p.kind !== 'review') return;
      const known = C.before(l, r), got = C.deal(l, r, random(l * 31 + r)).steps.map((s) => s.ch);
      expect(got.length, `level ${l + 1}, task ${r + 1}`).toBe(Math.min(2, known.length)); expect(got.filter((ch) => !known.includes(ch))).toEqual([]); expect(new Set(got).size).toBe(got.length);
    });
    for (let i = 0; i < 20; i++) expect(C.deal(4, 4, random(i), { shaky: 'ag' }).steps.map((s) => s.ch).sort()).toEqual(['a', 'g']);
    expect(C.deal(0, 0, random(1), { warm: 'ca' }).steps.map((s) => `${s.kind} ${s.ch}${s.warm ? ' warm' : ''}`)).toEqual(['mem c warm', 'mem a warm', 'trace c', 'dot c']);
  });
  it('from memory, twice "not yet" leads back to tracing; a second time the traced letter counts: nobody is held, nothing is lost', () => {
    const R = C.deal(0, 1, random(1)); C.pass(R);
    expect(C.now(R).kind).toBe('mem');
    expect(C.miss(R)).toBe('wrong'); expect(C.miss(R)).toBe('new');
    expect(R.steps.map((s) => s.kind)).toEqual(['copy', 'trace', 'mem']); expect(C.now(R)).toMatchObject({ kind: 'trace', again: true });
    expect(C.pass(R)).toBe('right'); expect(C.miss(R)).toBe('wrong'); expect(C.miss(R)).toBe('new');
    expect(C.now(R)).toMatchObject({ kind: 'trace', helped: true, ch: 'c' }); expect(R.steps).toHaveLength(3);
    expect(C.pass(R)).toBe('done');
  });
  it('with only a start dot or only the lines, twice "not yet" brings the path back and nothing else', () => {
    const R = C.deal(0, 0, random(1)); C.pass(R);
    expect(C.now(R).kind).toBe('dot'); expect(C.miss(R)).toBe('wrong'); expect(C.miss(R)).toBe('wrong');
    expect(C.now(R)).toMatchObject({ kind: 'trace', helped: true }); expect(R.steps).toHaveLength(2);
  });
  it('without drawing: every letter is 2 to 10 dots a finger can tell apart; from memory the mirror letter\'s dots stand among them', () => {
    for (const ch of ALL) {
      const w = C.way(ch);
      expect(w.seq.length, ch).toBeGreaterThanOrEqual(2); expect(w.seq.length, ch).toBeLessThanOrEqual(10);
      for (const a of w.dots) for (const b of w.dots) if (a !== b) expect(C.far([a.x, a.y], [b.x, b.y]), `${ch}: ${a.id} ${b.id}`).toBeGreaterThan(34);
      for (let i = 1; i < w.seq.length; i++) expect(w.seq[i], `${ch}: the same dot twice in a row`).not.toBe(w.seq[i - 1]);
    }
    const mem = C.deal(4, D.LEVELS[4].plan.findIndex((p) => p.kind === 'alone' && p.letter === 'b'), random(1)).steps[1];
    expect(mem).toMatchObject({ kind: 'mem', ch: 'b' }); expect(C.opts(mem).length).toBeGreaterThanOrEqual(10); expect(C.opts(mem)).toEqual(C.opts({ kind: 'mem', ch: 'b' }));
    const d = C.way('d').dots.map((o) => o.y), mirror = C.opts(mem).filter((o) => !C.way('b').dots.some((x) => x.id === o.id));
    expect(d).toContain(0); expect(mirror.some((o) => o.y === 0 && o.x > 90)).toBe(true);   // a dot at the top right, where d has its stem
  });
});

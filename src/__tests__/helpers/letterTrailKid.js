// A second hand for Letter Trail's tests, from the independent review of 2026-12-28. Unlike letterTrailHand.js it does NOT read
// the game's own strokes: every letter is built here from arcs and lines, the way children write it, and every stroke is moved,
// stretched and bent on its own, so strokes do not meet exactly. With it: letters whose finished picture is right but which were
// begun elsewhere or put together in another order, letters in two parts, stray marks, and half-written letters.
// Simulated hands, not children. Same seed → same writing.
export function dice(n = 12345) {
  let s = n >>> 0 || 1;
  const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  return { rnd, g: () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd()) };
}
/** part of an oval: centre, radii, from and to in degrees (0 = right, 90 = down) */
export const A = (cx, cy, rx, ry, a, b) => { const n = Math.max(3, Math.ceil(Math.abs(b - a) / 6)); return Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; }); };
/** straight lines through the points x, y, x, y ... */
export const L = (...p) => { const o = [[p[0], p[1]]]; for (let i = 2; i < p.length; i += 2) { const a = o.at(-1), b = [p[i], p[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)); for (let k = 1; k <= n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; };
/** pieces joined into one stroke */
export const J = (...x) => { const o = x[0].slice(); for (const q of x.slice(1)) o.push(...L(...o.at(-1), ...q[0]).slice(1), ...q.slice(1)); return o; };
export const R = (p) => p.slice().reverse();
export const dot = (x, y) => [[x, y], [x + 2, y + 1], [x + 1, y + 3]];
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const evenly = (p, step) => { const out = [p[0]]; let left = step; for (let i = 1; i < p.length; i++) { let a = p[i - 1]; const b = p[i]; let d = far(a, b); while (d >= left) { const t = left / d; a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; out.push(a); d -= left; left = step; } left -= d; } if (far(out.at(-1), p.at(-1)) > 0.5) out.push(p.at(-1)); return out; };
/** a child's hand: each stroke with its own shift and stretch, a slow drift, a small tremor, the points of a touch screen.
 *  o: lvl 1 (clumsiness: 0.5 tidy .. 3 very poor) · scale · slant · tremor · step · dx, dy */
export function hand(strokes, o = {}, d = dice()) {
  const { lvl = 1, scale = 1, slant = 0, tremor = null, step = 5, dx = 0, dy = 0 } = o, { rnd, g } = d, sl = slant + g() * 0.06 * lvl;
  return strokes.map((st) => {
    const mx = g() * 4 * lvl, my = g() * 4 * lvl, kx = 1 + g() * 0.06 * lvl, ky = 1 + g() * 0.06 * lvl, p1 = rnd() * 6.28, p2 = rnd() * 6.28, w = 3 * lvl;
    const c = st.reduce((a, q) => [a[0] + q[0] / st.length, a[1] + q[1] / st.length], [0, 0]), jit = tremor ?? 0.8 * lvl, dense = st.length > 3 ? evenly(st, step) : st;
    let len = 0;
    return dense.map((q, i) => {
      if (i) len += far(q, dense[i - 1]);
      let x = c[0] + (q[0] - c[0]) * kx + mx + w * Math.sin(len / 45 + p1), y = c[1] + (q[1] - c[1]) * ky + my + w * Math.sin(len / 52 + p2);
      x -= sl * (y - 200); x += (rnd() * 2 - 1) * jit; y += (rnd() * 2 - 1) * jit;
      return [dx + x * scale, dy + y * scale];
    });
  });
}
/** the ordinary right letter of a child, in its own numbers (top line 0, midline 100, baseline 200) */
export const OKF = {
  a: [J(A(50, 150, 45, 48, -50, -350), L(95, 105, 96, 200))], b: [J(L(15, 5, 15, 200, 15, 150), A(58, 152, 43, 46, 190, 500))], c: [A(52, 150, 46, 48, -45, -310)],
  d: [J(A(50, 150, 44, 47, -45, -340), L(95, 2, 95, 200))], e: [J(L(8, 150, 88, 148), A(50, 150, 40, 48, -5, -310))], f: [J(A(60, 35, 28, 34, -25, -180), L(32, 198)), L(5, 102, 72, 100)],
  g: [J(A(50, 150, 44, 47, -45, -345), L(94, 105, 94, 245), A(52, 248, 42, 45, 0, 140))], h: [J(L(12, 3, 12, 200, 12, 150), A(50, 148, 38, 45, 190, 360), L(88, 200))],
  i: [L(20, 102, 20, 200), dot(21, 60)], j: [J(L(60, 102, 60, 250), A(30, 250, 30, 40, 0, 130)), dot(60, 60)], k: [L(12, 2, 12, 200), L(78, 105, 15, 150, 82, 198)], l: [L(20, 2, 20, 200)],
  m: [J(L(12, 102, 12, 200, 12, 145), A(42, 142, 30, 40, 190, 360), L(72, 200, 72, 145), A(104, 142, 31, 40, 190, 360), L(135, 200))], n: [J(L(12, 102, 12, 200, 12, 150), A(50, 148, 38, 45, 190, 360), L(88, 200))],
  o: [A(50, 150, 46, 48, -80, -440)], p: [J(L(14, 102, 14, 298, 14, 152), A(57, 150, 43, 46, 190, 500))], q: [J(A(50, 150, 44, 47, -45, -345), L(94, 105, 94, 296))], r: [J(L(12, 102, 12, 200, 12, 145), A(45, 140, 32, 38, 195, 310))],
  s: [J(A(50, 125, 30, 24, -35, -260), A(50, 175, 32, 25, -80, 150))], t: [L(40, 35, 40, 198), L(8, 100, 76, 101)], u: [J(L(12, 102, 12, 160), A(50, 158, 38, 40, 180, 0), L(88, 102, 88, 200))],
  v: [L(12, 102, 50, 198, 88, 102)], w: [L(10, 102, 38, 198, 68, 105, 98, 198, 128, 102)], x: [L(12, 102, 88, 198), L(88, 102, 12, 198)], y: [L(12, 102, 50, 198), L(88, 102, 14, 296)], z: [L(12, 102, 88, 102, 12, 198, 88, 198)],
  A: [L(60, 3, 8, 198), L(60, 3, 112, 198), L(28, 130, 92, 130)], B: [L(12, 3, 12, 198), J(L(12, 3, 45, 3), A(48, 50, 40, 46, -90, 90), L(14, 97, 50, 97), A(52, 147, 48, 50, -90, 90), L(12, 198))], C: [A(72, 100, 62, 96, -45, -315)],
  D: [L(12, 3, 12, 198), J(L(12, 3, 38, 3), A(40, 100, 75, 97, -90, 90), L(12, 198))], E: [L(12, 3, 12, 198), L(12, 3, 90, 3), L(12, 100, 75, 100), L(12, 198, 90, 198)], F: [L(12, 3, 12, 198), L(12, 3, 90, 3), L(12, 100, 75, 100)],
  G: [J(A(72, 100, 62, 96, -45, -345), L(132, 108, 82, 108))], H: [L(12, 3, 12, 198), L(108, 3, 108, 198), L(12, 100, 108, 100)], I: [L(45, 3, 45, 198), L(12, 3, 78, 3), L(12, 198, 78, 198)], J: [J(L(80, 3, 80, 150), A(42, 150, 38, 48, 0, 165))],
  K: [L(12, 3, 12, 198), L(102, 3, 14, 105, 106, 198)], L: [L(12, 3, 12, 198, 92, 198)], M: [L(12, 3, 12, 198), L(12, 3, 74, 195, 138, 3, 138, 198)], N: [L(12, 3, 12, 198), L(12, 3, 108, 198, 108, 3)], O: [A(75, 100, 66, 97, -80, -440)],
  P: [L(12, 3, 12, 198), J(L(12, 3, 48, 3), A(50, 50, 46, 47, -90, 90), L(12, 98))], Q: [A(75, 100, 66, 97, -80, -440), L(95, 150, 145, 206)], R: [L(12, 3, 12, 198), J(L(12, 3, 48, 3), A(50, 50, 46, 47, -90, 90), L(12, 98, 100, 198))],
  S: [J(A(60, 52, 42, 50, -35, -260), A(60, 150, 46, 48, -80, 150))], T: [L(60, 3, 60, 198), L(8, 3, 112, 3)], U: [J(L(12, 3, 12, 135), A(64, 135, 52, 62, 180, 0), L(116, 3))], V: [L(12, 3, 64, 198, 118, 3)], W: [L(12, 3, 44, 198, 78, 8, 112, 198, 146, 3)],
  X: [L(12, 3, 108, 198), L(108, 3, 12, 198)], Y: [L(12, 3, 60, 100), L(108, 3, 60, 100, 60, 198)], Z: [L(12, 3, 108, 3, 12, 198, 108, 198)],
};
const O = OKF;
/** The finished picture is the asked letter; only the start, the order or the direction is another: [what, asked, strokes].
 *  Never to be called another letter. */
export const OTHER_WAY = [
  ['o from 3 o\'clock, the right way round', 'o', [A(50, 150, 46, 48, 0, -360)], 'ok'], ['o from 6 o\'clock, the right way round', 'o', [A(50, 150, 46, 48, 90, -270)], 'ok'], ['o from 9 o\'clock, the right way round', 'o', [A(50, 150, 46, 48, 180, -180)], 'ok'],
  ['o clockwise from 9', 'o', [A(50, 150, 46, 48, 180, 540)]], ['O clockwise', 'O', [A(75, 100, 66, 97, -90, 270)]],
  ['b: stem, then the bowl against the clock', 'b', [L(15, 2, 15, 200), A(58, 152, 43, 46, -90, -450)]], ['b: bowl first, then the stem', 'b', [A(58, 152, 43, 46, -90, -450), L(15, 2, 15, 200)]],
  ['p: stem, then the bowl against the clock', 'p', [L(14, 102, 14, 298), A(57, 150, 43, 46, -90, -450)]],
  ['d: bowl with the clock, then the stem', 'd', [A(50, 150, 45, 48, -45, 315), L(97, 2, 97, 200)]], ['a: bowl with the clock, then the stem', 'a', [A(50, 150, 45, 48, -45, 315), L(97, 102, 97, 200)]],
  ['E: L first, then two bars', 'E', [L(12, 3, 12, 198, 90, 198), O.E[1], O.E[2]]], ['E: a corner shape, then the middle bar', 'E', [L(90, 3, 12, 3, 12, 198, 90, 198), O.E[2]]], ['E: all bars from right to left', 'E', [O.E[0], R(O.E[1]), R(O.E[2]), R(O.E[3])]],
  ['N: three lines, the last one down', 'N', [L(12, 3, 12, 198), L(12, 3, 108, 198), L(108, 3, 108, 198)]], ['t: bar first and from right to left', 't', [R(O.t[1]), O.t[0]]],
  ['n begun at the foot', 'n', [J(L(12, 200, 12, 140), A(50, 148, 38, 45, 180, 360), L(88, 200))]], ['A in one line up and down, then the bar', 'A', [L(8, 198, 60, 3, 112, 198), L(28, 130, 92, 130)]],
];
/** in two parts, as many schools teach: the round part, a lift, the stem. To be taken. */
export const TWO_PARTS = [
  ['a', [A(50, 150, 45, 48, -90, -450), L(97, 102, 97, 200)]], ['d', [A(50, 150, 45, 48, -90, -450), L(97, 2, 97, 200)]],
  ['g', [A(50, 150, 45, 48, -90, -450), J(L(97, 102, 97, 248), A(55, 248, 42, 45, 0, 140))]], ['q', [A(50, 150, 45, 48, -90, -450), L(97, 102, 97, 298)]],
];
/** a good letter with one mark too many: a resting finger, a short line. To be taken. */
export const STRAY = [...'acdlonetx'].flatMap((ch) => [[`${ch} and a stray touch`, ch, [...O[ch], dot(130, 60)]], [`${ch}, a stray touch first`, ch, [dot(130, 240), ...O[ch]]], [`${ch} and a short line`, ch, [...O[ch], L(20, 215, 60, 215)]]]);
/** the first strokes of a letter, then a pause: a beginning, not a letter. [asked, how many strokes are written] */
export const BEGUN = [['t', 1], ['E', 1], ['E', 3], ['x', 1], ['A', 1], ['A', 2], ['Y', 1], ['f', 1], ['k', 1], ['B', 1], ['D', 1], ['F', 2], ['H', 2], ['K', 1], ['M', 1], ['N', 1], ['P', 1], ['Q', 1], ['R', 1], ['T', 1], ['X', 1], ['i', 1], ['j', 1]];
/** ... and the pencil lifted in the middle of a one-stroke letter: [asked, the piece that is written] */
export const HALF = [['b', L(15, 5, 15, 200)], ['n', L(12, 102, 12, 200)], ['h', L(12, 3, 12, 200)], ['p', L(14, 102, 14, 298)], ['r', L(12, 102, 12, 200)], ['a', A(50, 150, 45, 48, -50, -350)], ['d', A(50, 150, 44, 47, -45, -340)], ['g', A(50, 150, 44, 47, -45, -345)], ['m', J(L(12, 102, 12, 200, 12, 145), A(42, 142, 30, 40, 190, 360), L(72, 200))]];
/** letters that must stay apart, asked and written in every pair of a group */
export const APART = ['bdpq', 'adqgo', 'bhnr', 'uvy', 'ijlt', 'ft', 'ceo', 'EF', 'PRBD', 'OQCG', 'MNW', 'UV'];

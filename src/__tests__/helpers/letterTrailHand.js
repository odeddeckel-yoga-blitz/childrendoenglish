// A hand for Letter Trail's tests: it writes the letters of public/games/letter-trail/data.js the way children do (small, large,
// slanted, shaky, slow, fast, clumsy) and the ways they should not (backwards, in the wrong order, another letter, no letter).
// Same numbers in → same writing out, so a pass rate can be repeated. Used by the unit tests and by the browser test.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export function loadGame() {
  const dir = resolve(import.meta.dirname, '../../../public/games/letter-trail'), win = {};
  for (const f of ['data.js', 'core.js']) new Function('window', readFileSync(`${dir}/${f}`, 'utf8'))(win);
  return { D: win.CDE_DATA, C: win.CDE_RULES };
}
export const random = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** The strokes of a letter as a child's hand leaves them, in pad units (the model is 100 units from midline to baseline).
 *  o: scale 1 · slant 0 (0.25 = leaning right) · turn 0 (degrees) · shaky 0 (units a trembling hand moves off the line) ·
 *  clumsy 0 (units of slow drift: bowls too wide, lines that bend) · step 6 (units between two points: 1.5 = slow, 22 = fast) ·
 *  form 0 (1.. = another school form) · back: [stroke numbers written from their end] or 'all' · order: [the strokes in this order] */
export function write(C, ch, o = {}, rnd = random(1)) {
  const { scale = 1, slant = 0, turn = 0, shaky = 0, clumsy = 0, step = 6, form = 0, back = [], order = null, at = [40, 40] } = o;
  let strokes = C.forms(ch)[form].s.map((s) => ({ dot: s.dot, p: s.p.map((q) => q.slice()) }));
  strokes = strokes.map((s, i) => (back === 'all' || back.includes(i)) && !s.dot ? { ...s, p: s.p.slice().reverse() } : s);
  if (order) strokes = order.map((i) => strokes[i]);
  const ph = [rnd() * 6.3, rnd() * 6.3, rnd() * 6.3, rnd() * 6.3], a = turn * Math.PI / 180;
  const bend = ([x, y]) => {
    x += clumsy * Math.sin(y / 70 + ph[0]) + clumsy * 0.6 * Math.sin(x / 45 + ph[1]); y += clumsy * Math.sin(x / 60 + ph[2]) + clumsy * 0.6 * Math.sin(y / 50 + ph[3]);
    x -= slant * (y - 200);
    [x, y] = [x * Math.cos(a) - (y - 150) * Math.sin(a), 150 + x * Math.sin(a) + (y - 150) * Math.cos(a)];
    return [at[0] + x * scale, at[1] + y * scale];
  };
  return strokes.map((s) => {
    if (s.dot) { const c = bend(s.p[0]); return [c, [c[0] + 1.5 * scale, c[1] + 1 * scale], [c[0] + 0.5 * scale, c[1] + 2 * scale]]; }
    const n = Math.max(2, Math.round(C.length(s.p) / step) + 1);
    return C.resample(s.p, n).map(bend).map((q, i) => (i && shaky ? [q[0] + (rnd() * 2 - 1) * shaky * scale, q[1] + (rnd() * 2 - 1) * shaky * scale] : q));
  });
}
/** no letter at all */
export const scribble = (rnd, n = 70) => { let x = 150, y = 150; return [Array.from({ length: n }, () => { x = Math.min(300, Math.max(0, x + (rnd() * 2 - 1) * 70)); y = Math.min(300, Math.max(0, y + (rnd() * 2 - 1) * 70)); return [x, y]; })]; };
export const touch = (rnd) => { const x = 100 + rnd() * 100, y = 100 + rnd() * 100; return [[[x, y], [x + rnd() * 3, y + rnd() * 3]]]; };
export const straight = (rnd, deg) => { const a = deg * Math.PI / 180, len = 60 + rnd() * 140, n = 20; return [Array.from({ length: n + 1 }, (_, i) => [150 + Math.cos(a) * len * (i / n - 0.5), 150 + Math.sin(a) * len * (i / n - 0.5)])]; };

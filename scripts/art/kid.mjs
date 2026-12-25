// A child in our own drawing style (100 x 100, flat shapes, one palette, no outlines), put together from parts, so a new face or
// a new action keeps the style. Used by words.mjs (word pictures) and avatars.mjs. No emojis.
export const K = '#18203a', W = '#fff', Y = '#ffd23f', O = '#ff9533', RD = '#ec4a48', PK = '#ff9ec4', PU = '#8b6be0', B = '#3f9bea', LB = '#a9dcff', DB = '#2a63b5',
  G = '#4db552', DG = '#2c8443', LG = '#a5de73', BR = '#9a5f38', DBR = '#5a3825', TN = '#dba868', GR = '#9aa4b5', LGR = '#dbe1ea', DGR = '#5d6778', CR = '#fff1d0';
export const E = (x, y, a, b, f, t = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b ?? a}" fill="${f}"${t && ` transform="${t}"`}/>`;
export const C = (x, y, r, f) => E(x, y, r, r, f);
export const P = (d, f) => `<path d="${d}" fill="${f}"/>`;
export const R = (x, y, w, h, r, f, t = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"${t && ` transform="${t}"`}/>`;
export const L = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const T = (s, x, y, size, f, t = '') => `<text x="${x}" y="${y}" font-family="Arial Rounded MT Bold,Arial" font-weight="700" font-size="${size}" fill="${f}" text-anchor="middle"${t && ` transform="${t}"`}>${s}</text>`;
export const at = (x, y, s, body, rot = 0) => `<g transform="translate(${x} ${y}) scale(${s})${rot ? ` rotate(${rot} 50 50)` : ''}">${body}</g>`;
export const star = (x, y, r, f) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.48 : r; d += `${i ? 'L' : 'M'}${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`; } return `<path d="${d}Z" fill="${f}" stroke="${f}" stroke-width="${(r * 0.18).toFixed(1)}" stroke-linejoin="round"/>`; };
export const heart = (x, y, s, f) => P(`M${x} ${y + s} C${x - s * 1.7} ${y - s * 0.2} ${x - s * 0.9} ${y - s * 1.3} ${x} ${y - s * 0.4} C${x + s * 0.9} ${y - s * 1.3} ${x + s * 1.7} ${y - s * 0.2} ${x} ${y + s}Z`, f);
export const drop = (x, y, s, f) => P(`M${x} ${y - s * 1.7} C${x + s * 0.4} ${y - s} ${x + s} ${y - s * 0.3} ${x + s} ${y + s * 0.2} A${s} ${s} 0 1 1 ${x - s} ${y + s * 0.2} C${x - s} ${y - s * 0.3} ${x - s * 0.4} ${y - s} ${x} ${y - s * 1.7}Z`, f);
export const cloud = (x, y, s, f) => C(x - s, y, s * 0.75, f) + C(x, y - s * 0.55, s, f) + C(x + s, y, s * 0.7, f) + R(x - s * 1.6, y - s * 0.1, s * 3.2, s * 0.85, s * 0.42, f);

export const SKIN = { light: '#f2c29c', tan: '#d99f74', brown: '#a86b43', dark: '#7d4c2d' };
const SHADE = { '#f2c29c': '#dfa77d', '#d99f74': '#c0855a', '#a86b43': '#8d5531', '#7d4c2d': '#643a20' };

// Hair: [behind the head, over the forehead]. The head is a circle of 27 around (50, 45).
export const HAIR = {
  short: (h) => ['', P('M22.5 44 Q21 16 50 15 T77.5 44 Q72 30 60 29 Q52 35 36 32 Q26 34 22.5 44Z', h)],
  spiky: (h) => ['', P('M22.6 44 Q23 17.5 50 17.5 T77.4 44 Q70 31 50 31 T22.6 44Z', h) + P('M22.5 45 L20 27 L30 30 L31 15 L42 24 L50 10 L58 24 L69 15 L70 30 L80 27 L77.5 45 Q70 31 50 31 T22.5 45Z', h)],
  long: (h) => [P('M20 44 Q18 14 50 14 T80 44 V74 Q80 80 72 80 H28 Q20 80 20 74Z', h), P('M22.5 46 Q22 17 50 16 T77.5 46 Q70 38 56 26 Q44 40 22.5 46Z', h)],
  tails: (h) => [C(15, 49, 11, h) + C(85, 49, 11, h), P('M22.5 45 Q21 16 50 15 T77.5 45 Q66 40 50 27 Q34 40 22.5 45Z', h) + C(23, 42, 3.4, RD) + C(77, 42, 3.4, RD)],
  curly: (h) => [[[24, 34], [29, 23], [40, 15], [52, 13], [64, 17], [73, 26], [77, 37], [21, 45], [79, 47]].map(([x, y]) => C(x, y, 10, h)).join(''), [[32, 28], [42, 23], [53, 22], [64, 27]].map(([x, y]) => C(x, y, 7.5, h)).join('')],
  bun: (h) => [C(50, 11, 11, h), P('M22.5 44 Q21 16 50 15 T77.5 44 Q70 30 50 29 T22.5 44Z', h)],
  bob: (h) => [P('M19 46 Q17 14 50 14 T81 46 V62 Q74 66 70 58 H30 Q26 66 19 62Z', h), P('M22.5 42 Q22 17 50 16 T77.5 42 L74 35 H26Z', h)],
  none: () => ['', ''],
};

// Eyes sit at x 40 and 60, y 47.
const pair = (f) => f(40, -1) + f(60, 1);
export const EYES = {
  dot: () => pair((x) => C(x, 47, 4, K)),
  wide: (dx = 0, dy = 0, r = 7.4, p = 3.4) => pair((x) => C(x, 46, r, W) + C(x + dx, 46 + dy, p, K)),
  smile: () => pair((x) => L(`M${x - 6} 49 Q${x} 41 ${x + 6} 49`, K, 3.4)),
  shut: () => pair((x) => L(`M${x - 6} 46 Q${x} 51 ${x + 6} 46`, K, 3.4)),
  squeeze: () => L('M34 42 L44 47 L34 52 M66 42 L56 47 L66 52', K, 3.8),
  half: (skin, dx = 0) => pair((x) => C(x, 47, 6.6, W) + C(x + dx, 49, 3.4, K) + P(`M${x - 7.4} 47.5 A7.4 7.4 0 0 1 ${x + 7.4} 47.5Z`, skin) + L(`M${x - 7} 47.5 H${x + 7}`, K, 2.8)),
  star: () => star(39, 46, 8.5, Y) + star(61, 46, 8.5, Y) + C(39, 46.5, 2.6, K) + C(61, 46.5, 2.6, K),
};
export const BROWS = {
  up: () => L('M33 36 Q39 31 45 35 M55 35 Q61 31 67 36', K, 2.8),
  sad: () => L('M33 40 L45 34 M67 40 L55 34', K, 3.2),
  angry: () => L('M31 33 L46 41 M69 33 L54 41', K, 5),
  flat: () => L('M33 37 H46 M54 37 H67', K, 3),
  one: () => L('M33 40 H45 M54 32 Q61 27 68 33', K, 3.2),
  firm: () => L('M33 36 L46 39 M67 36 L54 39', K, 3.6),
};
export const MOUTH = {
  smile: () => L('M39 58 Q50 68 61 58', K, 3.4),
  soft: () => L('M43 59 Q50 63 57 59', K, 3.2),
  open: () => P('M36 56 Q50 60 64 56 Q63 71 50 71 T36 56Z', K) + P('M39 57.4 Q50 60.5 61 57.4 L60 61 Q50 63 40 61Z', W) + E(50, 68, 7, 3.4, RD),
  frown: () => L('M40 64 Q50 55 60 64', K, 3.4),
  small: () => L('M45 61 Q50 57.5 55 61', K, 3.2),
  flat: () => L('M41 61 H59', K, 3.4),
  oh: (r = 7) => E(50, 63, r, r * 1.15, K) + E(50, 66.4, r * 0.55, r * 0.45, RD),
  yawn: () => E(50, 62, 10.5, 12.5, K) + E(50, 69, 6.4, 4.4, RD),
  grit: () => R(37, 56, 26, 11, 4, K) + R(39, 58, 22, 7, 2, W) + L('M44.5 58 V65 M50 58 V65 M55.5 58 V65 M39 61.5 H61', K, 1.3),
  wave: () => L('M37 61 Q41 56 45 61 T53 61 T61 61', K, 3.4),
  side: () => L('M42 62 Q52 62 60 57', K, 3.4),
  lick: () => L('M38 58 Q50 67 62 58', K, 3.4) + P('M53 63 Q56 73 62 69 Q65 65 61 59Z', RD),
  tongue: () => P('M37 56 Q50 60 63 56 Q61 68 50 68 T37 56Z', K) + P('M45 62 H56 V73 Q50.5 80 45 73Z', '#ff6f7d') + L('M50.5 65 V72', '#d94a5a', 1.6),
};
export const blush = (r = 5, f = '#f2857a', o = 0.55) => `<g opacity="${o}">${E(31, 57, r, r * 0.72, f)}${E(69, 57, r, r * 0.72, f)}</g>`;
export const tears = () => drop(35, 60, 4.4, LB) + drop(65, 60, 4.4, LB) + drop(33, 73, 3.2, LB) + drop(67, 73, 3.2, LB);
export const hand = (x, y, skin, r = 6) => C(x, y, r, skin);
/** An arm: a sleeve from the shoulder to the elbow, skin to the hand. */
export const arm = (x1, y1, x2, y2, x3, y3, shirt, skin) => L(`M${x1} ${y1} L${x2} ${y2} L${x3} ${y3}`, skin, 8) + L(`M${x1} ${y1} L${x2} ${y2}`, shirt, 10) + hand(x3, y3, skin, 5.6);

/** head and shoulders. back / front: anything behind the child or in front of it; face: extra on the face. */
export function kid({ skin = SKIN.light, hair = 'short', hairColor = DBR, shirt = B, eyes = EYES.dot(), brows = '', mouth = MOUTH.smile(), face = '', back = '', front = '', tilt = 0, body = true, chest = '', x = 0, y = 0, s = 1 } = {}) {
  const [behind, over] = HAIR[hair](hairColor);
  const head = `<g${tilt ? ` transform="rotate(${tilt} 50 72)"` : ''}>${behind}${E(23.5, 48, 4.5, 6, SHADE[skin] || skin)}${E(76.5, 48, 4.5, 6, SHADE[skin] || skin)}${C(50, 45, 27, skin)}${over}${brows}${eyes}${mouth}${face}</g>`;
  const all = back + (body ? P('M12 101 Q13 76 36 75 L50 80 L64 75 Q87 76 88 101Z', shirt) + R(42, 66, 16, 13, 6, SHADE[skin] || skin) + chest : '') + head + front;
  return x || y || s !== 1 ? `<g transform="translate(${x} ${y}) scale(${s})">${all}</g>` : all;
}

/** A small whole child, 100 x 100: standing, or sitting with the knees up. */
export function wholeKid({ skin = SKIN.light, hair = 'short', hairColor = DBR, shirt = B, pants = DB, eyes = EYES.dot(), brows = '', mouth = MOUTH.smile(), pose = 'stand', x = 0, y = 0, s = 1, back = '', front = '' } = {}) {
  const head = kid({ skin, hair, hairColor, eyes, brows, mouth, body: false, x: 19, y: 0, s: 0.62 });
  const stand = R(39, 74, 9, 24, 4, pants) + R(52, 74, 9, 24, 4, pants) + R(36, 45, 28, 34, 10, shirt);
  const sit = P('M30 88 Q30 50 50 48 T70 88Z', shirt) + L('M36 90 L40 66 L54 88 M66 90 L62 68', pants, 10) + R(28, 86, 44, 9, 4.5, pants) + L('M33 62 Q36 76 50 75 T67 62', shirt, 8) + C(50, 75, 5, skin);
  const lotus = R(37, 45, 26, 32, 10, shirt) + L('M28 86 Q50 72 72 86', pants, 13) + L('M38 52 Q22 66 27 79 M62 52 Q78 66 73 79', shirt, 7.5) + C(27, 80, 5, skin) + C(73, 80, 5, skin);
  const bodyOf = { stand, sit, lotus }[pose];
  return `<g transform="translate(${x} ${y}) scale(${s})">${back}${bodyOf}${head}${front}</g>`;
}

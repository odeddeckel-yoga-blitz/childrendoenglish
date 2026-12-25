/* Who Is It?: the drawings. Written by scripts/build-who-is-it-art.mjs from scripts/art/kid.mjs and who-is-it.mjs: change those. */
window.WI_ART = (function () {
'use strict';
const K = '#18203a', W = '#fff', Y = '#ffd23f', O = '#ff9533', RD = '#ec4a48', PK = '#ff9ec4', PU = '#8b6be0', B = '#3f9bea', LB = '#a9dcff', DB = '#2a63b5',
  G = '#4db552', DG = '#2c8443', LG = '#a5de73', BR = '#9a5f38', DBR = '#5a3825', TN = '#dba868', GR = '#9aa4b5', LGR = '#dbe1ea', DGR = '#5d6778', CR = '#fff1d0';
const E = (x, y, a, b, f, t = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b == null ? a : b}" fill="${f}"${t && ` transform="${t}"`}/>`;
const C = (x, y, r, f) => E(x, y, r, r, f);
const P = (d, f) => `<path d="${d}" fill="${f}"/>`;
const R = (x, y, w, h, r, f, t = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"${t && ` transform="${t}"`}/>`;
const L = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const at = (x, y, s, body, rot = 0) => `<g transform="translate(${x} ${y}) scale(${s})${rot ? ` rotate(${rot} 50 50)` : ''}">${body}</g>`;
const star = (x, y, r, f) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.48 : r; d += `${i ? 'L' : 'M'}${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`; } return `<path d="${d}Z" fill="${f}" stroke="${f}" stroke-width="${(r * 0.18).toFixed(1)}" stroke-linejoin="round"/>`; };
const heart = (x, y, s, f) => P(`M${x} ${y + s} C${x - s * 1.7} ${y - s * 0.2} ${x - s * 0.9} ${y - s * 1.3} ${x} ${y - s * 0.4} C${x + s * 0.9} ${y - s * 1.3} ${x + s * 1.7} ${y - s * 0.2} ${x} ${y + s}Z`, f);
const drop = (x, y, s, f) => P(`M${x} ${y - s * 1.7} C${x + s * 0.4} ${y - s} ${x + s} ${y - s * 0.3} ${x + s} ${y + s * 0.2} A${s} ${s} 0 1 1 ${x - s} ${y + s * 0.2} C${x - s} ${y - s * 0.3} ${x - s * 0.4} ${y - s} ${x} ${y - s * 1.7}Z`, f);
const cloud = (x, y, s, f) => C(x - s, y, s * 0.75, f) + C(x, y - s * 0.55, s, f) + C(x + s, y, s * 0.7, f) + R(x - s * 1.6, y - s * 0.1, s * 3.2, s * 0.85, s * 0.42, f);

const SKIN = { light: '#f2c29c', tan: '#d99f74', brown: '#a86b43', dark: '#7d4c2d' };
const SHADE = { '#f2c29c': '#dfa77d', '#d99f74': '#c0855a', '#a86b43': '#8d5531', '#7d4c2d': '#643a20' };
const HAIR = {
  short: (h) => ['', P('M22.5 44 Q21 16 50 15 T77.5 44 Q72 30 60 29 Q52 35 36 32 Q26 34 22.5 44Z', h)],
  spiky: (h) => ['', P('M22.6 44 Q23 17.5 50 17.5 T77.4 44 Q70 31 50 31 T22.6 44Z', h) + P('M22.5 45 L20 27 L30 30 L31 15 L42 24 L50 10 L58 24 L69 15 L70 30 L80 27 L77.5 45 Q70 31 50 31 T22.5 45Z', h)],
  long: (h) => [P('M20 44 Q18 14 50 14 T80 44 V74 Q80 80 72 80 H28 Q20 80 20 74Z', h), P('M22.5 46 Q22 17 50 16 T77.5 46 Q70 38 56 26 Q44 40 22.5 46Z', h)],
  tails: (h) => [C(15, 49, 11, h) + C(85, 49, 11, h), P('M22.5 45 Q21 16 50 15 T77.5 45 Q66 40 50 27 Q34 40 22.5 45Z', h) + C(23, 42, 3.4, RD) + C(77, 42, 3.4, RD)],
  curly: (h) => [[[24, 34], [29, 23], [40, 15], [52, 13], [64, 17], [73, 26], [77, 37], [21, 45], [79, 47]].map(([x, y]) => C(x, y, 10, h)).join(''), [[32, 28], [42, 23], [53, 22], [64, 27]].map(([x, y]) => C(x, y, 7.5, h)).join('')],
  bun: (h) => [C(50, 11, 11, h), P('M22.5 44 Q21 16 50 15 T77.5 44 Q70 30 50 29 T22.5 44Z', h)],
  bob: (h) => [P('M19 46 Q17 14 50 14 T81 46 V62 Q74 66 70 58 H30 Q26 66 19 62Z', h), P('M22.5 42 Q22 17 50 16 T77.5 42 L74 35 H26Z', h)],
  none: () => ['', ''],
};
const pair = (f) => f(40, -1) + f(60, 1);
const EYES = {
  dot: () => pair((x) => C(x, 47, 4, K)),
  wide: (dx = 0, dy = 0, r = 7.4, p = 3.4) => pair((x) => C(x, 46, r, W) + C(x + dx, 46 + dy, p, K)),
  smile: () => pair((x) => L(`M${x - 6} 49 Q${x} 41 ${x + 6} 49`, K, 3.4)),
  shut: () => pair((x) => L(`M${x - 6} 46 Q${x} 51 ${x + 6} 46`, K, 3.4)),
  squeeze: () => L('M34 42 L44 47 L34 52 M66 42 L56 47 L66 52', K, 3.8),
  half: (skin, dx = 0) => pair((x) => C(x, 47, 6.6, W) + C(x + dx, 49, 3.4, K) + P(`M${x - 7.4} 47.5 A7.4 7.4 0 0 1 ${x + 7.4} 47.5Z`, skin) + L(`M${x - 7} 47.5 H${x + 7}`, K, 2.8)),
  star: () => star(39, 46, 8.5, Y) + star(61, 46, 8.5, Y) + C(39, 46.5, 2.6, K) + C(61, 46.5, 2.6, K),
};
const BROWS = {
  up: () => L('M33 36 Q39 31 45 35 M55 35 Q61 31 67 36', K, 2.8),
  sad: () => L('M33 40 L45 34 M67 40 L55 34', K, 3.2),
  angry: () => L('M31 33 L46 41 M69 33 L54 41', K, 5),
  flat: () => L('M33 37 H46 M54 37 H67', K, 3),
  one: () => L('M33 40 H45 M54 32 Q61 27 68 33', K, 3.2),
  firm: () => L('M33 36 L46 39 M67 36 L54 39', K, 3.6),
};
const MOUTH = {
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
const blush = (r = 5, f = '#f2857a', o = 0.55) => `<g opacity="${o}">${E(31, 57, r, r * 0.72, f)}${E(69, 57, r, r * 0.72, f)}</g>`;
const tears = () => drop(35, 60, 4.4, LB) + drop(65, 60, 4.4, LB) + drop(33, 73, 3.2, LB) + drop(67, 73, 3.2, LB);
const hand = (x, y, skin, r = 6) => C(x, y, r, skin);
/** An arm: a sleeve from the shoulder to the elbow, skin to the hand. */
const arm = (x1, y1, x2, y2, x3, y3, shirt, skin) => L(`M${x1} ${y1} L${x2} ${y2} L${x3} ${y3}`, skin, 8) + L(`M${x1} ${y1} L${x2} ${y2}`, shirt, 10) + hand(x3, y3, skin, 5.6);

/** head and shoulders. back / front: anything behind the child or in front of it; face: extra on the face. */
function kid({ skin = SKIN.light, hair = 'short', hairColor = DBR, shirt = B, eyes = EYES.dot(), brows = '', mouth = MOUTH.smile(), face = '', back = '', front = '', tilt = 0, body = true, chest = '', x = 0, y = 0, s = 1 } = {}) {
  const [behind, over] = HAIR[hair](hairColor);
  const head = `<g${tilt ? ` transform="rotate(${tilt} 50 72)"` : ''}>${behind}${E(23.5, 48, 4.5, 6, SHADE[skin] || skin)}${E(76.5, 48, 4.5, 6, SHADE[skin] || skin)}${C(50, 45, 27, skin)}${over}${brows}${eyes}${mouth}${face}</g>`;
  const all = back + (body ? P('M12 101 Q13 76 36 75 L50 80 L64 75 Q87 76 88 101Z', shirt) + R(42, 66, 16, 13, 6, SHADE[skin] || skin) + chest : '') + head + front;
  return x || y || s !== 1 ? `<g transform="translate(${x} ${y}) scale(${s})">${all}</g>` : all;
}

/** A small whole child, 100 x 100: standing, or sitting with the knees up. */
function wholeKid({ skin = SKIN.light, hair = 'short', hairColor = DBR, shirt = B, pants = DB, eyes = EYES.dot(), brows = '', mouth = MOUTH.smile(), pose = 'stand', x = 0, y = 0, s = 1, back = '', front = '' } = {}) {
  const head = kid({ skin, hair, hairColor, eyes, brows, mouth, body: false, x: 19, y: 0, s: 0.62 });
  const stand = R(39, 74, 9, 24, 4, pants) + R(52, 74, 9, 24, 4, pants) + R(36, 45, 28, 34, 10, shirt);
  const sit = P('M30 88 Q30 50 50 48 T70 88Z', shirt) + L('M36 90 L40 66 L54 88 M66 90 L62 68', pants, 10) + R(28, 86, 44, 9, 4.5, pants) + L('M33 62 Q36 76 50 75 T67 62', shirt, 8) + C(50, 75, 5, skin);
  const lotus = R(37, 45, 26, 32, 10, shirt) + L('M28 86 Q50 72 72 86', pants, 13) + L('M38 52 Q22 66 27 79 M62 52 Q78 66 73 79', shirt, 7.5) + C(27, 80, 5, skin) + C(73, 80, 5, skin);
  const bodyOf = { stand, sit, lotus }[pose];
  return `<g transform="translate(${x} ${y}) scale(${s})">${back}${bodyOf}${head}${front}</g>`;
}
const COLORS = { red: ['#e23f3d', '#b02a2d'], blue: ['#2f7fdb', '#1f569c'], green: ['#3a9d48', '#256e31'], yellow: ['#ffd02e', '#d99a0a'], white: ['#ffffff', '#c3cbdb'] };
const HAIRC = { black: '#1b1e2d', brown: '#7a431f', red: '#dd5a22', blond: '#f3cb58' };
const SKINS = [SKIN.light, SKIN.tan, SKIN.brown, SKIN.dark];
const DARKER = ['#dfa77d', '#c0855a', '#8d5531', '#643a20'];
const TROUSERS = ['#3a466f', '#5b5a70', '#4d6a78'], SKIRTS = ['#8a63c9', '#a8628f', '#7a6fa8'], CUE = '#e8308a';

const TIE = '#f7f0ff';
const LONG = [
  (h) => P('M20 44 Q17 13 50 13 T80 44 Q84 74 82 100 Q74 106 66 100 L62 72 H38 L34 100 Q26 106 18 100 Q16 74 20 44Z', h),
  (h) => P('M20 44 Q17 13 50 13 T80 44 Q88 56 82 68 Q90 80 83 92 Q80 104 66 100 L60 72 H40 L34 100 Q20 104 17 92 Q10 80 18 68 Q12 56 20 44Z', h),
  (h) => HAIR.short(h)[0] + [21, 79].map((x) => [58, 70, 82, 94].map((y, i) => E(x, y, 8 - i * 0.5, 7.4, h)).join('') + R(x - 4, 98, 8, 5, 2, TIE) + E(x, 106, 4.6, 5, h)).join(''),
];
const fringe = (h) => P('M22.4 52 Q20 22 50 22 T77.6 52 Q75 39 64 35 Q53 39 40 35 Q27 38 22.4 52Z', h);   // what a hat leaves free

const HATS = [
  (c, d) => P('M25 27 Q25 -3 50 -3 T75 27Z', c) + P('M25 27 Q25 23 25.4 19 H74.6 Q75 23 75 27Z', d) + R(13, 25, 74, 8.5, 4.2, c) + R(13, 30.5, 74, 3, 1.5, d),
  (c, d) => C(50, -4, 7.5, d) + P('M22 30 Q20 0 50 0 T78 30Z', c) + R(19, 24, 62, 11, 5.5, d) + L('M31 26.5 V32.5 M40.5 26.5 V32.5 M50 26.5 V32.5 M59.5 26.5 V32.5 M69 26.5 V32.5', c, 2),
];

const glasses = () => [40, 60].map((x) => `<circle cx="${x}" cy="47" r="9.4" fill="#fff" fill-opacity=".45" stroke="${K}" stroke-width="3.2"/>`).join('') + L('M49.4 46 H50.6 M30.6 46 L24 43 M69.4 46 L76 43', K, 3);
const bow = () => `<g transform="translate(70 19) rotate(24)" stroke="${W}" stroke-width="2.4" stroke-linejoin="round">` + P('M0 0 L-16 -11 Q-20 0 -16 11Z M0 0 L16 -11 Q20 0 16 11Z', CUE) + C(0, 0, 5.6, CUE) + '</g>';
const lashes = () => L('M36 44.6 Q33.4 43.4 32.4 40.6 M64 44.6 Q66.6 43.4 67.6 40.6', K, 2.2) + C(22.5, 58, 6, W) + C(77.5, 58, 6, W) + C(22.5, 58, 4.9, CUE) + C(77.5, 58, 4.9, CUE);   // and earrings

const FACE = {
  none: () => EYES.dot() + MOUTH.smile(),
  happy: () => EYES.smile() + MOUTH.open() + E(31, 57, 5, 3.6, '#f2857a') + E(69, 57, 5, 3.6, '#f2857a'),
  sad: () => BROWS.sad() + EYES.dot() + L('M40 65 Q50 55 60 65', K, 3.8) + tears(),
  angry: () => L('M30 33 L46 42 M70 33 L54 42', K, 5.6) + EYES.dot() + MOUTH.grit(),
  tired: (skin) => EYES.half(skin) + L('M34 56.5 Q40 59.5 46 56.5 M54 56.5 Q60 59.5 66 56.5', '#00000055', 2.2) + E(50, 64, 5, 3.4, K),
  surprised: () => L('M31 32 Q39 25 46 31 M54 31 Q61 25 69 32', K, 3.2) + EYES.wide(0, 0, 8.4, 3.2) + MOUTH.oh(7.4),
};
const zz = () => L('M4 22 H13 L4 33 H13', K, 3) + L('M-1 5 H6 L-1 13 H6', K, 2.4);
const cat = `<path d="M24 78 Q2 74 9 44" fill="none" stroke="${O}" stroke-width="10" stroke-linecap="round"/>` + E(46, 74, 26, 24, O) + P('M30 32 L30 4 L50 20Z M82 32 L82 4 L62 20Z', O) + E(56, 38, 29, 25, O)
  + L('M56 14 V24 M46 16 V24 M66 16 V24', '#d9701c', 4) + C(46, 38, 4.2, K) + C(67, 38, 4.2, K) + P('M51 46 H61 L56 52Z', PK) + L('M48 54 Q52 58 56 53 Q60 58 64 54', K, 3) + E(46, 80, 13, 14, CR);
const THING = {
  ball: () => C(80, 97, 16, W) + P('M80 81 A16 16 0 0 1 93.9 89 L80 97Z M93.9 105 A16 16 0 0 1 80 113 L80 97Z M66.1 105 A16 16 0 0 1 66.1 89 L80 97Z', PU) + P('M93.9 89 A16 16 0 0 1 93.9 105 L80 97Z', O) + `<circle cx="80" cy="97" r="16" fill="none" stroke="${DGR}" stroke-width="1.6"/>`,
  book: () => `<g transform="rotate(-8 80 95)">` + R(64, 78, 32, 36, 3, '#5b3fb0') + R(68, 80.5, 27, 31, 2, W) + R(64, 78, 27, 36, 3, PU) + R(64, 78, 5.5, 36, 2.5, '#5b3fb0') + R(73, 85, 14, 4, 2, W) + R(73, 92, 10, 3.4, 1.7, W) + '</g>',
  cat: () => at(60, 76, 0.42, cat),
  flower: () => L('M75 116 Q79 96 78 82', DG, 4) + E(70, 103, 8, 4, G, 'rotate(28 70 103)') + [0, 72, 144, 216, 288].map((a) => E(78, 65, 7.4, 9.4, PK, `rotate(${a} 78 76)`)).join('') + C(78, 76, 6.6, Y),
  balloon: () => L('M73 93 Q86 74 87 52', K, 1.8) + E(87, 31, 15, 18.5, PU) + P('M87 48 L82.5 55 H91.500Z', PU) + E(81.5, 24, 3.8, 6, '#cbb9ff', 'rotate(20 81.5 24)'),
  apple: () => P('M80 84 Q70 77 64 86 Q59 96 66 106 Q72 115 80 110.5 Q88 115 94 106 Q101 96 96 86 Q90 77 80 84Z', '#d92f3c') + L('M80 85 Q80 77 84 73', BR, 3.4) + E(89, 74.5, 6.4, 3.4, G, 'rotate(-22 89 74.5)') + E(70, 91, 2.8, 5, '#ff9b92', 'rotate(16 70 91)'),
};

/** One child as SVG markup, viewBox -4 -12 108 144. k = the record of core.js; pose: stand | wave | sit (out of the round). */
function child(k, pose = 'stand') {
  const skin = SKINS[k.skin], dark = DARKER[k.skin], h = HAIRC[k.hc], [c, d] = COLORS[k.tc], long = k.hl === 'long', dress = k.top === 'dress', girl = k.g === 'she';
  const low = (girl ? SKIRTS : TROUSERS)[k.low % 3], style = k.hs % (girl ? 3 : 2), sit = pose === 'sit', wave = pose === 'wave';
  const head = (s) => `<g transform="translate(4 0) scale(.92)">${s}</g>`;   // the head's centre is at (50, 41)
  let hair = '', over;
  if (long) hair = LONG[style](h);
  else if (k.hs % 3 === 1) hair = HAIR.curly(h)[0];
  if (k.hat) over = (k.hs % 3 === 1 && !long ? HAIR.curly(h)[1] : '') + fringe(h) + HATS[k.hatk % 2](...COLORS[k.hat]);
  else if (long) over = style === 2 ? HAIR.tails(h)[1].replace(/<ellipse[^>]*>/g, '') : HAIR.long(h)[1];
  else over = HAIR[['short', 'curly', 'spiky'][k.hs % 3]](h)[1];
  if (k.hat && !long && k.hs % 3 === 1) hair = [[23, 38], [22, 48], [77, 38], [78, 48], [26, 30], [74, 30]].map(([x, y]) => C(x, y, 8, h)).join('');
  const shoe = (x) => R(x - 8, 121, 15, 8, 4, K);
  let legs, body;
  if (k.chair) {
    legs = R(28, 66, 44, 46, 8, '#8d9bb3') + L('M42 104 V118 M58 104 V118', girl ? skin : low, 9) + R(32, 118, 36, 5, 2.5, DGR) + R(35, 114, 13, 7, 3.5, K) + R(52, 114, 13, 7, 3.5, K);
  } else if (sit) legs = L('M42 108 L30 116 L44 119 M58 108 L70 116 L56 119', girl ? skin : low, 9) + R(38, 115, 12, 7, 3.5, K) + R(50, 115, 12, 7, 3.5, K);
  else legs = L('M42 102 V120 M58 102 V120', girl ? skin : low, 9) + shoe(43) + R(50, 121, 15, 8, 4, K);
  const torso = P('M34 67 Q50 62 66 67 L68 100 H32Z', c);
  const edge = k.tc === 'white' ? L('M33 100 H67 M34 68 L32.5 99 M66 68 L67.5 99', d, 1.6) : '';
  if (dress) body = P('M34 67 Q50 62 66 67 L66 84 L80 113 Q50 119 20 113 L34 84Z', c) + L('M34.5 85 H65.5', d, 3.6) + L('M22 111.5 Q50 117 78 111.5', d, 2.6) + E(50, 68, 8, 3.6, d);
  else body = (girl ? P('M32 96 H68 L76 111 Q50 116 24 111Z', low) : R(32, 94, 36, 13, 4, low)) + torso + edge + E(50, 67.5, 8, 3.6, d);
  const sleeve = (x1, y1, x2, y2, x3, y3) => L(`M${x1} ${y1} L${x2} ${y2} L${x3} ${y3}`, skin, 7) + L(`M${x1} ${y1} L${x2} ${y2}`, k.tc === 'white' ? d : c, 10.5) + (k.tc === 'white' ? L(`M${x1} ${y1} L${x2} ${y2}`, c, 8) : '') + C(x3, y3, 5, skin);
  const left = wave ? sleeve(35, 72, 22, 66, 12, 46) : sleeve(35, 72, 27, 84, 25, 97);
  const right = k.thing ? sleeve(65, 72, 72, 82, 73, 93) : sleeve(65, 72, 73, 84, 75, 97);
  const lap = !k.chair ? '' : girl ? P('M33 92 H67 L77 113 Q50 121 23 113Z', dress ? c : low) + (dress ? L('M25 111.5 Q50 118.5 75 111.5', d, 2.6) : '') : R(32, 92, 36, 12, 5, low) + L('M41 100 V115 M59 100 V115', low, 12);
  const wheels = k.chair ? [22, 78].map((x) => `<circle cx="${x}" cy="108" r="17" fill="none" stroke="${K}" stroke-width="4"/><circle cx="${x}" cy="108" r="3.4" fill="${DGR}"/>` + L(`M${x} 95 V121 M${x - 13} 108 H${x + 13}`, DGR, 1.6)).join('') : '';

  const ears = E(23.5, 48, 4.5, 6, dark) + E(76.5, 48, 4.5, 6, dark);
  const aid = k.aid && !long ? L('M21 41 Q15.5 48 21 55', B, 3.8) + C(22, 55, 2.6, LB) : '';
  const face = FACE[k.feel || 'none'](skin);
  const top = head(ears + C(50, 45, 27, skin) + over + face + (girl ? lashes() : '') + (k.gl ? glasses() : '') + (girl ? bow() : '') + aid + (k.feel === 'tired' ? zz() : ''));
  const down = sit && !k.chair ? 8 : 0;
  return (down ? `<g transform="translate(0 ${down})">` : '') + head(hair) + (sit && !k.chair ? '' : legs) + left + body + (sit && !k.chair ? legs : '') + wheels + lap + R(43, 60, 14, 9, 4, dark) + top + (k.thing ? THING[k.thing]() + (k.thing === 'balloon' ? '' : C(73, 93, 4.6, skin)) : '') + right + (down ? '</g>' : '');
}
const childSvg = (k, pose, cls = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -12 108 144"${cls && ` class="${cls}"`} aria-hidden="true" focusable="false">${child(k, pose)}</svg>`;

const UI = {
  on: P('M12 38 H30 L52 18 V82 L30 62 H12Z', K) + L('M66 36 Q76 50 66 64 M78 24 Q96 50 78 76', K, 7),
  off: P('M12 38 H30 L52 18 V82 L30 62 H12Z', K) + L('M66 38 L88 62 M88 38 L66 62', K, 7),
  help: L('M32 34 Q34 14 52 14 Q72 14 72 34 Q72 46 60 52 Q50 57 50 68', K, 11) + C(50, 87, 7.5, K),
  star: P('M50 10 L62 36 L91 39 L69 58 L76 87 L50 72 L24 87 L31 58 L9 39 L38 36Z', Y), starOff: P('M50 10 L62 36 L91 39 L69 58 L76 87 L50 72 L24 87 L31 58 L9 39 L38 36Z', LGR),
  who: C(50, 38, 27, DB) + P('M8 100 Q10 70 36 68 H64 Q90 70 92 100Z', DB) + L('M40 32 Q41 21 50 21 Q60 21 60 31 Q60 37 54 40 Q50 42.5 50 47', W, 6.5) + C(50, 56.5, 4.2, W),
};
const ui = (n) => `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${UI[n]}</svg>`;

const tree = (x, y, s) => at(x, y, s, R(44, 60, 12, 40, 4, BR) + C(50, 40, 27, DG) + C(30, 52, 17, DG) + C(70, 52, 17, DG) + C(42, 34, 9, G) + C(62, 46, 7, G));
const PLACE = `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false"><rect width="400" height="300" fill="#c9ecff"/>${E(60, 46, 34, 11, W)}${E(84, 38, 24, 12, W)}${E(300, 58, 30, 9, W)}${E(322, 51, 20, 10, W)}${tree(6, 34, 0.8)}${tree(326, 24, 0.9)}<path fill="#a9dd8d" d="M0 104 Q90 84 200 96 T400 92 V300 H0Z"/><path fill="#98d27b" d="M0 196 Q120 176 230 190 T400 184 V300 H0Z"/></svg>`;
return { child, childSvg, ui, PLACE, COLORS, HAIRC, THING };
})();

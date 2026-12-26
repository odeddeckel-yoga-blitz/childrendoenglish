// The small pictures of Word in the Wall (public/games/word-in-the-wall/pics.js): our own drawings, 100 x 100, flat shapes, one
// palette, no emoji. Animals and foods that Three Blue Cats already draws are taken from there, so a cat is the same cat.
//   node scripts/word-in-the-wall-pics.mjs            write pics.js
//   node scripts/word-in-the-wall-pics.mjs --sheet=f  also write every picture with its word to one SVG file, to look at
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), GAMES = join(ROOT, 'public', 'games');
const box = {};
new Function('window', readFileSync(join(GAMES, 'three-blue-cats', 'art.js'), 'utf8'))(box);
const cats = (n) => box.TBC_ART.draw(n).replace(/^<svg[^>]*>|<\/svg>$/g, '');

const K = '#18203a', W = '#fff', CR = '#fff1d0', Y = '#ffd23f', DY = '#dd9c12', O = '#ff9533', DO = '#d9701c', RD = '#ec4a48', DR = '#b52d33', PK = '#ff9ec4', PU = '#8b6be0',
  B = '#3f9bea', LB = '#a9dcff', DB = '#2a63b5', G = '#4db552', DG = '#2c8443', LG = '#a5de73', BR = '#9a5f38', DBR = '#5b3a25', TN = '#dba868', GR = '#9aa4b5', LGR = '#dfe4ec', DGR = '#5d6778', SK = '#f2c29c';
const E = (x, y, a, b, f, t) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"${t ? ` transform="${t}"` : ''}/>`;
const C = (x, y, r, f) => E(x, y, r, r, f);
const P = (d, f) => `<path d="${d}" fill="${f}"/>`;
const R = (x, y, w, h, r, f, t) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"${t ? ` transform="${t}"` : ''}/>`;
const L = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const eyes = (x1, x2, y, r = 3.4, f = K) => C(x1, y, r, f) + C(x2, y, r, f);
const face = (x, y, r, hair, skin = SK) => C(x, y, r, hair) + E(x, y + r * 0.24, r * 0.82, r * 0.8, skin) + eyes(x - r * 0.32, x + r * 0.32, y + r * 0.2, r * 0.11) + L(`M${x - r * 0.25} ${y + r * 0.52} Q${x} ${y + r * 0.72} ${x + r * 0.25} ${y + r * 0.52}`, K, r * 0.1);
const num = (d) => R(8, 8, 84, 84, 20, B) + d;

const PICS = {
  // ---- animals ----
  cat: cats('cat'), dog: cats('dog'), fish: cats('fish'), hen: cats('hen'), sheep: cats('sheep'),
  pig: L('M16 52 Q4 50 8 40 Q14 34 16 44', '#f0709f', 4) + [24, 36, 58, 68].map((x) => R(x, 68, 10, 24, 4, '#f0709f')).join('') + E(46, 58, 32, 23, PK) + C(74, 46, 20, PK) + P('M62 32 L60 16 L76 28Z M84 30 L90 14 L94 34Z', '#f0709f') + E(86, 52, 11, 9, '#f0709f') + C(83, 52, 2.2, K) + C(90, 52, 2.2, K) + eyes(68, 82, 40, 3.2),
  bat: P('M50 40 Q34 18 4 30 Q14 40 12 56 Q24 50 32 62 Q40 56 50 70 Q60 56 68 62 Q76 50 88 56 Q86 40 96 30 Q66 18 50 40Z', PU) + P('M36 34 L36 12 L48 26Z M64 34 L64 12 L52 26Z', '#6244b5') + E(50, 48, 17, 22, '#6244b5') + C(43, 42, 5.4, W) + C(57, 42, 5.4, W) + eyes(44, 56, 43, 2.8) + P('M44 54 L47 62 L50 54Z M50 54 L53 62 L56 54Z', W),
  rat: L('M20 76 Q-4 78 10 56', PK, 4) + R(34, 80, 10, 12, 4, PK) + R(56, 80, 10, 12, 4, PK) + E(46, 68, 32, 18, GR) + P('M54 56 Q84 44 98 70 Q82 86 56 84Z', GR) + C(60, 46, 11, GR) + C(60, 46, 6.5, PK) + C(97, 70, 4, DR) + C(80, 61, 3.2, K) + L('M88 74 L98 80 M86 77 L93 86', DGR, 2),
  bug: L('M26 46 L10 36 M24 60 H6 M28 74 L12 86 M74 46 L90 36 M76 60 H94 M72 74 L88 86', K, 5) + E(50, 60, 30, 32, RD) + P('M50 28 V92', K) + L('M50 34 V90', K, 4) + C(36, 52, 6, K) + C(64, 52, 6, K) + C(38, 72, 6, K) + C(62, 72, 6, K) + P('M30 36 Q50 10 70 36 Q50 44 30 36Z', K) + C(42, 30, 4, W) + C(58, 30, 4, W) + L('M42 18 L34 8 M58 18 L66 8', K, 4),
  moth: L('M46 24 Q40 8 28 10 M54 24 Q60 8 72 10', BR, 3) + E(26, 42, 24, 18, TN, 'rotate(24 26 42)') + E(74, 42, 24, 18, TN, 'rotate(-24 74 42)') + E(32, 68, 15, 13, '#c98d5b') + E(68, 68, 15, 13, '#c98d5b') + C(26, 42, 6, DBR) + C(74, 42, 6, DBR) + E(50, 54, 9, 28, BR) + eyes(46, 54, 34, 2.6, W),
  // ---- things to wear, use and ride ----
  hat: E(50, 74, 46, 13, DB) + P('M26 74 Q26 22 50 22 T74 74Z', B) + P('M25 62 H75 V74 Q50 80 25 74Z', Y),
  cap: P('M12 62 Q12 24 46 24 T80 62Z', RD) + P('M60 62 Q92 56 98 72 Q76 74 56 70Z', DR) + R(10, 58, 72, 10, 5, DR) + C(46, 23, 5, DR) + L('M46 26 V56', DR, 3),
  bag: L('M34 34 Q34 12 50 12 T66 34', DB, 7) + P('M16 34 H84 L90 86 Q90 92 84 92 H16 Q10 92 10 86Z', B) + R(30, 50, 40, 22, 6, LB) + C(50, 61, 4, DB),
  bed: R(6, 26, 10, 62, 4, BR) + R(84, 46, 10, 42, 4, BR) + R(12, 58, 76, 18, 4, TN) + R(16, 44, 72, 18, 7, B) + R(18, 36, 26, 16, 7, W),
  bus: R(4, 24, 92, 54, 10, Y) + R(4, 58, 92, 9, 0, DY) + [12, 32, 52].map((x) => R(x, 32, 16, 20, 3, LB)).join('') + R(74, 32, 16, 42, 3, LB) + C(26, 78, 11, K) + C(74, 78, 11, K) + C(26, 78, 4.4, LGR) + C(74, 78, 4.4, LGR),
  jeep: P('M6 50 H34 L42 26 H48 L42 50 H92 Q96 50 96 56 V74 H6Z', DG) + R(8, 40, 22, 12, 3, BR) + R(82, 54, 12, 8, 3, Y) + C(26, 76, 13, K) + C(76, 76, 13, K) + C(26, 76, 5, LGR) + C(76, 76, 5, LGR) + C(20, 32, 10, SK) + P('M10 30 Q12 18 22 20 Q30 22 30 28Z', DBR) + eyes(20, 26, 32, 1.8),
  ship: R(34, 14, 8, 24, 2, RD) + R(54, 18, 8, 20, 2, RD) + R(26, 36, 46, 20, 4, W) + C(38, 46, 4, B) + C(50, 46, 4, B) + C(62, 46, 4, B) + P('M4 54 H96 L84 80 H18Z', DB) + L('M2 86 Q14 78 26 86 T50 86 T74 86 T98 86', LB, 6),
  jet: P('M2 58 Q4 48 20 48 L70 44 Q96 46 98 56 Q96 64 70 64 H18 Q4 66 2 58Z', LGR) + P('M10 50 L4 24 H16 L30 48Z', RD) + P('M40 56 L24 86 H38 L66 60Z', B) + P('M44 46 L36 26 H46 L62 45Z', B) + P('M78 47 Q90 48 93 54 H78Z', DB) + [44, 54, 64].map((x) => C(x, 53, 3, DB)).join(''),
  cup: L('M72 42 Q94 40 90 58 Q86 70 68 68', DO, 8) + P('M16 30 H76 Q78 84 58 84 H34 Q14 84 16 30Z', O) + E(46, 30, 30, 8, DBR) + L('M36 18 Q32 12 36 6 M52 18 Q48 12 52 6', GR, 4),
  jug: L('M68 34 Q92 32 88 54 Q84 70 68 70', LB, 8) + P('M20 14 H74 L68 32 Q80 60 72 90 H22 Q14 60 26 32Z', LB) + P('M18 56 Q34 50 46 56 T76 54 Q78 74 72 90 H22 Q17 74 18 56Z', B),
  pen: P('M22 78 L10 92 L26 86Z', K) + P('M18 74 L66 14 L82 28 L34 86Z', B) + P('M66 14 L72 6 Q86 6 88 20 L82 28Z', DB) + P('M18 74 L34 86 L22 88Z', LGR) + L('M76 24 L58 48', W, 4),
  pin: P('M46 40 H54 L50 98Z', GR) + C(50, 26, 20, RD) + E(43, 19, 6, 5, '#ff9b92'),
  net: L('M62 58 L92 94', BR, 9) + C(40, 36, 32, LB) + L('M22 12 V60 M40 4 V68 M58 12 V60 M12 22 H68 M8 38 H72 M14 54 H66', W, 3) + `<circle cx="40" cy="36" r="32" fill="none" stroke="${DB}" stroke-width="7"/>`,
  peg: P('M34 6 H48 V94 H40 Q30 60 34 6Z M66 6 H52 V94 H60 Q70 60 66 6Z', TN) + R(30, 38, 40, 9, 4, DGR) + L('M50 8 V92', BR, 3),
  map: P('M6 22 L34 12 L66 22 L94 12 V78 L66 88 L34 78 L6 88Z', CR) + P('M34 12 L66 22 V88 L34 78Z', '#e8d3a4') + L('M16 70 Q30 50 44 60 T74 34', RD, 4) + L('M72 26 L82 38 M82 26 L72 38', RD, 5) + P('M12 30 L28 25 V42 L12 46Z', LG) + P('M50 66 L62 70 V80 L50 76Z', LB),
  mat: P('M16 30 H84 L98 80 H2Z', PU) + P('M22 38 H78 L87 72 H13Z', PK) + L('M4 80 V88 M16 80 V88 M28 80 V88 M40 80 V88 M52 80 V88 M64 80 V88 M76 80 V88 M88 80 V88', PU, 4) + P('M50 44 L62 55 L50 66 L38 55Z', Y),
  fan: R(44, 66, 12, 20, 3, DGR) + E(50, 90, 26, 8, DGR) + C(50, 40, 36, LGR) + [0, 120, 240].map((a) => E(50, 24, 10, 16, B, `rotate(${a} 50 40)`)).join('') + C(50, 40, 7, DB) + `<circle cx="50" cy="40" r="35" fill="none" stroke="${GR}" stroke-width="5"/>`,
  tap: P('M10 34 H60 Q80 34 80 56 V62 H62 V56 Q62 52 56 52 H10Z', GR) + R(4, 26, 12, 34, 4, DGR) + R(34, 20, 10, 16, 2, DGR) + R(22, 10, 34, 11, 5, RD) + P('M71 68 Q82 84 71 92 Q60 84 71 68Z', B),
  hut: P('M18 48 H82 V92 H18Z', TN) + P('M2 52 L50 8 L98 52 Q74 46 50 48 T2 52Z', DY) + P('M40 92 V70 Q40 60 50 60 T60 70 V92Z', DBR) + L('M26 40 L34 30 M44 36 V20 M64 36 L58 22', DO, 3),
  log: R(18, 34, 74, 34, 17, BR) + E(24, 51, 15, 17, TN) + L('M24 43 Q32 51 24 59 Q16 51 24 43', BR, 3) + L('M50 44 H78 M56 58 H84', DBR, 3) + P('M70 34 L76 18 L84 34Z', G),
  // ---- food ----
  bun: P('M8 56 Q8 20 50 20 T92 56Z', '#e0a052') + R(8, 54, 84, 9, 4, LG) + P('M8 64 H92 Q92 84 74 84 H26 Q8 84 8 64Z', TN) + [[30, 38], [46, 30], [62, 34], [74, 44]].map(([x, y]) => E(x, y, 3.4, 2.4, CR)).join(''),
  chip: [[24, -16, 40], [38, -6, 28], [52, 2, 24], [64, 10, 30], [76, 18, 42]].map(([x, a, y]) => R(x - 5, y - 18, 11, 60, 2, Y, `rotate(${a} ${x} ${y + 20})`)).join('') + P('M16 48 Q50 60 84 48 L76 94 H24Z', RD) + P('M36 60 H64 L62 80 H38Z', W),
  bean: P('M22 26 Q50 4 74 30 Q94 60 72 88 Q58 100 48 86 Q42 74 50 64 Q54 52 40 50 Q14 48 22 26Z', RD) + E(40, 26, 11, 5, '#ff9b92', 'rotate(-10 40 26)'),
  peach: P('M50 26 C70 12 94 28 90 56 C88 80 66 94 50 92 C34 94 12 80 10 56 C6 28 30 12 50 26Z', '#ffab7a') + L('M50 28 Q38 56 50 90', '#e5814c', 4) + P('M52 24 Q60 4 84 10 Q76 28 52 24Z', G) + C(70, 52, 8, '#ff8a86'),
  meat: P('M10 46 Q12 14 48 16 Q90 20 90 54 Q88 86 54 84 Q34 84 28 70 Q10 66 10 46Z', DR) + P('M18 46 Q20 24 48 24 Q80 28 82 54 Q80 76 54 76 Q40 76 34 64 Q18 60 18 46Z', '#f0797a') + C(42, 42, 11, CR) + C(42, 42, 5, '#d8c7a2'),
  seed: P('M50 94 V58', G) + [[22, 80], [44, 86], [68, 82]].map(([x, y]) => E(x, y, 9, 6, DBR, `rotate(-20 ${x} ${y})`)).join('') + L('M52 80 Q50 60 52 46', DG, 5) + P('M52 48 Q28 50 24 26 Q48 24 52 48Z', G) + P('M52 48 Q56 22 82 22 Q80 46 52 48Z', LG),
  // ---- places, sky, people ----
  sun: [...Array(10)].map((_, i) => R(46, 2, 8, 20, 4, O, `rotate(${i * 36} 50 50)`)).join('') + C(50, 50, 27, Y) + eyes(41, 59, 47) + L('M41 57 Q50 65 59 57', K, 3),
  beach: R(0, 0, 100, 100, 12, LB) + C(20, 20, 10, Y) + P('M0 50 H100 V72 H0Z', B) + P('M0 70 Q30 60 60 68 T100 66 V100 H0Z', '#ffe0a0') + L('M66 88 L58 40', BR, 4) + P('M30 48 Q36 24 58 28 Q80 26 88 42 Q74 40 60 42 Q44 42 30 48Z', RD) + P('M50 43 Q50 30 58 28 Q68 32 70 41 Q60 40 50 43Z', W),
  shop: R(10, 34, 80, 58, 3, CR) + R(18, 56, 30, 24, 3, LB) + R(58, 54, 22, 38, 3, BR) + C(75, 74, 2.4, Y) + [0, 1, 2, 3, 4].map((i) => P(`M${6 + i * 17.6} 14 H${23.6 + i * 17.6} V40 Q${14.8 + i * 17.6} 50 ${6 + i * 17.6} 40Z`, i % 2 ? W : RD)).join(''),
  path: R(0, 0, 100, 100, 12, LG) + P('M36 100 Q62 74 42 56 Q30 42 52 22 H60 Q48 42 62 56 Q84 76 72 100Z', '#ecd2a0') + C(18, 34, 12, DG) + R(15, 42, 6, 14, 2, BR) + C(82, 40, 13, DG) + R(79, 48, 6, 14, 2, BR) + R(0, 0, 100, 22, 0, LB),
  dad: P('M12 100 Q14 76 50 76 T88 100Z', B) + face(50, 44, 31, DBR) + L('M38 53 Q44 48 50 53 Q56 48 62 53', DBR, 5),
  kid: P('M16 100 Q18 78 50 78 T84 100Z', Y) + face(50, 46, 31, '#241711', '#a86b43') + C(50, 13, 8, '#241711'),
  bath: cat0(),
  bead: L('M4 34 Q50 92 96 34', DGR, 4) + [[14, 44, RD], [31, 58, Y], [50, 64, B], [69, 58, G], [86, 44, PK]].map(([x, y, f]) => C(x, y, 10.5, f) + C(x - 3, y - 3, 3, W)).join(''),
  dish: E(50, 58, 46, 28, LB) + E(50, 54, 46, 27, W) + E(50, 54, 30, 16, LGR) + E(50, 53, 27, 14, W),
  seat: R(22, 10, 56, 46, 12, RD) + R(14, 50, 72, 20, 8, DR) + R(20, 68, 9, 26, 3, DGR) + R(71, 68, 9, 26, 3, DGR) + R(32, 20, 36, 26, 8, '#ff9b92'),
  cash: R(8, 30, 84, 48, 6, G) + R(14, 36, 72, 36, 4, LG) + C(50, 54, 13, G) + C(50, 54, 5, CR) + C(24, 80, 11, Y) + C(40, 84, 11, DY) + C(40, 84, 6, Y),
  // ---- how many, which colour, how ----
  six: num([[34, 26], [66, 26], [34, 50], [66, 50], [34, 74], [66, 74]].map(([x, y]) => C(x, y, 9, W)).join('')),
  ten: num([0, 1, 2, 3, 4].map((i) => C(34, 20 + i * 15, 6.6, W) + C(66, 20 + i * 15, 6.6, W)).join('')),
  red: P('M20 44 Q8 20 34 16 Q50 2 66 16 Q92 14 86 42 Q100 62 78 76 Q66 98 46 86 Q20 94 18 70 Q4 58 20 44Z', RD),
  dot: C(50, 50, 24, K),
  big: P('M8 92 V44 Q8 38 14 38 H22 Q28 38 28 44 V92Z', LGR) + P('M34 92 V16 Q34 6 44 6 H82 Q92 6 92 16 V92Z', RD) + eyes(54, 72, 34, 4.4, W) + L('M52 52 Q63 64 74 52', W, 5),
  hot: P('M50 4 Q56 26 72 36 Q90 56 76 78 Q64 96 50 96 T24 78 Q12 58 28 42 Q34 50 38 46 Q34 22 50 4Z', O) + P('M50 42 Q54 56 64 62 Q70 78 60 86 Q50 92 40 86 Q30 76 38 62 Q46 58 50 42Z', Y),
  wet: [[18, 24], [50, 10], [82, 24], [32, 44], [68, 44]].map(([x, y]) => P(`M${x} ${y - 8} Q${x + 10} ${y + 8} ${x} ${y + 12} Q${x - 10} ${y + 8} ${x} ${y - 8}Z`, B)).join('') + E(50, 82, 42, 12, LB) + E(50, 80, 28, 7, B),
  mad: face(50, 50, 40, '#a33d2c', '#ff8a76') + L('M28 42 L44 50 M72 42 L56 50', K, 5) + R(36, 66, 28, 14, 4, '#ff8a76') + L('M40 76 Q50 66 60 76', K, 5),
  sad: face(50, 50, 40, DBR) + R(36, 66, 28, 14, 4, SK) + L('M39 77 Q50 67 61 77', K, 4) + P('M32 62 Q40 76 32 80 Q24 76 32 62Z', B),
};
function cat0() { return P('M8 50 H92 Q92 86 68 86 H32 Q8 86 8 50Z', W) + R(4, 46, 92, 9, 4, LGR) + C(40, 30, 14, SK) + P('M26 30 Q26 14 42 15 Q56 17 54 28Z', DBR) + eyes(36, 46, 31, 2) + L('M36 37 Q41 41 46 37', K, 2) + C(66, 42, 9, LB) + C(78, 38, 7, LB) + C(22, 42, 8, LB) + C(56, 44, 6, LB) + R(24, 84, 9, 10, 3, GR) + R(67, 84, 9, 10, 3, GR); }

const lines = Object.keys(PICS).map((k) => ` ${JSON.stringify(k)}: ${JSON.stringify(PICS[k])}`);
writeFileSync(join(GAMES, 'word-in-the-wall', 'pics.js'), `/* Word in the Wall: the small pictures. Made by scripts/word-in-the-wall-pics.mjs from our own drawings; do not edit by hand. */\nwindow.WITW_PICS = {\n${lines.join(',\n')}\n};\n`);
const sheet = process.argv.find((a) => a.startsWith('--sheet='));
if (sheet) {
  const n = Object.keys(PICS), cols = 11, s = 104;
  writeFileSync(sheet.slice(8), `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * s}" height="${Math.ceil(n.length / cols) * (s + 20)}"><rect width="100%" height="100%" fill="#e4f3ee"/>${n.map((k, i) => `<g transform="translate(${(i % cols) * s + 7} ${Math.floor(i / cols) * (s + 20) + 6}) scale(.9)">${PICS[k]}<text x="50" y="118" font-size="17" text-anchor="middle" font-family="Arial">${k}</text></g>`).join('')}</svg>`);
}
console.log(`${lines.length} pictures`);

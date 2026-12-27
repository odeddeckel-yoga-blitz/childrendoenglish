// The twelve player pictures (owner 12-25: no emojis, avatars included). A round ground, one friendly figure.
// scripts/draw-own-art.mjs writes them to public/images/avatars/<id>.svg; src/utils/avatars.js says which saved avatar is which.
import { K, W, Y, O, RD, PK, PU, B, G, BR, CR, E, C, P, R, L, at, star } from './kid.mjs';
import { SHARED } from './shared.mjs';

const ground = (f) => C(50, 50, 50, f);
const eyes = (y = 50, dx = 14, r = 4.6) => C(50 - dx, y, r, K) + C(50 + dx, y, r, K) + C(50 - dx + 1.6, y - 1.6, r * 0.34, W) + C(50 + dx + 1.6, y - 1.6, r * 0.34, W);
const snout = (y, f = K) => E(50, y, 5, 3.6, f) + L(`M50 ${y + 3} V${y + 7} M50 ${y + 7} Q45 ${y + 11} 41 ${y + 7} M50 ${y + 7} Q55 ${y + 11} 59 ${y + 7}`, K, 2.6);

export const AVATARS = {
  fox: ground('#d9f2e3') + P('M20 46 L18 14 L42 28Z M80 46 L82 14 L58 28Z', '#f0772b') + P('M24 34 L23 21 L34 28Z M76 34 L77 21 L66 28Z', '#5a3825') + P('M16 46 Q24 24 50 24 T84 46 Q80 70 50 86 Q20 70 16 46Z', '#f58a3c') + P('M16 46 Q34 48 44 62 L50 66 L56 62 Q66 48 84 46 Q80 70 50 86 Q20 70 16 46Z', W) + eyes(48, 15) + E(50, 68, 6, 4.4, K),
  cat: ground('#ffe0b0') + P('M22 46 L22 14 L44 26Z M78 46 L78 14 L56 26Z', '#9aa4b5') + P('M27 34 L27 22 L36 27Z M73 34 L73 22 L64 27Z', PK) + E(50, 52, 33, 29, '#9aa4b5') + L('M50 25 V33 M41 26 V32 M59 26 V32', '#717c90', 4) + E(50, 63, 15, 11, W) + eyes(49, 15) + snout(58, '#ff7f9f') + L('M12 56 L28 59 M12 66 L28 65 M88 56 L72 59 M88 66 L72 65', '#5d6778', 2.2),
  lion: ground('#cdeaff') + [...Array(12)].map((_, i) => { const a = i * Math.PI / 6; return C(+(50 + 31 * Math.cos(a)).toFixed(1), +(51 + 31 * Math.sin(a)).toFixed(1), 11, '#c4752f'); }).join('') + C(27, 27, 7, '#f2b950') + C(73, 27, 7, '#f2b950') + C(50, 51, 28, '#f7c763') + E(50, 63, 14, 10, CR) + eyes(47, 12) + snout(58, '#6b3f26'),
  dog: ground('#ffd6e4') + E(50, 52, 31, 31, '#dba868') + E(20, 47, 10, 23, '#9a5f38', 'rotate(14 20 47)') + E(80, 47, 10, 23, '#9a5f38', 'rotate(-14 80 47)') + E(63, 45, 11, 13, '#c08a4a') + E(50, 65, 17, 13, CR) + eyes(46, 13) + E(50, 58, 7, 5, K) + L('M50 62 V67 M50 67 Q44 72 39 67 M50 67 Q56 72 61 67', K, 2.6) + P('M46 70 H55 V77 Q50 83 46 77Z', '#ff6f7d'),
  unicorn: ground('#e2d6ff') + P('M44 24 L50 -4 L57 24Z', Y) + L('M46 17 L54.6 13 M48 9 L53 6', O, 2) + P('M24 38 L22 16 L38 26Z M76 38 L78 16 L62 26Z', W) + P('M27 32 L26 22 L34 27Z M73 32 L74 22 L66 27Z', PK) + P('M22 44 Q24 22 50 22 T78 44 Q78 58 68 66 Q66 88 50 88 T32 66 Q22 58 22 44Z', W) + P('M50 18 Q68 20 74 34 Q60 28 50 40 Q42 30 28 36 Q32 20 50 18Z', PK) + P('M22 40 Q8 50 14 72 Q22 66 24 56Z', PU) + P('M78 40 Q92 50 86 72 Q78 66 76 56Z', '#46b6f0') + eyes(54, 15) + E(50, 76, 14, 10, '#ffd6e4') + C(45, 75, 1.8, K) + C(55, 75, 1.8, K) + L('M44 81 Q50 85 56 81', K, 2.4),
  panda: ground('#d3efc6') + C(24, 26, 12, K) + C(76, 26, 12, K) + E(50, 53, 35, 32, W) + E(35, 51, 9, 12, K, 'rotate(28 35 51)') + E(65, 51, 9, 12, K, 'rotate(-28 65 51)') + C(37, 50, 4.4, W) + C(63, 50, 4.4, W) + C(37.6, 50.6, 2.4, K) + C(62.4, 50.6, 2.4, K) + snout(65),
  frog: ground('#ffe488') + C(31, 30, 14, G) + C(69, 30, 14, G) + E(50, 57, 36, 28, G) + C(31, 29, 8.6, W) + C(69, 29, 8.6, W) + C(32.6, 30, 4.4, K) + C(67.4, 30, 4.4, K) + L('M28 60 Q50 82 72 60', K, 3.6) + C(44, 50, 1.6, '#2c8443') + C(56, 50, 1.6, '#2c8443') + E(25, 62, 5, 3.4, '#a5de73') + E(75, 62, 5, 3.4, '#a5de73'),
  butterfly: ground('#ffdcec') + at(8, 9, 0.84, SHARED.butterfly),
  star: ground('#bfe0ff') + star(50, 51, 37, Y) + eyes(50, 10, 4) + L('M42 60 Q50 68 58 60', K, 3) + E(33, 58, 3.6, 2.4, O) + E(67, 58, 3.6, 2.4, O),
  rocket: ground('#35427a') + C(18, 28, 2, W) + C(84, 24, 1.6, W) + C(78, 74, 2, W) + C(22, 70, 1.6, W) + at(13, 11, 0.76, SHARED.rocket),
  palette: ground('#fff0b8') + P('M50 18 Q88 20 88 50 Q88 64 74 62 Q62 60 64 72 Q66 84 50 84 Q12 82 12 50 Q14 20 50 18Z', BR) + P('M50 21 Q85 23 85 49 Q85 60 74 58.6 Q59 57 60.6 72 Q62 81 50 81 Q15 79 15 50 Q17 23 50 21Z', '#d99f74') + C(32, 38, 7.4, RD) + C(50, 31, 7.4, Y) + C(68, 38, 7.4, B) + C(27, 56, 7.4, G) + C(38, 70, 7.4, PU) + E(50, 52, 6, 4.6, '#fff0b8'),
  note: ground('#ffc9b8') + L('M40 70 V24 L74 16 V60', PU, 6.4) + P('M37 21 L77 12 V28 L37 37Z', PU) + E(31, 71, 12, 9, PU, 'rotate(-18 31 71)') + E(65, 61, 12, 9, PU, 'rotate(-18 65 61)') + E(28, 68, 4, 2.6, '#b39cf0', 'rotate(-18 28 68)') + E(62, 58, 4, 2.6, '#b39cf0', 'rotate(-18 62 58)') + R(0, 0, 0, 0, 0, W),
};

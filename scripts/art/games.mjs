// Our own pictures of two games (owner 12-25: no emoji pictures any more), 100 x 100, made from the same parts as the word
// pictures (kid.mjs). scripts/draw-own-art.mjs --games writes them to public/games/<game>/img/<name>.webp (320 px).
// OPPOSITES: the two pictures of a pair show the same child or thing on the same ground; only the asked property differs.
// ACTIONS: the whole action is in the picture, no words needed; look-alikes (run / walk, laugh / cry, yawn / sleep) never share a round.
import { K, W, Y, O, RD, PK, PU, B, LB, DB, G, DG, LG, BR, GR, LGR, DGR, CR, E, C, P, R, L, star, heart, drop, SKIN, EYES, BROWS, MOUTH, blush, tears, hand, arm, kid } from './kid.mjs';
import { FEELINGS } from './words.mjs';

const { light, tan, brown, dark } = SKIN;
const bg = (f, ground = '') => R(0, 0, 100, 100, 0, f) + (ground ? R(0, 86, 100, 14, 0, ground) : '');
/** A head of radius r around (x, y). */
const head = (x, y, r, o) => kid({ body: false, ...o, s: r / 27, x: x - 50 * r / 27, y: y - 45 * r / 27 });
const limb = (d, f, w = 8) => L(d, f, w);
const shoe = (x, y, a = 0) => E(x, y, 6.4, 3.8, K, `rotate(${a} ${x} ${y})`);
const note = (x, y, f, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${L('M0 0 V-14 L9 -17 V-3', f, 2.8)}${E(-3, 0, 4, 3, f)}${E(6, -3, 4, 3, f)}</g>`;
const flake = (x, y, r) => [0, 60, 120].map((a) => `<path d="M${x} ${y - r} V${y + r}" stroke="${B}" stroke-width="2.4" stroke-linecap="round" transform="rotate(${a} ${x} ${y})"/>`).join('');
const rays = (x, y, r) => [...Array(8)].map((_, i) => `<rect x="${x - 1.8}" y="${y - r - 7}" width="3.6" height="8" rx="1.8" fill="${O}" transform="rotate(${i * 45} ${x} ${y})"/>`).join('') + C(x, y, r - 2, Y);

/* ---------- opposites: one ground for all, so a colour never points at the answer ---------- */
const SKY = '#dff0ff';
const boy = { skin: light, hair: 'short', shirt: RD };
const girl = { skin: brown, hair: 'tails', hairColor: '#2b1a12', shirt: Y };
const glass = (inside) => P('M24 12 H76 L69 90 Q68 94 64 94 H36 Q32 94 31 90Z', W) + inside + `<path d="M24 12 H76 L69 90 Q68 94 64 94 H36 Q32 94 31 90Z" fill="none" stroke="${GR}" stroke-width="4" stroke-linejoin="round"/>` + L('M33 22 L38 74', LGR, 4);
const line = L('M0 14 Q50 22 100 14', DGR, 2.6);
const tee = (f) => P('M35 20 Q50 32 65 20 L92 36 L82 54 L73 48 V88 H27 V48 L18 54 L8 36Z', f) + R(34, 13, 5, 13, 2, BR) + R(61, 13, 5, 13, 2, BR);
const elephant = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${L('M12 46 Q4 54 7 66', DGR, 4) + [18, 32, 50, 62].map((q) => R(q, 58, 12, 34, 5, q % 4 ? '#8793a6' : GR)).join('') + E(44, 48, 34, 25, GR) + C(74, 36, 20, GR) + L('M90 42 Q99 60 90 80 Q86 86 80 82', GR, 10) + E(62, 38, 12, 17, '#b9c2d0', 'rotate(-10 62 38)') + E(63, 39, 7, 11, PK, 'rotate(-10 63 39)') + C(80, 32, 3, K) + P('M84 50 Q92 56 96 50 Q92 60 83 56Z', W)}</g>`;
const daisy = (x, y) => L(`M${x} ${y} V${y - 18}`, DG, 3) + [0, 72, 144, 216, 288].map((a) => E(x, y - 25, 3.6, 5, W, `rotate(${a} ${x} ${y - 20})`)).join('') + C(x, y - 20, 3.4, Y);
const door = R(56, 8, 34, 80, 3, BR) + R(60, 12, 26, 34, 2, '#b47a52') + R(60, 51, 26, 33, 2, '#b47a52') + C(62, 50, 2.6, Y);
const person = (h) => { const hip = 88 - h * 0.42, neck = hip - h * 0.27; // the same child, longer or shorter
  return limb(`M24 ${hip} V84 M34 ${hip} V84`, DB, 8) + shoe(22, 86) + shoe(36, 86) + R(18, neck, 22, hip - neck + 4, 8, G) + limb(`M20 ${neck + 5} L13 ${neck + 4 + h * 0.2} M38 ${neck + 5} L45 ${neck + 4 + h * 0.2}`, tan, 6) + head(29, neck - 12, 15, { skin: tan, hair: 'spiky', hairColor: '#3b2216' }); };
const finger = (x, y) => L(`M${x} ${y - 34} V${y}`, tan, 10) + R(x - 15, y - 62, 30, 34, 12, tan) + L(`M${x + 9} ${y - 32} v6 M${x - 9} ${y - 32} v6`, '#d79f7c', 3) + R(x - 16, y - 100, 32, 44, 4, PU);

export const OPPOSITES = {
  hot: bg(SKY) + rays(82, 18, 12) + kid({ ...girl, skin: '#c9704a', eyes: EYES.half('#c9704a'), brows: BROWS.sad(), mouth: MOUTH.tongue(), face: blush(7, RD, 0.7), y: 8, x: -3, s: 0.92 }) + drop(16, 40, 4.6, B) + drop(24, 24, 3.6, B) + drop(76, 52, 4.6, B),
  cold: bg(SKY) + flake(82, 18, 9) + flake(14, 22, 7) + flake(90, 52, 6) + kid({ ...girl, skin: '#8fa6c9', eyes: EYES.wide(0, 0, 6.6, 3), brows: BROWS.sad(), mouth: MOUTH.grit(), y: 8, x: -3, s: 0.92 }) + L('M4 58 q4 4 0 8 t0 8 M92 66 q-4 4 0 8 t0 8', B, 2.8),
  full: bg(SKY) + glass(P('M26.600 22 H73.400 L69 90 Q68 93 64 93 H36 Q32 93 31 90Z', O) + E(50, 22, 23.400, 4, '#ffb35c')),
  empty: bg(SKY) + glass(''),
  loud: bg(SKY) + kid({ ...boy, eyes: EYES.squeeze(), mouth: E(50, 62, 12, 11, K) + E(50, 68, 7, 4, RD), y: 6 }) + L('M12 34 Q4 48 12 62 M88 34 Q96 48 88 62', O, 5) + L('M3 26 Q-8 48 3 70 M97 26 Q108 48 97 70', RD, 5) + L('M22 12 L15 4 M78 12 L85 4 M50 8 V1', O, 4.4),
  quiet: bg(SKY) + kid({ ...boy, eyes: EYES.dot(), brows: BROWS.up(), mouth: E(50, 61, 5, 3.4, K), y: 6 }) + arm(86, 98, 78, 92, 55, 86, RD, light) + L('M50 86 V60', '#c98f6e', 10.4) + L('M50 86 V60', light, 7) + E(50, 87, 9, 8, light) + L('M44 86 H52 M45 91 H52', '#c98f6e', 2),
  heavy: bg(SKY, LG) + limb('M42 62 L34 74 L38 86 M58 62 L66 74 L62 86', DB, 9) + shoe(35, 87) + shoe(65, 87) + R(38, 42, 24, 24, 8, PU) + limb('M40 48 L22 42 L28 26 M60 48 L78 42 L72 26', dark, 7) + head(50, 36, 14, { skin: dark, hair: 'curly', hairColor: '#241711', eyes: EYES.squeeze(), mouth: MOUTH.grit() }) + P('M20 24 L27 5 Q50 -4 74 4 L82 24 Q50 30 20 24Z', DGR) + P('M27 5 Q50 -4 74 4 L60 12 L38 12Z', GR) + drop(14, 40, 3.600, B) + drop(87, 38, 3.600, B),
  light: bg(SKY, LG) + limb('M45 62 V84 M56 62 V84', DB, 9) + shoe(43, 87) + shoe(58, 87) + R(38, 42, 24, 24, 8, PU) + limb('M40 48 L28 62 L36 66', dark, 7) + limb('M60 48 L76 46 L78 32', dark, 7) + head(50, 32, 14, { skin: dark, hair: 'curly', hairColor: '#241711', mouth: MOUTH.smile() }) + `<g transform="translate(78 26) rotate(14)">${P('M0 0 Q-14 -8 -6 -26 Q10 -22 7 -8 Q5 -2 0 0Z', W) + L('M0 4 L-2 -20', GR, 1.8)}</g>`,
  hard: bg(SKY) + P('M10 94 L17 74 Q30 62 48 63 Q72 62 84 74 L91 94Z', GR) + P('M17 74 Q30 62 48 63 L38 77Z', LGR) + L('M62 74 L69 82 L65 90', DGR, 2.6) + finger(50, 59) + L('M34 56 L27 49 M66 56 L73 49 M29 65 L20 63 M71 65 L80 63', RD, 3.6),
  soft: bg(SKY) + P('M8 74 Q4 62 16 64 Q34 62 42 66 Q50 82 58 66 Q66 62 84 64 Q96 62 92 74 Q96 92 84 92 H16 Q4 92 8 74Z', PK) + L('M16 84 Q50 92 84 84', '#ef7fae', 2.6) + finger(50, 76),
  wet: bg(SKY) + line + tee(DB) + [[38, 52], [58, 44], [48, 70], [64, 66]].map(([x, y]) => E(x, y, 5, 4, B)).join('') + [[30, 94], [44, 97], [58, 93], [70, 97]].map(([x, y]) => drop(x, y, 3.600, B)).join('') + drop(14, 62, 3.6, B) + drop(87, 62, 3.6, B),
  dry: bg(SKY) + line + tee(B) + rays(86, 78, 9),
  big: bg(SKY, LG) + elephant(14, 14, 0.86) + daisy(9, 95),
  small: bg(SKY, LG) + elephant(42, 67, 0.26) + daisy(9, 95),
  tall: bg(SKY, LG) + door + person(76),
  short: bg(SKY, LG) + door + person(34),
  happy: bg(SKY) + kid({ skin: tan, hair: 'bob', hairColor: '#3b2216', shirt: G, brows: BROWS.up(), mouth: MOUTH.open(), y: 6 }),
  sad: bg(SKY) + kid({ skin: tan, hair: 'bob', hairColor: '#3b2216', shirt: G, brows: BROWS.sad(), mouth: MOUTH.frown(), face: tears(), y: 6 }),
};

/* ---------- actions ---------- */
const DAY = '#fff1d0';
const wheel = (x, y) => `<circle cx="${x}" cy="${y}" r="15" fill="none" stroke="${K}" stroke-width="4"/>` + L(`M${x - 13} ${y} H${x + 13} M${x} ${y - 13} V${y + 13}`, GR, 1.4) + C(x, y, 2.600, K);
export const ACTIONS = {
  clap: bg(DAY) + kid({ skin: light, hair: 'short', shirt: B, mouth: MOUTH.open(), x: 13, y: 0, s: 0.74 }) + R(20, 62, 60, 44, 16, B) + limb('M26 78 L30 98 L44 84 M74 78 L70 98 L56 84', '#2f7fc4', 10) + E(45, 77, 6.8, 13, light, 'rotate(14 45 77)') + E(55, 77, 6.8, 13, '#e0a57c', 'rotate(-14 55 77)') + L('M31 66 L22 60 M69 66 L78 60 M28 78 H16 M72 78 H84', RD, 4),
  wave: bg(DAY) + kid({ skin: brown, hair: 'tails', hairColor: '#2b1a12', shirt: PU, mouth: MOUTH.smile(), x: -9, y: 12, s: 0.88 }) + arm(66, 88, 84, 78, 82, 46, PU, brown) + R(74, 28, 17, 20, 7, brown) + [[75, 20], [80, 16], [85.4, 16], [90, 21]].map(([x, y]) => R(x - 2.4, y, 5, 18, 2.5, brown)).join('') + L('M75 42 L68 36', brown, 5) + L('M66 14 Q60 22 63 31 M97 10 Q101 18 98 28', B, 3.6),
  run: bg(DAY, LG) + L('M4 34 H20 M2 48 H16 M6 62 H20', O, 3.6) + limb('M45 58 L34 72 L16 68', '#23539a', 9) + shoe(12, 66, 70) + limb('M50 40 L36 48 L28 38', '#d9974f', 6.4) + P('M46 34 L64 38 L56 62 L40 58Z', RD) + L('M50 38 L48 56', RD, 14) + limb('M48 58 L66 62 L64 80', DB, 9) + shoe(68, 83, 6) + limb('M56 40 L68 50 L80 40', tan, 6.4) + head(62, 22, 15, { skin: tan, hair: 'spiky', hairColor: '#3b2216', mouth: MOUTH.open() }),
  walk: bg(DAY, LG) + limb('M48 58 L40 72 L34 84', '#23539a', 9) + shoe(37, 87) + limb('M48 38 L40 50 L38 60', '#c98f6e', 6.4) + R(39, 34, 20, 28, 8, G) + limb('M50 58 L58 72 L62 84', DB, 9) + shoe(66, 87) + limb('M51 38 L58 50 L64 57', light, 6.4) + head(51, 20, 15, { skin: light, hair: 'bob', hairColor: '#c4752f', mouth: MOUTH.smile() }) + L('M12 91 H22 M78 91 H88', DG, 2.6),
  swim: bg('#dff4ff') + R(0, 58, 100, 42, 0, B) + L('M0 58 Q8 50 17 58 T34 58 T51 58 T68 58 T85 58 T102 58', LB, 6) + limb('M62 62 Q50 38 30 34 L14 50', light, 9) + C(13, 51, 6, light) + head(58, 48, 17, { skin: light, hair: 'none', mouth: MOUTH.open(), eyes: '' }) + P('M41 47 Q40 29 58 29 T75 47 Q58 38 41 47Z', RD) + R(43, 45, 13, 9, 4, K) + R(59, 45, 13, 9, 4, K) + R(45, 47, 9, 5, 2.4, LB) + R(61, 47, 9, 5, 2.4, LB) + P('M34 64 Q58 58 84 64 V72 H34Z', B) + L('M6 74 Q14 66 23 74 T40 74 M56 84 Q64 76 73 84 T90 84', LB, 4) + L('M88 56 L95 48 M92 62 L99 58', W, 3),
  dance: bg(DAY, '#ffd2c2') + note(14, 34, PU, 1.1) + note(82, 62, B, 1) + note(84, 22, RD, 0.9) + limb('M46 64 L44 84', dark, 7) + shoe(42, 87) + limb('M54 64 L70 66 L66 80', dark, 7) + shoe(66, 82, 60) + P('M42 38 H58 L70 66 Q50 76 30 66Z', PK) + limb('M44 42 L28 34 L26 16', dark, 6.4) + limb('M56 42 L72 36 L76 18', dark, 6.4) + head(50, 24, 15, { skin: dark, hair: 'bun', hairColor: '#241711', eyes: EYES.smile(), mouth: MOUTH.open() }),
  climb: bg('#dff0ff') + P('M0 0 H78 L70 20 L80 44 L66 66 L76 100 H0Z', GR) + P('M0 0 H40 L28 24 L38 52 L22 78 L30 100 H0Z', '#8793a6') + [[24, 16, RD], [60, 10, Y], [66, 52, G], [20, 62, B], [56, 88, O], [18, 38, PU]].map(([x, y, f]) => E(x, y, 6, 4.4, f)).join('') + limb('M36 46 L26 34 L25 18 M50 46 L62 32 L61 13', tan, 6.4) + limb('M39 66 L24 70 L22 62', DB, 8.4) + limb('M48 66 L62 76 L57 86', DB, 8.4) + shoe(22, 60) + shoe(57, 87) + R(33, 42, 20, 28, 8, O) + head(43, 31, 13.6, { skin: tan, hair: 'none', mouth: MOUTH.grit() }) + P('M29 30 Q29 14 43 14 T57 30 Q43 24 29 30Z', RD),
  sleep: bg('#35427a') + P('M88 6 A13 13 0 1 0 97 25 A10.500 10.500 0 0 1 88 6Z', Y) + star(14, 16, 3, Y) + star(66, 10, 2.4, Y) + L('M47 20 H54 L47 29 H54', W, 2.8) + L('M59 5 H70 L59 19 H70', W, 3.6) + R(4, 40, 7, 52, 3, BR) + R(4, 74, 92, 12, 3, BR) + R(89, 58, 7, 34, 3, BR) + E(26, 62, 17, 10, W) + head(29, 56, 15, { skin: light, hair: 'short', eyes: EYES.shut(), mouth: MOUTH.soft(), tilt: -18 }) + P('M40 58 Q66 50 90 62 V78 H34 Q32 64 40 58Z', RD) + P('M40 58 Q44 56 48 55.600 Q42 66 43 78 H34 Q32 64 40 58Z', W),
  laugh: bg(DAY) + kid({ skin: light, hair: 'curly', hairColor: '#c4752f', shirt: G, eyes: L('M33 46 Q40 37 47 46 M53 46 Q60 37 67 46', K, 3.8), brows: '', mouth: P('M33 53 Q50 58 67 53 Q66 75 50 75 T33 53Z', K) + P('M36 55 Q50 59.500 64 55 L63 60 Q50 63 37 60Z', W) + E(50, 70, 9, 4, RD), tilt: 12, y: 6 }) + drop(24, 42, 3.6, B) + drop(80, 50, 3.6, B) + L('M8 26 L16 31 M5 42 H14 M92 22 L85 28 M96 38 H88', O, 4),
  cry: bg('#d5e3f2') + E(50, 96, 40, 7, B) + kid({ skin: tan, hair: 'long', hairColor: '#3b2216', shirt: PK, eyes: EYES.shut(), brows: BROWS.sad(), mouth: E(50, 65, 9, 7, K) + E(50, 69, 5, 2.6, RD), y: 2 }) + P('M36 52 H45 V84 Q44 90 38 92 L30 90 Q36 84 36 78Z M55 52 H64 V78 Q64 84 70 90 L62 92 Q56 90 55 84Z', B) + drop(16, 66, 4, B) + drop(85, 66, 4, B),
  yawn: FEELINGS.yawn,
  wink: bg(DAY) + kid({ skin: dark, hair: 'short', hairColor: '#241711', shirt: Y, eyes: C(40, 46, 5, K) + C(41.800, 44.400, 1.600, W) + L('M53 48 Q60 41 67 48', K, 4.4), brows: L('M32 34 Q39 28 46 33 M54 38 L67 38', K, 3), mouth: MOUTH.smile(), y: 6 }) + star(86, 38, 7, O) + star(92, 24, 3.6, O),
  sneeze: bg(DAY) + kid({ skin: light, hair: 'tails', hairColor: BR, shirt: B, eyes: EYES.squeeze(), mouth: '', face: blush(6, RD, 0.5), tilt: 14, x: -10, y: 8, s: 0.9 }) + P('M30 62 Q42 50 54 60 Q66 66 60 78 Q54 92 40 86 Q24 82 30 62Z', W) + L('M36 66 Q44 72 40 82 M48 64 Q52 72 50 82', LGR, 2.6) + hand(36, 82, light, 7) + arm(16, 98, 20, 92, 34, 84, B, light) + [[72, 58, 4], [82, 50, 3], [84, 64, 4], [93, 56, 3], [76, 72, 3], [92, 72, 3.6]].map(([x, y, r]) => C(x, y, r, LB)).join('') + L('M70 50 L84 38 M74 82 L88 90', RD, 3.6),
  hug: bg('#ffe0ea') + heart(50, 14, 9, RD) + heart(20, 20, 4.600, PK) + heart(82, 18, 4.600, PK) + kid({ skin: brown, hair: 'curly', hairColor: '#2b1a12', shirt: Y, eyes: EYES.smile(), x: -7, y: 27, s: 0.74, tilt: 8 }) + kid({ skin: light, hair: 'long', hairColor: '#c4752f', shirt: PU, eyes: EYES.smile(), x: 33, y: 27, s: 0.74, tilt: -8 }) + arm(24, 96, 42, 100, 76, 90, Y, brown) + arm(78, 86, 60, 96, 26, 92, PU, light),
  write: bg(DAY) + `<g transform="rotate(-6 50 50)">${R(12, 12, 66, 80, 4, W) + L('M20 34 H70 M20 54 H70 M20 74 H70', LB, 2.4) + L('M19 33 H33 M26 33 V51 M52 51 V41 Q52 38 55.500 38 T59 42 V51 M59 42 Q59 38 62.500 38 T66 42 V51', DB, 3.6) + `<ellipse cx="41" cy="45" rx="5.500" ry="6" fill="none" stroke="${DB}" stroke-width="3.6"/>`}</g>` + `<g transform="rotate(38 66 52)">${R(60, 0, 12, 46, 2, Y) + R(60, -8, 12, 8, 2, PK) + P('M60 46 H72 L66 60Z', CR) + P('M63.600 54 H68.400 L66 60Z', K)}</g>` + P('M62 44 Q74 36 86 46 L104 62 V86 Q84 88 74 74 L60 62 Q54 54 62 44Z', brown) + L('M62 56 L72 50 M64 64 L75 58', '#6f452f', 3) + P('M90 48 L104 60 V92 L82 84Z', G),
  ride: bg(DAY, LG) + wheel(24, 76) + wheel(76, 76) + L('M24 76 L40 54 H64 L76 76 M40 54 L50 76 L64 54 M50 76 H24', RD, 4) + L('M64 54 L62 44 L70 42 M40 54 L38 49 M32 48 H44', K, 4) + limb('M42 46 L56 58 L52 74', DB, 8.4) + shoe(54, 77) + P('M36 48 Q34 26 48 26 L56 32 L48 50Z', B) + limb('M50 32 L60 40 L68 42', tan, 6.4) + head(54, 16, 13, { skin: tan, hair: 'none', mouth: MOUTH.open() }) + P('M40 15 Q40 1 54 1 T68 15 Q54 9 40 15Z', Y),
};

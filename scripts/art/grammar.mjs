// The pictures of the three grammar games, 100 x 100, from the same parts as all our drawings (kid.mjs, games.mjs, words.mjs and
// the things of Three Blue Cats). scripts/draw-game-art.mjs writes them to public/games/<game>/img/<name>.webp. No emojis, no
// letters in a picture.
// PRONOUN_ART: who or what the marked words are. Tom and Dan are always the same two boys, Anna and Lily the same two girls;
//   "me" is always the child in green with a hand on the chest.
// YESTERDAY_ART: what somebody does or how it is, never WHEN: the same picture stands beside "played" and "plays".
// WHERE_ART: three scenes of Where Is It? (scene.js) for the start screen; the game itself draws its scenes.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { K, W, Y, O, RD, PK, PU, B, LB, DB, G, DG, LG, BR, DBR, TN, GR, LGR, DGR, CR, E, C, P, R, L, star, heart, cloud, SKIN, EYES, MOUTH, blush, arm, kid } from './kid.mjs';
import { ACTIONS } from './games.mjs';
import { FEELINGS, PEOPLE, DAD, MOM } from './words.mjs';

const load = (file, name) => { const box = { window: {} }; vm.runInNewContext(readFileSync(join(fileURLToPath(import.meta.url), '..', '..', '..', 'public', 'games', file), 'utf8'), box); return box.window[name]; };
const TBC = load('three-blue-cats/art.js', 'TBC_ART'), scene = load('where-is-it/scene.js', 'WI_SCENE');
/** A thing of Three Blue Cats at (x, y), w wide. */
const thing = (name, x, y, w, color) => TBC.draw(name, color).replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${(w * 1.04).toFixed(1)}" overflow="visible" `);
const { light, tan, brown, dark } = SKIN;
const bg = (f, ground = '') => R(0, 0, 100, 100, 0, f) + (ground ? R(0, 84, 100, 16, 0, ground) : '');
const head = (x, y, r, o) => kid({ body: false, ...o, s: r / 27, x: x - 50 * r / 27, y: y - 45 * r / 27 });
const shoe = (x, y) => E(x, y, 6, 3.6, K);
const note = (x, y, f, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${L('M0 0 V-14 L9 -17 V-3', f, 2.8)}${E(-3, 0, 4, 3, f)}${E(6, -3, 4, 3, f)}</g>`;
const rays = (x, y, r) => [...Array(8)].map((_, i) => `<rect x="${x - 1.8}" y="${y - r - 8}" width="3.6" height="8" rx="1.8" fill="${O}" transform="rotate(${i * 45} ${x} ${y})"/>`).join('') + C(x, y, r - 2, Y);
const earring = C(23, 57, 2.6, Y) + C(77, 57, 2.6, Y);

/* ---------- the children ---------- */
const TOM = { skin: light, hair: 'short', hairColor: DBR, shirt: B, mouth: MOUTH.smile() };
const DAN = { skin: brown, hair: 'curly', hairColor: '#2b1a12', shirt: O, mouth: MOUTH.smile() };
const ANNA = { skin: tan, hair: 'tails', hairColor: '#3b2216', shirt: RD, mouth: MOUTH.smile(), face: earring };
const LILY = { skin: light, hair: 'long', hairColor: '#e0a63c', shirt: PU, mouth: MOUTH.smile(), face: `<g fill="none" stroke="${K}" stroke-width="2.6"><circle cx="40" cy="47" r="8.6"/><circle cx="60" cy="47" r="8.6"/><path d="M48.600 46 H51.400"/></g>` + P('M62 17 L74 10 V26Z M62 17 L52 12 V24Z', PK) + C(62, 17.600, 3, '#e2578f') };
const ME = { skin: dark, hair: 'spiky', hairColor: '#241711', shirt: G, mouth: MOUTH.smile() };
const MUM = { ...MOM, shirt: '#2fa79b' };
const BRO = { skin: dark, hair: 'short', hairColor: '#241711', shirt: Y, mouth: MOUTH.open() };
const alone = (ground, o) => bg(ground) + kid({ ...o, y: 6, s: 0.98, x: 1 });
const pair = (ground, a, b) => bg(ground) + kid({ ...a, x: -8, y: 30, s: 0.7 }) + kid({ ...b, x: 39, y: 30, s: 0.7 });
// "Anna and I": the child in green points at its own chest
const withMe = (ground, a) => bg(ground) + kid({ ...a, x: -8, y: 30, s: 0.7 }) + kid({ ...ME, x: 37, y: 26, s: 0.74 }) + arm(98, 95, 93, 101, 75, 92, DG, dark);

export const PRONOUN_ART = {
  tom: alone('#cdeaff', TOM),
  dan: alone('#fff0b8', DAN),
  anna: alone('#ffe0ec', ANNA),
  lily: alone('#d9f2e3', LILY),
  mom: alone('#e9dcff', MUM),
  dad: alone('#ffe9c2', DAD),
  grandma: PEOPLE.grandma,
  grandpa: PEOPLE.grandpa,
  ball: bg('#cdeaff', LG) + E(50, 88, 26, 4, DG) + thing('ball', 17, 16, 66, 'red'),
  book: bg('#ffe9c2') + E(52, 88, 32, 4, '#eccf98') + thing('book', 16, 12, 70),
  kite: bg('#bfe6ff') + cloud(18, 78, 11, W) + cloud(84, 24, 8, W) + L('M50 66 Q58 78 48 86 T52 104', W, 2.6) + P('M50 8 L78 36 L50 68 L22 36Z', RD) + P('M50 8 L78 36 H50Z M50 68 L22 36 H50Z', Y) + L('M50 8 V68 M22 36 H78', DBR, 2) + P('M50 78 L42 73 V83Z M50 78 L58 73 V83Z', PU) + P('M50 92 L43 88 V96Z M50 92 L57 88 V96Z', G),
  cake: bg('#ffe0ec') + thing('cake', 11, 8, 78),
  'tom-anna': pair('#cdeaff', TOM, ANNA),
  parents: pair('#ffe9c2', DAD, MUM),
  girls: bg('#ffe0ec') + kid({ ...ANNA, x: -8, y: 34, s: 0.58 }) + kid({ ...LILY, x: 48, y: 34, s: 0.58 }) + kid({ skin: dark, hair: 'bun', hairColor: '#241711', shirt: Y, mouth: MOUTH.open(), face: earring, x: 20, y: 6, s: 0.58 }) + P('M20 64 Q22 50 34 49 H64 Q76 50 78 64 L72 74 H28Z', Y) + kid({ ...ANNA, x: -8, y: 40, s: 0.6 }) + kid({ ...LILY, x: 47, y: 40, s: 0.6 }),
  boys: bg('#d3efc6') + kid({ skin: tan, hair: 'spiky', hairColor: '#c4752f', shirt: RD, mouth: MOUTH.open(), x: 20, y: 6, s: 0.58 }) + P('M20 64 Q22 50 34 49 H64 Q76 50 78 64 L72 74 H28Z', RD) + kid({ ...TOM, x: -8, y: 40, s: 0.6 }) + kid({ ...DAN, x: 47, y: 40, s: 0.6 }),
  'anna-me': withMe('#d3efc6', ANNA),
  'tom-me': withMe('#ffe9c2', TOM),
  'lily-me': withMe('#e9dcff', LILY),
  'brother-me': withMe('#cdeaff', BRO),
};

/* ---------- Yesterday I ---------- */
const DAY = CR, ROOM = '#fdebd0', FLOOR = '#e6c48f';
const soccer = (x, y, r) => C(x, y, r, W) + P(`M${x} ${y - r * 0.5} L${x + r * 0.48} ${y - r * 0.15} L${x + r * 0.3} ${y + r * 0.42} H${x - r * 0.3} L${x - r * 0.48} ${y - r * 0.15}Z`, K) + `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${K}" stroke-width="1.6"/>`;
const win = (x, y, w, h) => R(x, y, w, h, 2, W) + R(x + 3, y + 3, w - 6, h - 6, 1, '#bfe6ff') + L(`M${x + w / 2} ${y + 3} V${y + h - 3} M${x + 3} ${y + h / 2} H${x + w - 3}`, W, 2.4);
const tree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${R(-4, -34, 8, 34, 3, BR)}${C(-12, -42, 13, DG)}${C(12, -42, 13, DG)}${C(0, -54, 16, G)}</g>`;
const bus = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${R(0, 0, 74, 40, 7, Y)}${R(5, 6, 15, 15, 2, LB)}${R(23, 6, 15, 15, 2, LB)}${R(41, 6, 12, 15, 2, LB)}${R(57, 6, 12, 30, 2, LB)}${R(0, 27, 55, 4, 0, O)}${C(17, 41, 8, K)}${C(17, 41, 3.4, LGR)}${C(57, 41, 8, K)}${C(57, 41, 3.4, LGR)}</g>`;
const phones = L('M24 45 Q24 15 50 15 T76 45', DGR, 5) + R(17, 38, 12, 20, 6, RD) + R(71, 38, 12, 20, 6, RD);
const body = (x, y, shirt, pants) => R(x - 11, y, 22, 26, 8, shirt) + L(`M${x - 5} ${y + 24} V${y + 42} M${x + 6} ${y + 24} V${y + 42}`, pants, 8) + shoe(x - 7, y + 45) + shoe(x + 9, y + 45);

export const YESTERDAY_ART = {
  play: ACTIONS.run + soccer(87, 78, 8),
  watch: bg('#4a4f86') + R(12, 8, 76, 48, 5, K) + R(16, 12, 68, 40, 3, '#bfe6ff') + R(16, 40, 68, 12, 0, LG) + thing('dinosaur', 32, 16, 34) + R(40, 56, 20, 5, 1, K) + E(32, 84, 15, 16, DBR) + E(66, 84, 15, 16, '#e0a63c') + R(0, 88, 100, 12, 6, RD) + P('M84 72 H98 L96 90 H86Z', W) + L('M88 74 V88 M93 74 V88', RD, 2.6) + [[85, 70], [90, 67], [96, 70]].map(([x, y]) => C(x, y, 3.8, CR)).join(''),
  walk: ACTIONS.walk + R(66, 44, 32, 42, 2, '#ffb8a6') + P('M62 46 L82 28 L102 46Z', RD) + R(78, 66, 10, 20, 1, DBR) + win(69, 50, 9, 11) + win(88, 50, 9, 11) + L('M82 30 V14', DGR, 2) + P('M82 14 L94 18 L82 23Z', B) + R(28, 36, 11, 20, 4, PU),
  cook: bg('#d5f0e2') + kid({ ...MUM, x: 14, y: 0, s: 0.72 }) + R(16, 66, 68, 30, 5, GR) + R(16, 66, 68, 7, 3, LGR) + R(4, 74, 14, 7, 3, DGR) + R(82, 74, 14, 7, 3, DGR) + L('M24 66 Q30 54 38 64 T52 62 T66 64 T78 66', Y, 5) + L('M10 50 q6 -6 0 -13 t0 -13 M92 50 q6 -6 0 -13 t0 -13', W, 4) + L('M66 64 L80 40', BR, 4),
  paint: bg('#ffe0ec') + L('M30 70 L20 98 M62 70 L72 98', BR, 5) + R(14, 10, 62, 58, 2, W) + R(18, 14, 54, 50, 1, '#cdeaff') + R(18, 48, 54, 16, 0, LG) + C(30, 26, 7, Y) + R(44, 36, 18, 16, 1, RD) + P('M40 38 L53 26 L66 38Z', DB) + L('M70 48 L84 62', TN, 4) + P('M64 40 L73 46 L68 51Z', PU) + arm(104, 96, 98, 76, 85, 63, RD, tan),
  visit: bg('#d3efc6') + P('M10 50 L50 10 L90 50Z', RD) + R(18, 48, 64, 52, 2, CR) + R(34, 52, 32, 48, 3, DBR) + head(50, 74, 14, { skin: light, hair: 'bun', hairColor: '#d7dbe4', mouth: MOUTH.smile() }) + P('M36 101 Q38 88 50 88 T64 101Z', '#b05a94') + win(20, 60, 11, 14) + win(69, 60, 11, 14) + heart(80, 22, 8, PK),
  help: bg('#cdeaff', '#b98a63') + [16, 34, 52].map((x, i) => L(`M${x} 86 V68`, DG, 3.4) + E(x - 5, 76, 6, 3, G, `rotate(24 ${x - 5} 76)`) + E(x + 5, 73, 6, 3, G, `rotate(-24 ${x + 5} 73)`) + C(x, 62, 7, [RD, Y, PU][i]) + C(x, 62, 2.6, W)).join('') + `<g transform="rotate(-22 74 44)">${R(62, 32, 26, 24, 4, B)}${L('M64 48 L46 40', B, 6)}${R(40, 33, 5, 14, 2, DB)}${L('M86 36 Q100 40 87 52', DB, 4)}</g>` + [[44, 40], [40, 48], [48, 50]].map(([x, y]) => E(x, y, 1.8, 3.4, B)).join('') + arm(102, 78, 98, 62, 90, 42, ME.shirt, dark),
  listen: bg('#d6d9ff') + kid({ ...ANNA, eyes: EYES.shut(), front: phones, y: 8, x: 2, s: 0.94 }) + note(12, 34, PU, 1.2) + note(84, 28, B, 1.1) + note(90, 60, RD, 0.9),
  clean: bg(ROOM, FLOOR) + L('M70 10 L52 70', BR, 5) + P('M42 66 L62 72 L58 94 Q42 96 32 86Z', Y) + L('M42 74 L38 86 M50 76 L46 90 M57 78 L54 92', '#dd9c12', 2.4) + head(34, 26, 15, DAN) + R(22, 42, 24, 30, 8, O) + L('M42 48 L58 52', brown, 7) + L('M26 48 L38 60 L55 60', brown, 7) + L('M28 72 V84 M40 72 V78', DB, 8) + [[80, 66, 5], [88, 78, 3.6], [74, 82, 3]].map(([x, y, r]) => star(x, y, r, W)).join(''),
  climb: bg('#cdeaff') + C(84, 16, 8, Y) + P('M-6 104 Q34 86 52 34 Q56 24 64 34 Q84 78 108 104Z', G) + L('M10 92 Q34 86 44 66 T58 34', CR, 5) + L('M58 32 V12', DGR, 3) + P('M58 12 L74 17 L58 23Z', RD) + `<g transform="translate(8 38) scale(.46)">${body(50, 42, B, DB)}${L('M56 50 L78 40 M44 50 L30 64', light, 8)}${head(50, 24, 20, TOM)}</g>`,
  open: bg('#ffe9c2') + R(20, 12, 60, 70, 2, W) + R(25, 17, 50, 60, 1, '#bfe6ff') + cloud(56, 34, 7, W) + C(36, 30, 6, Y) + R(25, 64, 50, 13, 0, LG) + P('M20 12 L2 22 V92 L20 82Z M80 12 L98 22 V92 L80 82Z', W) + P('M17 20 L6 26 V84 L17 77Z M83 20 L94 26 V84 L83 77Z', LB) + R(14, 82, 72, 7, 2, TN) + L('M8 50 q-6 0 -8 4 M92 50 q6 0 8 4', O, 3),
  plant: bg('#cdeaff', LG) + E(44, 88, 30, 8, '#8a5a3b') + L('M44 88 V44', BR, 5) + C(34, 42, 11, DG) + C(54, 42, 11, DG) + C(44, 31, 13, G) + L('M80 14 L74 66', TN, 5) + L('M73 13 H88', TN, 5) + P('M66 64 H83 L80 84 Q73 92 68 84Z', GR),
  happy: FEELINGS.happy,
  work: bg('#dfe6f2') + kid({ ...MUM, x: 16, y: 2, s: 0.68 }) + R(0, 78, 100, 22, 0, BR) + P('M30 56 H72 L76 80 H26Z', DGR) + C(51, 68, 3.4, W) + R(82, 62, 10, 16, 2, RD) + L('M92 66 q5 3 0 8', RD, 2.6) + R(6, 70, 16, 8, 1, W),
  hot: bg('#ffd9a0') + rays(42, 40, 24) + R(78, 16, 9, 56, 4.5, W) + C(82.5, 77, 9, W) + C(82.5, 77, 6, RD) + R(80.5, 24, 4, 52, 2, RD) + R(0, 86, 100, 14, 0, Y) + E(30, 92, 14, 3, '#dd9c12'),
  cat: bg(ROOM, FLOOR) + thing('cat', 6, 14, 74) + E(80, 92, 17, 5, DB) + P('M63 84 H97 L92 95 H68Z', B) + E(80, 84, 17, 4, '#1f4c8f'),
  home: bg('#cdeaff', LG) + P('M6 46 L50 8 L94 46Z', RD) + R(14, 44, 72, 46, 3, CR) + R(34, 50, 32, 28, 2, W) + R(37, 53, 26, 22, 1, '#ffe9a3') + `<svg x="37" y="53" width="26" height="22" viewBox="0 0 26 22">${head(13, 14, 9, { ...ME, skin: tan, hair: 'bob' })}</svg>` + R(70, 62, 12, 28, 2, DBR) + C(73, 77, 1.4, Y) + tree(12, 92, 0.5),
  beach: bg('#bfe6ff') + C(84, 16, 8, Y) + R(0, 40, 100, 26, 0, B) + L('M0 54 Q8 48 16 54 T32 54 T48 54 T64 54 T80 54 T96 54 T112 54', LB, 4) + R(0, 64, 100, 36, 0, '#f6dfa4') + L('M30 92 V36', W, 4) + P('M4 46 Q10 22 30 20 Q50 22 56 46Z', RD) + P('M20 46 Q20 26 30 20 Q40 26 40 46Z', W) + P('M62 92 V76 H67 V80 H71 V76 H76 V80 H80 V76 H85 V92Z', '#e0b45c') + L('M73.500 76 V66', DGR, 1.8) + P('M73.500 66 L82 69 L73.500 72Z', RD) + E(74, 93, 18, 3, '#dcbf7a'),
  cats: bg('#d6d9ff', FLOOR) + thing('cat', 2, 22, 56) + thing('cat', 42, 30, 52, 'black') + E(52, 94, 18, 4, DB) + P('M34 87 H70 L65 97 H39Z', B) + E(52, 87, 18, 4, '#1f4c8f'),
  books: bg('#d9f2e3', FLOOR) + R(4, 60, 92, 9, 4, BR) + R(12, 68, 8, 28, 2, DBR) + R(80, 68, 8, 28, 2, DBR) + R(20, 48, 42, 12, 2, RD) + R(24, 50, 38, 8, 1, W) + R(20, 48, 38, 3, 1, RD) + R(24, 36, 38, 12, 2, G) + R(28, 38, 34, 8, 1, W) + R(24, 36, 34, 3, 1, G) + `<g transform="rotate(8 74 40)">${thing('book', 62, 28, 32)}</g>`,
  school: bg('#ffe9c2') + R(8, 6, 84, 50, 4, BR) + R(12, 10, 76, 42, 2, '#2f7d5b') + C(30, 30, 9, Y) + star(52, 30, 8, W) + P('M70 40 L79 22 L88 40Z', PK) + kid({ ...TOM, x: -4, y: 52, s: 0.5 }) + kid({ ...LILY, x: 25, y: 56, s: 0.5 }) + kid({ ...DAN, x: 54, y: 52, s: 0.5 }),
  zoo: bg('#cdeaff', LG) + tree(88, 86, 0.9) + thing('elephant', 26, 8, 56) + [4, 22, 40, 58, 76, 94].map((x) => R(x - 2.500, 48, 5, 44, 2, BR)).join('') + R(0, 56, 100, 5, 2, TN) + R(0, 76, 100, 5, 2, TN) + kid({ ...DAD, x: 0, y: 58, s: 0.44 }) + kid({ ...MUM, x: 50, y: 58, s: 0.44 }),
  carry: bg(DAY, LG) + L('M42 62 L38 84 M56 62 L60 84', DB, 9) + shoe(35, 87) + shoe(63, 87) + R(37, 36, 24, 30, 8, O) + head(49, 21, 15, { ...DAN, eyes: EYES.squeeze(), mouth: MOUTH.grit() }) + R(24, 44, 50, 34, 3, TN) + R(44, 44, 9, 34, 0, '#f0cf9c') + R(24, 44, 50, 5, 2, '#c48f50') + C(25, 70, 5.4, brown) + C(73, 70, 5.4, brown) + E(84, 22, 3, 5, B) + E(14, 28, 3, 5, B),
  cry: ACTIONS.cry,
  stop: bg('#cdeaff') + R(0, 78, 100, 22, 0, DGR) + L('M6 90 H22 M38 90 H54 M70 90 H86', W, 3) + bus(18, 36, 1) + L('M10 80 V24', DGR, 4) + R(1, 10, 18, 18, 4, B) + `<g transform="translate(4 14) scale(.16)">${R(0, 0, 74, 40, 7, W)}${C(17, 42, 9, W)}${C(57, 42, 9, W)}</g>` + tree(92, 38, 0.36),
  hop: bg('#d9f2e3') + P('M0 70 H36 Q40 84 30 100 H0Z', LG) + R(34, 80, 70, 20, 0, B) + P('M30 100 Q42 84 36 78 H50 V100Z', B) + L('M44 90 q7 -5 14 0 t14 0 t14 0', LB, 3.4) + `<path d="M16 66 Q34 4 66 22" fill="none" stroke="${W}" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 9"/>` + `<g transform="rotate(16 66 44)">${thing('frog', 42, 20, 48)}</g>` + E(84, 74, 2, 4, B) + E(90, 78, 2, 3, B),
  study: bg('#d6d9ff') + L('M86 78 V40 L70 26', DGR, 4) + P('M58 30 L70 18 L78 28 L70 40Z', Y) + kid({ ...TOM, eyes: [40, 60].map((x) => C(x, 50, 3.600, K)).join(''), mouth: MOUTH.flat(), x: 4, y: 6, s: 0.72 }) + R(0, 80, 100, 20, 0, BR) + P('M12 68 Q28 60 42 68 Q56 60 72 68 V88 Q56 80 42 88 Q28 80 12 88Z', W) + L('M42 68 V88 M18 72 Q28 68 36 72 M18 78 Q28 74 36 78 M48 72 Q58 68 66 72 M48 78 Q58 74 66 78', GR, 2),
  drop: bg('#ffe0ec', FLOOR) + arm(104, 6, 88, 14, 64, 20, O, brown) + L('M60 16 L50 14 M60 23 L51 26', brown, 5) + `<g transform="rotate(34 46 58)">${R(41, 36, 10, 34, 0, Y)}${R(41, 29, 10, 8, 3, PK)}${P('M41 70 H51 L46 82Z', CR)}${P('M44 76.500 H48 L46 82Z', K)}</g>` + L('M34 26 V40 M46 22 V34 M66 34 V50', W, 3.4),
  tidy: bg(ROOM, FLOOR) + R(56, 14, 38, 40, 3, BR) + R(59, 17, 32, 15, 1, DBR) + R(59, 36, 32, 15, 1, DBR) + thing('robot', 61, 17, 14) + thing('ball', 76, 18, 13, 'red') + [[62, RD], [68, B], [74, G], [80, Y]].map(([x, f]) => R(x, 38, 5, 13, 1, f)).join('') + R(18, 66, 42, 28, 3, TN) + R(18, 66, 42, 5, 2, '#c48f50') + thing('car', 24, 48, 28) + arm(-4, 54, 8, 40, 30, 46, G, dark) + star(80, 74, 5, W) + star(90, 66, 3, W),
  dance: ACTIONS.dance,
  bake: bg('#bdeee6') + R(8, 8, 84, 88, 6, GR) + R(14, 14, 72, 12, 2, DGR) + [24, 38, 62, 76].map((x) => C(x, 20, 3.4, W)).join('') + R(16, 32, 68, 54, 4, K) + R(21, 37, 58, 44, 2, '#ff9b52') + thing('cake', 27, 34, 46) + L('M22 32 H78', LGR, 4),
  close: bg('#e9dcff', FLOOR) + R(40, 6, 50, 82, 2, W) + R(46, 12, 40, 76, 1, '#4a4f86') + star(74, 28, 3, Y) + star(62, 20, 2, Y) + P('M46 12 L68 18 V96 L46 88Z', BR) + P('M50 20 L64 24 V50 L50 47Z M50 54 L64 57 V86 L50 81Z', '#b47a52') + C(64, 56, 2.4, Y) + arm(4, 78, 24, 64, 60, 60, B, light) + L('M74 60 H84 M80 56 L74 60 L80 64', W, 3),
  smile: bg('#ffe27a') + kid({ ...DAD, eyes: EYES.smile(), mouth: '', y: 6, x: 1, s: 0.98 }) + P('M37 64 Q50 69 65 64 Q63 80 51 80 T37 64Z', K) + P('M39 65.500 Q50 69.500 63 65.500 L62 70 Q51 72 40 70Z', W) + blush(5, '#e0564e', 0.35),
  like: bg('#ffd9e6') + kid({ ...LILY, eyes: EYES.smile(), mouth: MOUTH.open(), x: 8, y: 14, s: 0.86 }) + heart(16, 26, 8, RD) + heart(86, 48, 6, RD) + note(82, 26, PU, 1.3) + note(10, 62, B, 1),
  hurry: ACTIONS.run + C(85, 17, 13, W) + `<circle cx="85" cy="17" r="13" fill="none" stroke="${RD}" stroke-width="3.4"/>` + L('M85 17 V9 M85 17 L91 20', K, 2.6) + L('M76 4 L71 0 M94 4 L99 0', RD, 3.4),
  try: bg('#d5e3f2') + `<g transform="rotate(-6 50 56)">${R(10, 30, 80, 56, 5, CR)}${[0, 1, 2, 3, 4].map((i) => R(16 + i * 14, 36, 12, 12, 2, [RD, Y, G, B, PU][i])).join('')}${[0, 1, 2].map((i) => R(72, 50 + i * 12, 12, 10, 2, [Y, G, RD][i])).join('')}${[0, 1, 2, 3].map((i) => R(16 + i * 14, 72, 12, 10, 2, [B, PU, Y, G][i])).join('')}${C(36, 60, 5, RD)}${P('M30 70 Q36 58 42 70Z', RD)}${C(52, 60, 5, B)}${P('M46 70 Q52 58 58 70Z', B)}</g>` + `<g transform="rotate(16 78 22)">${R(66, 8, 24, 24, 5, W)}${C(72, 14, 2.6, K)}${C(84, 14, 2.6, K)}${C(78, 20, 2.6, K)}${C(72, 26, 2.6, K)}${C(84, 26, 2.6, K)}</g>`,
};

/* ---------- Am, Is or Are? and Have or Has? ---------- */
// No new drawing: the places and things of the two games above (the places without their people), and things of Three Blue
// Cats on a plain ground.
// BE_ART: where somebody is or what something is like, never WHO (the same picture stands beside am, is and are).
// HAVE_ART: the thing somebody has; the same picture also stands beside "The kite is very high."
const pick = (set, ...names) => Object.fromEntries(names.map((n) => [n, set[n]]));
const toy = (ground, name, color, x = 15, y = 12, w = 70) => bg(ground, FLOOR) + E(50, 90, 26, 4, '#d9b57f') + thing(name, x, y, w, color);
// The places with nobody in them: three children at school beside "Tom is at school" pulled a child to "are".
const desk = (x) => R(x, 68, 34, 6, 2, TN) + R(x + 3, 74, 4, 22, 1, BR) + R(x + 27, 74, 4, 22, 1, BR) + R(x + 9, 61, 12, 7, 1, RD);
const EMPTY = {
  beach: YESTERDAY_ART.beach,
  school: bg('#ffe9c2', FLOOR) + R(8, 6, 84, 50, 4, BR) + R(12, 10, 76, 42, 2, '#2f7d5b') + C(30, 30, 9, Y) + star(52, 30, 8, W) + P('M70 40 L79 22 L88 40Z', PK) + desk(10) + desk(56),
  home: bg('#cdeaff', LG) + P('M6 46 L50 8 L94 46Z', RD) + R(14, 44, 72, 46, 3, CR) + R(34, 50, 32, 28, 2, W) + R(37, 53, 26, 22, 1, '#ffe9a3') + L('M50 53 V75 M37 64 H63', W, 2.4) + R(70, 62, 12, 28, 2, DBR) + C(73, 77, 1.4, Y) + tree(12, 92, 0.5),
  zoo: bg('#cdeaff', LG) + tree(88, 86, 0.9) + thing('elephant', 26, 8, 56) + [4, 22, 40, 58, 76, 94].map((x) => R(x - 2.500, 48, 5, 44, 2, BR)).join('') + R(0, 56, 100, 5, 2, TN) + R(0, 76, 100, 5, 2, TN),
};
export const BE_ART = { ...EMPTY, ...pick(YESTERDAY_ART, 'cat', 'cats', 'books'), book: PRONOUN_ART.book };
export const HAVE_ART = {
  ...pick(PRONOUN_ART, 'kite', 'ball', 'book', 'cake'), ...pick(YESTERDAY_ART, 'cats', 'books'), ...EMPTY,
  balloon: toy('#d6d9ff', 'balloon', 'blue'), car: toy('#d9f2e3', 'car', 'red', 10, 20, 80), dog: toy('#ffe9c2', 'dog'),
  balls: bg('#cdeaff', LG) + E(32, 88, 20, 4, DG) + E(70, 90, 18, 4, DG) + thing('ball', 6, 26, 52, 'red') + thing('ball', 48, 38, 46, 'blue'),
};

/* ---------- Where Is It? ---------- */
const room = (sc, x) => scene(sc).replace(/^<svg class="scene" viewBox="[^"]+" width="\d+" height="\d+"/, `<svg width="100" height="100" viewBox="${x} 16 144 144"`).replace(' xmlns="http://www.w3.org/2000/svg"', '');
export const WHERE_ART = {
  'cat-in-box': room({ obj: 'cat', ref: 'box', rel: 'in' }, 48),
  'ball-under-table': room({ obj: 'ball', ref: 'table', rel: 'under' }, 48),
  'book-on-chair': room({ obj: 'book', ref: 'chair', rel: 'on' }, 50),
};

#!/usr/bin/env node
// The eight customers of Robot Chef (public/games/robot-chef/kids.js), put together from our own drawing kit (art/kid.mjs), so
// they look like the children in the word pictures. Run it again after a change here or in the kit.
import { writeFileSync } from 'node:fs';
import { kid, SKIN, EYES, MOUTH, K, W, Y, RD, PU, B, G, O, PK, DGR, GR, LGR, C, R, L, blush } from './art/kid.mjs';

const glasses = `<g fill="none" stroke="${K}" stroke-width="2.6"><circle cx="40" cy="47" r="8.6"/><circle cx="60" cy="47" r="8.6"/><path d="M48.6 46 Q50 44.6 51.4 46"/></g>`;
const aid = L('M77 40 Q84 42 82 52 Q80 57 77 55', PU, 4) + C(77, 55, 2.6, W);
const chair = R(20, 62, 60, 40, 8, DGR) + L('M18 62 V54 H10 M82 62 V54 H90', DGR, 5);
const wheels = `<g fill="none" stroke="${K}" stroke-width="4"><path d="M4 101 Q4 82 16 80 M96 101 Q96 82 84 80"/></g>` + L('M8 101 Q9 88 16 86 M92 101 Q91 88 84 86', LGR, 2);
export const KIDS = [
  kid({ skin: SKIN.brown, hair: 'curly', hairColor: '#241711', shirt: Y, face: blush(4.4, '#e0564e', 0.35) }),
  kid({ skin: SKIN.light, hair: 'bob', hairColor: '#c4752f', shirt: G, face: glasses, mouth: MOUTH.smile() }),
  kid({ skin: SKIN.tan, hair: 'short', hairColor: '#2b1a12', shirt: RD, back: chair, front: wheels }),
  kid({ skin: SKIN.dark, hair: 'tails', hairColor: '#1c120d', shirt: PK, mouth: MOUTH.open() }),
  kid({ skin: SKIN.light, hair: 'spiky', hairColor: '#e6b84f', shirt: B, face: aid }),
  kid({ skin: SKIN.tan, hair: 'long', hairColor: '#4a2c1c', shirt: O, face: blush(4.4) }),
  kid({ skin: SKIN.brown, hair: 'short', hairColor: '#1c120d', shirt: PU, face: glasses, eyes: EYES.dot() }),
  kid({ skin: SKIN.light, hair: 'bun', hairColor: '#6b3f26', shirt: '#46b6a8', mouth: MOUTH.open(), chest: C(50, 90, 3, GR) }),
];
if (process.argv[1]?.endsWith('robot-chef-kids.mjs')) {
  const file = new URL('../public/games/robot-chef/kids.js', import.meta.url);
  writeFileSync(file, `/* Robot Chef: the customers. Made by scripts/robot-chef-kids.mjs from our own drawing kit; do not edit by hand. */\nwindow.RC_KIDS = ${JSON.stringify(KIDS, null, 1)};\n`);
  console.log(`${KIDS.length} children`);
}

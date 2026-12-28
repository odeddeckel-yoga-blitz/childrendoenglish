#!/usr/bin/env node
// Letter Trail: every letter of public/games/letter-trail/data.js on one picture, for a person to check the school forms:
// the four lines, each stroke with its numbered start dot and its arrowheads, and under the 52 the forms that also count.
//   node scripts/letter-trail-sheet.mjs <out.png>
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import sharp from 'sharp';

const dir = resolve(import.meta.dirname, '../public/games/letter-trail');
const win = {};
for (const f of ['data.js', 'core.js']) new Function('window', readFileSync(`${dir}/${f}`, 'utf8'))(win);
const D = win.CDE_DATA, C = win.CDE_RULES;
const INK = ['#18203a', '#d9701c', '#2a63b5', '#2c8443'];

/** one letter in a cell of 220 x 360; form = { s: [{ p, dot }], box } */
export function cell(form, label) {
  const ox = (220 - (form.box.x1 + form.box.x0)) / 2, oy = 34;
  let out = `<rect width="220" height="360" fill="#fff"/><rect y="${oy}" width="220" height="100" fill="#eaf5ff"/><rect y="${oy + 100}" width="220" height="100" fill="#eef9e6"/><rect y="${oy + 200}" width="220" height="100" fill="#fbf1de"/>`;
  [0, 100, 200, 300].forEach((y, i) => { out += `<line x1="0" x2="220" y1="${oy + y}" y2="${oy + y}" stroke="#18203a" stroke-opacity="${i === 2 ? 0.7 : 0.3}" stroke-width="${i === 2 ? 3 : 2}" ${i === 1 ? 'stroke-dasharray="10 8"' : ''}/>`; });
  form.s.forEach((st, i) => {
    const c = INK[i % INK.length], p = st.p.map(([x, y]) => [x + ox, y + oy]);
    if (st.dot) out += `<circle cx="${p[0][0]}" cy="${p[0][1]}" r="9" fill="${c}"/>`;
    else {
      out += `<polyline points="${p.map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".85"/>`;
      for (let k = 10; k < p.length - 2; k += 14) { const a = Math.atan2(p[k + 1][1] - p[k - 1][1], p[k + 1][0] - p[k - 1][0]) * 180 / Math.PI; out += `<path d="M-6 -6 L5 0 L-6 6" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(${p[k][0].toFixed(1)} ${p[k][1].toFixed(1)}) rotate(${a.toFixed(0)})"/>`; }
    }
    out += `<circle cx="${p[0][0]}" cy="${p[0][1]}" r="11" fill="#fff" stroke="${c}" stroke-width="3"/><text x="${p[0][0]}" y="${p[0][1] + 5}" font-family="Arial" font-weight="700" font-size="14" text-anchor="middle" fill="${c}">${i + 1}</text>`;
  });
  return out + `<text x="8" y="24" font-family="Arial" font-size="20" font-weight="700" fill="#18203a">${label}</text>`;
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const out = process.argv[2];
  if (!out) { console.error('node scripts/letter-trail-sheet.mjs <out.png>'); process.exit(2); }
  const cells = [...Object.keys(D.LETTERS).map((ch) => [C.letter(ch), ch]), ...Object.keys(D.ALSO).flatMap((ch) => C.forms(ch).slice(1).map((f) => [f, `${ch} also`]))];
  const cols = 13, rows = Math.ceil(cells.length / cols);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * 224}" height="${rows * 364}"><rect width="100%" height="100%" fill="#18203a"/>${cells.map(([f, l], i) => `<g transform="translate(${(i % cols) * 224 + 2} ${Math.floor(i / cols) * 364 + 2})">${cell(f, l)}</g>`).join('')}</svg>`;
  await sharp(Buffer.from(svg)).png().toFile(out);
  console.log(`${cells.length} forms → ${out}`);
}

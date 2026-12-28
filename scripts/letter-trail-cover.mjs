#!/usr/bin/env node
// Letter Trail: its picture for the lists and cards (public/games/letter-trail/shot.webp, 960 x 600), drawn from the game's
// own letter data: the writing lines, the letter a as a trail with its start dot and arrows, and the snail.
//   node scripts/letter-trail-cover.mjs
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';

const dir = resolve(import.meta.dirname, '../public/games/letter-trail'), win = {};
for (const f of ['data.js', 'core.js']) new Function('window', readFileSync(`${dir}/${f}`, 'utf8'))(win);
const C = win.CDE_RULES, snail = readFileSync(`${dir}/snail.svg`, 'utf8').replace(/<\/?svg[^>]*>/g, '');
const glyph = (ch, x, y, k, color, upTo = 1) => C.letter(ch).s.map((s) => {
  const p = s.p.slice(0, Math.max(2, Math.round(s.p.length * upTo)));
  return `<path d="M${p.map((q) => `${(x + q[0] * k).toFixed(1)} ${(y + q[1] * k).toFixed(1)}`).join('L')}" fill="none" stroke="${color}" stroke-width="${22 * k}" stroke-linecap="round" stroke-linejoin="round"/>`;
}).join('');
const a = C.letter('a').s[0].p, K = 1.5, X = 400, Y = 60, at = a[Math.round(a.length * 0.62)];
let arrows = '';
for (let k = 8; k < a.length * 0.6; k += 12) { const r = Math.atan2(a[k + 1][1] - a[k - 1][1], a[k + 1][0] - a[k - 1][0]) * 180 / Math.PI; arrows += `<path d="M-7 -8L6 0L-7 8" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" transform="translate(${X + a[k][0] * K} ${Y + a[k][1] * K}) rotate(${r.toFixed(0)})"/>`; }
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600" viewBox="0 0 960 600">
<rect width="960" height="600" fill="#b9ecdf"/>
<rect x="60" y="40" width="840" height="520" rx="44" fill="#fff"/>
<clipPath id="c"><rect x="60" y="40" width="840" height="520" rx="44"/></clipPath>
<g clip-path="url(#c)"><rect x="60" y="${Y}" width="840" height="150" fill="#e6f3ff"/><rect x="60" y="${Y + 150}" width="840" height="150" fill="#e9f8df"/><rect x="60" y="${Y + 300}" width="840" height="150" fill="#fbf0da"/>
<path d="M60 ${Y + 150}H900" stroke="#18203a" stroke-opacity=".4" stroke-width="3" stroke-dasharray="16 12"/><path d="M60 ${Y + 300}H900" stroke="#18203a" stroke-opacity=".75" stroke-width="5"/></g>
${glyph('c', 150, Y, K, '#18203a')}${glyph('a', X, Y, K, '#d9dceb')}${glyph('a', X, Y, K, '#18203a', 0.62)}${arrows}
<circle cx="${X + a[0][0] * K}" cy="${Y + a[0][1] * K}" r="22" fill="#17693A" stroke="#fff" stroke-width="5"/>
<g transform="translate(${X + at[0] * K - 52} ${Y + at[1] * K + 42}) scale(2.7)">${snail}</g>
${glyph('d', 660, Y, K, '#d9dceb')}
</svg>`;
await sharp(Buffer.from(svg)).webp({ quality: 86 }).toFile(`${dir}/shot.webp`);
console.log('shot.webp written');

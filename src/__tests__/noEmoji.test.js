// No emoji and no emoji picture in the games (owner 12-25). Fails on a character that a phone draws as an emoji in any file of
// public/games, on a word picture from an emoji set that a game may show, and on a picture of Opposites, Simon Says or Feelings that
// is not the drawing in scripts/art. Also: two answers of one round must look different at 90 px.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { Buffer } from 'node:buffer';
import sharp from 'sharp';
import { GAME_ART, cover, svg } from '../../scripts/draw-game-art.mjs';

const G = 'public/games';
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const SRC = JSON.parse(readFileSync('scripts/IMAGE_SOURCES.json', 'utf8'));
const pixels = (input, px) => sharp(input).resize(px, px).removeAlpha().raw().toBuffer();
const apart = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - b[i]); return d / a.length; };   // 0..255

describe('no emoji in the games', () => {
  it('no emoji character in any page, script or style', () => {
    const bad = [];
    for (const f of walk(G).filter((x) => /\.(js|html|css)$/.test(x))) for (const m of readFileSync(f, 'utf8').matchAll(/(?![©®™])[\p{Extended_Pictographic}\u{FE0F}\u{1F1E6}-\u{1F1FF}]/gu)) bad.push(`${f}: ${m[0]} U+${m[0].codePointAt(0).toString(16)}`);
    expect(bad).toEqual([]);
  });
  it('no word picture from an emoji set', () => {
    const emoji = new Set(Object.entries(SRC).filter(([, v]) => /emoji/.test(v?.source)).map(([k]) => k)), used = new Set();
    for (const m of readFileSync(`${G}/word-bank.js`, 'utf8').matchAll(/^\["([^"]+)",.*,(\d+)\],?$/gm)) if (!(Number(m[2]) & 2)) used.add(m[1]);
    for (const f of walk(G).filter((x) => /\.(js|html)$/.test(x))) for (const m of readFileSync(f, 'utf8').matchAll(/\/images\/([a-z0-9_-]+)\.webp/g)) used.add(m[1]);
    for (const f of ['letter-drop/words.js', 'beginning-sounds/words.js', 'shopping-list/words.js', 'true-or-false/words.js']) for (const m of readFileSync(`${G}/${f}`, 'utf8').matchAll(/'([a-z][a-z-]{2,})'/g)) if (SRC[m[1]]) used.add(m[1]);
    expect(used.size).toBeGreaterThan(400);
    expect([...used].filter((w) => emoji.has(w))).toEqual([]);
  });
  it.each(Object.keys(GAME_ART))('%s: every picture is our drawing, written by scripts/draw-game-art.mjs', async (g) => {
    expect(readdirSync(`${G}/${g}/img`).sort()).toEqual(Object.keys(GAME_ART[g]).map((n) => `${n}.webp`).sort());
    for (const [n, body] of Object.entries(GAME_ART[g])) expect(apart(await pixels(`${G}/${g}/img/${n}.webp`, 80), await pixels(Buffer.from(svg(body)), 80)), `${g}/${n}`).toBeLessThan(6);
  });
  it('the small list pictures of these games are made of the same drawings', async () => {
    for (const g of Object.keys(GAME_ART)) expect(apart(await pixels(`${G}/${g}/shot.webp`, 80), await pixels(Buffer.from(cover(g)), 80)), g).toBeLessThan(6);
  });
  it('two pictures of one game never look the same at 90 px; the pictures of a pair differ clearly', async () => {
    for (const [g, set] of Object.entries(GAME_ART)) {
      const px = await Promise.all(Object.entries(set).map(async ([n, b]) => [n, await pixels(Buffer.from(svg(b)), 90)]));
      for (let i = 0; i < px.length; i++) for (let j = i + 1; j < px.length; j++) expect(apart(px[i][1], px[j][1]), `${g}: ${px[i][0]} / ${px[j][0]}`).toBeGreaterThan(5);
    }
  });
});

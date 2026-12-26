// One look for all games (owner 12-24, for everyone since 12-25): cream start screens, one page colour per game, navy ink, white
// answer cards, Fredoka and Rubik. Proves that no page can fall back to the old dark look, that each game has its colour and its
// three real pictures, that ink is readable on every ground, and that nothing of the half-and-half test is left.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { gameIds, read } from './helpers/gamePage.js';

const css = read('sticker.css'), PAGES = gameIds.filter((g) => /<html[^>]* data-page=/.test(read(`${g}/index.html`)));
const inline = (g) => [...read(`${g}/index.html`).matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('');

describe('the look of the games', () => {
  it('every game page has the look, its colour, its name in normal letters and three pictures', () => {
    expect(PAGES.length).toBeGreaterThanOrEqual(19);
    const colours = ['yellow', ...[...css.matchAll(/\[data-page="(\w+)"\]\{--page/g)].map((m) => m[1])];
    for (const g of PAGES) {
      const h = read(`${g}/index.html`), head = h.slice(0, h.indexOf('<body')), doc = new DOMParser().parseFromString(h, 'text/html'), root = doc.documentElement;
      expect(colours, g).toContain(root.dataset.page); expect(root.dataset.game).toBe(g);
      expect(head, g).toContain('<link rel="stylesheet" href="../sticker.css">');
      expect(doc.querySelector('#menu h1').textContent, g).not.toMatch(/[A-Z]{2}/);
      const pics = [...doc.querySelectorAll('#menu > .stk img')].map((i) => i.getAttribute('src'));
      expect(pics, g).toHaveLength(3); for (const p of pics) expect(existsSync(`public${p}`), p).toBe(true);
    }
  });
  it('the old look and the half-and-half test are gone', () => {
    expect(existsSync('public/games/look.js')).toBe(false);
    for (const g of PAGES) {
      expect(read(`${g}/index.html`) + read(`${g}/game.js`), g).not.toMatch(/data-look|look\.js|arm-bit|cdeLookStep|kitArm/);
      expect(inline(g), `${g}: a colour of the old look`).not.toMatch(/gradient|backdrop-filter|text-shadow|#0b1230|#1e1b4b|#6366f1|#4f46e5|#fbbf24|rgba\((129|165|11|30),/i);
    }
    expect(readFileSync('api/land.js', 'utf8')).not.toMatch(/'lk'/);
  });
  it('ink and the soft ink are readable on every ground (7:1 and 4.5:1)', () => {
    const L = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    const ratio = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    const grounds = [...css.matchAll(/--(?:page|menu):(#[0-9A-Fa-f]{6})/g)].map((m) => m[1]);
    expect(new Set(grounds).size).toBe(6);
    for (const g of grounds) { expect(ratio('#18203a', g), g).toBeGreaterThanOrEqual(7); expect(ratio('#2f3b58', g), g).toBeGreaterThanOrEqual(4.5); }
    for (const [a, b] of [['#4a5270', '#fff8e8'], ['#17693A', '#DDF5E3'], ['#A33A12', '#FFE9DC'], ['#18203a', '#ffd23f']]) expect(ratio(a, b), `${a} on ${b}`).toBeGreaterThanOrEqual(4.5);
  });
  it('two fonts, on our own server, with their licences', () => {
    expect(readdirSync('public/fonts').sort()).toEqual(['OFL-fredoka.txt', 'OFL-rubik.txt', 'fredoka-hebrew.woff2', 'fredoka-latin.woff2', 'rubik-hebrew.woff2', 'rubik-latin.woff2']);
    for (const f of ['OFL-fredoka.txt', 'OFL-rubik.txt']) expect(readFileSync(`public/fonts/${f}`, 'utf8')).toMatch(/SIL OPEN FONT LICENSE/i);
    for (const m of css.matchAll(/url\((\/fonts\/[^)]+)\)/g)) expect(existsSync(`public${m[1]}`), m[1]).toBe(true);
    for (const g of PAGES) expect(inline(g) + read(`${g}/game.js`), g).not.toMatch(/Trebuchet MS','Segoe|system-ui,sans-serif'|Comic Sans/);
  });
  it('the tap targets of every game are at least 44 px: home, pause, topics, offers, mute', () => {
    for (const s of ['#homePill\\{[^}]*?min-height:4[4-9]px', '#cdePause\\{[^}]*?height:4[4-9]px', '\\.cde-topics button\\{[^}]*?min-height:4[4-9]px', '\\.cde-btn\\{[^}]*?min-height:4[4-9]px', '#cdeChip\\{[^}]*?min-height:4[4-9]px', '\\.cde-gc\\{[^}]*?min-height:4[4-9]px', ':is\\(#mutePill,#mute\\)\\{[^}]*?min-height:4[4-9]px']) expect(css, s).toMatch(new RegExp(s));
  });
});

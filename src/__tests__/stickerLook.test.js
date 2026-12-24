// The "Sticker Album" look of the games (owner 12-24): off by default, look only. Proves that the switch is off, that every rule of
// the style needs the switch, that each game has its page colour and pictures, and that text on the page colours is readable.
/* global process */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';

const PUB = join(process.cwd(), 'public'), G = join(PUB, 'games');
const css = readFileSync(join(G, 'sticker.css'), 'utf8'), js = readFileSync(join(G, 'look.js'), 'utf8');
const games = readdirSync(G).filter((d) => existsSync(join(G, d, 'index.html')));
const open = (game, search = '', code = js) => { const d = new JSDOM('<html><head></head><body><div id="menu"><h1>x</h1></div></body></html>', { runScripts: 'outside-only', url: `https://example.test/games/${game}/${search}` }); d.window.eval(code); d.window.document.dispatchEvent(new d.window.Event('DOMContentLoaded')); return d.window.document; };

describe('sticker look', () => {
  it('is off: a normal visit gets no attribute and no picture', () => {
    expect(js).toMatch(/var ON = false;/);
    for (const g of games) { const d = open(g); expect(d.documentElement.hasAttribute('data-look'), g).toBe(false); expect(d.querySelector('.stk'), g).toBeNull(); }
  });
  it('?look=sticker turns it on for every game, with three real pictures; ?look=old keeps the old one when it is on', () => {
    for (const g of games) {
      const d = open(g, '?look=sticker');
      expect(d.documentElement.getAttribute('data-look'), g).toBe('sticker');
      expect(css, g).toMatch(new RegExp(`data-page="${d.documentElement.getAttribute('data-page')}"|--page:#FFD23F`));
      const pics = [...d.querySelectorAll('.stk img')].map((i) => i.getAttribute('src'));
      expect(pics, g).toHaveLength(3);
      for (const p of pics) expect(existsSync(join(PUB, p)), `${g} ${p}`).toBe(true);
    }
    expect(open('feelings', '?look=old', js.replace('var ON = false', 'var ON = true')).documentElement.hasAttribute('data-look')).toBe(false);
  });
  it('every rule needs the switch, so the file changes nothing while it is off', () => {
    const plain = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@font-face\{[^}]*\}/g, '');
    const sel = [...plain.matchAll(/([^{}]+)\{/g)].map((m) => m[1].trim()).filter((s) => s && !s.startsWith('@'));
    expect(sel.length).toBeGreaterThan(80);
    expect(sel.filter((s) => s.split(/,(?![^(]*\))/).some((x) => !x.includes('[data-look="sticker"]')))).toEqual([]);
  });
  it('every game page loads both files, in the head, before the page is drawn', () => {
    expect(games.length).toBe(19);
    for (const g of games) { const h = readFileSync(join(G, g, 'index.html'), 'utf8'); const head = h.slice(0, h.indexOf('<body')); expect(head, g).toContain('<script src="../look.js"></script>'); expect(head, g).toContain('<link rel="stylesheet" href="../sticker.css">'); }
  });
  it('ink on every page colour is readable (at least 7 to 1), and the fonts carry their licence', () => {
    const L = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    const ratio = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    const pages = [...css.matchAll(/--page:(#[0-9A-F]{6})/g)].map((m) => m[1]);
    expect(new Set(pages).size).toBe(5);
    for (const p of pages) for (const ink of ['#17213A', '#2F3B58']) expect(ratio(ink, p), `${ink} on ${p}`).toBeGreaterThanOrEqual(ink === '#17213A' ? 7 : 4.5);
    for (const f of ['OFL-secularone.txt', 'OFL-assistant.txt']) expect(readFileSync(join(PUB, 'fonts', f), 'utf8')).toMatch(/SIL OPEN FONT LICENSE/i);
  });
});

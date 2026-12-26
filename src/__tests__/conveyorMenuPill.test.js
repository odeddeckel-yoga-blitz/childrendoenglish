// 12-13 catalogue check (A1422): after the Word Zapper fix, Category Conveyor was the only other game with a vertically centred
// overlay under a home pill at top:10px. On a short phone the centred column overflows at both ends, so its title sat on the pill.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const html = readFileSync(join(process.cwd(), 'public', 'games', 'category-conveyor', 'index.html'), 'utf8');
const css = readFileSync(join(process.cwd(), 'public', 'games', 'sticker.css'), 'utf8');
const pill = css.match(/#homePill\{top:(\d+)px;min-height:(\d+)px;z-index:(\d+)/).slice(1).map(Number);   // the look places the pill since 12-25

describe('Category Conveyor overlays clear the home pill', () => {
  it('the last .overlay padding-top is below the pill, and the pill stays on top of the overlay', () => {
    const [top, height, z] = pill;
    const all = [...html.matchAll(/\.overlay\{[^}]*?padding-top:(\d+)px/g)];
    const pad = all.length ? Number(all[all.length - 1][1]) : 0;
    expect(top).toBeGreaterThan(0);
    expect(pad).toBeGreaterThanOrEqual(top + height);
    expect(z).toBeGreaterThan(Number(html.match(/\.overlay\{[^}]*z-index:(\d+)/)[1]));
  });
  it('overlays start at the top and scroll, so padding-top is honoured when the content is taller than the screen', () => {
    expect(html).toMatch(/\.overlay\{[^}]*justify-content:flex-start/);
    expect(html).toMatch(/\.overlay\{[^}]*overflow:auto/);
  });
});

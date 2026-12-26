// 12-12 wide phone sweep: on /games/word-zapper/ the fixed #homePill (top 12px, 44px tall) covered the left half of the "WORD ZAPPER" title at 390x664.
// The menu overlay is a vertically centred column, so on a short phone its first child sits at the very top: it needs padding-top below the pill.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const html = readFileSync(join(process.cwd(), 'public', 'games', 'word-zapper', 'index.html'), 'utf8');
const css = readFileSync(join(process.cwd(), 'public', 'games', 'sticker.css'), 'utf8');   // the look, after the page's own style
const px = (re, src = html) => { const m = src.match(re); return m ? Number(m[1]) : 0; };

describe('Word Zapper menu clears the home pill', () => {
  it('#menu padding-top is at least pill top + pill height', () => {
    const top = px(/#homePill\{[^}]*?top:(\d+)px/, css);
    const h = px(/#homePill\{top[^}]*?min-height:\s*(\d+)px/, css);
    const pad = px(/#menu\{[^}]*?padding-top:(\d+)px/);
    expect(top).toBeGreaterThan(0);
    expect(h).toBeGreaterThanOrEqual(44);
    expect(pad).toBeGreaterThanOrEqual(top + h);
  });
  it('#menu starts at the top (not centred) so padding-top is honoured when the content is taller than the screen', () => {
    expect(html).toMatch(/#menu\{[^}]*justify-content:flex-start/);
    expect(html).toMatch(/#menu\{[^}]*overflow-y:auto/);
  });
});

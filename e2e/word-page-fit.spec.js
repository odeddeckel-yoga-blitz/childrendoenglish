// EVERY word page at four widths (320, 360, 390, 1366), from dist/ (run `npm run build` first): no text cut, broken inside a
// word or outside its card, no sideways scroll, every link and button big enough for a finger, "Hear" whole in the first view; on a
// laptop the quick check, the example and the big link too. All word pages carry the same styles, so one
// page is opened and the content of each page is put into it: 563 pages take seconds, not minutes, and nothing is a sample.
import { test, expect } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { WORDS } from '../src/data/words.js';
import { PAGES_HOLD } from '../src/data/pagesHold.js';

const DIST = join(process.cwd(), 'dist');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const LIVE = WORDS.filter((w) => !PAGES_HOLD.has(w.id));
const built = (w) => readFileSync(join(DIST, 'vocabulary', w.category, w.id, 'index.html'), 'utf8');
const styleOf = (html) => html.slice(0, html.indexOf('</head>')).match(/<style>[\s\S]*<\/style>/)[0];
const bodyOf = (html) => html.slice(html.indexOf('<body'), html.indexOf('</body>')).replace(/^<body[^>]*>/, '').replace(/<script[\s\S]*?<\/script>/g, '')
  .replace(/ srcset="[^"]*"/g, '').replace(/ src="[^"]*"/g, ' src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="');

test.skip(({ browserName, isMobile }) => browserName !== 'chromium' || isMobile, 'sizes are set per test');

for (const [w, h] of [[320, 640], [360, 740], [390, 844], [1366, 768]]) {
  test(`all word pages at ${w}x${h}: every text whole and inside its card, Hear in the first view`, async ({ page }) => {
    test.setTimeout(90000);
    test.skip(!existsSync(join(DIST, 'vocabulary/animals/cat/index.html')), 'run npm run build first');
    await page.route('**/*', (route) => {
      const p = new URL(route.request().url()).pathname, file = join(DIST, p.endsWith('/') ? `${p}index.html` : p);
      if (!TYPES[extname(file)] || !existsSync(file)) return route.fulfill({ status: 204, body: '' });
      return route.fulfill({ status: 200, contentType: TYPES[extname(file)], body: readFileSync(file) });
    });
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/vocabulary/animals/cat/');
    await page.evaluate(() => Promise.all([...document.fonts].map((f) => f.load().catch(() => null))));
    const style = styleOf(built(LIVE.find((x) => x.id === 'cat')));
    const faults = [];
    for (let i = 0; i < LIVE.length; i += 40) {
      const batch = LIVE.slice(i, i + 40).map((x) => { const html = built(x); expect(styleOf(html), x.id).toBe(style); return [x.id, bodyOf(html)]; });
      faults.push(...await page.evaluate(([pages, vh]) => {
        const BOX = '.btn,.share,.chip,.wa-gl,.wa-ex,.w,.t,.mini-quiz,.day,.wl-card,.enrich-section,.about-word,.fun-fact,.logo,.lng,.site-head a';
        const out = [];
        for (const [id, html] of pages) {
          document.body.innerHTML = html;
          const say = (what, el) => out.push(`${id}: ${what} "${(el?.textContent || '').trim().slice(0, 40)}"`);
          const vw = document.documentElement.clientWidth;
          if (document.documentElement.scrollWidth > vw) say('sideways scroll');
          const hear = document.querySelector('.wa-hear').getBoundingClientRect();
          if (hear.height < 56) say('Hear is small', document.querySelector('.wa-hear'));
          const fold = vw > 1000 ? ['.mini-quiz', '.wa-ex', '.wa-cta .btn'] : ['.wa-hear'];
          for (const s of fold) { const at = Math.round(document.querySelector(s).getBoundingClientRect().bottom); if (at > vh) say(`${s} ends at ${at}, below the first view`); }
          for (const e of document.querySelectorAll('main a, main button, header a, .wl-foot a')) {
            const r = e.getBoundingClientRect();
            if (!e.closest('p, figcaption') && r.width > 0 && r.height < 43.5) say(`only ${Math.round(r.height)} px high`, e);
          }
          const walk = document.createTreeWalker(document.querySelector('.wrap'), NodeFilter.SHOW_TEXT);
          for (let n = walk.nextNode(); n; n = walk.nextNode()) {
            const el = n.parentElement;
            if (!n.data.trim() || el.closest('.skip,[hidden],style')) continue;
            const box = el.closest(BOX)?.getBoundingClientRect() || { left: 0, right: vw, top: -1e6, bottom: 1e6 };
            for (const m of n.data.matchAll(/[^\s-]+/g)) {
              const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
              const rects = [...r.getClientRects()].filter((q) => q.width > 0);
              if (rects.some((q) => q.left < box.left - 1 || q.right > box.right + 1 || q.right > vw + 1 || q.left < -1)) say(`outside its card (${el.className || el.tagName})`, el);
              else if (!el.closest('figcaption') && new Set(rects.map((q) => Math.round(q.top))).size > 1) say(`broken inside the word ${m[0]} (${el.parentElement.className || el.tagName})`, el);
            }
          }
        }
        return out;
      }, [batch, h]));
    }
    expect([...new Set(faults)].slice(0, 150), `${new Set(faults.map((f) => f.split(':')[0])).size} pages with a fault`).toEqual([]);
  });
}

// Hebrew "בוחן קצר" short-check sheet (public/unit-sheets.js), on the textbook unit pages since 12-22 (owner).
/* global process */
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { JSDOM } from 'jsdom';
import { UNITS } from '../data/units';
import { testReady } from '../../scripts/build-unit-pages.mjs';

const SRC = readFileSync(join(process.cwd(), 'public/unit-sheets.js'), 'utf8');
const ON = SRC;
const OFF = SRC.replace('var CHECK_SHEET_ON = true;', 'var CHECK_SHEET_ON = false;');
const WORDS = ['cat', 'dog', 'bird', 'fish', 'horse', 'sheep', 'tiger', 'zebra', 'lion', 'monkey', 'rabbit', 'mouse', 'duck', 'frog']
  .map((en, i) => ({ en, he: 'עב' + 'אבגדהוזחטיכלמנ'[i] + i }));

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function page(code, { lang = 'he', seed = 1, button = true } = {}) {
  const dom = new JSDOM(`<body><section class="sheets"><p class="sheet-row"><button data-sheet="bingo"></button></p>
    <p class="sheet-row"><button data-sheet="cross"></button></p><p class="sheet-hint"></p></section>
    ${button ? '<section><button data-sheet="check"></button></section>' : ''}
    <div id="sheets-out" data-name="Unit 2" data-lang="${lang}"></div>
    <script type="application/json" id="unit-data">${JSON.stringify(WORDS)}</script></body>`, { runScripts: 'outside-only', url: 'https://example.test/units/x/' });
  const w = dom.window;
  w.Math.random = seeded(seed);
  w.__prints = 0; w.print = () => { w.__prints++; };
  w.__beacons = [];
  Object.defineProperty(w.navigator, 'sendBeacon', { value: (u, d) => { w.__beacons.push([u, d]); return true; } });
  w.__storage = [];
  const proto = Object.getPrototypeOf(w.localStorage);
  for (const m of ['setItem', 'removeItem']) { const o = proto[m]; proto[m] = function (...a) { w.__storage.push(a); return o.apply(this, a); }; }
  w.eval(code);
  return w;
}
const btn = (w) => w.document.querySelector('[data-sheet="check"]');
async function printCheck(w) {
  btn(w).click();
  await new Promise((r) => setTimeout(r, 0));
  return w.document.getElementById('sheets-out');
}

describe('short check sheet', () => {
  it('the switch turns the whole sheet off: the button then does nothing', async () => {
    expect(OFF).not.toBe(SRC);
    const w = page(OFF);
    await printCheck(w);
    expect(w.__prints).toBe(0);
    expect(w.document.querySelectorAll('style').length).toBe(0);
  });

  it('works only where the page has its button, never on an English page, and adds no button itself', async () => {
    const bare = page(ON, { button: false });
    expect([btn(bare), bare.document.querySelectorAll('style').length]).toEqual([null, 0]);
    const en = page(ON, { lang: 'en' });
    await printCheck(en);
    expect(en.__prints).toBe(0);
  });

  it('every textbook unit page has one section, button and FAQ entry, and says it is not the school\'s test', () => {
    const books = 'dist/units';
    if (!existsSync(books)) return;
    const pages = UNITS.filter((u) => !u.test).map((u) => `${books}/${u.book}/unit-${u.unit}/index.html`);
    expect(pages.length).toBeGreaterThan(10);
    for (const p of pages) {
      const h = readFileSync(p, 'utf8');
      expect(h.split('data-sheet="check"').length - 1, p).toBe(1);
      expect(h, p).toContain('זה תרגול שלנו, לא המבחן של בית הספר או של הספר.');
      expect(h.split('איך מתכוננים למבחן באנגלית על').length - 1, p).toBeGreaterThan(0);
    }
  });

  it('a unit with too few usable words gets no section', () => {
    expect(testReady(WORDS)).toBe(true);
    expect(testReady(WORDS.slice(0, 13))).toBe(false);
    expect(testReady(WORDS.map((w) => ({ ...w, en: w.en + ' x' })))).toBe(false); // phrases don't fit the lines
  });

  it('gives 10 numbered items: 4 write, 3 circle (3 options each), 3 dictated blanks', async () => {
    const w = page(ON);
    const out = await printCheck(w);
    const q = out.querySelector('.chk-page');
    expect(q.querySelectorAll('.chk-row').length).toBe(10);
    expect(q.querySelectorAll('.chk-line').length).toBe(4);
    const circles = [...q.querySelectorAll('.chk-opts')];
    expect(circles.length).toBe(3);
    circles.forEach((c) => expect(c.children.length).toBe(3));
    expect(q.querySelectorAll('.chk-blanks').length).toBe(3);
    expect(w.__prints).toBe(1);
  });

  it('uses 10 different words, and each circle row offers its own answer', async () => {
    const w = page(ON);
    const out = await printCheck(w);
    const key = [...out.querySelectorAll('.chk-key .chk-en')].map((n) => n.textContent);
    expect(key.length).toBe(10);
    expect(new Set(key).size).toBe(10);
    const circleRows = [...out.querySelectorAll('.chk-page .chk-row')].slice(4, 7);
    circleRows.forEach((row, i) => {
      const opts = [...row.querySelectorAll('.chk-opt')].map((n) => n.textContent);
      expect(opts).toContain(key[4 + i]);
    });
  });

  it('a different set on each print (seeded RNG across calls)', async () => {
    const w = page(ON, { seed: 7 });
    const sets = [];
    for (let i = 0; i < 4; i++) {
      const out = await printCheck(w);
      sets.push([...out.querySelectorAll('.chk-key .chk-en')].map((n) => n.textContent).join(','));
      w.dispatchEvent(new w.Event('afterprint'));
    }
    expect(new Set(sets).size).toBeGreaterThan(1);
  });

  it('the answer key is its own page and never on the question page', async () => {
    const out = await printCheck(page(ON));
    const pages = out.querySelectorAll('.sheet-page');
    expect(pages.length).toBe(2);
    const [q, k] = pages;
    expect(q.querySelector('.chk-en')).toBeNull();
    expect(k.querySelectorAll('.chk-en').length).toBe(10);
    const keyWords = [...k.querySelectorAll('.chk-en')].map((n) => n.textContent);
    // the 4 write items and 3 dictated items must not be spelled out on the question page
    [...keyWords.slice(0, 4), ...keyWords.slice(7)].forEach((d) => expect(q.textContent).not.toContain(d));
  });

  it('stores nothing and adds no beacon word: one existing sheet beacon, i = check, no cookie', async () => {
    const w = page(ON);
    await printCheck(w);
    expect(w.__storage.length).toBe(0);
    expect(w.document.cookie).toBe('');
    const b = w.__beacons.map(([, d]) => JSON.parse(d).batch[0]);
    expect(b).toEqual([{ e: 'sheet', i: 'check' }]);
    expect(SRC).not.toMatch(/sessionStorage|document\.cookie|setItem/);
    expect([...SRC.matchAll(/e: '([a-z_]+)'/g)].map((m) => m[1])).toEqual(['sheet']);
  });

  it('adds at most 8 new Hebrew strings and no Spanish', () => {
    const m = SRC.match(/var CHECK = \{[^}]*\};/)[0];
    const he = m.match(/'[^']*[֐-׿][^']*'/g) || [];
    expect(he.length).toBeGreaterThan(0);
    expect(he.length).toBeLessThanOrEqual(8);
    expect(/[ñ¿¡]/.test(m)).toBe(false);
  });
});

describe('the ready 10-minute lesson on unit pages (12-22)', () => {
  it.runIf(existsSync('dist/units'))('three steps, and every link in it works', () => {
    for (const u of UNITS.filter((x) => !x.test)) {
      const d = new JSDOM(readFileSync(`dist/units/${u.book}/unit-${u.unit}/index.html`, 'utf8')).window.document;
      const box = d.getElementById('lesson-h').closest('section');
      expect(box.querySelectorAll('li')).toHaveLength(3);
      for (const a of box.querySelectorAll('a')) {
        const h = a.getAttribute('href');
        if (h.startsWith('#')) expect(d.querySelector(h), h).not.toBeNull();
        else expect(h).toMatch(new RegExp(`^/(battle|projector)/\\?unit=u-${u.book}-${u.unit}(&lang=he)?$`));
      }
    }
  }, 30000); // 11 pages parsed: over 5 s on a busy machine
});

describe('unit titles say the grade and the test (12-22)', () => {
  const page = (u) => new JSDOM(readFileSync(`dist/units/${u.book}/unit-${u.unit}/index.html`, 'utf8')).window.document;
  it.runIf(existsSync('dist/units'))('only where the practice test is on the page; the H1 is unchanged; never sounds official', () => {
    const seen = new Set();
    for (const u of UNITS.filter((x) => !x.test)) {
      const d = page(u), title = d.title, desc = d.querySelector('meta[name="description"]').content, has = !!d.getElementById('test-h');
      expect(title.includes('למבחן'), title).toBe(has);
      if (has) { expect(title).toContain(`כיתה ${u.grade}`); expect(desc).toContain(`לכיתה ${u.grade}`); }
      expect(title + desc).not.toMatch(/רשמי|המבחן של|מבחן מחצית/);
      expect(d.querySelector('h1').textContent).toContain('מילים באנגלית עם הגייה, תרגום ומשחקים');
      expect(seen.has(title)).toBe(false); seen.add(title);
    }
  }, 30000);
  it.runIf(existsSync('dist/he/index.html'))('/he/ links all six grades first in the part for adults', () => {
    const h = readFileSync('dist/he/index.html', 'utf8'), row = h.indexOf('aria-label="לפי כיתה"');
    expect(row).toBeGreaterThan(0); expect(row).toBeLessThan(h.indexOf('id="teachers"'));
    for (let n = 1; n <= 6; n++) expect(h.slice(row, row + 600)).toContain(`href="/he/grade-${n}/"`);
  });
});

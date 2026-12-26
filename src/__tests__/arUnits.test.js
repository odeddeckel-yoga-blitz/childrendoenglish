import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { UNITS } from '../data/units';
import { collides, WORDS } from '../data/words';
import { UNIT_GLOSSES_AR } from '../data/unit-glosses-ar';
import { AR, AR_UNITS, arOptions, arUnitPath } from '../../scripts/build-ar-units.mjs';

// Arabic trial pages (owner 12-22). Nobody here reads Arabic, so what can be checked by rule is.
const byId = new Map(WORDS.map((w) => [w.id, w]));
const asWord = (w) => byId.get(w.wordId) || { id: 'u-' + w.en, word: w.en, hebrewTranslation: w.he };
const wordsOf = ([b, n]) => UNITS.find((u) => u.book === b && u.unit === n).words.map((w) => ({ ...w, ar: UNIT_GLOSSES_AR[w.en] }));
const senses = (s) => s.replace(/\(.*?\)/g, '').split('،').map((x) => x.trim()).filter(Boolean);

describe('Arabic unit pages', () => {
  it('every word has an Arabic meaning written only in Arabic, and no meaning is left over', () => {
    const used = new Set();
    for (const u of AR_UNITS) for (const w of wordsOf(u)) { used.add(w.en); expect(w.ar, w.en).toMatch(/^[\u0600-\u06FF\s()]+$/); }
    expect(Object.keys(UNIT_GLOSSES_AR).filter((k) => !used.has(k))).toEqual([]);
    for (const [k, v] of Object.entries(AR)) { expect(v, k).toMatch(/[\u0600-\u06FF]/); expect(v, k).not.toMatch(/[\u0590-\u05FF]/); }
  });

  it('a question never offers two right meanings: three wrong ones, none sharing a sense with the right one', () => {
    for (const u of AR_UNITS) {
      const words = wordsOf(u);
      arOptions(words, collides, asWord).forEach((o, i) => {
        expect(o, words[i].en).toHaveLength(3);
        expect(new Set([words[i].ar, ...o]).size).toBe(4);
        for (const x of o) expect(senses(x).filter((s) => senses(words[i].ar).includes(s)), words[i].en).toEqual([]);
      });
    }
  });

  it('title and description name the grade and practice for the exam, never the exam itself; the heading stays as it was', () => {
    for (const k of ['title', 'description']) {
      expect(AR[k], k).toContain('{unit}'); expect(AR[k], k).toContain('{grade}');
      expect(AR[k], k).toContain('تدريب لامتحان');                                                     // practice for an exam
      for (const m of AR[k].matchAll(/(\S+ )?\S*امتحان/g)) expect(m[0], k).toMatch(/^(و?تدريب لامتحان|ليس امتحان)$/);   // "practice for" or "not"
      expect(AR[k], k).not.toMatch(/رسمي|وزارة/);                                                        // official, ministry
    }
    expect(AR.description).toContain('ليس امتحان المدرسة');
    expect(AR.heading).toBe('{unit} – كلمات بالإنجليزية مع اللفظ والمعنى بالعربية');
    expect(readFileSync('scripts/build-ar-units.mjs', 'utf8')).toContain("<h1>${H('heading')}</h1>");
  });

  const file = (u) => `dist${arUnitPath(...u)}index.html`;
  describe.runIf(existsSync(file(AR_UNITS[0])))('the built pages', () => {
    it('are Arabic and right to left, say the meanings are machine-translated, and are in the sitemap and the units index', () => {
      const map = readFileSync('dist/sitemap.xml', 'utf8'), hub = readFileSync('dist/units/index.html', 'utf8');
      for (const u of AR_UNITS) {
        const h = readFileSync(file(u), 'utf8');
        expect(h).toContain('<html lang="ar" dir="rtl">');
        expect(h).toContain('تُرجمت آليًا');
        // no unfilled placeholder on the page ({a} and {b} in the data block are filled by the script; CSS has spaces)
        expect(h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '')).not.toMatch(/\{\w+\}/);
        expect(new JSDOM(h).window.document.body.textContent).not.toMatch(/&\w+;|quot/); // no code shown as text
        expect(map).toContain(arUnitPath(...u));
        expect(hub).toContain(`href="${arUnitPath(...u)}"`);
      }
    });

    it('practice and the printed check work, store nothing, and keep the answers off the question page', () => {
      const html = readFileSync(file(AR_UNITS[1]), 'utf8').replace(/<script[^>]*src=[^>]*><\/script>/g, '');
      const w = new JSDOM(html, { runScripts: 'outside-only', url: 'https://example.test/ar/' }).window, d = w.document, sent = [];
      let prints = 0;
      w.print = () => { prints++; };
      w.Audio = function () { this.play = () => Promise.resolve(); this.pause = () => {}; };
      Object.defineProperty(w.navigator, 'sendBeacon', { value: (_u, b) => { const j = JSON.parse(b); sent.push([j.l, j.batch[0].e]); return true; } });
      w.eval(readFileSync('public/ar-unit.js', 'utf8'));
      const box = d.getElementById('ar-practice');
      box.querySelector('button').click();
      for (let q = 0; q < 10; q++) {
        expect(box.querySelectorAll('.opt')).toHaveLength(4);
        box.querySelector('.opt').click();
        expect(box.querySelectorAll('.opt.ok')).toHaveLength(1);
        box.querySelector('.next').click();
      }
      expect(box.textContent).toMatch(/10$|10 */);
      expect(sent.every(([l]) => l === 'ar')).toBe(true);
      expect([sent[0][1], sent.at(-1)[1]]).toEqual(['quiz_start', 'quiz_done']);
      d.getElementById('ar-print').click();
      expect(prints).toBe(1);
      const [q, k] = d.querySelectorAll('.ars-page');
      const answers = [...k.querySelectorAll('.ars-en')].map((e) => e.textContent);
      expect(answers).toHaveLength(10);
      expect(new Set(answers).size).toBe(10);
      for (const a of answers.slice(0, 5)) expect(q.textContent.split(/[^A-Za-z]+/)).not.toContain(a);
      expect(w.localStorage.length + w.sessionStorage.length).toBe(0);
    });
  });
});

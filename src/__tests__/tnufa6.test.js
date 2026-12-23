import { readFileSync } from 'node:fs';
// I482: the Tnufa grade 6 practice data (src/data/tnufa6.js, scripts/build-tnufa6-pages.mjs).
import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { TNUFA6_HOLD, TNUFA_WORD_CHECKS, TNUFA_READINGS, TNUFA_PHRASE_SETS, TNUFA_UI, TNUFA_SPEC_URL } from '../data/tnufa6';
import { WORDS } from '../data/words';
import { BAND1_BY_ID } from '../data/band1';
import { t6Validate, t6WordCount, t6Order, t6Practices } from '../../scripts/build-tnufa6-pages.mjs';

const PUBLIC = resolve(import.meta.dirname, '../../public');

const norm = (s) => ` ${s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim()} `;
const HEB = /[֐-׿]/;

describe('Tnufa grade 6 practice data', () => {
  it('passes the build-time validation (Band I words with pictures, lengths, option counts)', () => {
    expect(() => t6Validate({ WORDS, BAND1_BY_ID, publicDir: PUBLIC })).not.toThrow();
  });

  it('has the scoped 1 + 8 + 8 + 3 pages', () => {
    expect(TNUFA_WORD_CHECKS).toHaveLength(8);
    expect(TNUFA_READINGS).toHaveLength(8);
    expect(TNUFA_PHRASE_SETS).toHaveLength(3);
    expect(new Set(t6Practices().map((p) => p.slug)).size).toBe(19);
  });

  it('readings use both spec lengths: 150-180 and 200-230 words', () => {
    const n = TNUFA_READINGS.map(t6WordCount);
    expect(n.filter((x) => x >= 150 && x <= 180).length).toBeGreaterThanOrEqual(3);
    expect(n.filter((x) => x >= 200 && x <= 230).length).toBeGreaterThanOrEqual(3);
    expect(n.every((x) => (x >= 150 && x <= 180) || (x >= 200 && x <= 230))).toBe(true);
  });

  it('no reading answer is a phrase copied from its text (inference, not lookup)', () => {
    for (const r of TNUFA_READINGS) {
      const text = norm(r.text.join(' '));
      for (const q of r.questions) expect(text.includes(norm(q.options[q.answer])), `${r.slug}: ${q.q}`).toBe(false);
    }
  });

  it('the right option is not given away by position or length', () => {
    const first = TNUFA_READINGS.flatMap((r) => r.questions.map((q, n) => t6Order(r.slug + n, q.options)[0].ok));
    expect(first.filter(Boolean).length).toBeLessThan(first.length * 0.5);
    let longest = 0, total = 0;
    for (const r of TNUFA_READINGS) for (const q of r.questions) {
      total++;
      if (q.options.every((o, j) => j === 0 || o.length < q.options[0].length)) longest++;
    }
    expect(longest / total).toBeLessThan(0.5);
  });

  it('every gap item has exactly one gap and distinct options; English stays English', () => {
    for (const s of TNUFA_PHRASE_SETS) for (const it of s.items) {
      expect(it.s.split('___')).toHaveLength(2);
      expect(new Set(it.opts).size).toBe(it.opts.length);
      expect(HEB.test(it.s + it.opts.join(''))).toBe(false);
    }
    for (const r of TNUFA_READINGS) expect(HEB.test(r.text.join('') + JSON.stringify(r.questions))).toBe(false);
  });

  it('every picture word has its image file (credits: imageSources.test.js)', () => {
    const byId = new Map(WORDS.map((w) => [w.id, w]));
    for (const c of TNUFA_WORD_CHECKS) for (const id of c.pics) {
      expect(existsSync(join(PUBLIC, byId.get(id).imageUrl)), id).toBe(true);
    }
  });

  it('claims no affiliation and no human or native review; links only the public spec', () => {
    const copy = JSON.stringify(TNUFA_UI);
    expect(copy).toContain('אינו קשור לראמ״ה');
    expect(copy).not.toMatch(/דובר שפת אם|native|נבדק על ידי|רשמי של|מטעם ראמ/);
    expect(TNUFA_SPEC_URL).toMatch(/^https:\/\/meyda\.education\.gov\.il\/files\/Rama\/Mifrat_Eng_LangH_6_2027\.pdf$/);
  });

  it('is open: the owner read all the Hebrew (12-02, 12-22)', () => {
    expect(TNUFA6_HOLD).toBe(false);
  });

  it('every reading ends with one short writing task and ONE short model answer, in English (owner 12-02)', () => {
    for (const r of TNUFA_READINGS) {
      expect(r.write, r.slug).toBeTruthy();
      expect(typeof r.write.task).toBe('string');
      expect(typeof r.write.model).toBe('string');
      const words = r.write.model.split(/\s+/).filter(Boolean).length;
      expect(words, r.slug).toBeGreaterThanOrEqual(5);
      expect(words, r.slug).toBeLessThanOrEqual(25);
      expect(HEB.test(r.write.task + r.write.model)).toBe(false);
    }
  });

  it('says it covers MOST of the topics, not all, next to the not-affiliated line (owner 12-02)', () => {
    expect(TNUFA_UI.coverLine).toContain('רוב הנושאים');
    expect(TNUFA_UI.coverLine).toContain('לא את כולם');
    expect(TNUFA_UI.coverLine).toContain('אינו קשור לראמ״ה');
    expect(JSON.stringify(TNUFA_UI)).not.toMatch(/כל הנושאים|את כל החומר|כל המבחן/);
  });
});

it('the verbs line names only verbs that Simon Says really has (12-22: it promised "swim")', () => {
  const game = readFileSync('public/games/simon-says/game.js', 'utf8');
  const verbs = TNUFA_UI.verbsIntro.replace('Simon Says', '').match(/[a-z]+/g);
  expect(verbs.length).toBeGreaterThan(1);
  for (const v of verbs) expect(game, v).toMatch(new RegExp(`\\b${v}\\b`));
});

it.runIf(existsSync('dist/he/tnufa-6-english/index.html'))('every line in the blue header is white (12-22: the second one was dark grey)', () => {
  const html = readFileSync('dist/he/tnufa-6-english/index.html', 'utf8');
  const header = /<header class="hero">([\s\S]*?)<\/header>/.exec(html)[1];
  for (const [, c] of header.matchAll(/<p class="([\w-]+)/g)) if (c !== 'answer') expect(html, c).toMatch(new RegExp(`\\.hero \\.${c} \\{[^}]*color: #fff`));
});

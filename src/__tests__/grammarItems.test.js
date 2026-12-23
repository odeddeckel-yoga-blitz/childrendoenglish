// Grammar pilot (plan briefs/grammar-learners-pilot-2026-11-17.md; held until it ships after 11-28).
//  1. Ambiguity gate over EVERY item bank (scripts/grammar-gate.mjs): no item with two right answers, no near-synonym
//     decoys, no capital / echo giveaway, no one-answer level — and the gate itself must catch each known trap.
//  2. Whole-sentence TTS: every sentence a game says has its Piper clip, no orphan clips, and the whisper heard-back
//     list (scripts/grammar-audio-misses.json, written by scripts/grammar-audio.py) is empty.
//  3. The hold: the games are noindex, in no registry, in their own end-card loop; the topic pages are noindex.
//  4. Topic pages: self canonical + reciprocal hreflang, grade label, a 3–5 line rule, worksheet + key that match the
//     bank, English inside Hebrew wrapped in <bdi>, no native-speaker claim.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync, mkdtempSync, rmSync } from 'fs';
import { join, resolve } from 'path';
import { tmpdir } from 'os';
import { gateBank } from '../../scripts/grammar-gate.mjs';
import { grammarSentences, loadBank, GRAMMAR_GAMES } from '../../scripts/grammar-sentences.mjs';
import { buildGrammarPages, GRAMMAR_HOLD, GRAMMAR_TOPICS, GRAMMAR_HUB_HE, GRAMMAR_HUB_PATH, grammarLinks, grammarPath } from '../../scripts/build-grammar-pages.mjs';
import { grammarWorksheetData } from '../../scripts/build-worksheets.mjs';
import { SPOTLIGHT_GAMES, HUB_ONLY_GAMES, ARCADE } from '../data/arcadeGames';

const ROOT = resolve(import.meta.dirname, '../..');
const PUB = join(ROOT, 'public');

describe('grammar item banks: ambiguity gate', () => {
  for (const game of GRAMMAR_GAMES) {
    it(`${game}: every item has exactly one right answer`, () => {
      const bank = loadBank(game);
      expect(bank.game).toBe(game);
      expect(bank.levels).toHaveLength(3);
      expect(gateBank(bank)).toEqual([]);
    });
  }
  it('has at least 40 items per game', () => {
    for (const game of GRAMMAR_GAMES) expect(loadBank(game).levels.reduce((n, L) => n + L.items.length, 0)).toBeGreaterThanOrEqual(40);
  });

  // The gate must FAIL each trap it exists for (kit ISSUE-LOOP: a gate that never fails is not a gate).
  // one item in a one-item level: only that item's own problems count (not the level-size ones)
  const one = (kind, mode, it) => gateBank({ game: 't', levels: [{ id: 'x', mode, kind, items: [it] }] }).filter((m) => m.includes('#1 '));

  it('fails "on / at the corner" (near-synonyms offered together)', () => {
    expect(one('prep', 'gap', { s: 'The cat is ___ the table.', a: 'on', o: ['on', 'at', 'under'], scene: { obj: 'cat', ref: 'table', rel: 'on' } }).join()).toMatch(/near-synonyms/);
  });
  it('fails "in" for a bed (in bed / on the bed both right) and "next to" beside "between"', () => {
    expect(one('prep', 'gap', { s: 'The cat is ___ the bed.', a: 'in', o: ['in', 'under'], scene: { obj: 'cat', ref: 'bed', rel: 'in' } }).join()).toMatch(/not drawn unambiguously/);
    expect(one('prep', 'gap', { s: 'The ball is ___ the chair and the table.', a: 'between', o: ['between', 'next to', 'on'], scene: { obj: 'ball', ref: 'chair', rel: 'between', ref2: 'table' } }).join()).toMatch(/also true|not a relation/);
  });
  it('fails a scene that shows something else than the answer', () => {
    expect(one('prep', 'gap', { s: 'The ball is ___ the table.', a: 'on', o: ['on', 'under', 'next to'], scene: { obj: 'ball', ref: 'table', rel: 'under' } }).join()).toMatch(/scene shows/);
  });
  it('fails an animal as a pronoun target (he / she / it all heard)', () => {
    expect(one('pron-subj', 'swap', { s: 'The dog is big.', t: 'The dog', a: 'It', o: ['It', 'He', 'They'] }).join()).toMatch(/no single subj pronoun/);
  });
  it('fails a wrong pronoun and a mixed-capital option list', () => {
    expect(one('pron-subj', 'swap', { s: 'Anna is tall.', t: 'Anna', a: 'He', o: ['He', 'She', 'They'] }).join()).toMatch(/expected "She"/);
    expect(one('pron-subj', 'swap', { s: 'Anna is tall.', t: 'Anna', a: 'She', o: ['She', 'he', 'They'] }).join()).toMatch(/mix capitals/);
  });
  it('fails a past item with no time word, and a present answer next to "yesterday"', () => {
    const lvl = (it) => gateBank({ game: 't', levels: [{ id: 'x', mode: 'gap', kind: 'tense', items: [it] }] }).join();
    expect(lvl({ s: 'I ___ football.', a: 'played', o: ['played', 'play', 'plays'], v: 'play' })).toMatch(/time word/);
    expect(lvl({ s: 'Yesterday I ___ football.', a: 'play', o: ['played', 'play', 'plays'], v: 'play' })).toMatch(/expected "played"/);
  });
  it('fails a present habit with no "now" ("Every day I walked to school" is a past habit, right too)', () => {
    const lvl = (it) => gateBank({ game: 't', levels: [{ id: 'x', mode: 'gap', kind: 'tense', items: [it] }] }).join();
    expect(lvl({ s: 'Every day I ___ to school.', a: 'walk', o: ['walked', 'walk', 'walks'], v: 'walk' })).toMatch(/past is right too/);
    expect(lvl({ s: 'Now I ___ to school every day.', a: 'walk', o: ['walked', 'walk', 'walks'], v: 'walk' })).not.toMatch(/past is right too|expected/);
  });
  it('fails a capital that marks the answer, and an answer already in the sentence', () => {
    const lvl = (it, kind = 'be') => gateBank({ game: 't', levels: [{ id: 'x', mode: 'gap', kind, items: [it] }] }).join();
    expect(lvl({ s: 'I ___ hungry.', a: 'am', o: ['am', 'Is', 'are'] })).toMatch(/capital/);
    expect(lvl({ s: 'He is tall and she ___ tall.', a: 'is', o: ['am', 'is', 'are'] })).toMatch(/already in the sentence|subject/);
  });
  it('fails an argued-about fact and a there-is list', () => {
    const lvl = (it, kind) => gateBank({ game: 't', levels: [{ id: 'x', mode: 'gap', kind, items: [it] }] }).join();
    expect(lvl({ s: 'A dog ___ swim.', a: 'can', o: ['can', "can't"], fact: 'dog:swim' }, 'can')).toMatch(/argued/);
    expect(lvl({ s: 'There ___ a cat and two dogs.', a: 'is', o: ['is', 'are'], n: 1 }, 'there')).toMatch(/both are heard/);
  });
  it('fails a level whose every item has the same answer', () => {
    const items = ['I ___ hungry.', 'I ___ ten.', 'I ___ tall.', 'I ___ happy.', 'I ___ here.', 'I ___ late.', 'I ___ sad.', 'I ___ home.'].map((s) => ({ s, a: 'am', o: ['am', 'is', 'are'] }));
    expect(gateBank({ game: 't', levels: [{ id: 'x', mode: 'gap', kind: 'be', items }] }).join()).toMatch(/same answer/);
  });
});

describe('grammar clips (Piper, whisper-checked)', () => {
  const sentences = grammarSentences(PUB);
  it('every sentence a game says has its clip', () => {
    const missing = sentences.filter((s) => !existsSync(join(PUB, 'games', s.game, 'audio', s.slug + '.mp3')));
    expect(missing.map((s) => `${s.game}: ${s.text}`)).toEqual([]);
  });
  it('no orphan clips (an edited sentence leaves none behind)', () => {
    const keep = new Set(sentences.map((s) => `${s.game}/${s.slug}.mp3`));
    const orphans = GRAMMAR_GAMES.flatMap((g) => readdirSync(join(PUB, 'games', g, 'audio')).filter((f) => f.endsWith('.mp3') && !keep.has(`${g}/${f}`)).map((f) => `${g}/${f}`));
    expect(orphans).toEqual([]);
  });
  it('whisper heard every clip back exactly (scripts/grammar-audio.py --recheck)', () => {
    expect(JSON.parse(readFileSync(join(ROOT, 'scripts/grammar-audio-misses.json'), 'utf-8'))).toEqual([]);
  });
});

describe('grammar pilot hold', () => {
  const endCard = readFileSync(join(PUB, 'games/end-card.js'), 'utf-8');
  const loops = JSON.parse(endCard.match(/var LOOPS=(\[[\s\S]*?\]\]);/)[1].replace(/'/g, '"'));
  const names = endCard.match(/var NAMES=(\{[^}]*\})/)[1];
  it('each game page loads the engine with CSP-safe scripts', () => {
    for (const g of GRAMMAR_GAMES) {
      const html = readFileSync(join(PUB, 'games', g, 'index.html'), 'utf-8');
      for (const s of ['../cde-l10n.js', '../word-audio.js', '../end-card.js', './l10n.js', './items.js', '../grammar-engine.js', './game.js']) expect(html, g).toContain(`src="${s}"`);
      expect(html).not.toMatch(/<script>(?!\s*$)|\son[a-z]+=/i);
      expect(html).not.toMatch(/native[- ]speaker|recorded (by|voice)|human voice/i);
    }
  });
  it.runIf(GRAMMAR_HOLD)('held: games are noindex, in no registry, and not the spotlight', () => {
    const ids = [...ARCADE, ...SPOTLIGHT_GAMES, ...HUB_ONLY_GAMES].map((g) => g.id);
    const spot = JSON.parse(readFileSync(join(ROOT, 'src/data/spotlight.json'), 'utf-8'));
    for (const g of GRAMMAR_GAMES) {
      expect(readFileSync(join(PUB, 'games', g, 'index.html'), 'utf-8'), g).toContain('<meta name="robots" content="noindex">');
      expect(ids).not.toContain(g);
      expect(spot.game?.id).not.toBe(g);
    }
  });
  // Wave 1 shipped (owner OK 11-21): indexable, but still in no registry, so the /games/ cards, the counts on other
  // pages and the home spotlight do not change (the hub links them in its own grammar section); wave 2 is not here.
  it.runIf(!GRAMMAR_HOLD)('released: games are indexable, in no registry, not the spotlight; What Are They Doing? is not on this branch', () => {
    const ids = [...ARCADE, ...SPOTLIGHT_GAMES, ...HUB_ONLY_GAMES].map((g) => g.id);
    const spot = JSON.parse(readFileSync(join(ROOT, 'src/data/spotlight.json'), 'utf-8'));
    expect(GRAMMAR_GAMES).toEqual(['where-is-it', 'pronoun-swap', 'yesterday-i', 'is-are-can']);
    for (const g of GRAMMAR_GAMES) {
      expect(readFileSync(join(PUB, 'games', g, 'index.html'), 'utf-8'), g).not.toContain('name="robots" content="noindex"');
      expect(ids).not.toContain(g);
      expect(spot.game?.id).not.toBe(g);
    }
    for (const g of ['what-are-they-doing']) expect(existsSync(join(PUB, 'games', g)), g).toBe(false);
  });
  it('end card: the grammar games are one loop of their own; no other game leads into it', () => {
    const next = (id) => { const l = loops.find((x) => x.includes(id)); return l[(l.indexOf(id) + 1) % l.length]; };
    const all = loops.flat();
    for (const g of GRAMMAR_GAMES) { expect(all).toContain(g); expect(GRAMMAR_GAMES).toContain(next(g)); expect(names).toContain(`'${g}':`); }
    for (const id of all.filter((x) => !GRAMMAR_GAMES.includes(x))) expect(GRAMMAR_GAMES).not.toContain(next(id));
  });
});

describe('grammar topic pages', () => {
  const dist = mkdtempSync(join(tmpdir(), 'cde-grammar-'));
  const pages = new Map();
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const n = buildGrammarPages({ SITE: 'https://childrendoenglish.com', distDir: dist, publicDir: PUB, escapeHtml: esc,
    writePage: (path, html) => pages.set(path.slice(dist.length).replace(/index\.html$/, ''), html) });
  rmSync(dist, { recursive: true, force: true });

  it('13 pages: 4 topics × en / he / es at the planned URLs, and the Hebrew list', () => {
    expect(n).toBe(13);
    expect([...pages.keys()].sort()).toEqual(GRAMMAR_TOPICS.flatMap((t) => ['en', 'he', 'es'].map((l) => grammarPath(t, l))).concat(GRAMMAR_HUB_PATH).sort());
    for (const p of pages.keys()) if (p !== GRAMMAR_HUB_PATH) expect(p).toMatch(/^\/(grammar|es\/gramatica|he\/english-grammar)\/[a-z-]+\/$/);
  });
  it('self canonical, reciprocal hreflang (en, he, es, x-default), noindex while held, lang + dir', () => {
    for (const t of GRAMMAR_TOPICS) for (const lang of ['en', 'he', 'es']) {
      const html = pages.get(grammarPath(t, lang));
      expect(html).toContain(`<link rel="canonical" href="https://childrendoenglish.com${grammarPath(t, lang)}">`);
      for (const l of ['en', 'he', 'es']) expect(html).toContain(`hreflang="${l}" href="https://childrendoenglish.com${grammarPath(t, l)}"`);
      expect(html).toContain(`hreflang="x-default" href="https://childrendoenglish.com${grammarPath(t, 'en')}"`);
      expect(html.includes('<meta name="robots" content="noindex">')).toBe(GRAMMAR_HOLD);
      expect(html).toMatch(new RegExp(`<html lang="${lang}" dir="${lang === 'he' ? 'rtl' : 'ltr'}"`));
    }
  });
  it('grade label, a 3–5 line rule, the game link in the page language, a printable sheet and its key', () => {
    for (const t of GRAMMAR_TOPICS) for (const lang of ['en', 'he', 'es']) {
      const html = pages.get(grammarPath(t, lang));
      if (lang === 'he') expect(html).toContain('לכיתות ד׳–ו׳');
      if (lang === 'es') expect(html).toContain('Primaria');
      const rule = html.match(/<section class="box rule"[\s\S]*?<\/ul>/)[0];
      const lines = (rule.match(/<li>/g) || []).length;
      expect(lines).toBeGreaterThanOrEqual(3); expect(lines).toBeLessThanOrEqual(5);
      expect(html).toContain(`href="/games/${t.game}/${lang === 'en' ? '' : `?lang=${lang}`}"`);
      expect(html).toContain('id="sheet"'); expect(html).toContain('id="key"'); expect(html).toContain('data-print');
      expect(html).not.toMatch(/native[- ]speaker|דובר(י)? שפת אם|hablante nativo|recorded voice|voz grabada/i);
    }
  });
  it('worksheet key = the bank answers, and the same items in every language', () => {
    for (const t of GRAMMAR_TOPICS) {
      const d = grammarWorksheetData(PUB, t.game);
      const answers = [...d.a, ...d.b].map((x) => x.a);
      for (const lang of ['en', 'he', 'es']) {
        const html = pages.get(grammarPath(t, lang));
        const sheet = [...html.match(/<section class="gsheet" id="sheet"[\s\S]*?<\/section>/)[0].matchAll(/data-answer="([^"]*)"/g)].map((m) => m[1].replace(/&#39;/g, "'"));
        const key = [...html.match(/<section class="gsheet gkey"[\s\S]*?<\/section>/)[0].matchAll(/<b>([^<]*)<\/b>/g)].map((m) => m[1].replace(/&#39;/g, "'"));
        expect(sheet).toEqual(answers);
        expect(key).toEqual(answers);
      }
    }
  });
  it('the Hebrew list has every topic once, with its page and its game; every topic page links back to it', () => {
    const html = pages.get(GRAMMAR_HUB_PATH);
    expect(GRAMMAR_HUB_HE.topics.map((x) => x[0]).sort()).toEqual(GRAMMAR_TOPICS.map((t) => t.id).sort());
    expect(html).toContain(`<link rel="canonical" href="https://childrendoenglish.com${GRAMMAR_HUB_PATH}">`);
    expect(html).toContain('<html lang="he" dir="rtl"');
    for (const t of GRAMMAR_TOPICS) {
      expect(html.split(`href="${grammarPath(t, 'he')}"`)).toHaveLength(2);
      expect(html.split(`href="/games/${t.game}/?lang=he"`)).toHaveLength(2);
      expect(pages.get(grammarPath(t, 'he'))).toContain(`href="${GRAMMAR_HUB_PATH}"`);
      expect(pages.get(grammarPath(t, 'en'))).not.toContain(`href="${GRAMMAR_HUB_PATH}"`);
    }
    const bare = html.match(/<body>[\s\S]*<\/main>/)[0].replace(/<bdi[^>]*>[\s\S]*?<\/bdi>/g, ' ').replace(/<[^>]+>/g, ' ');
    expect(bare.match(/[A-Za-z]{2,}/g)).toBeNull();
  });
  it('the rule, printed above the worksheet, solves none of its sentences', () => {
    const hits = [];
    for (const t of GRAMMAR_TOPICS) {
      const d = grammarWorksheetData(PUB, t.game);
      for (const lang of ['en', 'he', 'es']) {
        const rule = pages.get(grammarPath(t, lang)).match(/<section class="box rule"[\s\S]*?<\/ul>/)[0].replace(/<[^>]+>/g, '').replace(/&#39;/g, "'").toLowerCase();
        for (const x of [...d.a, ...d.b]) {
          const full = String(x.s).replace(/\[|\]/g, '').replace('___', x.a).toLowerCase();
          if (rule.includes(full)) hits.push(`${t.id} ${lang}: ${full}`);
        }
      }
    }
    expect(hits).toEqual([]);
  });
  it('link names are plain text ("undefinedto be" once a name carries markup)', () => {
    for (const l of ['en', 'he', 'es']) for (const g of grammarLinks(l)) expect(g.name, g.href).not.toMatch(/undefined|</);
  });
  it('Hebrew pages: every English word in the rule and the instructions sits in <bdi dir="ltr">', () => {
    for (const t of GRAMMAR_TOPICS) {
      const html = pages.get(grammarPath(t, 'he'));
      const parts = [html.match(/<header class="hero">[\s\S]*?<\/header>/)[0], html.match(/<section class="box rule"[\s\S]*?<\/section>/)[0],
        ...[...html.matchAll(/<p class="task">[\s\S]*?<\/p>/g)].map((m) => m[0]), html.match(/<section class="box ws-intro"[\s\S]*?<\/section>/)[0]];
      for (const part of parts) {
        const bare = part.replace(/<bdi[^>]*>[\s\S]*?<\/bdi>/g, ' ').replace(/<dt[^>]*>[\s\S]*?<\/dt>/g, ' ').replace(/<[^>]+>/g, ' ');
        expect(bare.match(/[A-Za-z]{2,}/g), `${t.id}: ${bare.slice(0, 80)}`).toBeNull();
      }
    }
  });
});

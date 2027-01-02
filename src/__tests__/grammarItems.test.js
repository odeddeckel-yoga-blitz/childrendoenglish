// The three grammar games (Where Is It?, Pronoun Swap, Yesterday I): their sentences, clips, pages and worksheets.
//  1. One right answer in every round: thousands of dealt rounds and every worksheet item go through scripts/grammar-gate.mjs,
//     which works out the answer itself; and the gate catches each trap it is there for.
//  2. Sound: every sentence a round can say is on the list, has its clip, and the clip is the one computer voice Jenny, heard back
//     word for word (scripts/grammar-audio.json, written by scripts/grammar-audio.py).
//  3. The game pages: one look, the scripts in their order, titles, the questions below the game the same as in its data.
//  4. The topic pages: address, languages, a rule of 3 to 5 lines that does not solve the sheet, a sheet and its answers.
// Playing them: grammarPlay.test.js. Winning without reading: grammarCheats.test.js.
import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import vm from 'node:vm';
import { itemProblems, roundProblems } from '../../scripts/grammar-gate.mjs';
import { grammarSentences, loadBank, GRAMMAR_GAMES, seeded } from '../../scripts/grammar-sentences.mjs';
import { buildGrammarPages, GRAMMAR_TOPICS, grammarLinks, grammarPath } from '../../scripts/build-grammar-pages.mjs';
import { grammarWorksheetData } from '../../scripts/build-worksheets.mjs';
import { CSS as HUB_CSS } from '../../scripts/hub/shell.mjs';

const ROOT = resolve(import.meta.dirname, '../..');
const PUB = join(ROOT, 'public');
const read = (f) => readFileSync(join(PUB, 'games', f), 'utf8');
const strings = (g) => { const box = { window: {} }; vm.runInNewContext(read(`${g}/l10n.js`), box); return box.window.CDE_STRINGS; };

describe('one right answer in every round', () => {
  for (const game of GRAMMAR_GAMES) {
    const bank = loadBank(game), says = new Set(bank.says());
    it(`${game}: 4,000 dealt rounds a level`, () => {
      expect(bank.game).toBe(game); expect(bank.levels).toHaveLength({ 'am-is-are': 4 }[game] || 3);
      const rnd = seeded(11), bad = new Set(), kinds = bank.levels.map(() => new Set());
      bank.levels.forEach((L, i) => {
        for (let k = 0; k < 4000; k++) {
          const r = L.deal(rnd); kinds[i].add(r.full);
          roundProblems(r).forEach((m) => bad.add(`level ${i + 1}: ${m}`));
          for (const t of [r.full, r.intro, ...r.opts.filter((o) => o !== r.a).map((o) => r.why[o].say)]) if (t && !says.has(t)) bad.add(`not on the list of sentences: ${t}`);
        }
      });
      expect([...bad]).toEqual([]);
      for (const k of kinds) expect(k.size, 'different answers in a level').toBeGreaterThanOrEqual(7);
    });
    it(`${game}: the worksheet items`, () => { expect(bank.paper.flatMap((P) => P.items.flatMap((it) => itemProblems(P.kind, P.mode, it)))).toEqual([]); });
  }
  it('every sentence is a sentence, and there are enough of them', () => {
    const all = grammarSentences(PUB); expect(all.length).toBeGreaterThan(250);
    expect(all.filter((s) => !/^[A-Z][A-Za-z' ]*(\? (Yes|No), [A-Za-z' ]+)?[.?]$/.test(s.text)).map((s) => s.text)).toEqual([]);
    expect(new Set(all.map((s) => `${s.game}/${s.slug}`)).size).toBe(all.length);
  });
});

describe('the gate finds what it is there for', () => {
  const gap = (kind, s, a, o, more = {}) => itemProblems(kind, 'gap', { s, a, o, ...more }).join();
  const swap = (kind, s, t, a, o) => itemProblems(kind, 'swap', { s, t, a, o }).join();
  it('"on / at", "in the bed" beside "on", "next to" beside "between", a picture that shows another place', () => {
    expect(gap('prep', 'The cat is ___ the table.', 'on', ['on', 'at', 'under'], { scene: { obj: 'cat', ref: 'table', rel: 'on' } })).toMatch(/near-synonyms/);
    expect(gap('prep', 'The cat is ___ the bed.', 'on', ['on', 'in', 'under'], { scene: { obj: 'cat', ref: 'bed', rel: 'on' } })).toMatch(/can be said of this picture too/);
    expect(gap('prep', 'The cat is ___ the bed.', 'in', ['in', 'under'], { scene: { obj: 'cat', ref: 'bed', rel: 'in' } })).toMatch(/not drawn unambiguously/);
    expect(gap('prep', 'The ball is ___ the chair and the table.', 'between', ['between', 'next to', 'on'], { scene: { obj: 'ball', ref: 'chair', rel: 'between', ref2: 'table' } })).toMatch(/also true/);
    expect(gap('prep', 'The ball is ___ the table.', 'on', ['on', 'under', 'next to'], { scene: { obj: 'ball', ref: 'table', rel: 'under' } })).toMatch(/scene shows/);
  });
  it('an animal as "it", a wrong pronoun, one answer with a capital', () => {
    expect(swap('pron-subj', 'The dog is big.', 'The dog', 'It', ['It', 'He', 'They'])).toMatch(/no single subj pronoun/);
    expect(swap('pron-subj', 'Anna is tall.', 'Anna', 'He', ['He', 'She', 'They'])).toMatch(/expected "She"/);
    expect(swap('pron-subj', 'Anna is tall.', 'Anna', 'She', ['She', 'he', 'They'])).toMatch(/mix capitals/);
    expect(gap('was-were', 'Tom ___ happy now.', 'is', ['Is', 'is', 'are'])).toMatch(/capital/);
  });
  it('no time word, "every day" without "now", the wrong form, "was" without a time word', () => {
    expect(gap('tense', 'I ___ football.', 'played', ['played', 'play', 'plays'], { v: 'play' })).toMatch(/time word/);
    expect(gap('tense', 'Every day I ___ to school.', 'walk', ['walked', 'walk', 'walks'], { v: 'walk' })).toMatch(/past is right too/);
    expect(gap('tense', 'Yesterday I ___ football.', 'play', ['played', 'play', 'plays'], { v: 'play' })).toMatch(/expected "played"/);
    expect(gap('was-were', 'Tom ___ happy.', 'was', ['was', 'is', 'are'])).toMatch(/both are right/);
    expect(gap('two-verbs', 'Yesterday Tom ___ the door.', 'closes', ['closed', 'closes', 'baked', 'bakes'], { v: 'close' })).toMatch(/expected "closed"/);
  });
  it('a hint after a wrong tap that is missing, has another word, or gives the answer away', () => {
    const r = { kind: 'was-were', mode: 'gap', s: 'Tom ___ happy now.', a: 'is', opts: ['is', 'was', 'are'], full: 'Tom is happy now.' };
    const why = { was: { say: 'Tom was happy yesterday.', hl: 'was' }, are: { say: 'The cats are hungry now.', hl: 'are' } };
    expect(roundProblems({ ...r, why })).toEqual([]);
    expect(roundProblems({ ...r, why: { was: why.was } }).join()).toMatch(/no sentence after this wrong tap/);
    expect(roundProblems({ ...r, why: { ...why, are: { say: 'Tom is happy now.', hl: 'are' } } }).join()).toMatch(/does not have "are"/);
    expect(roundProblems({ ...r, why: { ...why, are: { say: 'Tom is happy now.', hl: 'is' } } }).join()).toMatch(/gives the right sentence away/);
  });
});

describe('Yesterday I, level 3: two verbs, each now and then', () => {
  // written by hand: the ends of the sentences that these verbs can stand before as well, in sound English
  const ALSO = { 'at the park': ['hop', 'study', 'dance', 'smile', 'cry'], 'into the water': ['drop'], 'his pencil': ['study', 'like', 'carry'], 'for the test': ['stop'], 'for a test': ['stop'], 'to the music': ['tidy', 'hop', 'hurry'],
    'to the bus stop': ['dance', 'hop'], 'my room': ['like', 'study', 'close'], 'a cake': ['like', 'drop', 'carry'], 'the door': ['like', 'study'], 'at my joke': ['cry', 'stop'], 'at my jokes': ['cry', 'stop'], 'the new song': ['study', 'stop'], 'a new song': ['study', 'try'], 'a heavy box': ['drop', 'close', 'like'],
    'a new game': ['like', 'study', 'stop'], 'my little sister ___': ['stop', 'hop', 'study', 'smile', 'bake', 'dance'] };
  const level = loadBank('yesterday-i').levels[2], deal = () => { const rnd = seeded(21); return Array.from({ length: 3000 }, () => level.deal(rnd)); };
  it('the other verb never makes a good sentence too: the picture is a help, not the only thing that tells', () => {
    const bad = new Set(), stem = { carr: 'carry', cr: 'cry', tid: 'tidy', stud: 'study', hurr: 'hurry', tr: 'try' };
    const verb = (w) => { const b = w.replace(/(ied|ies|y)$/, ''); return stem[b] || ['stop', 'hop', 'drop', 'dance', 'bake', 'close', 'smile', 'like'].find((v) => w.startsWith(v.replace(/e$/, ''))); };
    for (const r of deal()) { const end = Object.keys(ALSO).find((e) => r.s.includes(e)); expect(end, r.s).toBeTruthy(); for (const o of r.opts) if (verb(o) !== verb(r.a) && ALSO[end].includes(verb(o))) bad.add(r.s.replace('___', o)); }
    expect([...bad].sort()).toEqual([]);
  });
  it('the page says what the level does: no promise of spelling, because no answer is ever misspelt', () => {
    const html = read('yesterday-i/index.html'), about = [...html.matchAll(/Level 3[^<"]*/g)].map((m) => m[0]);
    expect(about.length).toBe(3); for (const t of about) { expect(t).toMatch(/two verbs at a time/); expect(t).not.toMatch(/spelling/); }
    for (const r of deal().slice(0, 200)) expect(r.opts).toHaveLength(4);
  });
});

describe('sound: one computer voice', () => {
  const sentences = grammarSentences(PUB), record = JSON.parse(readFileSync(join(ROOT, 'scripts/grammar-audio.json'), 'utf8'));
  const names = sentences.map((s) => `${s.game}/${s.slug}`).sort(), sha1 = (f) => createHash('sha1').update(readFileSync(f)).digest('hex');
  const file = (n) => join(PUB, 'games', n.replace('/', '/audio/') + '.mp3');
  it('every sentence has its clip, and there is no clip without a sentence', () => {
    expect(GRAMMAR_GAMES.flatMap((g) => readdirSync(join(PUB, 'games', g, 'audio')).map((f) => `${g}/${f.replace(/\.mp3$/, '')}`)).sort()).toEqual(names);
  });
  it('every clip is Jenny, the bytes are the ones that were heard back word for word', () => {
    expect(record.voice).toBe('en_GB-jenny_dioco-medium');
    expect(Object.keys(record.clips).sort()).toEqual(names);
    expect(names.filter((n) => record.clips[n].heard !== true)).toEqual([]);
    expect(names.filter((n) => record.clips[n].sha1 !== sha1(file(n)))).toEqual([]);
  });
  it('the voice of the device is never used', () => { for (const f of ['grammar-engine.js', ...GRAMMAR_GAMES.map((g) => `${g}/game.js`)]) expect(read(f), f).not.toMatch(/speechSynthesis|SpeechSynthesisUtterance/); });
});

describe('the game pages', () => {
  const TITLE = { 'where-is-it': 'Prepositions of Place Game for Kids: Where Is It?', 'pronoun-swap': 'Pronouns Game for Kids: Pronoun Swap', 'yesterday-i': 'Past Simple Game for Kids: Yesterday I',
    'am-is-are': 'Am, Is, Are Game for Kids: Am, Is or Are?', 'have-or-has': 'Have or Has Game for Kids: Have or Has?' };
  it.each(GRAMMAR_GAMES)('%s: title, look, scripts in order, no inline script, the same questions in the page and in its data', (g) => {
    const html = read(`${g}/index.html`), doc = new DOMParser().parseFromString(html, 'text/html'), ld = [...doc.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent));
    expect(doc.title).toBe(`${TITLE[g]} | Children Do English`);
    expect(ld[0].name).toBe(TITLE[g].split(': ')[1]); expect(ld[0].url).toBe(`https://childrendoenglish.com/games/${g}/`);
    expect(doc.querySelector('link[rel="canonical"]').getAttribute('href')).toBe(ld[0].url);
    const src = [...doc.querySelectorAll('body script')].map((s) => s.getAttribute('src'));
    const order = ['../cde-l10n.js', '../next-game.js', '../word-audio.js', '../end-card.js', './l10n.js', './items.js', '../grammar-engine.js', './game.js'].map((s) => src.indexOf(s));
    expect(order).toEqual([...order].sort((a, b) => a - b)); expect(order[0]).toBe(0);
    expect(html).not.toMatch(/<script>|\son[a-z]+=|noindex|native|recorded (by|voice)|human voice/i);
    const said = [...doc.querySelectorAll('.about h3')].map((h) => [h.textContent, h.nextElementSibling.textContent]);
    expect(said).toEqual(ld[1].mainEntity.map((q) => [q.name, q.acceptedAnswer.text]));
    const topic = GRAMMAR_TOPICS.find((t) => t.game === g); expect(doc.querySelector(`.about a[href="${grammarPath(topic, 'en')}"]`)).toBeTruthy();
    expect(topic.gameName).toBe(ld[0].name);
  });
  it.each(GRAMMAR_GAMES)('%s: the first line below the first screen leads to the rule and the worksheet, each language to its own page', (g) => {
    const doc = new DOMParser().parseFromString(read(`${g}/index.html`), 'text/html'), box = doc.querySelector('#menu > p.about.sheet[data-l10n="sheet"]'), S = strings(g), t = GRAMMAR_TOPICS.find((x) => x.game === g);
    expect(box.nextElementSibling.matches('section.about')).toBe(true); expect(box.innerHTML).toBe(S.en.sheet);
    for (const l of ['en', 'he', 'es']) expect(S[l].sheet, l).toContain(`<a href="${grammarPath(t, l)}">`);
    expect(S.en.title).toBe(doc.title); for (const l of ['he', 'es']) expect(S[l].title, l).toMatch(new RegExp(` \\| ${t.gameName.replace('?', '\\?')}$`));
  });
  it.each(GRAMMAR_GAMES)('%s: every interface text in three languages, none left in English, no {slot}', (g) => {
    const S = strings(g), keys = Object.keys(S.en).sort(), used = [...(read('grammar-engine.js') + read(`${g}/index.html`)).matchAll(/T\('([a-zA-Z_]+)'\)|T\(\w+(?:\.\w+)*\s*(?:===?\s*'[a-z]+')?\?'([a-zA-Z]+)':'([a-zA-Z]+)'\)|data-l10n="(\w+)"/g)].flatMap((m) => m.slice(1)).filter(Boolean);
    for (const L of loadBank(g).levels) used.push(`ask_${L.id}`);
    const only = { thisOne: 'where-is-it', picture: 'where-is-it', findWho: 'pronoun-swap' };
    expect([...new Set(used)].filter((k) => !keys.includes(k) && (!only[k] || only[k] === g))).toEqual([]);
    for (const l of ['he', 'es']) {
      expect(Object.keys(S[l]).sort(), l).toEqual(keys);
      for (const k of keys) { expect(S[l][k], `${l} ${k}`).toBeTruthy(); expect(S[l][k], `${l} ${k}`).not.toBe(S.en[k]); }
    }
    for (const k of keys.filter((x) => x !== 'title')) expect(S.he[k].replace(/<bdi dir="ltr">[\s\S]*?<\/bdi>/g, '').replace(/<[^>]+>/g, ''), `he ${k}: English outside <bdi>`).not.toMatch(/[A-Za-z]{2,}/);
  });
});

describe('grammar topic pages', () => {
  const dist = mkdtempSync(join(tmpdir(), 'cde-grammar-'));
  const pages = new Map();
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const n = buildGrammarPages({ distDir: dist, publicDir: PUB, escapeHtml: esc, es: true,   // the Spanish pages are held to the same rules while they are off
    writePage: (path, html) => pages.set(path.slice(dist.length).replace(/index\.html$/, ''), html) });
  rmSync(dist, { recursive: true, force: true });

  it('every topic × en / he / es at the planned URLs', () => {
    expect(n).toBe(GRAMMAR_TOPICS.length * 3); expect(GRAMMAR_TOPICS.length).toBeGreaterThanOrEqual(4);
    expect([...pages.keys()].sort()).toEqual(GRAMMAR_TOPICS.flatMap((t) => ['en', 'he', 'es'].map((l) => grammarPath(t, l))).sort());
    for (const p of pages.keys()) expect(p).toMatch(/^\/(grammar|es\/gramatica|he\/english-grammar)\/[a-z-]+\/$/);
  });
  it('while the Spanish pages are off: two pages a topic, and no page, link or language mark leads to a Spanish one', () => {
    const six = new Map();
    expect(buildGrammarPages({ distDir: dist, publicDir: PUB, escapeHtml: esc, es: false, writePage: (path, html) => six.set(path.slice(dist.length).replace(/index\.html$/, ''), html) })).toBe(GRAMMAR_TOPICS.length * 2);
    rmSync(dist, { recursive: true, force: true });
    for (const [p, html] of six) { expect(p).not.toMatch(/^\/es\//); expect(html, p).not.toMatch(/\/es\/gramatica|hreflang="es"|Español/); }
    expect(grammarLinks('es', false)).toEqual([]); expect(grammarLinks('he', false)).toHaveLength(GRAMMAR_TOPICS.length);
  });
  it('self canonical, reciprocal hreflang (en, he, es, x-default), lang and direction, the look of the hub', () => {
    for (const t of GRAMMAR_TOPICS) for (const lang of ['en', 'he', 'es']) {
      const html = pages.get(grammarPath(t, lang));
      expect(html).toContain(`<link rel="canonical" href="https://childrendoenglish.com${grammarPath(t, lang)}" />`);
      for (const l of ['en', 'he', 'es']) expect(html).toContain(`hreflang="${l}" href="https://childrendoenglish.com${grammarPath(t, l)}"`);
      expect(html).toContain(`hreflang="x-default" href="https://childrendoenglish.com${grammarPath(t, 'en')}"`);
      expect(html).not.toContain('noindex');
      const doc = new DOMParser().parseFromString(html, 'text/html');
      expect([doc.documentElement.lang, doc.documentElement.dir]).toEqual([lang, lang === 'he' ? 'rtl' : '']);
      expect(doc.querySelectorAll('h1')).toHaveLength(1); expect(doc.querySelectorAll('.hh .site-head a').length).toBe(4);
      expect(html).toContain('/fonts/fredoka-latin.woff2'); expect(html).toMatch(/--bg:#fff8e8/);
      expect(html, 'a colour or a font of the old pages').not.toMatch(/#eff6ff|#1d4ed8|#2563eb|system-ui/);
      expect(html).not.toMatch(/undefined|\p{Extended_Pictographic}/u);
      for (const m of html.matchAll(/<img src="(\/games\/[^"]+)"/g)) expect(existsSync(join(PUB, m[1])), m[1]).toBe(true);
    }
  });
  it('grade label, a 3–5 line rule, the game link in the page language, a printable sheet and its key', () => {
    for (const t of GRAMMAR_TOPICS) for (const lang of ['en', 'he', 'es']) {
      const html = pages.get(grammarPath(t, lang));
      if (lang === 'he') expect(html).toContain(`<p class="lead">${t.he.grade || 'לכיתות ג׳–ו׳'}</p>`);
      if (lang === 'es') expect(html).toContain('Primaria');
      const rule = html.match(/<section class="gbox rule"[\s\S]*?<\/ul>/)[0];
      const lines = (rule.match(/<li>/g) || []).length;
      expect(lines).toBeGreaterThanOrEqual(3); expect(lines).toBeLessThanOrEqual(5);
      expect(html).toContain(`href="/games/${t.game}/${lang === 'en' ? '' : `?lang=${lang}`}"`);
      expect(html).toContain('id="sheet"'); expect(html).toContain('id="key"'); expect(html).toContain('data-print');
      expect(html).not.toMatch(/native[- ]speaker|דובר(י)? שפת אם|hablante nativo|recorded voice|voz grabada/i);
    }
  });
  it('the sheet has no class that means something else in the look of the hub (task B stood in one row: ".b" is a card there)', () => {
    const hub = new Set([...HUB_CSS.matchAll(/\.([a-z][\w-]*)/g)].map((m) => m[1])); expect(hub.has('b')).toBe(true);
    for (const [path, html] of pages) {
      const doc = new DOMParser().parseFromString(html, 'text/html'), used = new Set([...doc.querySelectorAll('#sheet, #sheet *, #key, #key *, #rule, #rule *')].flatMap((e) => [...e.classList]));
      expect([...used].filter((c) => hub.has(c)), path).toEqual([]);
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
  it('the rule, printed above the worksheet, solves none of its sentences', () => {
    const hits = [];
    for (const t of GRAMMAR_TOPICS) {
      const d = grammarWorksheetData(PUB, t.game);
      for (const lang of ['en', 'he', 'es']) {
        const rule = pages.get(grammarPath(t, lang)).match(/<section class="gbox rule"[\s\S]*?<\/ul>/)[0].replace(/<[^>]+>/g, '').replace(/&#39;/g, "'").toLowerCase();
        for (const x of [...d.a, ...d.b]) {
          const full = String(x.s).replace(/\[|\]/g, '').replace('___', x.a).toLowerCase();
          if (rule.includes(full)) hits.push(`${t.id} ${lang}: ${full}`);
        }
      }
    }
    expect(hits).toEqual([]);
  });
  it('the sheet: eight to circle and four to write, no sentence twice, at least two different answers in each part', () => {
    for (const t of GRAMMAR_TOPICS) {
      const d = grammarWorksheetData(PUB, t.game); expect([d.a.length, d.b.length]).toEqual([8, 4]);
      expect(new Set([...d.a, ...d.b].map((x) => x.s)).size, t.id).toBe(12);
      for (const l of [d.a, d.b]) expect(new Set(l.map((x) => x.a)).size, t.id).toBeGreaterThan(1);
    }
  });
  it('link names are plain text ("undefinedto be" once a name carries markup)', () => {
    for (const l of ['en', 'he', 'es']) for (const g of grammarLinks(l, true)) expect(g.name, g.href).not.toMatch(/undefined|</);
    for (const l of ['en', 'he', 'es']) expect(grammarLinks(l, true)).toHaveLength(GRAMMAR_TOPICS.length);
  });
  it('Hebrew pages: a piece of English is one box, so no line can break inside it and turn its order round', () => {
    for (const t of GRAMMAR_TOPICS) {
      const html = pages.get(grammarPath(t, 'he')), doc = document, box = doc.createElement('div'), css = doc.createElement('style'); let n = 0;
      css.textContent = html.match(/<style>([\s\S]*?)<\/style>/)[1].split('\n').filter((l) => /main bdi\{/.test(l)).join('\n');
      doc.documentElement.dir = 'rtl'; box.innerHTML = html.slice(html.indexOf('<main'), html.indexOf('</main>') + 7); doc.head.appendChild(css); doc.body.replaceChildren(box);
      for (const b of box.querySelectorAll('main bdi')) if (/\s/.test(b.textContent.trim())) { n++; expect(getComputedStyle(b).display, b.textContent).toBe('inline-block'); }
      doc.head.removeChild(css); doc.body.replaceChildren(); doc.documentElement.dir = '';
      expect(n, t.id).toBeGreaterThan(3);
    }
  }, 30000);
  it('Hebrew pages: every English word in the rule and the instructions sits in <bdi dir="ltr">', () => {
    for (const t of GRAMMAR_TOPICS) {
      const html = pages.get(grammarPath(t, 'he'));
      const parts = [html.match(/<h1>[\s\S]*?<\/h1>/)[0], html.match(/<section class="gbox rule"[\s\S]*?<\/section>/)[0],
        ...[...html.matchAll(/<p class="task">[\s\S]*?<\/p>/g)].map((m) => m[0]), html.match(/<div class="gprint"[\s\S]*?<\/div>/)[0]];
      for (const part of parts) {
        const bare = part.replace(/<bdi[^>]*>[\s\S]*?<\/bdi>/g, ' ').replace(/<dt[^>]*>[\s\S]*?<\/dt>/g, ' ').replace(/<[^>]+>/g, ' ');
        expect(bare.match(/[A-Za-z]{2,}/g), `${t.id}: ${bare.slice(0, 80)}`).toBeNull();
      }
    }
  });
});

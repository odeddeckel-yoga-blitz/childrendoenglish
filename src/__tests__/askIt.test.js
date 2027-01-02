// Ask It! (/games/ask-it/): the rounds are dealt, so every question and answer the game can show is gone through here.
//   · one right answer: an answer text is of ONE kind (person, thing, place, time, number) by the judge's own word lists
//     (scripts/ask-it-sim.mjs, nothing read from the game), exactly one question word fits a gap, exactly one order of the tiles
//     is a right question, and in level 5 exactly one of the four answers is the true one for the question;
//   · no way of not reading wins: pretend children play the real rounds by the real level rule;
//   · harder with each level: a child who knows the game up to level k does not get through level k + 1;
//   · the texts (three languages, the owner's Hebrew rules), the words (no body parts, no weapons), what is saved and counted,
//     and the clips (every text has one, in the site's licensed computer voice, heard back word for word).
// The page itself: askItPlay.test.js. Sizes and looks: e2e/ask-it.spec.js.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import vm from 'node:vm';
import process from 'node:process';
import { loadCore, seeded, kindsOf, ASKS, rightQuestion, fitsGap, rightOrders, trueOfRoom, children, heartChildren, study } from '../../scripts/ask-it-sim.mjs';
import { SPOTLIGHT_GAMES } from '../data/arcadeGames.js';
import { GAME_HUB } from '../data/gameHub.js';
import { GE_GAMES } from '../../api/land.js';

const ROOT = process.cwd(), DIR = join(ROOT, 'public/games/ask-it');
const read = (f) => readFileSync(join(DIR, f), 'utf8');
const C = loadCore(), PAIRS = C.pairs();
const deals = (li, n, seed = 7) => { const r = seeded(seed + li); return Array.from({ length: n }, () => C.deal(li, r)); };
const STRINGS = (() => { const box = { window: {} }; vm.runInNewContext(read('l10n.js'), box); return box.window.CDE_STRINGS; })();
const plain = (s) => String(s).replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '');

describe('Ask It!: one right answer', () => {
  it('every answer is of one kind, the kind its question word asks for', () => {
    expect(PAIRS.length).toBeGreaterThan(800);
    for (const p of PAIRS) { expect(kindsOf(p.ans), p.ans).toEqual([p.kind]); expect(ASKS[p.word], p.q).toBe(p.kind); }
    expect(new Set(PAIRS.map((p) => p.kind))).toEqual(new Set(['person', 'thing', 'place', 'time', 'number']));
  });
  it('every question is right English for its answer, and in its gap exactly one of the five words fits', () => {
    for (const p of PAIRS) {
      expect(rightQuestion(C.tokens(p.q), p.ans), `${p.q} ${p.ans}`).toBe(true);
      expect(fitsGap(p.q.replace(/^(How many|\w+)/, '___'), p.ans, C.WORDS), `${p.q} ${p.ans}`).toEqual([p.word]);
    }
  });
  it('frames are shared, so a gap cannot be filled without its answer; nor by the first word of the answer', () => {
    const byFrame = {}, byFirst = {};
    for (const p of PAIRS) { (byFrame[p.q.replace(/^(How many|\w+)/, '___')] ||= new Set()).add(p.word); (byFirst[p.ans.split(' ')[0]] ||= new Set()).add(p.word); }
    expect([...byFrame['___ is next to the table?']].sort()).toEqual(['What', 'Who']);
    expect([...byFrame['___ is the party?']].sort()).toEqual(['When', 'Where']);
    expect([...byFirst.At].sort()).toEqual(['When', 'Where']); expect([...byFirst.On].sort()).toEqual(['When', 'Where']); expect([...byFirst.It].sort()).toEqual(['What', 'Who']);
  });
  it('people are named children and things are lifeless: no animal is ever an answer', () => {
    for (const t of C.THINGS) expect(['pizza', 'book', 'apple', 'hat', 'cake', 'car', 'banana', 'flower']).toContain(t);
    expect(C.KIDS).toHaveLength(4);
  });
  it('the rounds that are dealt are among them, with the tiles of their level', () => {
    const known = new Set(PAIRS.map((p) => `${p.q} ${p.ans}`)), said = new Set(C.says());
    C.LEVELS.forEach((L, li) => {
      for (const R of deals(li, 4000)) {
        expect(known.has(R.key), R.key).toBe(true); expect(said.has(R.q) && said.has(R.ans), R.key).toBe(true);
        if (L.mode === 'gap') { expect(R.opts.slice().sort()).toEqual((L.tiles || L.words).slice().sort()); expect(R.opts).toContain(R.a); expect(R.s.replace('___', R.a)).toBe(R.q); }
      }
    });
    expect(C.LEVELS.map((L) => (L.tiles || L.words).length).slice(0, 2)).toEqual([3, 5]);
  });
  it('building: of all orders of the tiles, with the one tile too many, exactly one is a right question for the answer', () => {
    const seen = new Set(); let n = 0;
    for (const li of [2, 3]) for (const R of deals(li, 2500)) {
      const k = `${R.tiles.slice().sort().join(' ')}|${R.ans}`;
      expect(R.tiles).toHaveLength(R.target.length + 1); expect(R.tiles.slice(0, R.target.length).join(' '), 'the tiles as they lie').not.toBe(R.target.join(' '));
      expect(R.tiles.filter((w) => w !== R.extra).join(' '), 'the tiles without the extra one').not.toBe(R.target.join(' '));
      expect(R.target[0]).toMatch(/^(who|what|where|when|how)$/); expect(new Set(R.tiles).size).toBe(R.tiles.length);
      expect(C.built(R, R.target).ok).toBe(true);
      if (seen.has(k)) continue; seen.add(k); n++;
      expect(rightOrders(R.tiles, R.target.length, R.ans), `${R.tiles.join(' · ')} → ${R.ans}`).toEqual([R.target.join(' ')]);
    }
    expect(n).toBeGreaterThan(300);
  });
  it('building: a wrong order is told apart from a wrong word and from is / are; tiles in the right place stay', () => {
    const R = deals(3, 400).find((x) => x.target.join(' ') === 'how many books are there') || { target: ['how', 'many', 'books', 'are', 'there'], extra: 'is' };
    expect(C.built(R, ['how', 'many', 'books', 'there', 'are'])).toEqual({ ok: false, why: 'order' });
    expect(C.built(R, ['how', 'many', 'books', 'is', 'there'])).toEqual({ ok: false, why: 'be' });
    expect(C.built({ target: ['where', 'is', 'Ben'], extra: 'who' }, ['who', 'is', 'Ben'])).toEqual({ ok: false, why: 'word' });
    expect(C.built({ target: ['where', 'is', 'Ben'], extra: 'who' }, ['where', 'who', 'is'])).toEqual({ ok: false, why: 'extra' });
    expect(C.built(R, ['how', 'many', 'is', 'are', 'there'])).toEqual({ ok: false, why: 'extra' });
    expect(C.inPlace(R, ['how', 'many', 'books', 'there', 'are'])).toEqual([true, true, true, false, false]);
    expect(C.shown(['where', 'is', 'Ben'])).toBe('Where is Ben');
  });
  it('level 5: four answers in two pairs: the true one and a false one of its kind, a true answer to another question and a false one of that kind', () => {
    for (const R of deals(4, 6000)) {
      expect(new Set(R.opts).size, R.key).toBe(4); expect(R.opts).toContain(R.a);
      const kinds = R.opts.map((o) => kindsOf(o)[0]); expect(kinds.every(Boolean), R.opts.join(' / ')).toBe(true);
      expect(new Set(kinds).size).toBe(2); expect(kinds.filter((k) => k === R.kind)).toHaveLength(2); expect(kindsOf(R.a)[0]).toBe(ASKS[R.word]); expect(kindsOf(R.false)[0]).toBe(ASKS[R.word]);
      expect(R.false).not.toBe(R.a); if (R.kind !== 'place') expect(trueOfRoom(R.false, R.scene, C), `${R.q} ${R.false}`).toBe(false);
      for (const o of R.others) expect(kindsOf(o)[0]).not.toBe(R.kind);
      expect(trueOfRoom(R.others[0], R.scene, C), `${R.q} ${R.others[0]}`).toBe(true); expect(R.others[1]).not.toBe(R.others[0]);
      if (kindsOf(R.others[1])[0] !== 'place') expect(trueOfRoom(R.others[1], R.scene, C), `${R.q} ${R.others[1]}`).toBe(false);
      expect(trueOfRoom(R.a, R.scene, C), `${R.q} ${R.a}`).toBe(true); expect(R.kinds[R.a]).toBe(R.kind);
      for (const o of R.opts) expect(R.kinds[o], o).toBe(kindsOf(o)[0]);
    }
  });
  it('a place that is false for the question: another place of the same furniture or sign, never the right one said another way', () => {
    for (const R of deals(4, 6000).filter((x) => x.kind === 'place')) {
      const S = R.scene, cap = (w) => w[0].toUpperCase() + w.slice(1);
      const right = R.id === 'whereE' ? C.SPOTS[S.note.spot] : R.id === 'whereK' ? `Next to the ${S.furn}.` : `${cap(S.prep)} the ${S.furn}.`;
      expect(R.a).toBe(right); expect(R.false).not.toBe(right);
      if (R.id === 'whereT' && S.prep === 'next to') expect(R.false).not.toBe(`Next to the ${S.furn}.`);
    }
  });
});

describe('Ask It!: nothing but reading wins', () => {
  it('each question word of a level is the answer equally often, at every place among the buttons', () => {
    C.LEVELS.forEach((L, li) => {
      const D = deals(li, 6000), n = {}, at = {};
      for (const R of D) { n[R.word] = (n[R.word] || 0) + 1; if (R.opts) { const i = R.opts.indexOf(R.a); at[i] = (at[i] || 0) + 1; } }
      for (const w of L.words) expect(n[w] / D.length, `${L.id} ${w}`).toBeCloseTo(1 / L.words.length, 1);
      const places = Object.values(at); if (places.length) for (const x of places) expect(x / D.length, L.id).toBeCloseTo(1 / places.length, 1);
    });
  });
  it('gap levels: the length of the answer and the picture say nothing (level 1: always three words, one thing, nothing beside the furniture)', () => {
    for (const R of deals(0, 3000)) { expect(R.ans.split(' '), R.ans).toHaveLength(3); expect(R.scene.n).toBe(1); expect(R.scene.prep).not.toBe('next to'); expect(R.scene.note).toBeNull(); expect(R.scene.color).toBeTruthy(); }
    for (const R of deals(1, 3000)) { expect([2, 3]).toContain(R.ans.split(' ').length); expect(R.scene.n).toBeGreaterThan(1); expect(R.scene.note).toBeTruthy(); }
  });
  const RUNS = 500, r = seeded(20270102), KIDS = { ...children(C, r), ...heartChildren(C, r) };
  const pass = Object.fromEntries(Object.entries(KIDS).map(([name, child]) => [name, study(C, child, r, RUNS).map((x) => x.pass)]));
  it('a child who knows the question words passes every level in six rounds; one slip in ten still passes', () => {
    expect(pass.knows).toEqual([1, 1, 1, 1, 1]);
    for (const x of pass['knows, one slip in ten']) expect(x).toBeGreaterThan(0.9);
  });
  it.each(['taps blind', 'always the first button', 'always the last button', 'always "Where"', 'the longest', 'the shortest', 'the capital letter first'])('%s: almost never through a level', (name) => {
    pass[name].forEach((x, i) => expect(x, `level ${i + 1}`).toBeLessThan(0.1));
  });
  it('learned by heart without reading: the length of the answer or the picture do not carry a level', () => {
    for (const name of ['by heart: lengthOfAnswer', 'by heart: picture', 'any answer true of the picture']) pass[name].forEach((x, i) => expect(x, `${name}, level ${i + 1}`).toBeLessThan(0.17));
  });
  it('harder with each level: knowing the game up to level k is not enough for level k + 1', () => {
    const upTo = [1, 2, 3, 4].map((k) => pass[k === 1 ? 'knows levels 1 only' : `knows levels 1-${k}`]);
    upTo.forEach((p, i) => { for (let l = 0; l <= i; l++) expect(p[l], `knows ${i + 1}, level ${l + 1}`).toBe(1); });
    expect(upTo[0][1]).toBeLessThan(0.1); expect(upTo[1][2]).toBe(0); expect(upTo[2][3]).toBeLessThan(0.22); expect(upTo[3][4]).toBeLessThan(0.35);
  });
  it('a level has a fair end: six first-try rights, at most nine, ten or eight rounds', () => {
    expect(C.GOAL).toBe(6); expect(C.LEVELS.map((L) => [L.id, L.mode, L.most])).toEqual([['three', 'gap', 9], ['five', 'gap', 9], ['build', 'build', 10], ['many', 'build', 8], ['listen', 'pick', 8]]);
  });
});

describe('Ask It!: texts, words, what is kept', () => {
  it('every interface text in three languages; the meaning of a question word only on its teach card', () => {
    const keys = Object.keys(STRINGS.en).sort();
    for (const l of ['he', 'es']) expect(Object.keys(STRINGS[l]).sort(), l).toEqual(keys);
    for (const l of ['en', 'he', 'es']) for (const k of keys) { if (l === 'en' && /^gloss_/.test(k)) expect(STRINGS.en[k]).toBe(''); else expect(plain(STRINGS[l][k]).trim().length, `${l} ${k}`).toBeGreaterThan(0); }
    for (const L of C.LEVELS) expect(STRINGS.en[`ask_${L.id}`], L.id).toBeTruthy();
    for (const w of C.WORDS) for (const k of [`asks_${w}`, `gloss_${w}`, `so_${C.KIND[w]}`, `is_${C.KIND[w]}`]) expect(k in STRINGS.en, k).toBe(true);
    const used = [...read('game.js').matchAll(/T\('([a-zA-Z_]+)'\)/g)].map((m) => m[1]);
    for (const k of used) expect(k in STRINGS.en, k).toBe(true);
    // what to do never says a question word or its meaning
    for (const l of ['en', 'he', 'es']) for (const k of keys.filter((x) => /^(ask_|sub|tip|look|teachHead)/.test(x))) expect(plain(STRINGS[l][k]), `${l} ${k}`).not.toMatch(/\b(who|what|where|when|how many)\b|מי |איפה|מתי|כמה|quién|dónde|cuándo|cuántos/i);
  });
  it('Hebrew as the owner writes it: plain hyphen, no maqaf, no dash, plural address, every English word in its own left-to-right box', () => {
    for (const [k, v] of Object.entries(STRINGS.he)) {
      expect(v.replace(/׳–(?=[א-ת]׳)/g, ''), k).not.toMatch(/[־—–]/);   // a dash only inside a span of grades (ד׳–ה׳)
      if (k !== 'title') expect(plain(v.replace(/<bdi lang="en" dir="ltr">[^<]*<\/bdi>/g, '')), k).not.toMatch(/[A-Za-z]{2,}/);
      expect(v, k).not.toMatch(/(^|[ .])(הקש|בנה|הסתכל|הקשב)([ .]|$)/);
    }
    expect(STRINGS.he.asks_Who).toBe('ב-<bdi lang="en" dir="ltr">Who</bdi> שואלים על אדם.');
  });
  it('no body-part word and no weapon in anything the game shows or says', () => {
    const bad = /\b(head|hair|eye|ear|nose|mouth|face|hand|arm|leg|foot|feet|finger|toe|knee|tooth|teeth|body|skin|gun|knife|sword|bomb|shoot|kill|fight)s?\b/i;
    for (const s of C.says()) expect(s).not.toMatch(bad);
  });
  it('kept on the device: one key, the stars of each level and the teach cards seen; counted: the four names every game has', () => {
    const js = read('game.js');
    expect([...js.matchAll(/localStorage\.(setItem|getItem)\(\s*([^,)]+)/g)].map((m) => m[2].trim()).filter((k) => k !== "'cde_internal'")).toEqual(['KEY', 'KEY']);
    expect(js).toMatch(/KEY = 'cde_ai_best'/);
    expect([...new Set([...js.matchAll(/beacon\('(\w+)'\)/g)].map((m) => m[1]))].sort()).toEqual(['g_cmp', 'g_lvl', 'g_open', 'g_start']);
    expect(js + read('core.js') + read('art.js')).not.toMatch(/speechSynthesis|SpeechSynthesisUtterance|sessionStorage|document\.cookie|fetch\(/);
    expect(GE_GAMES).toContain('ask-it');
  });
  it('the Spanish rule page is linked only when the Spanish rule pages are on: one switch, the same value as the grammar engine', () => {
    const mine = read('game.js').match(/^var ES_PAGES=(true|false);/m)[1], theirs = readFileSync(join(ROOT, 'public/games/grammar-engine.js'), 'utf8').match(/^var ES_PAGES=(true|false);/m)[1];
    expect(mine).toBe(theirs);
  });
  it('on the site: the list of games, the hub with its true grades, the page with the number of levels the game has', () => {
    expect(SPOTLIGHT_GAMES.find((g) => g.id === 'ask-it').name).toBe('Ask It!');
    expect(GAME_HUB['ask-it'].grades).toEqual([4, 5]); expect(GAME_HUB['ask-it'].hard).toBe(4); expect(GAME_HUB['ask-it'].since).toMatch(/^2027-\d\d-\d\d$/);
    const html = read('index.html');
    expect(html).toContain(`${C.LEVELS.length} levels`); expect(html).toContain('<title>Question Words Game for Kids: Ask It! | Children Do English</title>');
    expect(html).not.toMatch(/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)/); expect(html).not.toMatch(/native speaker|recorded voice/i); expect(html).toContain('computer-generated');
    expect(html).not.toMatch(/\p{Extended_Pictographic}/u); expect(read('l10n.js') + read('core.js') + read('art.js')).not.toMatch(/\p{Extended_Pictographic}/u);
    for (const p of ['who', 'where', 'how-many']) expect(existsSync(join(DIR, 'img', `${p}.webp`)), p).toBe(true);
  });
});

describe('Ask It!: the pictures', () => {
  const box = { window: {} }; box.window.window = box.window; const ctx = vm.createContext(box.window);
  for (const f of ['ask-it/core.js', 'three-blue-cats/art.js', 'who-is-it/art.js', 'ask-it/art.js']) vm.runInContext(readFileSync(join(ROOT, 'public/games', f), 'utf8'), ctx);
  const A = box.window.AI_ART;
  it('every room is drawn from the site\'s own drawings: one svg, the name of the child, as many things as the answer says', () => {
    const rooms = [...C.WORDS.map((w) => C.teach(w).scene), ...[0, 1, 2, 3, 4].flatMap((li) => deals(li, 300).map((R) => R.scene))];
    for (const S of rooms) {
      const svg = A.scene(S);
      expect(svg).toMatch(/^<svg viewBox="0 (0 360 200|40 360 160)"/); expect(svg).not.toMatch(/undefined|NaN|<image|href=|\p{Extended_Pictographic}/u);
      expect(svg).toContain(`>${C.KIDS[S.kid]}</text>`);
      if (S.note) expect(svg).toContain(S.note.day ? `>${S.note.day}</text>` : `>${C.HOURS.indexOf(S.note.hour) + 2}:00</text>`);
      expect(svg.split(vm.runInContext(`TBC_ART.draw(${JSON.stringify(S.thing)}, ${JSON.stringify(S.color || undefined)})`, ctx).slice(60, 200)).length - 1, JSON.stringify(S)).toBe(S.n);
    }
  });
});

describe('Ask It!: the clips', () => {
  const REC = JSON.parse(readFileSync(join(ROOT, 'scripts/ask-it-audio.json'), 'utf8'));
  it('every question, every answer and every question word has one clip, in the site\'s licensed computer voice, heard back word for word', () => {
    const texts = C.says(), slugs = texts.map((t) => C.slug(t));
    expect(new Set(slugs).size).toBe(texts.length); expect(REC.voice).toBe('en_GB-jenny_dioco-medium');
    expect(readdirSync(join(DIR, 'audio')).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)).sort()).toEqual(slugs.slice().sort());
    expect(Object.keys(REC.clips).sort()).toEqual(slugs.slice().sort());
    texts.forEach((t, i) => {
      const c = REC.clips[slugs[i]]; expect(c.text).toBe(t); expect(c.heard, t).toBe(true);
      expect(createHash('sha1').update(readFileSync(join(DIR, 'audio', `${slugs[i]}.mp3`))).digest('hex'), t).toBe(c.sha1);
    });
  });
  it('the generator uses the site voice only and never calls it anything but a computer voice', () => {
    const py = readFileSync(join(ROOT, 'scripts/ask-it-audio.py'), 'utf8');
    expect(py).toContain('site_voice.SITE_VOICE'); expect(py).not.toMatch(/amy|lessac|hfc_female|ryan|native/i);
  });
});

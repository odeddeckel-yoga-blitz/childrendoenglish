// Am, Is or Are? and Have or Has? (grades 4-5). What grammarItems, grammarCheats and grammarPlay do not ask of them:
//  1. every sentence, every button: the rule (scripts/grammar-gate.mjs ruleAnswer, which knows only its own word lists) names
//     exactly one button as right, and it is the one the game marks;
//  2. pretend children. One reads no English and tries every trick a non-reader has; she must stay at chance and almost never
//     finish a level. One knows the rule and is right every time. And children who know the rule only as far as level k: they
//     must get through levels 1..k and fail at k+1, which is what "each level is harder" means here;
//  3. a picture never stands for one answer;
//  4. the texts: every string is used, none is missing, none carries a fault the first three grammar games were told about;
//     no word for a part of the body; in Hebrew no maqaf, and English only inside <bdi dir="ltr">.
// BEHAVE=1 prints the numbers.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import process from 'node:process';
import vm from 'node:vm';
import { itemProblems, ruleAnswer } from '../../scripts/grammar-gate.mjs';
import { loadBank, GRAMMAR_GAMES, seeded } from '../../scripts/grammar-sentences.mjs';
import { GRAMMAR_TOPICS, UI } from '../../scripts/build-grammar-pages.mjs';

vi.setConfig({ testTimeout: 60000 });   // tens of thousands of dealt rounds
const GAMES = ['am-is-are', 'have-or-has'].filter((g) => GRAMMAR_GAMES.includes(g));
const file = (f) => readFileSync(f, 'utf8'), game = (f) => file(`public/games/${f}`);
const strings = (g) => { const box = { window: {} }; vm.runInNewContext(game(`${g}/l10n.js`), box); return box.window.CDE_STRINGS; };
const [, GOAL] = game('grammar-engine.js').match(/var GOAL=(\d+), MOST=(\d+);/).map(Number);
const say = (line) => { if (process.env.BEHAVE) process.stderr.write(`${line}\n`); };
const pct = (x) => `${(100 * x).toFixed(0)}%`;
const N = 20000;
const deals = (L, seed) => { const rnd = seeded(seed); return Array.from({ length: N }, () => L.deal(rnd)); };
/** The chance to finish a level (GOAL rounds right at the first tap within `most` rounds) for a child who is right with chance p. */
function done(p, most) {
  const C = (n, k) => { let c = 1; for (let i = 1; i <= k; i++) c = c * (n - k + i) / i; return c; };
  let sum = 0; for (let k = GOAL; k <= most; k++) sum += C(most, k) * p ** k * (1 - p) ** (most - k); return sum;
}
const share = (rounds, child) => { const rnd = seeded(77); let ok = 0; for (const r of rounds) if (child(r, rnd) === r.a) ok++; return ok / rounds.length; };
const rule = (r) => ruleAnswer(r.kind, { s: r.s, o: r.opts }).a;
const guess = (r, rnd, among = r.opts) => among[Math.floor(rnd() * among.length)];
const picture = (r) => r.pic || r.pics.slice().sort().join('+');
const before = (r) => r.s.split('___')[0].trim().toLowerCase(), lastWord = (r) => before(r).split(' ').pop();

describe('one right button in every sentence, by the rule alone', () => {
  it.each(GAMES)('%s: every sentence with every button', (g) => {
    const bank = loadBank(g), bad = []; let n = 0;
    for (const P of bank.paper) for (const x of P.items) {
      n++;
      const right = x.o.filter((o) => itemProblems(P.kind, P.mode, { ...x, a: o }).length === 0);
      if (right.length !== 1 || right[0] !== x.a) bad.push(`${x.s} → rule: ${right.join(' / ') || 'none'}, game: ${x.a}`);
    }
    expect(bad).toEqual([]); expect(n).toBeGreaterThan(100);
    // and nothing is dealt that is not on these lists
    const all = new Set(bank.paper.flatMap((P) => P.items.map((x) => `${x.s}|${x.a}`)));
    for (const L of bank.levels) for (const r of deals(L, 31).slice(0, 3000)) expect(all.has(`${r.s}|${r.a}`), r.s).toBe(true);
  });
  it('the rule refuses what it cannot judge: "She ___ a dog." (she can be the dog), "They ___ two balls.", an unknown word, "am" that is no button', () => {
    const o = ['have', 'has', 'is', 'are'], why = (s) => ruleAnswer('have', { s, o }).no || '';
    expect(ruleAnswer('have', { s: 'Tom ___ a dog.', o }).a).toBe('has');
    expect(ruleAnswer('have', { s: 'She ___ two cats.', o }).a).toBe('has');
    expect(why('She ___ a dog.')).toMatch(/good English here too/);
    expect(why('He ___ a robot.')).toMatch(/neither on the list/);   // "He is a robot" is true of a robot
    expect(ruleAnswer('have', { s: 'The kite ___ a toy.', o }).a).toBe('is'); expect(why('Tom ___ a toy.')).toMatch(/is not what tom is/);
    expect(ruleAnswer('have', { s: 'The cake ___ three candles.', o }).a).toBe('has');
    expect(why('They ___ two balls.')).toMatch(/good English here too/);
    expect(why('Tom ___ a sister.')).toMatch(/neither on the list/);
    expect(why('I ___ at home.')).toMatch(/"am" is not a button/);
    expect(ruleAnswer('be', { s: 'Tom and I ___ at school.', o: ['am', 'is', 'are'] }).a).toBe('are');
    expect(ruleAnswer('be-ans', { s: 'Are you at home? No, I ___.', o: ['am', 'am not', 'are', "aren't"] }).a).toBe('am not');
    expect(ruleAnswer('be-ans', { s: 'Is Anna at home? Yes, he ___.', o: ['is', "isn't", 'are', "aren't"] }).no).toMatch(/needs "she"/);
    expect(ruleAnswer('be-q', { s: '___ the cats hungry?', o: ['Am', 'Is', 'Are'] }).a).toBe('Are');
  });
});

// ---- the child who reads no English ----
const top = (count) => Object.keys(count).sort((a, b) => count[b] - count[a]);
function learned(rounds, feature) {
  const seen = {}, all = {};
  for (const r of rounds) { const k = feature(r); (seen[k] = seen[k] || {})[r.a] = (seen[k][r.a] || 0) + 1; all[r.a] = (all[r.a] || 0) + 1; }
  const rank = top(all);
  return (r) => top(seen[feature(r)] || {}).find((a) => r.opts.includes(a)) ?? rank.find((a) => r.opts.includes(a)) ?? r.opts[0];
}
const set = (r) => r.opts.slice().sort().join('|');
function noEnglish(L) {
  const study = deals(L, 7), play = deals(L, 8); let last = '';
  const tricks = {
    'the first button': (r) => r.opts[0], 'the last button': (r) => r.opts.at(-1), 'the second button': (r) => r.opts[1],
    'the same word every time': learned(study, () => ''),
    'the longest': (r) => r.opts.reduce((b, x) => (x.length > b.length ? x : b)), 'the shortest': (r) => r.opts.reduce((b, x) => (x.length < b.length ? x : b)),
    'what was right last time': (r) => { const a = r.opts.includes(last) ? last : r.opts[0]; last = r.a; return a; },
    'the buttons by heart': learned(study, set), 'the picture and the buttons by heart': learned(study, (r) => picture(r) + set(r)),
    // "Is she ...? Yes, she ___": a word that is in the sentence already
    'a word that is in the sentence': (r) => r.opts.find((o) => new RegExp(`(^|[^a-z'])${o}([^a-z']|$)`, 'i').test(r.s.replace('___', ' '))) ?? r.opts[0],
    'how long the sentence is': learned(study, (r) => `${r.s.split(' ').length}${set(r)}`),
    // not a blind trick, it needs three English words, but it is one: "a / two / three after the gap means have or has"
    'a, two or three after the gap': (r, rnd) => (r.opts.includes('have') ? guess(r, rnd, /^ ?(a|two|three) /.test(r.s.split('___')[1]) ? ['have', 'has'] : ['is', 'are']) : r.opts[0]),
  };
  const hits = Object.fromEntries(Object.entries(tricks).map(([k, f]) => [k, share(play, f)]));
  return { hits, chance: play.reduce((s, r) => s + 1 / r.opts.length, 0) / play.length };
}
describe('a child who reads no English does not beat chance', () => {
  for (const g of GAMES) loadBank(g).levels.forEach((L, i) => it(`${g}, level ${i + 1}`, () => {
    const { hits, chance } = noEnglish(L), BY_HEART = 'the picture and the buttons by heart', best = Object.keys(hits).filter((k) => k !== BY_HEART && k !== 'a, two or three after the gap').sort((a, b) => hits[b] - hits[a])[0];
    say(`${g} ${i + 1}: no English: chance ${pct(chance)}, best trick ${pct(hits[best])} (${best}), level done ${(100 * done(hits[best], L.most)).toFixed(1)}%; picture ${pct(hits['the picture and the buttons by heart'])}, copy ${pct(hits['a word that is in the sentence'])}, a/two/three ${pct(hits['a, two or three after the gap'])}`);
    for (const [k, p] of Object.entries(hits)) {
      // The picture learned by heart with the buttons: a place goes with some answers more often than with others ("Am I late
      // for school?"), and in Have or Has? a place goes with "is" and "are" only. It never leaves fewer than two answers.
      const most = k === BY_HEART ? 0.5 : k === 'a, two or three after the gap' ? 0.55 : chance + 0.05;
      expect(p, k).toBeLessThan(most);
    }
    expect(done(hits[best], L.most), 'a level done without reading').toBeLessThan(0.16);
    expect(done(hits[BY_HEART], L.most), 'a level done with every picture learned by heart').toBeLessThan(0.4);
  }));
  it('this check finds a level where a trick works: the short answers alone, where the verb of the question can be copied', () => {
    const bank = loadBank('am-is-are'), yes = bank.paper.find((P) => P.id === 'ans').items.filter((x) => / Yes, /.test(x.s));
    const L = { most: 10, deal: (rnd) => { const x = yes[Math.floor(rnd() * yes.length)]; return { s: x.s, a: x.a, opts: x.o, pic: 'x' }; } };
    const { hits, chance } = noEnglish(L);
    expect(hits['a word that is in the sentence']).toBe(1); expect(chance).toBe(0.25);
  });
});

// ---- children who know the rule, all of it or the first levels of it ----
const BE = { i: 'am', you: 'are', he: 'is', she: 'is', it: 'is', we: 'are', they: 'are' };
const HAVE = { i: 'have', you: 'have', we: 'have', they: 'have', he: 'has', she: 'has', it: 'has' };
const copyVerb = (r) => r.opts.find((o) => r.s.toLowerCase().startsWith(`${o} `));
// Have or Has?: "a kite", "two cats" → something somebody has; everything else says what or where somebody is
const owned = (r) => /^(a|two|three) /.test(r.s.split('___ ')[1]) && !/ (toy|pet)\.$/.test(r.s);   // "The kite is a toy." says what it is
const family = (r, isHave) => (isHave ? ['have', 'has'] : ['is', 'are']);
const STAGES = {
  'am-is-are': [
    ['knows I am / he is / they are by the word in front of the gap', (r, rnd) => (r.kind === 'be' && BE[lastWord(r)]) || guess(r, rnd)],
    ['also finds who the sentence is about (names, nouns, "Tom and I")', (r, rnd) => (r.kind === 'be' ? rule(r) : guess(r, rnd))],
    ['also knows the short forms; in a short answer she repeats the verb of the question', (r, rnd) => (['be', 'be-short', 'be-not'].includes(r.kind) ? rule(r) : (r.kind === 'be-ans' && copyVerb(r)) || guess(r, rnd))],
    ['knows all of it', rule],
  ],
  'have-or-has': [
    ['knows have / has and is / are with I, you, he, she, it, we, they', (r, rnd) => { const f = family(r, owned(r)), t = owned(r) ? HAVE : BE; return before(r).includes(' ') || !t[before(r)] ? guess(r, rnd, f) : t[before(r)]; }],
    ['also knows names and nouns, by the word in front of the gap; an age is something you have (as in Spanish)', (r, rnd) => {
      const isHave = owned(r) || /years old/.test(r.s), f = family(r, isHave), w = lastWord(r);
      if (w === 'i') return isHave ? 'have' : guess(r, rnd, f);
      const many = / and /.test(before(r)) ? w !== 'i' : BE[w] ? BE[w] === 'are' : /s$/.test(w);
      return f[isHave ? (many ? 0 : 1) : (many ? 1 : 0)];
    }],
    ['knows all of it', rule],
  ],
};
describe('a child who knows the rule passes; one who knows it up to level k gets through k levels and fails the next', () => {
  it.each(GAMES)('%s', (g) => {
    const levels = loadBank(g).levels, rounds = levels.map((L) => deals(L, 19)), stages = STAGES[g];
    expect(stages).toHaveLength(levels.length);
    stages.forEach(([name, child], k) => {
      const p = rounds.map((r) => share(r, child));
      say(`${g}: child ${k + 1} (${name}): right ${p.map(pct).join(' / ')}, level done ${p.map((x, i) => pct(done(x, levels[i].most))).join(' / ')}`);
      for (let i = 0; i <= k; i++) expect(p[i], `${name}: level ${i + 1}`).toBe(1);
      if (k + 1 < levels.length) { expect(p[k + 1], `${name}: level ${k + 2} must need more`).toBeLessThan(0.72); expect(done(p[k + 1], levels[k + 1].most)).toBeLessThan(0.88); }
    });
    // and a child who is right three times in four gets through every level at the first go, nine times in ten
    for (const L of levels) expect(done(0.75, L.most)).toBeGreaterThan(0.9);
  });
});

describe('a picture never stands for one answer', () => {
  it.each(GAMES)('%s: every picture of a level stands beside at least two right answers', (g) => {
    loadBank(g).levels.forEach((L, i) => {
      const by = {}; for (const r of deals(L, 5)) (by[picture(r)] = by[picture(r)] || new Set()).add(r.a);
      expect(Object.keys(by).length, `level ${i + 1}`).toBeGreaterThanOrEqual(4);
      for (const [p, a] of Object.entries(by)) expect(a.size, `level ${i + 1}: ${p} → ${[...a]}`).toBeGreaterThanOrEqual(2);
    });
  });
});

describe('the texts', () => {
  const engine = game('grammar-engine.js');
  const topicOf = (g) => GRAMMAR_TOPICS.find((t) => t.game === g);
  // everything a child, a parent or a search engine reads about the game
  const everything = (g) => {
    const S = strings(g), t = topicOf(g), lines = (f) => file(f).split('\n').filter((l) => l.includes(`'${g}'`)).join('\n');
    return { sentences: loadBank(g).says().join('\n'), strings: JSON.stringify(S), page: game(`${g}/index.html`), topic: JSON.stringify([t.en, t.he, t.es, UI.en.taskB[g], UI.he.taskB[g], UI.es.taskB[g]]),
      lists: ['src/data/gameHub.js', 'public/games/next-game.js', 'scripts/hub/game-cards.mjs', 'scripts/generate-seo-pages.js', 'scripts/build-es-hub.mjs'].map(lines).join('\n') };
  };
  it.each(GAMES)('%s: every string is used by the engine or the page, and the engine asks for none that is missing', (g) => {
    const S = strings(g), keys = Object.keys(S.en), bank = loadBank(g);
    const used = new Set([...(engine + game(`${g}/index.html`)).matchAll(/T\('([a-zA-Z_]+)'\)|T\([^()]*\?'([a-zA-Z]+)':'([a-zA-Z]+)'\)|data-l10n="(\w+)"/g)].flatMap((m) => m.slice(1)).filter(Boolean));
    for (const L of bank.levels) used.add(`ask_${L.id}`);
    used.add('title');   // the name in the browser tab (cde-l10n.js)
    expect(keys.filter((k) => !used.has(k)), 'a string nobody shows').toEqual([]);
    expect([...used].filter((k) => !keys.includes(k) && !['thisOne', 'picture', 'findWho'].includes(k)), 'a string that is missing').toEqual([]);
    for (const l of ['he', 'es']) expect(Object.keys(S[l]).sort(), l).toEqual([...keys].sort());
    expect(S.en.endSome).toContain({ 3: 'three', 4: 'four' }[bank.levels.length]);
  });
  it.each(GAMES)('%s: what the first three grammar games were told: the right sentence is not behind "Not quite", no stiff "Let us", and the page promises what the levels do', (g) => {
    const S = strings(g), html = game(`${g}/index.html`), n = loadBank(g).levels.length;
    expect(S.en.notQuite).toBe('The right sentence:'); expect(S.he.notQuite).toBe('המשפט הנכון:'); expect(S.es.notQuite).toBe('La frase correcta:');
    expect(S.en.onceMore).not.toMatch(/Let us/); expect(S.he.look).not.toMatch(/לא זה\./);
    for (let i = 1; i <= n; i++) expect(html, `level ${i}`).toContain(`Level ${i}:`);
    expect(html).not.toContain(`Level ${n + 1}`); expect(html).toMatch(new RegExp(`${n} levels`));
    expect(html + JSON.stringify(S)).not.toMatch(/native|real (voice|person)|improve|guarantee|proven|דובר|מובטח|nativ[oa]/i);
  });
  it.each(GAMES)('%s: no word for a part of the body, in English, Hebrew or Spanish', (g) => {
    const EN = /\b(hair|eyes?|ears?|nose|mouth|hands?|arms?|legs?|foot|feet|head|face|fingers?|toes?|tooth|teeth|knees?|neck|shoulders?|lips?|tongue|tummy|stomach|tail|paws?)\b/i;
    const HE = /שיער|שערות|עיניים|אוזן|אוזניים|ידיים|רגליים|אצבע|שיניים|ברכיים|כתפיים|לשון|בטן|זנב|(^|[^א-ת])(עין|יד|רגל|ראש|שן|אף|פה)([^א-ת]|$)/;
    const ES = /\b(pelo|ojos?|orejas?|nariz|boca|manos?|brazos?|piernas?|pies?|cabeza|cara|dedos?|dientes?|rodillas?|cuello|hombros?|lengua|barriga|cola)\b/i;
    for (const [where, text] of Object.entries(everything(g))) {
      const bare = text.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<head>[\s\S]*?<\/head>/, ' ').replace(/<[^>]+>/g, ' ');
      for (const re of [EN, HE, ES]) expect(bare.match(re)?.[0], where).toBeUndefined();
    }
    expect('She has red hair.').toMatch(EN); expect('יש לה יד אחת').toMatch(HE); expect('tiene dos manos').toMatch(ES);
  });
  it.each(GAMES)('%s: Hebrew has no maqaf, and English inside Hebrew is isolated left to right', (g) => {
    const all = everything(g), S = strings(g).he, t = topicOf(g).he;
    for (const [where, text] of Object.entries(all)) expect(text, where).not.toMatch(/־/);
    const outside = (html) => html.replace(/<bdi dir="ltr"( lang="en")?>[\s\S]*?<\/bdi>/g, ' ').replace(/<[^>]+>/g, ' ');
    for (const [k, v] of Object.entries(S)) if (k !== 'title') expect(outside(v).match(/[A-Za-z]{2,}/)?.[0], `game ${k}`).toBeUndefined();
    for (const line of [t.h1, ...t.rule, ...(t.gloss || []).map((x) => x[1]), UI.he.taskB[g]]) expect(outside(line).match(/[A-Za-z]{2,}/)?.[0], line).toBeUndefined();
    expect(outside('עם <bdi dir="ltr">I</bdi> אומרים am')).toMatch(/am/);
    // plain hyphen after a Hebrew letter in front of English or a bracket, as the owner decided
    expect(JSON.stringify([S, t])).not.toMatch(/[א-ת] - [A-Za-z<]/);
  });
});

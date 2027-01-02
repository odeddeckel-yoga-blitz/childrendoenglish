// The English must be needed in the three grammar games. Here "children" who read nothing play tens of thousands of rounds: they
// always tap the same place, always the same word, the longest or the shortest, the last answer again, or what is right most often
// for these buttons, this picture or this sentence. None may be right clearly more often than a blind tap, and none may finish a
// level more than now and then. In the first version of the games (November) every one of them finished every level, because a
// wrong tap went on to the next round too, and in four of the nine levels the buttons alone gave every answer away: 100% of the
// rounds with "is it was or were" (the third word told), "always the word with -ed", "him, he, her", and the find-the-words level.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import process from 'node:process';
import { loadBank, GRAMMAR_GAMES, seeded } from '../../scripts/grammar-sentences.mjs';

const engine = readFileSync('public/games/grammar-engine.js', 'utf8');
const [, GOAL, MOST] = engine.match(/var GOAL=(\d+), MOST=(\d+);/).map(Number);
const N = 24000;
const set = (r) => r.opts.slice().sort().join('|');
const top = (count) => Object.keys(count).sort((a, b) => count[b] - count[a]);

/** What is right most often for a feature of the round, learned from other rounds than the ones it is tried on. */
function learned(rounds, feature) {
  const seen = {}, all = {};
  for (const r of rounds) { const k = feature(r); (seen[k] = seen[k] || {})[r.a] = (seen[k][r.a] || 0) + 1; all[r.a] = (all[r.a] || 0) + 1; }
  const rank = top(all);
  return (r) => top(seen[feature(r)] || {}).find((a) => r.opts.includes(a)) ?? rank.find((a) => r.opts.includes(a)) ?? r.opts[0];
}
function cheats(deal, seed = 7) {
  const rnd = seeded(seed), study = Array.from({ length: N }, () => deal(rnd)), play = Array.from({ length: N }, () => deal(rnd));
  let last = '';
  const how = {
    'the same place': [0, 1, 2, 3, 4].map((k) => (r) => r.opts[Math.min(k, r.opts.length - 1)]),
    'the same word': [learned(study, () => '')],
    'the longest': [(r) => r.opts.reduce((b, x) => (x.length > b.length ? x : b))],
    'the shortest': [(r) => r.opts.reduce((b, x) => (x.length < b.length ? x : b))],
    'the last answer again': [(r) => (r.opts.includes(last) ? last : r.opts[0])],
    'the buttons alone': [learned(study, set)],
    'the sentence never changes': [learned(study, (r) => (r.mode === 'find' ? r.s : r.mode === 'pick' ? set(r) : ''))],
  };
  const hits = {};
  for (const [name, tries] of Object.entries(how)) hits[name] = Math.max(...tries.map((f) => { let ok = 0; for (const r of play) { if (f(r) === r.a) ok++; last = r.a; } return ok / play.length; }));
  return hits;
}
/** How often a level gets done when each round is right with this chance: GOAL right first taps in at most `most` rounds. */
function done(p, most, tries = 20000) {
  const rnd = seeded(3); let n = 0;
  for (let t = 0; t < tries; t++) { let good = 0; for (let i = 0; i < most && good < GOAL; i++) if (rnd() < p) good++; if (good >= GOAL) n++; }
  return n / tries;
}

describe('no level can be won without reading', () => {
  for (const game of GRAMMAR_GAMES) loadBank(game).levels.forEach((L, i) => {
    it(`${game}, level ${i + 1}`, () => {
      const rnd = seeded(5), n = Math.min(...Array.from({ length: 300 }, () => L.deal(rnd).opts.length)), blind = 1 / n;
      const hits = cheats(L.deal), best = Math.max(...Object.values(hits)), won = done(best, L.most || MOST);
      if (process.env.CHEATS) process.stderr.write(`${game} ${i + 1}: blind ${(100 * blind).toFixed(0)}%, best ${(100 * best).toFixed(0)}% (${Object.keys(hits).find((k) => hits[k] === best)}), level done ${(100 * won).toFixed(1)}%` + "\n");
      for (const [name, p] of Object.entries(hits)) expect(p, name).toBeLessThan(blind + 0.03);
      expect(won, 'a level done without reading').toBeLessThan(0.12);
      // and a child who reads most of it gets through at the first go
      expect(done(0.75, L.most || MOST)).toBeGreaterThan(0.9);
    });
  });
});

// Who has learned the buttons by heart and looks only at the picture still needs the sentence (or, in Where Is It?, has to look
// WHERE the thing is, not just which furniture there is): at most every second round, a level done at most now and then.
describe('the picture alone does not tell the answer', () => {
  const picture = { 'where-is-it': (r) => (r.mode === 'gap' ? r.scene.ref : r.mode === 'say' ? r.scene.ref + r.scene.ref2 : ''), 'pronoun-swap': (r) => (r.pics || []).slice().sort().join(), 'yesterday-i': (r) => r.pic,
    'am-is-are': (r) => r.pic || r.pics.slice().sort().join(), 'have-or-has': (r) => r.pic || r.pics.slice().sort().join() };
  for (const game of GRAMMAR_GAMES) loadBank(game).levels.forEach((L, i) => it(`${game}, level ${i + 1}`, () => {
    const rnd = seeded(9), f = learned(Array.from({ length: N * 2 }, () => L.deal(rnd)), (r) => picture[game](r) + set(r)); let ok = 0;
    for (let k = 0; k < N; k++) { const r = L.deal(rnd); if (f(r) === r.a) ok++; }
    if (process.env.CHEATS) process.stderr.write(`${game} ${i + 1}: picture ${(100 * ok / N).toFixed(0)}%` + "\n");
    expect(ok / N).toBeLessThan(0.55);
  }));
});

describe('level 2 of Where Is It?', () => {
  it('no piece of furniture stands for one word: a box is not always "in", a sofa not always "behind"', () => {
    const { deal } = loadBank('where-is-it').levels[1], rnd = seeded(13), seen = {};
    for (let k = 0; k < N; k++) { const r = deal(rnd), c = (seen[r.scene.ref] = seen[r.scene.ref] || {}); c[r.a] = (c[r.a] || 0) + 1; }
    expect(Object.keys(seen).sort()).toEqual(['bed', 'box', 'chair', 'sofa', 'table']);
    for (const [ref, c] of Object.entries(seen)) expect(Math.max(...Object.values(c)) / Object.values(c).reduce((x, y) => x + y), ref).toBeLessThan(0.55);
  });
});

describe('these checks find a game that can be won without reading', () => {
  const one = (rnd, l) => l[Math.floor(rnd() * l.length)];
  // a real shuffle with the seeded numbers: sort() with a random answer comes out differently in every version of Node
  const mix = (rnd, l) => { const b = l.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const round = (a, opts, rnd) => ({ mode: 'gap', s: 'x', a, opts: mix(rnd, opts) });
  it('always the -ed word (level 3 of Yesterday I as it was)', () => {
    const h = cheats((rnd) => { const v = one(rnd, [['stopped', 'stop', 'stops'], ['hopped', 'hop', 'hops'], ['dropped', 'drop', 'drops']]); return round(v[0], v, rnd); });
    expect(h['the buttons alone']).toBe(1); expect(h['the longest']).toBe(1); expect(h['the same place']).toBeLessThan(0.4);
  });
  it('was / were with "am" or "are" as the third word (level 2 as it was)', () => {
    expect(cheats((rnd) => one(rnd, [() => round('was', ['was', 'were', 'am'], rnd), () => round('were', ['was', 'were', 'are'], rnd)])())['the buttons alone']).toBeGreaterThan(0.99);
  });
  it('the answer on one place more often than on the others', () => {
    expect(cheats((rnd) => ({ mode: 'gap', s: 'x', a: 'in', opts: rnd() < 0.5 ? ['in', 'on', 'under'] : ['on', 'in', 'under'] }))['the same place']).toBeGreaterThan(0.45);
  });
  it('a level that is done after six rounds, right or wrong', () => { expect(done(1, 6)).toBe(1); expect(done(0.75, MOST)).toBeGreaterThan(done(0.33, MOST) * 4); });
});

// Robot Chef (/games/robot-chef/): every order a child can build must be right English, must be drawn and must get an answer;
// every request must be solvable with the words on its tray; the later requests must not use the robot's own words; every
// spoken thing needs a clip in the one voice; no emoji. Played with the real page: robotChefPlay.test.js.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import process from 'node:process';
import { WORDS } from '../data/words';
import { CLIP_V } from '../data/clipVersions.js';

const ROOT = process.cwd();
const DIR = path.join(ROOT, 'public/games/robot-chef');
const read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const win = {};
for (const f of ['data.js', 'core.js', 'art.js', 'kids.js', 'l10n.js']) new Function('window', read(f))(win);
const { RC_DATA: D, RC_CORE: C, RC_ART: A, RC_KIDS: KIDS, CDE_STRINGS: STR } = win;
const rounds = D.LEVELS.flatMap((l, i) => l.rounds.map((r, j) => ({ ...r, l: i, j, lvl: l, name: `${l.id} ${j + 1}: ${r.say}` })));
const FOODS = Object.keys(D.FOODS);

// Written out by hand, not taken from data.js: a mistake there must not teach the test the same mistake.
const COUNTED = {
  tomato: 'tomatoes', egg: 'eggs', banana: 'bananas', apple: 'apples', carrot: 'carrots', potato: 'potatoes', onion: 'onions', fish: 'fish', cucumber: 'cucumbers',
  strawberry: 'strawberries', lemon: 'lemons', cake: 'cakes', cookie: 'cookies', pizza: 'pizzas', mushroom: 'mushrooms', 'ice cream': 'ice creams',
};
const MEASURED = {
  bread: 'slices of bread', cheese: 'pieces of cheese', milk: 'glasses of milk', rice: 'bowls of rice', flour: 'cups of flour', honey: 'spoons of honey', soup: 'bowls of soup', water: 'glasses of water', chocolate: 'pieces of chocolate',
};
const AN = ['egg', 'apple', 'onion', 'ice cream'];
const WHERE = ['on the plate', 'in the bowl', 'on the bread', 'in the pan', 'in the oven', 'on the oven', 'in the fridge', 'on the fridge', 'on the cake', 'in the cake', 'on the pizza', 'on the robot'];
const phrase = (f, det, many) => {
  if (det === 'two' || det === 'three') return `${det} ${COUNTED[f] || MEASURED[f]}`;
  if (det === 'the') return `the ${many && COUNTED[f] ? COUNTED[f] : f}`;
  if (MEASURED[f]) return `some ${f}`;
  return det === 'a' ? `${AN.includes(f) ? 'an' : 'a'} ${f}` : `some ${COUNTED[f]}`;
};
const PLACES = WHERE.map((w) => { const [prep, , at] = w.split(' '); return { prep, at }; });
const allOrders = () => {
  const out = [];
  for (const act of D.ACTS) {
    if (act === 'open') { for (const at of Object.keys(D.PLACES)) out.push({ act, at }); continue; }
    for (const food of FOODS) for (const det of act === 'mix' || act === 'eat' ? ['the'] : D.DETS) for (const w of act === 'put' || act === 'pour' ? PLACES : [{}]) out.push({ act, food, det: det === 'a' && MEASURED[food] ? 'some' : det, ...w });
  }
  return out;
};
const play = (list, K = C.empty()) => { for (const s of list) { const o = C.parse(s); K = C.run(K, { act: o.act[0], det: o.det, food: o.food?.[0], prep: o.prep?.[0], at: o.at?.[0] }).K; } return K; };

describe('Robot Chef words', () => {
  it('25 foods, all of them our own words; 9 actions, 5 "how many" words, 9 places in 12 ways', () => {
    const ours = new Set(WORDS.map((w) => w.word));
    expect(FOODS.length).toBe(25);
    expect(FOODS.filter((f) => !ours.has(f))).toEqual([]);
    expect(FOODS.slice().sort()).toEqual([...Object.keys(COUNTED), ...Object.keys(MEASURED)].sort());
    expect(D.PAGES.flat().sort()).toEqual(FOODS.slice().sort());
    expect([D.ACTS.length, D.DETS.length, Object.keys(D.PLACES).length]).toEqual([9, 5, 9]);
    expect(C.wheres().sort()).toEqual(WHERE.slice().sort());
  });
  it('every food is drawn whole, cut, cooked, three at once, wet and dirty, and each looks different', () => {
    for (const f of FOODS) {
      const pics = [{}, D.FOODS[f].nocut ? null : { cut: 1 }, { n: 3 }, { wet: 1 }, { dirty: 1 }, { cook: 1 }].filter(Boolean).map((s) => A.food({ f, n: 1, at: 'plate', ...s }, '', false));
      expect(pics.join(''), f).not.toMatch(/undefined|NaN/);
      expect(new Set(pics).size, f).toBe(pics.length);
    }
    expect(KIDS.length).toBe(8);
  });
});

describe('the English of every possible order', () => {
  it('article, plural, "two slices of bread", place and full stop are right in every order', () => {
    const bad = []; let n = 0;
    for (const P of allOrders()) for (const seq of [undefined, 'first', 'then']) for (const many of [false, true]) {
      n++;
      const K = many && P.food ? { items: [{ id: 1, f: P.food, n: 2, at: 'counter' }], open: '', id: 1 } : C.empty();
      const base = P.act === 'open' ? `open the ${P.at}` : `${P.act} ${phrase(P.food, P.det, many && !(P.food === P.at))}${P.at ? ` ${P.prep} the ${P.at}` : ''}`;
      const s = (seq ? `${seq} ` : '') + base, want = `${s[0].toUpperCase()}${s.slice(1)}.`, got = C.sentence({ ...P, seq }, K, seq ? { seq: D.SEQ } : {});
      if (got !== want && bad.length < 10) bad.push(`${got} ≠ ${want}`);
    }
    expect(bad).toEqual([]);
    expect(n).toBeGreaterThan(15000);
  });
  it('a word still missing leaves a gap; an empty order says nothing', () => {
    expect(C.sentence({}, C.empty(), {})).toBe('');
    expect(C.sentence({ act: 'put', food: 'egg' }, C.empty(), {})).toBe('Put the egg … the …');
    expect(C.sentence({ food: 'egg' }, C.empty(), {})).toBe('… the egg');
    expect(C.sentence({ act: 'cut' }, C.empty(), { det: ['a', 'two'] })).toBe('Cut … …');
  });
  it('no tap ever ends in "in the bread" or "a milk"; the last word tapped always counts', () => {
    for (const [prep, at] of [...D.PREPS.flatMap((p) => Object.keys(D.PLACES).map((a) => [p, a]))]) for (const flip of [0, 1]) {
      let P = { act: 'put', food: 'egg' };
      for (const [k, w] of flip ? [['at', at], ['prep', prep]] : [['prep', prep], ['at', at]]) P = C.tap(P, k, w, {});
      if (WHERE.includes(`${prep} the ${at}`)) expect([P.prep, P.at]).toEqual([prep, at]);
      else expect(flip ? [P.prep, P.at] : [P.prep, P.at]).toEqual(flip ? [prep, undefined] : [undefined, at]);
    }
    expect(C.tap({ act: 'put', det: 'a' }, 'food', 'milk', {}).det).toBe('some');
    expect(C.tap({ act: 'put', food: 'milk' }, 'det', 'a', {}).det).toBe('some');
    expect(C.tap({ act: 'put', food: 'egg', prep: 'in', at: 'bowl' }, 'act', 'cut', {})).toEqual({ act: 'cut', food: 'egg' });
    expect(C.tap({ act: 'cut', food: 'egg' }, 'food', 'egg', {})).toEqual({ act: 'cut' });
  });
});

describe('the robot does every order', () => {
  const said = new Set(C.lines()), clips = new Set(C.jobs().map((j) => j.file)), word = (f) => path.basename(f);
  const check = (K, P, bad) => {
    const name = C.sentence(P, K, {}), r = C.run(K, P);
    if (!r.frames.length) bad.push(`${name} nothing happens`);
    if (r.line && !said.has(r.line)) bad.push(`${name} → "${r.line}" is not recorded`);
    for (const f of C.voiceOf(P, K)) if (!clips.has(word(f))) bad.push(`${name}: no clip ${f}`);
    if (r.no) for (const i of r.K.items) { const o = K.items.find((x) => x.id === i.id); if (o && JSON.stringify(o) !== JSON.stringify(i)) bad.push(`${name}: a refused order changed the ${i.f}`); }
    for (const f of r.frames) {
      const ids = new Set(f.K.items.map((i) => i.id));
      for (const i of f.K.items) if (typeof i.at === 'number' ? !ids.has(i.at) : !C.SPOT[i.at]) bad.push(`${name}: ${i.f} hangs in the air (${i.at})`);
      const L = C.layout(f.K);
      if (L.filter((q) => !q.lid).length !== f.K.items.length) bad.push(`${name}: something is not drawn`);
      for (const q of L) if (q.x < 0 || q.x > 202 || q.y < 5 || q.y > 100 || !(q.w > 2.2)) bad.push(`${name}: ${q.it.f} at ${q.x.toFixed(0)},${q.y.toFixed(0)} w ${q.w.toFixed(1)}`);
    }
    return r;
  };
  const KITCHENS = {
    empty: [], 'a sandwich and a soup': ['cut the bread', 'put the cheese on bread', 'put two tomato on bread', 'pour the water in bowl', 'cut two carrot', 'put two carrot in bowl', 'mix the water'],
    'a full cake': ['put some flour in bowl', 'put two egg in bowl', 'mix the flour', 'bake the cake', 'put a fish in cake', 'put three banana on cake', 'pour the honey on cake', 'put the lemon on robot', 'put the milk in fridge'],
    'pizza in the oven': ['put the cheese on pizza', 'put the pizza in oven', 'cook the egg', 'put the ice cream on fridge', 'wash the bread'],
  };
  it.each(Object.keys(KITCHENS))('every order, in this kitchen: %s', (k) => {
    const K = play(KITCHENS[k]), bad = [];
    for (const P of allOrders()) check(K, P, bad);
    expect(bad.slice(0, 12)).toEqual([]);
  }, 60000);
  it('3000 orders in a row, any order after any other: the kitchen never breaks, every dish has a sensible name and picture', () => {
    let seed = 5, K = C.empty(); const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
    const all = allOrders(), bad = [], few = all.filter((P) => ['bread', 'cake', 'pizza', 'egg', 'milk', 'fish', undefined].includes(P.food));
    for (let i = 0; i < 3000; i++) {
      const pool = i % 2 ? few : all, r = check(K, pool[rnd(pool.length)], bad); K = r.K;
      const N = C.dish(K, r.id); if (!N) continue;
      const nm = C.name(N), w = nm.words.filter((x) => x !== 'and');
      if (!w.length || new Set(w).size !== w.length || w.length > 3) bad.push(`name: ${nm.text}`);
      if (i % 10 === 0 && /undefined|NaN/.test(A.dish(N) + A.back(K) + A.front(K) + C.layout(K).map((q) => A.food(q.it, q.ctx, q.open)).join(''))) bad.push('picture of ' + nm.text);
      if (K.items.length > 60) bad.push('too many things');
    }
    expect(bad.slice(0, 12)).toEqual([]);
  }, 60000);
  it('the food really changes, and what makes no sense gets a kind answer', () => {
    const last = (list) => play(list).items.at(-1);
    expect(last(['cut the tomato'])).toMatchObject({ cut: 1 });
    expect(last(['put the egg in bowl', 'pour the milk in bowl', 'mix the egg'])).toMatchObject({ f: 'mix', parts: ['egg', 'milk'], at: 'bowl' });
    expect(last(['put the flour in bowl', 'put two egg in bowl', 'mix the egg', 'bake the cake'])).toMatchObject({ f: 'cake', cook: 1, at: 'plate' });
    expect(last(['put the pizza in oven'])).toMatchObject({ cook: 1, at: 'oven' });
    const line = (P, K = C.empty()) => C.run(K, P).line;
    expect(line({ act: 'cut', food: 'milk' })).toBe('You cannot cut milk.');
    expect(line({ act: 'pour', food: 'tomato', prep: 'in', at: 'bowl' })).toBe('You cannot pour tomatoes.');
    expect(line({ act: 'open', at: 'bread' })).toBe('You cannot open the bread.');
    expect(line({ act: 'put', food: 'egg', prep: 'on', at: 'robot' })).toBe('Hey! I am not a table!');
    expect(line({ act: 'eat', food: 'cake' }, play(['put a fish in cake', 'bake the cake']))).toBe('Hmm! It is salty and sweet.');
    expect(C.name(C.dish(play(['put a fish in cake', 'put three banana on cake'])))).toMatchObject({ text: 'Fish and banana cake' });
  });
  it('"the" is the one that is here, "two" are two of them', () => {
    const K = play(['cut two carrot', 'put two carrot in bowl']);
    expect(K.items).toHaveLength(1); expect(K.items[0]).toMatchObject({ n: 2, cut: 1, at: 'bowl' });
    expect(C.sentence({ act: 'cook', food: 'carrot' }, K, {})).toBe('Cook the carrots.');
    expect(play(['put the bread on plate', 'put the bread on bread']).items).toHaveLength(2);
  });
});

describe('the scene on every screen', () => {
  const SIZES = [320, 360, 390, 430, 600, 768, 1180].flatMap((w) => [150, 180, 220, 270, 330, 400, 480, 560].map((h) => [w, h]));
  it('hat, window and shelves stand below the buttons, inside the picture, and never behind the robot or on the fridge', () => {
    const bad = [];
    for (const [w, h] of SIZES) {
      const v = C.scene(w, h), name = `${w}x${h} k ${v.k.toFixed(2)}`, roof = -v.up - 0.6, ear = 101 + 22 * v.k;
      if (84 - 89 * v.k < roof) bad.push(`${name}: the hat is under the buttons`);
      if (v.shelf.x < ear || v.shelf.x + v.shelf.w > 200 || v.shelf.w < 45) bad.push(`${name}: shelf at ${v.shelf.x}`);
      if (v.shelf.y - 20 < roof || v.shelf.y > 24) bad.push(`${name}: shelf height ${v.shelf.y}`);
      if (v.shelf.jars != null && (v.shelf.jars - 17 < roof || v.shelf.jars + 7 > v.shelf.y - 19)) bad.push(`${name}: jars ${v.shelf.jars}`);
      for (const q of v.windows) {
        if (q.y < roof || q.x < -v.side || q.x + 49 > 200 + v.side) bad.push(`${name}: window ${q.x},${q.y}`);
        if (q.x > -50 && q.x < 200 && (q.y + 38 > 11 || q.x + 49 > 101 - 22 * v.k)) bad.push(`${name}: the window is behind something ${q.x},${q.y}`);
      }
      for (const at of ['robot', 'mouth']) { const [q] = C.layout({ items: [{ id: 1, f: 'egg', n: 1, at }], open: '' }, '', v.k); if (Math.abs((84 - q.y) / (84 - C.SPOT[at].y) - v.k) > 0.01) bad.push(`${name}: ${at}`); }
    }
    expect(bad).toEqual([]);
  });
  it('a tall phone gives its room to the robot, not to an empty wall', () => {
    expect(C.scene(390, 460).k).toBeGreaterThan(1.6);
    for (const [w, h] of [[390, 460], [390, 400], [390, 340], [320, 260], [768, 520]]) { const v = C.scene(w, h); expect((89 * v.k + 20 + v.low) / (104 + v.up + v.low), `${w}x${h}`).toBeGreaterThan(0.74); }
  });
});

describe('the requests', () => {
  const order = (s, det) => { const o = C.parse(s); return { act: o.act, det: det ? o.det : undefined, food: o.food || [undefined], prep: o.prep || [undefined], at: o.at || [undefined], any: o.any }; };
  it('51 requests in 9 levels of 4 to 6; each level brings one new kind of word', () => {
    expect(D.LEVELS.map((l) => l.rounds.length)).toEqual([6, 6, 6, 6, 6, 6, 6, 5, 4]);
    expect(rounds.length).toBe(51); expect(new Set(rounds.map((r) => r.say)).size).toBe(51);
    const acts = D.LEVELS.map((l) => l.rounds.flatMap((r) => r.steps.map((s) => C.parse(s).act[0])));
    expect(new Set(acts[0])).toEqual(new Set(['put'])); expect(new Set(acts[1])).toEqual(new Set(['cut', 'wash'])); expect(new Set(acts[2])).toEqual(new Set(['cook', 'mix', 'pour']));
    expect(D.LEVELS.map((l) => !!l.prep)).toEqual([false, false, false, true, true, true, true, true, true]);
    expect(D.LEVELS.map((l) => !!l.seq).indexOf(true)).toBe(4); expect(D.LEVELS.map((l) => !!l.det).indexOf(true)).toBe(5);
    for (const r of rounds.filter((x) => x.lvl.id === 'four')) expect(r.steps.length).toBe(4);
    for (const r of rounds.filter((x) => x.lvl.id === 'five')) expect(r.steps.length).toBe(5);
    expect(new Set(rounds.flatMap((r) => r.steps.map((s) => C.parse(s).act[0])))).toEqual(new Set(D.ACTS));
  });

  it('every request is solved by every allowed way of doing it, never before the last step', () => {
    const bad = [];
    for (const r of rounds) {
      const L = r.lvl, S = r.steps.map((s) => order(s, L.det)), start = (n) => { const R = L.rounds[n]; if (!R.c) return C.start(R); let K = start(n - 1); return play(L.rounds[n - 1].steps, K); };
      const walk = (K, left, depth) => {
        if (!left.length) return;
        const low = Math.min(...left.map((i) => C.rank(r, i)));
        for (const i of left) {
          const s = S[i], P = { act: s.act[0], det: s.det, food: s.food[0], prep: s.any ? 'on' : s.prep[0], at: s.any ? 'plate' : s.at[0], ...(L.seq ? { seq: i ? 'then' : 'first' } : {}) };
          for (const k of Object.keys(P)) if (P[k] === undefined) delete P[k];
          const j = C.judge(P, r, left, L, K);
          if (C.rank(r, i) !== low) { if (j?.i != null && !j.also.length) bad.push(`${r.name}: "${r.steps[i]}" counts too early`); continue; }
          if (j?.i !== i) { bad.push(`${r.name}: "${r.steps[i]}" does not count (${JSON.stringify(j)})`); continue; }
          if (C.need(P, L).length) bad.push(`${r.name}: "${r.steps[i]}" is not a whole order`);
          const res = C.run(K, P); if (res.no) bad.push(`${r.name}: "${r.steps[i]}" → ${res.line}`);
          if (depth < 5) walk(res.K, left.filter((x) => x !== i && !j.also.includes(x)), depth + 1);
        }
      };
      walk(start(r.j), S.map((_, i) => i), 0);
      for (const [i, s] of S.entries()) for (const act of s.act) for (const food of s.food) {   // "bake|cook the pizza": either word, and both are possible
        const P = { act, det: s.det, food, prep: s.any ? 'in' : s.prep[0], at: s.any ? 'bowl' : s.at[0] };
        if (C.missing(P, C.parse(r.steps[i]), i, { ...L, seq: 0 }, C.empty())) bad.push(`${r.name}: ${act} ${food}`);
        if (C.run(C.empty(), P).no && food !== 'soup' && !/milk|water/.test(food)) bad.push(`${r.name}: ${act} ${food} is refused`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('"Mix the egg" also puts the egg in the bowl; it does not stand in for the milk', () => {
    const L = D.LEVELS[7], R = L.rounds[2], P = { act: 'mix', food: 'egg' };
    expect(R.steps[2]).toBe('mix the egg|milk');
    expect(C.judge(P, R, [0, 2, 3], L, C.empty())).toEqual({ i: 2, also: [0] });
    expect(C.judge(P, R, [0, 1, 2, 3], L, C.empty())).toEqual({ later: 1 });
  });

  it('every word a request needs is on its tray, with at least two others to choose from', () => {
    for (const r of rounds) for (const s of r.steps) {
      const o = C.parse(s), L = r.lvl, food = r.food || L.food, fix = L.fixed || {};
      for (const [k, list] of [['act', L.act], ['food', food], ['prep', L.prep], ['at', L.at], ['det', L.det]]) {
        const want = k === 'det' ? (L.det ? [o.det] : null) : o[k]; if (!want || (fix[k] && want.includes(fix[k]) && !list)) continue;
        expect(list, `${r.name} ${k}`).toBeTruthy();
        expect(want.some((w) => list.includes(w)), `${r.name}: ${want} not on the tray`).toBe(true);
      }
      if (o.food) expect(food.filter((f) => !o.food.includes(f)).length, r.name).toBeGreaterThan(2);
    }
  });

  // English a child needs to understand, not letters to compare
  const FORMS = (w) => [w, COUNTED[w], `${w}s`].filter(Boolean);
  const has = (say, w) => FORMS(w).some((f) => ` ${say.toLowerCase().replace(/[^a-z ]/g, ' ')} `.includes(` ${f} `));
  it('levels 1 to 6 say every food and action of the order; from level 7 on the customer never says the robot\'s action word', () => {
    for (const r of rounds) for (const s of r.steps) {
      const o = C.parse(s);
      if (r.lvl.other) expect(o.act.filter((a) => a !== 'put' && has(r.say, a)), r.name).toEqual([]);
      else { if (o.food) expect(has(r.say, o.food[0]), r.name).toBe(true); if (r.l) expect(has(r.say, o.act[0]), `${r.name} ${o.act[0]}`).toBe(true); }
      expect(has(r.say, 'put') && r.lvl.other, r.name).toBeFalsy();
    }
    expect(D.LEVELS.map((l) => !!l.other)).toEqual([false, false, false, false, false, false, true, true, true]);
  });
  it('level 7 uses none of the words the order needs: "I\'m so thirsty!", "Make it warm"', () => {
    for (const r of rounds.filter((x) => x.lvl.id === 'mean')) for (const s of r.steps) {
      const o = C.parse(s), words = [...o.act, ...(o.food || []), ...(o.at || [])];
      expect(words.filter((w) => has(r.say, w)), r.name).toEqual([]);
    }
  });
  // Written by hand: what answers each level-7 request. Every order the tray allows is tried; only these may count.
  const ANSWERS = {
    // a glass of water (or the milk) served on the plate is an answer too; poured on the plate it is a puddle, and not one
    "I'm so thirsty!": ['Put the water on the plate.', 'Put the water in the bowl.', 'Put the milk on the plate.', 'Put the milk in the bowl.', 'Pour the water in the bowl.', 'Pour the milk in the bowl.'],
    'I want a long yellow fruit.': ['Put the banana on the plate.', 'Put the banana in the bowl.'],
    'Oh no, this is so dirty! And it is too big for me. I want small pieces.': ['Wash the carrot.', 'Cut the carrot.'],
    'Oh no, this is too cold! Make it warm, please.': ['Cook the soup.'],
    'What is in the big cold box?': ['Open the fridge.'],
    'The robot is hungry! It wants something sweet.': ['Eat the chocolate.', 'Eat the strawberry.'],
  };
  it('level 7: of every order its tray allows, only the ones that answer the request count ("thirsty" is not milk in the fridge)', () => {
    const L = D.LEVELS[6], got = {};
    expect(L.id).toBe('mean');
    for (const R of L.rounds) {
      const K = C.start(R), left = R.steps.map((_, i) => i), ok = [];
      for (const act of L.act) for (const food of act === 'open' ? [undefined] : R.food) for (const prep of C.uses(act, 'prep') ? L.prep : [undefined]) for (const at of C.uses(act, 'at') ? L.at : [undefined]) {
        if (prep && at && !C.fits(prep, at)) continue;
        const P = Object.fromEntries(Object.entries({ act, food, prep, at }).filter(([, v]) => v));
        const j = C.judge(P, R, left, L, K);
        if (j?.i == null) continue;
        ok.push(C.sentence(P, K, L));
        expect(C.run(K, P).no, C.sentence(P, K, L)).toBeFalsy();
      }
      got[R.say] = ok;
    }
    expect(got).toEqual(ANSWERS);
  });
  it('"make it warm" with the soup there: no ice cream on the tray (the one food a child knows as too cold)', () => {
    const R = D.LEVELS[6].rounds.find((r) => r.say === 'Oh no, this is too cold! Make it warm, please.');
    expect(R.start).toEqual(['soup']);
    expect(R.food).not.toContain('ice cream');
  });
  it('a request that takes two places: help leads to the one that goes with the word already there', () => {
    const L = D.LEVELS[6], S = C.parse('put the banana on|in plate|bowl'), K = C.empty();
    expect(S.prep).toEqual(['on', 'in']); expect(S.at).toEqual(['plate', 'bowl']);
    expect(C.missing({ act: 'put', food: 'banana' }, S, 0, L, K)).toEqual({ k: 'prep', w: 'on' });
    expect(C.missing({ act: 'put', food: 'banana', prep: 'in' }, S, 0, L, K)).toEqual({ k: 'at', w: 'bowl' });
    expect(C.missing({ act: 'put', food: 'banana', prep: 'in', at: 'bowl' }, S, 0, L, K)).toBe(null);
  });
  it('a request with two ways to do it ("a / b"): either counts, and help follows the way the child has begun', () => {
    const L = D.LEVELS[6], R = L.rounds.find((r) => r.say === "I'm so thirsty!"), S = C.parse(R.steps[0]), K = C.start(R);
    expect(R.steps).toHaveLength(1);
    expect(S.act).toEqual(['pour', 'put']); expect(S.at).toEqual(['bowl']);   // the first way is the one the game plays by itself
    expect(C.missing({ act: 'put', food: 'water', prep: 'on', at: 'plate' }, S, 0, L, K)).toBe(null);
    expect(C.missing({ act: 'put', food: 'milk', prep: 'in', at: 'bowl' }, S, 0, L, K)).toBe(null);
    expect(C.missing({ act: 'pour', food: 'water', prep: 'on', at: 'plate' }, S, 0, L, K)).toEqual({ k: 'prep', w: 'in' });
    expect(C.missing({ act: 'put', food: 'water', prep: 'on' }, S, 0, L, K)).toEqual({ k: 'at', w: 'plate' });
    expect(C.missing({ act: 'put', food: 'water', prep: 'in' }, S, 0, L, K)).toEqual({ k: 'at', w: 'bowl' });
    expect(C.missing({ act: 'put', food: 'water' }, S, 0, L, K)).toEqual({ k: 'prep', w: 'in' });
    expect(C.missing({ act: 'put', food: 'cheese', prep: 'on', at: 'plate' }, S, 0, L, K)).toEqual({ k: 'food', w: 'water' });
    expect(C.judge({ act: 'put', food: 'water', prep: 'on', at: 'plate' }, R, [0], L, K)).toEqual({ i: 0, also: [] });
    expect(C.judge({ act: 'put', food: 'milk', prep: 'in', at: 'fridge' }, R, [0], L, K)).toBe(null);
  });
  it('help names a word that is still missing, in turn', () => {
    const L = D.LEVELS[4], S = L.rounds[0].steps.map(C.parse), K = C.empty();
    expect(C.missing({}, S[0], 0, L, K)).toEqual({ k: 'seq', w: 'first' });
    expect(C.missing({ seq: 'first', act: 'cut', food: 'apple' }, S[0], 0, L, K)).toEqual({ k: 'food', w: 'bread' });
    expect(C.missing({ seq: 'then', act: 'put', food: 'cheese', prep: 'on', at: 'bread' }, S[1], 1, L, K)).toBe(null);
  });
});

describe('sound', () => {
  it('every request, order, answer and word has its clip, and there is no clip nobody uses', () => {
    const words = [...FOODS, ...D.ACTS, ...D.DETS, ...D.PREPS, ...D.SEQ].map((w) => C.clip('word', w)).filter((f) => f.startsWith('/audio/')).map((f) => path.join(ROOT, 'public', f.split('?')[0]));
    const own = C.jobs().map((j) => j.file);
    expect(new Set(own).size).toBe(own.length);
    expect([...words, ...own.map((f) => path.join(DIR, 'audio', f))].filter((f) => !fs.existsSync(f) || fs.statSync(f).size < 1500).map((f) => path.relative(ROOT, f))).toEqual([]);
    const used = new Set(own); expect(fs.readdirSync(path.join(DIR, 'audio')).filter((f) => !used.has(f))).toEqual([]);
  });
  it('one voice: every shared clip the game plays was made in Jenny, the rest are its own', () => {
    const voice = {}, dir = path.join(ROOT, 'briefs/voice-provenance');
    for (const f of fs.readdirSync(dir).filter((x) => /^ship-\d+\.csv$/.test(x)).sort((a, b) => parseInt(a.slice(5)) - parseInt(b.slice(5))))
      for (const l of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) { const c = l.split(','); if (/^public\/audio\/[^/]+\.mp3$/.test(c[0])) voice[path.basename(c[0], '.mp3')] = c[2]; }
    const names = ['sandwich', 'soup', 'pancake', 'salad', 'and'];   // the words of a dish on the shelf
    const shared = [...FOODS, ...D.ACTS, ...D.DETS, ...D.PREPS, ...D.SEQ, ...names].filter((w) => !D.OWN.includes(w));
    expect(shared.filter((w) => !/jenny/.test(voice[C.slug(w)] || ''))).toEqual([]);
  });
  it('a shared clip that was recorded again is asked for at its new address', () => {
    const shared = [...FOODS, ...D.ACTS, ...D.DETS, ...D.PREPS, ...D.SEQ, 'sandwich', 'soup', 'pancake', 'salad', 'and'].filter((w) => !D.OWN.includes(w));
    const v = (w) => CLIP_V[C.slug(w)];
    expect(shared.filter((w) => C.clip('word', w) !== `/audio/${C.slug(w)}.mp3${v(w) ? `?v=${v(w)}` : ''}`)).toEqual([]);
    expect(shared.some(v)).toBe(true);
  });
  it("never the device's voice, and one Audio element for everything", () => {
    const src = read('game.js');
    expect(src).not.toMatch(/speechSynthesis|SpeechSynthesisUtterance|cdeSay/);
    expect(src.match(/new Audio\(/g).length).toBe(1);
  });
});

describe('text and pictures', () => {
  const files = fs.readdirSync(DIR).filter((f) => /\.(js|html)$/.test(f));
  it('no emoji in any file of the game', () => {
    expect(files.length).toBeGreaterThanOrEqual(7);
    for (const f of files) expect((read(f).match(/\p{Extended_Pictographic}|[☀-➿\u{1f1e6}-\u{1f1ff}]/gu) || []), f).toEqual([]);
  });
  it('the customers are what our drawing kit makes', async () => {
    const { KIDS: made } = await import('../../scripts/robot-chef-kids.mjs');
    expect(KIDS).toEqual(made);
  });
  it('fonts come from the look of all games (sticker.css); only the one the first screen needs is loaded early', () => {
    const html = read('index.html');
    expect(html).toContain('<link rel="stylesheet" href="../sticker.css">'); expect(html).not.toMatch(/@font-face|fonts\.(googleapis|gstatic)/);
    expect([...html.matchAll(/rel="preload"[^>]*href="([^"]+)"/g)].map((m) => m[1])).toEqual(['/fonts/fredoka-latin.woff2']);
  });
  it('the questions below the game are the same in the page and in its data, and the numbers are true', () => {
    const html = read('index.html'), faq = JSON.parse([...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)][1][1]);
    for (const q of faq.mainEntity) { expect(html).toContain(`<h3>${q.name}</h3>`); expect(html).toContain(`<p>${q.acceptedAnswer.text}</p>`); }
    expect(html).toContain('51 requests in 9 levels'); expect(html).toContain('25 foods, 9 action words and 9 places');
    expect(html).not.toMatch(/native speaker/i);
  });
  it('Hebrew and Spanish have every interface text and every request, in their own language', () => {
    for (const l of ['he', 'es']) expect(Object.keys(STR[l]).sort()).toEqual(Object.keys(STR.en).sort());
    for (const [k, v] of Object.entries(STR.he)) expect(v, k).toMatch(/[֐-׿]/);
    for (const r of rounds) { expect(r.he, r.say).toMatch(/[֐-׿]/); expect(r.he).not.toMatch(/[A-Za-z]/); expect(r.es.length).toBeGreaterThan(4); expect(r.es).not.toBe(r.say); }
  });
  it('every interface text the game asks for exists', () => {
    const src = read('game.js'), keys = [...src.matchAll(/\bT\('([A-Za-z0-9_]+)'\)/g)].map((m) => m[1]).filter((k) => k !== 'k_');
    expect(keys.length).toBeGreaterThan(15);
    expect([...keys, ...[...src.matchAll(/icon\('\w+', '\w+', '(\w+)'\)/g)].map((m) => m[1]), 'later', 'other', 'hear', 'tapHear', 'clue', 'clue2'].filter((k) => STR.en[k] == null)).toEqual([]);
    for (const k of C.ORDER) expect(STR.en['k_' + k]).toBeTruthy();
    for (const l of D.LEVELS) expect(STR.en[l.id]).toBeTruthy();
  });
});

describe('the plain title', () => {
  const TITLE = 'Cooking and Food Words Game for Kids: Robot Chef', html = read('index.html');
  it('says what the game practises, and the description, the first sentence and the structured data say the same', () => {
    expect(html).toContain(`<title>${TITLE} | Children Do English</title>`); expect(html).toContain(`property="og:title" content="${TITLE}"`);
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]), first = html.slice(html.indexOf('class="about"')).match(/<p>([\s\S]*?)<\/p>/)[1].split('. ')[0];
    expect(ld.name).toBe('Robot Chef');
    for (const s of [html.match(/name="description" content="([^"]+)"/)[1], ld.description, first]) expect(s.slice(0, 120)).toMatch(/cooking and food words/);
  });
  it('in Hebrew and Spanish the tab and a saved link carry it in that language', () => {
    for (const [l, word] of [['en', TITLE], ['he', 'אוכל ובישול'], ['es', 'cocina y comida']]) {
      const w = new JSDOM(`<title>${TITLE} | Children Do English</title>`, { runScripts: 'outside-only', url: `https://x.test/?lang=${l}` }).window;
      w.eval(read('../cde-l10n.js')); w.eval(read('l10n.js')); w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
      expect(w.document.title).toContain(word); expect(w.document.title).toContain('Robot Chef'); expect(w.document.title).toBe(w.CDE_STRINGS[l].title);
    }
  });
});

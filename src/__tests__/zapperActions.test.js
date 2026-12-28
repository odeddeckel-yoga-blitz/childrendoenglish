// Word Zapper: the topic Actions (the 16 verbs of Simon Says) and numbers that sound alike (owner 12-25).
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'fs';
import crypto from 'crypto';
import { openGame, closeGame, read, tick } from './helpers/gamePage.js';
import { WORDS } from '../data/words.js';
import { SPOTLIGHT_GAMES, HUB_ONLY_GAMES } from '../data/arcadeGames.js';
import { hubData } from '../../scripts/hub/home.mjs';

vi.setConfig({ testTimeout: 90000 });
beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] }); sessionStorage.clear(); localStorage.clear(); });
afterEach(() => { closeGame(); vi.restoreAllMocks(); vi.useRealTimers(); });
const to = async (tier) => { for (let i = 0; i < 200 && window.WZ.dbg.tier < tier; i++) { window.WZ.dbg.solveForTest(); await tick(300); } expect(window.WZ.dbg.tier).toBeGreaterThanOrEqual(tier); };
const pairs = (ids) => ids.flatMap((a, i) => ids.slice(i + 1).map((b) => [a, b]));

describe('Actions', () => {
  it('"clap" is shown and said as one word, with a clip that was heard right; Simon Says keeps "clap your hands"', () => {
    openGame('simon-says'); expect(window.SIMON_DATA.ACTIONS.clap.say).toBe('clap your hands');
    openGame('word-zapper'); const a = window.CDE_TOPICS.actions.find((x) => x.id === 'act-clap');
    expect([a.en, a.short, a.clip]).toEqual(['clap', 'clap', '/games/word-zapper/audio/clap.mp3']);
    const [head, row] = read('../../briefs/voice-provenance/word-zapper-heard.csv').trim().split('\n').map((l) => l.split(',')), r = Object.fromEntries(head.map((h, i) => [h, row[i]]));
    expect([r.file, r.text, r.voice.split(' @')[0], +r.of]).toEqual([`public${a.clip}`, 'clap', 'en_GB-jenny_dioco-medium', 6]); expect(+r.right).toBeGreaterThanOrEqual(5);   // the voice of the other 15
    expect(crypto.createHash('sha1').update(fs.readFileSync(`public${a.clip}`)).digest('hex')).toBe(r.sha1);
  });
  it('are the 16 actions of Simon Says, with its drawings, its recordings and a meaning in both languages', () => {
    openGame('simon-says'); const D = window.SIMON_DATA, A = window.CDE_TOPICS?.actions || (openGame('word-zapper'), window.CDE_TOPICS.actions);
    expect(A.map((a) => a.id).sort()).toEqual(Object.keys(D.ACTIONS).map((k) => `act-${k}`).sort());
    for (const a of A) {
      expect(a.en, a.id).toBe(a.id === 'act-clap' ? 'clap' : D.ACTIONS[a.id.slice(4)].say);
      for (const f of [a.src, a.clip]) expect(fs.existsSync(`public${f}`), f).toBe(true);
      expect(a.he && a.es, a.id).toBeTruthy(); expect([1, 2, 3]).toContain(a.lv); expect(a.short.length).toBeLessThanOrEqual(6);
      expect(WORDS.some((w) => w.id === a.id)).toBe(false);
    }
    if (!window.CDE_TOPICS) openGame('word-zapper');
    for (const [a, b] of D.SIMILAR) expect(window.CDE_TOPICS.clash(`act-${a}`, `act-${b}`)).toBe(true);
  });
  it.each(['pics', 'words'])('%s: a run has only actions, never two that look alike, and says the recording of Simon Says', async (mode) => {
    const g = openGame('word-zapper', `?topic=actions&mode=${mode}`), noted = []; g.start(); await tick(3000);
    window.CDE_WORD = (id) => noted.push(id);
    const met = new Set();
    for (let i = 0; i < 60; i++) {
      const ids = window.WZ.dbg.spriteIds(); ids.forEach((x) => met.add(x));
      for (const x of ids) expect(x).toMatch(/^act-/);
      for (const [a, b] of pairs(ids)) expect(window.CDE_TOPICS.clash(a, b), `${a} ${b}`).toBe(false);
      window.WZ.dbg.solveForTest(); await tick(900);
    }
    expect(met.size).toBeGreaterThanOrEqual(12); expect(noted).toEqual([]);   // not words of the app: nothing to review there
    expect(g.said.length).toBeGreaterThan(40); const clips = window.CDE_TOPICS.actions.map((a) => a.clip.split('/').pop()); for (const s of g.said) expect(clips).toContain(s); expect(g.said).toContain('clap.mp3');
  });
  it('never fall in another run; ?words= wins', async () => {
    openGame('word-zapper'); expect(window.WZ.dbg.pool.some((x) => x.startsWith('act-'))).toBe(false);
    openGame('word-zapper', '?words=spoon,plate,knife,towel,candle&topic=actions'); expect(window.WZ.dbg.pool.sort()).toEqual(['candle', 'knife', 'plate', 'spoon', 'towel']);
  });
  it('the hub never offers a topic that it has no name for ("Word Zapper: undefined")', () => {
    const d = hubData([...SPOTLIGHT_GAMES, ...HUB_ONLY_GAMES], { snap: null, lang: 'en', idsOf: () => [] });
    for (const g of d.games) for (const t of Object.keys(g.t)) expect(d.topics[t], `${g.i} ${t}`).toBeTruthy();
  });
  it('Simon Says and Word Zapper lead to each other once, then on to other games; no link to a topic page that does not exist', () => {
    openGame('simon-says'); const W = window.CDE_WAY;
    expect(W.topicNow('simon-says')).toBe('actions');
    const p = W.next('simon-says', { visit: ['simon-says'] }); expect(p).toMatchObject({ id: 'word-zapper', topic: 'actions' }); expect(W.href(p.id, p.topic)).toBe('/games/word-zapper/?topic=actions');
    const q = W.next('word-zapper', { topic: 'actions', visit: ['simon-says', 'word-zapper'] }); expect(['simon-says', 'word-zapper']).not.toContain(q.id); expect(q.topic).toBe('');
    expect(W.wayOut('actions').map((a) => a.getAttribute('href'))).toEqual(['/games/']);
    openGame('word-zapper', '?topic=actions'); expect(document.querySelector('.cde-topics [data-topic="actions"]').getAttribute('aria-pressed')).toBe('true');
  });
});

describe('numbers that sound alike', () => {
  it('13 and 30 meet on purpose from level 3 of the numbers topic, and only there', async () => {
    const g = openGame('word-zapper', '?topic=numbers'); g.start(); await tick(3000);
    const T = window.CDE_TOPICS, twins = () => pairs(window.WZ.dbg.spriteIds()).filter(([a, b]) => T.byEar(a, b)).length;
    for (let i = 0; i < 80 && window.WZ.dbg.tier < 3; i++) { expect(twins()).toBe(0); window.WZ.dbg.solveForTest(); await tick(400); }
    let met = 0; const seen = new Set();
    for (let i = 0; i < 80; i++) {
      await tick(500); const ids = window.WZ.dbg.spriteIds(), me = window.WZ.dbg.targetWord();
      if (T.twin(me) && ids.includes(T.twin(me))) { met++; seen.add([me, T.twin(me)].sort().join()); }
      for (const [a, b] of pairs(ids)) if (!T.byEar(a, b)) expect(T.clash(a, b), `${a} ${b}`).toBe(false);
      window.WZ.dbg.solveForTest(); await tick(200);
    }
    expect(met).toBeGreaterThan(20); expect(seen.size).toBeGreaterThanOrEqual(3);
  });
  it.each(['he', 'es', 'en'])('%s: thirteen or thirty is for the ear: no meaning and no numeral beside the word before the first answer', async (lang) => {
    const g = openGame('word-zapper', `?topic=numbers&lang=${lang}`); g.start(); await tick(3000); await to(3);
    const T = window.CDE_TOPICS, line = () => document.getElementById('targetHe').textContent, told = [], after = []; let ear = 0;
    for (let i = 0; i < 80; i++) {
      const me = window.WZ.dbg.targetWord(), w = T.get(me), x = T.get(T.twin(me)); await tick(300);
      if (x && window.WZ.dbg.targetWord() === me) {
        ear++; for (const ms of [0, 2600]) { if (ms) await tick(ms); if (window.WZ.dbg.targetWord() === me && [w.he, w.es, x.he, x.es].some((m) => line().includes(m)) || /[0-9]/.test(line())) told.push(`${me}: ${line()}`); }
        const wrong = window.WZ.dbg.spriteIds().find((id) => id !== me);
        if (window.WZ.dbg.targetWord() === me && wrong && after.length < 5) { window.WZ.dbg.wrongForTest(); if (window.WZ.dbg.targetWord() === me) after.push(line() === (w[lang] === w.en ? '\u00a0' : w[lang])); }
      }
      window.WZ.dbg.solveForTest(); await tick(200);
    }
    expect(told.slice(0, 3)).toEqual([]); expect(ear).toBeGreaterThan(20); expect(after.length).toBeGreaterThan(2); expect(after, 'after an answer the meaning helps again').not.toContain(false);
  });
  it('a run without a topic and the other games keep them apart', async () => {
    const g = openGame('word-zapper'); g.start(); await tick(2000); await to(3);
    for (let i = 0; i < 30; i++) { expect(pairs(window.WZ.dbg.spriteIds()).filter(([a, b]) => window.CDE_TOPICS.byEar(a, b))).toEqual([]); window.WZ.dbg.solveForTest(); await tick(500); }
    expect(window.CDE_TOPICS.clash('thirteen', 'thirty')).toBe(true);
    for (const f of ['word-memory', 'picture-bingo']) expect(read(`${f}/game.js`)).not.toMatch(/byEar/);
  });
});

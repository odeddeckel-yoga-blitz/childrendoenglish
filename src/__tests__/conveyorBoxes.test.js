// Category Conveyor from level 2 on: closed boxes that say their word, English bins, and a wrong tap that gives nothing away
// (owner 12-25). How pretend children fare in five minutes: conveyorEnglish.test.js.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { openGame, closeGame, tick } from './helpers/gamePage.js';

vi.setConfig({ testTimeout: 60000 });
beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] }); localStorage.clear(); sessionStorage.clear(); });
afterEach(() => { closeGame(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

let drawn, shown;
async function at(level, search = '') {
  drawn = []; shown = [];
  const g = openGame('category-conveyor', search, { draw: (k, a) => { if (k === 'fillText') drawn.push(String(a[0])); if (k === 'drawImage') shown.push(a[0].src); } });
  g.start(); await tick(50);
  while (window.CC.dbg.level < level) levelUp();
  return { ...g, CC: window.CC, S: window.CC.dbg.state };
}
// ten right answers in a row, whatever is on the belt
function levelUp() {
  const { CC } = window, S = CC.dbg.state, from = CC.dbg.level;
  for (let i = 0; i < 12 && CC.dbg.level === from; i++) { S.items = [item(CC.dbg.bins()[0], CC.dbg.level > 1)]; CC.tapBin(CC.dbg.bins()[0]); }
}
let n = 9000;
const word = (cat) => { const l = window.CDE_TOPICS.sort(cat), w = l.find((x) => !x.drawn) || l[0]; return { id: w.id, en: w.en, he: w.he, es: w.es, cat }; };
const item = (cat, closed, x = 195) => ({ id: ++n, w: word(cat), x, yOff: 0, vy: 0, spoken: false, zoneAt: 0, bounceGlow: 0, closed, misses: 0 });
const alone = async (S, it) => { S.items = [it]; S.spawnT = 0; S.flights = []; await tick(40); return it; };
const text = (id) => document.getElementById(id).textContent;
const hinted = () => document.querySelectorAll('.bin.hint').length;

describe('level 1 stays as it was', () => {
  it('open pictures, bins in the language of the page, a wrong tap lights the right bin and the picture goes on', async () => {
    const { CC, S } = await at(1, '?lang=he');
    for (let i = 0; i < 20; i++) { S.items = []; CC.dbg.spawnForTest(); expect(S.items[0].closed).toBe(false); }
    expect(text('bin-animals')).toBe('חיות'); expect(document.getElementById('binTr').hidden).toBe(true);
    const it1 = await alone(S, item('animals', false)); CC.tapBin('food');
    expect(document.getElementById('bin-animals').classList.contains('hint')).toBe(true); expect(S.items).toContain(it1);
  });
});

describe('closed boxes', () => {
  it('half of the words in level 2, three of four in level 3, then all; never one that cannot be known by hearing it', async () => {
    const { CC, S } = await at(2);
    for (const [level, share] of [[2, 0.5], [3, 0.75], [4, 1], [8, 1]]) {
      S.level = level; let shut = 0, all = 0;
      for (let i = 0; i < 200; i++) { S.items = []; CC.dbg.spawnForTest(); const x = S.items[0]; if (['orange', 'lime', 'peach', 'cream'].includes(x.w.en)) { expect(x.closed, x.w.en).toBe(false); continue; } all++; shut += x.closed; }
      expect(shut / all, `level ${level}`).toBeCloseTo(share, 1);
    }
  });
  it('says its word in the glowing zone and again on a tap; neither the word nor the picture is seen before it is sorted', async () => {
    const { CC, S, said } = await at(4);
    document.getElementById('feedback').textContent = '';   // what was sorted before
    said.length = 0; const box = await alone(S, item('animals', true, 150)), name = box.w.en;
    drawn.length = 0; shown.length = 0; await tick(300);
    expect(said).toEqual([`${name}.mp3`]);
    expect(drawn).not.toContain(name); expect(shown).toEqual([]); for (const i of ['feedback', 'combo', 'bins']) expect(text(i), i).not.toContain(name);
    const cv = document.getElementById('cv');
    cv.dispatchEvent(new MouseEvent('pointerdown', { clientX: box.x, clientY: 664 * 0.6, bubbles: true }));
    expect(said).toEqual([`${name}.mp3`, `${name}.mp3`]);
    cv.dispatchEvent(new MouseEvent('pointerdown', { clientX: box.x + 150, clientY: 664 * 0.6, bubbles: true })); expect(said).toHaveLength(2);
    CC.tapBin('animals'); await tick(300);
    expect(drawn).toContain(name); expect(shown.length + drawn.filter((d) => d === '…').length).toBeGreaterThan(0);   // open: the picture and the word
    expect(text('feedback')).toContain(name);
  });
  it('no sound: the English word is printed on the box (sound off, clip missing, sound not allowed, a line too slow)', async () => {
    const { S } = await at(4);
    const mute = document.getElementById('mute');
    mute.click(); const off = await alone(S, item('animals', true, 150)); drawn.length = 0; await tick(60); expect(drawn).toContain(off.w.en); mute.click();
    const say = window.cdeSay;
    for (const [why, fake] of [['missing', (t, fail) => { fail(); }], ['not allowed', (t, f, s, blocked) => { blocked(); }], ['slow', () => ({ readyState: 0 })]]) {
      window.cdeSay = fake; const b = await alone(S, item('food', true, 150)); await tick(1300); drawn.length = 0; await tick(60);
      expect(b.print, why).toBe(true); expect(drawn, why).toContain(b.w.en);
    }
    window.cdeSay = say; const ok = await alone(S, item('food', true, 150)); await tick(1300); expect(ok.print).toBeFalsy();
  });
  it('the sound file tells the game when the browser does not allow sound', async () => {
    await at(4); const err = Object.assign(new Error('no'), { name: 'NotAllowedError' }), fail = vi.fn(), blocked = vi.fn();
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockReturnValue(Promise.reject(err));
    window.cdeSay('zebra', fail, null, blocked); await tick(0);
    expect(blocked).toHaveBeenCalledTimes(1); expect(fail).not.toHaveBeenCalled();
  });
});

describe('what rides in a closed box can be known by hearing it', () => {
  // written by hand, not taken from the game: words that a learner can take for each other
  const ALIKE = 'van/fan ship/sheep jeep/sheep cat/cab goat/boat bear/pear bee/pea pig/fig duck/truck tie/pie bed/bread cap/cab cat/cap cat/hat boat/boot fox/socks bed/red red/bread flour/flower'.split(' ').map((p) => p.split('/'));
  const SECOND = { hanger: ['clothing'], kitchen: ['food'], oven: ['food'], fridge: ['food'], toaster: ['food'], kettle: ['food'], 'dining room': ['food'], hungry: ['food'], 'hot dog': ['animals'], fly: ['transport'] };
  const topicOf = (en) => window.CDE_TOPICS.all.filter((w) => w.en === en).map((w) => w.t);
  it.each(['', 'home', 'clothing', 'feelings', 'food', 'animals', 'transport'])('levels 2 to 8, topic "%s": no word that sounds like a word of another bin, none that fits a second bin', async (topic) => {
    const { CC, S } = await at(2, topic && `?topic=${topic}`), bad = new Set(); let boxes = 0;
    for (let l = 2; l <= 8; l++) {
      S.level = l; const bins = CC.dbg.bins(), other = (en, cat) => topicOf(en).some((t) => t !== cat && bins.includes(t));
      for (let i = 0; i < 400; i++) {
        S.items = []; S.again = []; CC.dbg.spawnForTest(); const { w, closed } = S.items[0]; if (!closed) continue; boxes++;
        for (const [a, b] of ALIKE) { const x = w.en === a ? b : w.en === b ? a : null; if (x && (other(x, w.cat) || x === 'flower')) bad.add(`level ${l}: "${w.en}" (${w.cat}) sounds like "${x}"`); }
        for (const t of SECOND[w.en] || []) if (bins.includes(t)) bad.add(`level ${l}: "${w.en}" (${w.cat}) fits ${t}`);
      }
    }
    expect([...bad].sort()).toEqual([]); expect(boxes).toBeGreaterThan(1500);
  });
  it('level 2, the first one by ear: the easy words come first', async () => {
    const lv = (id) => window.CDE_TOPICS.get(id).lv, first = [];
    for (let run = 0; run < 6; run++) { const { CC, S } = await at(2); for (let i = 0; i < 12; i++) { S.items = []; CC.dbg.spawnForTest(); first.push(lv(S.items[0].w.id)); } closeGame(); }
    expect(first.filter((x) => x === 3)).toEqual([]); expect(first.filter((x) => x === 1).length / first.length).toBeGreaterThan(0.75);
  });
});

describe('a child who is not sure and listens again', () => {
  const rideOut = async (S, box) => { S.spawnT = -99; box.x = 435; await tick(1200); expect(S.items).not.toContain(box); };
  it('the box comes round again, closed and unprinted, without losing anything; sorted then it counts in full', async () => {
    const { CC, S, said } = await at(4), [a] = CC.dbg.bins(), box = await alone(S, item(a, true, 150)); await tick(60);
    CC.dbg.hear(box); S.streak = 3; S.sortedInLevel = 5; const score = S.score;
    await rideOut(S, box); expect(S.shields).toBe(3); expect(S.streak).toBe(3); expect(S.sortedInLevel).toBe(5); expect(hinted()).toBe(0); expect(text('feedback')).not.toContain(box.w.en);
    said.length = 0; S.spawnT = 0; await tick(1100); expect(S.items[0]).toBe(box); expect(box.closed).toBe(true); expect(box.print).toBeFalsy();
    box.x = 150; await tick(60); expect(said).toEqual([`${box.w.en}.mp3`]); CC.tapBin(a); expect(S.sortedInLevel).toBe(6); expect(S.score - score).toBeGreaterThanOrEqual(10);
  });
  it('out a second time: it opens and shows its bin, no shield is lost; the same after a wrong tap', async () => {
    for (const how of ['heard again', 'one wrong tap']) {
      const { CC, S } = await at(4), [a, b] = CC.dbg.bins(), box = await alone(S, item(a, true, 150));
      if (how === 'heard again') { CC.dbg.hear(box); await rideOut(S, box); } else CC.tapBin(b);
      S.items = [box]; S.again = []; S.sortedInLevel = 5; await rideOut(S, box);
      expect(S.shields, how).toBe(3); expect(S.sortedInLevel, how).toBe(5); expect(document.getElementById(`bin-${a}`).classList.contains('hint'), how).toBe(true); expect(text('feedback'), how).toContain(box.w.en); expect(S.again, how).toEqual([]);
      closeGame();
    }
  });
  it('a word nobody touched in two rounds costs a shield, so a game without a player still ends', async () => {
    const { CC, S } = await at(4), box = await alone(S, item(CC.dbg.bins()[0], true, 150));
    await rideOut(S, box); expect(S.shields).toBe(3); S.items = [box]; S.again = []; await rideOut(S, box); expect(S.shields).toBe(2);
    S.spawnT = 0; await tick(400000); expect(S.playing).toBe(false);
  });
  it('level 1 as before: an open picture that rides out costs a shield', async () => { const { S } = await at(1), p = await alone(S, item('animals', false, 150)); await rideOut(S, p); expect(S.shields).toBe(2); });
});

describe('a wrong tap gives nothing away', () => {
  it.each([['a closed box', true], ['an open picture', false]])('%s: comes round once more; only the second miss shows where it belongs, without losing a shield', async (_n, closed) => {
    const { CC, S, said } = await at(4), noted = window.CDE_WORD = vi.fn();
    const [a, b, c] = CC.dbg.bins(), it1 = await alone(S, item(a, closed)), name = it1.w.en, A = window.CC.dbg.names[a];
    CC.tapBin(b);
    expect(hinted()).toBe(0); expect(text('feedback')).not.toMatch(new RegExp(`\\b(${name}|${A})\\b`)); expect(S.items).toEqual([]);
    said.length = 0; S.spawnT = 0; await tick(1100);
    expect(S.items[0]).toBe(it1); expect(it1.closed).toBe(closed);
    it1.x = 150; await tick(60); expect(said).toEqual([`${name}.mp3`]);
    CC.tapBin(c);
    expect(document.getElementById(`bin-${a}`).classList.contains('hint')).toBe(true); expect(hinted()).toBe(1);
    expect(text('feedback')).toContain(name); expect(text('feedback')).toContain(A);
    expect(S.items).toEqual([]); expect(S.again).toEqual([]); expect(S.shields).toBe(3);
    expect(noted).toHaveBeenLastCalledWith(it1.w.id, false);
  });
  it('sorted in the second round: a few points, no step towards the next level', async () => {
    const { CC, S } = await at(4), [a, b] = CC.dbg.bins(), box = await alone(S, item(a, true)); S.sortedInLevel = 5;
    CC.tapBin(b); expect(S.sortedInLevel).toBe(3); S.items = [box]; S.again = []; const before = S.score;
    CC.tapBin(a); expect(S.score - before).toBe(5); expect(S.sortedInLevel).toBe(3); expect(S.streak).toBe(0); expect(S.sorted).toBeGreaterThan(0);
  });
});

describe('the bins', () => {
  it.each([['he', 'עברית', 'חיות'], ['es', 'Español', 'Animales']])('%s: English word and drawing from level 2; the home language on a tap, until the next level', async (lang, label, home) => {
    await at(3, `?lang=${lang}`);
    const bin = document.getElementById('bin-animals'), tr = document.getElementById('binTr'), row = document.getElementById('bins');
    expect(bin.querySelector('.bn').textContent).toBe('Animals'); expect(bin.querySelector('.bn').lang).toBe('en'); expect(bin.querySelector('.be svg')).toBeTruthy();
    expect(bin.querySelector('.bh').textContent).toBe(home); expect(tr.textContent).toBe(label); expect(tr.hidden).toBe(false); expect(row.classList.contains('home')).toBe(false);
    tr.click(); expect(row.classList.contains('home')).toBe(true); expect(tr.getAttribute('aria-pressed')).toBe('true');
    levelUp(); expect(row.classList.contains('home')).toBe(false); expect(tr.getAttribute('aria-pressed')).toBe('false');
  });
  it('an English page has no translation', async () => { await at(3); expect(document.querySelector('.bh')).toBeNull(); expect(document.getElementById('binTr').hidden).toBe(true); });
});

describe('topics and the words of the app', () => {
  it('?topic=: the topic stays a bin, its words ride in boxes', async () => {
    const { CC, S } = await at(4, '?topic=animals'); expect(CC.dbg.bins()).toContain('animals');
    let own = 0; for (let i = 0; i < 60; i++) { S.items = []; CC.dbg.spawnForTest(); expect(S.items[0].closed).toBe(true); own += S.items[0].w.cat === 'animals'; }
    expect(own).toBeGreaterThan(20);
  });
  it('?words=: a word that fits two topics, or sounds like a word of another bin, stays open, the others ride in boxes, and sorting open ones still leads on', async () => {
    const { CC, S } = await at(5, '?words=hat,shirt,fish,lion,cat,apple,pizza&from=ladder'); const seen = {};
    for (let i = 0; i < 120; i++) { S.items = []; CC.dbg.spawnForTest(); seen[S.items[0].w.en] = S.items[0].closed; }
    expect(seen.fish).toBe(false); expect(seen.lion).toBe(true); expect(seen.cat, 'cat beside the bin of hat and cap: with its picture').toBe(false);
    S.sortedInLevel = 0; S.fastStreak = 0; const f = item('animals', false); f.w = { ...f.w, open: true }; S.items = [f]; CC.tapBin('animals'); expect(S.sortedInLevel).toBe(1);
  });
});

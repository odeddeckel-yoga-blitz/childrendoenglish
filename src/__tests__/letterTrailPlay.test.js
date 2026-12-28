// Letter Trail, the page (jsdom, with the clock of tools/next-game/check.mjs): the quick check of a new game, and what only this
// game can get wrong: the hand on the pad (one pointer writes, a palm does not), the path that waits, the letter written alone
// and what is said about it, what is saved, the letters that come back on a later day, the sheets to print.
// Real strokes in a real browser, on phones: e2e/letter-trail.spec.js. The letters and the reader: letterTrail.test.js.
import { describe, it, expect } from 'vitest';
import { check, checkPage, checkTexts, openPage, readGame } from '../../tools/next-game/check.mjs';
import { alike } from '../../tools/next-game/words.mjs';
import { loadGame, write, random } from './helpers/letterTrailHand.js';

const GAME = readGame('public/games/letter-trail', 'letter-trail');
const { D, C } = loadGame();
const KEY = 'cde_letter_trail', OY = 40;
const changed = (file, from, to) => { expect(GAME.files[file], `the line to break is still there: ${from}`).toContain(from); return { ...GAME, files: { ...GAME.files, [file]: GAME.files[file].replace(from, to) } }; };

/** the page with a hand: ptr() one pointer event, draw() whole strokes (pad units), trace() along the letter's own path */
async function open(game = GAME, lang = 'en', o = {}) {
  const p = await openPage(game, lang, o), pad = p.$('#pad'), LT = () => p.w.LT, T = (k) => p.w.CDE_T(k);
  const prints = { n: 0 }; p.w.print = () => { prints.n++; };
  const ptr = (type, x, y, more = {}) => { const e = new p.w.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 }); for (const [k, v] of Object.entries({ pointerId: 1, pointerType: 'touch', width: 20, height: 20, ...more })) Object.defineProperty(e, k, { value: v }); pad.dispatchEvent(e); };
  const draw = async (strokes, more) => { for (const s of strokes) { ptr('pointerdown', ...s[0], more); for (const q of s.slice(1)) ptr('pointermove', ...q, more); ptr('pointerup', ...s.at(-1), more); await p.pass(60); } };
  const path = (ch) => C.letter(ch).s.map((s) => (s.dot ? [s.p[0], s.p[0]] : s.p).map(([x, y]) => [x + C.ox(ch), y + OY]));
  const trace = (ch, more) => draw(path(ch), more);
  const start = async () => { p.$('#hear').click(); await p.pass(6000); };   // the word, then the snail shows the letter
  const to = async (lvl, round) => { p.G.S.lvl = lvl; p.G.S.round = round; p.G.go(lvl); await p.pass(6000); };
  const note = () => (p.$('#clue').hidden ? '' : p.$('#clue').textContent);
  return { ...p, prints, LT, T, ptr, draw, trace, path, start, to, note, kind: () => LT().step.kind, hand: (ch, how, seed = 1) => write(C, ch, { at: [C.ox(ch), OY], ...how }, random(seed)) };
}

describe('the quick check of a new game', () => {
  it('finds nothing: one answer, no simple rule, no blind way through, every text in three languages, played to the end by its dots, clips that fail or hang', { timeout: 900000 }, async () => {
    const r = await check(GAME);
    expect(r.faults).toEqual([]); expect(r.left).toEqual([]);
    expect(r.notes).toHaveLength(13);
  });
  it('planted: a text nobody asks for, a missing translation, a word for the body, a clip that is not there', () => {
    expect(checkTexts(changed('l10n.js', "wipe: 'Rub out',", "wipe: 'Rub out', spare: 'Nobody reads this',"))).toContain('text keys | nobody asks for "spare" (Nobody reads this)');
    expect(checkTexts(changed('l10n.js', "wipe: 'Borrar', ", ''))).toContain('text keys | "wipe" is missing in es');
    expect(checkTexts(changed('l10n.js', "trace: 'Lead the snail along the path.'", "trace: 'Lead the snail with your finger.'"))).toContain('body words | en: "finger"');
    expect(checkTexts(changed('data.js', "'/audio/cat.mp3'", "'/audio/cat-new.mp3'"))).toContain('clips | no file /audio/cat-new.mp3');
  });
  it('planted: a letter whose last dot ends nothing stops the game, and a card without a way on is seen', { timeout: 300000 }, async () => {
    const r = await checkPage(changed('core.js', "if(++s.at < seq(s).length) return 'right';", "if(++s.at <= seq(s).length) return 'right';"));
    expect(r.some((x) => /right answers do not lead to the end/.test(x))).toBe(true);
  });
});

describe('heard, not read', () => {
  it('from memory the rest of the word is lines until the word was heard, a try went wrong or the sound is off', async () => {
    const p = await open(); await p.start(); await p.to(0, 4);
    expect(p.kind()).toBe('mem');
    const word = D.KEY[p.LT().step.ch], rest = word.replace(p.LT().step.ch, '');
    expect(p.$('#gap').textContent).toBe(''); expect(p.$('#gap').querySelectorAll('.rest')).toHaveLength(rest.length); expect(p.$('#task').textContent).toBe(p.T('mem'));
    expect(p.plays.at(-1)).toContain(`/audio/${word}.mp3`);
    p.$('#show').click(); await p.pass(50);
    expect(p.$('#task').textContent).toBe(word.replace(p.LT().step.ch, '_')); expect(p.$('#gap').textContent).toBe(rest);   // never the letter itself
    p.w.close();
    const q = await open(); q.$('#snd').click(); await q.to(0, 4);
    expect(q.$('#gap').textContent).toBe(D.KEY[q.LT().step.ch].replace(q.LT().step.ch, '')); expect(q.plays).toEqual([]);
    q.w.close();
  });
  it('planted: a page that prints the rest of the word at once is caught', async () => {
    const p = await open(changed('game.js', 'guided || window.CDE_GAME.shown ? t :', 'true ? t :')); await p.start(); await p.to(0, 4);
    expect(p.$('#gap').textContent).not.toBe('');
    p.w.close();
  });
  it('no two key words sound alike, and no letter is asked by a word that begins with another letter\'s sound', () => {
    const words = Object.values(D.KEY);
    for (const a of words) for (const b of words) if (a !== b) expect(alike(a, b), `${a} / ${b}`).toBe(false);
    expect(Object.entries(D.KEY).filter(([ch, w]) => w[0] !== ch)).toEqual([['x', 'box']]);
  });
  it('"the same letter again" wins straight after copying it, where it is meant to, and never in a review', () => {
    for (let l = 0; l < D.LEVELS.length; l++) D.LEVELS[l].plan.forEach((t, r) => {
      const steps = C.deal(l, r, random(l * 7 + r)).steps;
      const echo = steps.filter((s, i) => i && s.kind === 'mem' && steps[i - 1].ch === s.ch).length;
      expect(echo, `level ${l + 1}, task ${r + 1} (${t.kind})`).toBe(t.kind === 'alone' || t.kind === 'quick' ? 1 : t.kind === 'word' ? (t.word.match(/(.)\1/g) || []).length : 0);
    });
  });
});

describe('watch, then trace: the hand on the pad', () => {
  it('first the word and the letter are shown by the snail; a touch ends the show; the traced letter leads to the start dot alone', async () => {
    const p = await open();
    expect(p.$('#task').textContent).toBe(p.T('trace')); expect(p.$('#gap').innerHTML).toBe('<b>c</b>at'); expect(p.$('#pic').getAttribute('src')).toBe('/images/cat.webp');
    expect(p.$('#model').innerHTML).toContain('<path'); expect(p.$('#guide').innerHTML).toContain('class="start here"');
    // ".next" inside #app is, for every test that walks the games, the button that goes on: the beating start dot once had that name,
    // and the walk tapped it for a minute instead of answering (first run on GitHub)
    expect(p.$('#app .next, #nextBtn')).toBe(null); expect(GAME.files['game.js'] + GAME.files['index.html']).not.toMatch(/class="[^"]*\bnext\b|' next'|\.next\b/);
    p.$('#hear').click(); await p.pass(300);
    expect(p.plays).toEqual([expect.stringContaining('/audio/cat.mp3')]); expect(p.$('#trail').classList.contains('show')).toBe(true); expect(p.LT().waits).toBe(true);
    await p.pass(400); expect(p.$('#trail').innerHTML).toContain('<path');   // the snail is on its way
    p.ptr('pointerdown', ...p.path('c')[0][0]); p.ptr('pointerup', ...p.path('c')[0][0]);
    expect(p.$('#trail').classList.contains('show')).toBe(false); expect(p.LT().tr).toMatchObject({ s: 0 });
    await p.trace('c'); await p.pass(700);
    expect(p.kind()).toBe('dot'); expect(p.$('#task').textContent).toBe(p.T('dot')); expect(p.$('#model').innerHTML).toBe(''); expect(p.$('#guide').querySelectorAll('.start')).toHaveLength(1);
    expect(p.errors).toEqual([]);
    p.w.close();
  });
  it('the snail stands behind the point that is written, never on the path to come, and the start dots and numbers are drawn over it', async () => {
    const p = await open(); await p.start();
    expect([...p.$('#paper').children].map((g) => g.id).filter(Boolean)).toEqual(['model', 'ink', 'trail', 'over', 'snail', 'guide']);
    for (const [l, r, ch] of [[0, 0, 'c'], [2, 5, 't'], [4, 0, 'h'], [1, 0, 'o'], [3, 5, 'm']]) {
      await p.to(l, r); expect(p.LT().step).toMatchObject({ kind: 'trace', ch });
      const pts = p.path(ch)[0];
      for (const upTo of [1, Math.floor(pts.length / 3), Math.floor(pts.length * 0.7)]) {
        if (upTo > 1) await p.draw([pts.slice(0, upTo)]);
        const k = p.LT().tr.k, [, tx, ty] = p.$('#snail').getAttribute('transform').match(/translate\(([-\d.]+) ([-\d.]+)\)/).map(Number), mid = [tx + 28, ty + 22];
        const here = pts[k], ahead = pts[Math.min(k + 3, pts.length - 1)], back = pts[Math.max(0, Math.min(k, pts.length - 4))];
        const along = (mid[0] - here[0]) * (ahead[0] - back[0]) + (mid[1] - here[1]) * (ahead[1] - back[1]);
        expect(along, `${ch} at ${k}: the snail is behind`).toBeLessThan(0);
      }
    }
    p.w.close();
  });
  it('planted: a snail that walks ahead of the point lies on the path to come', async () => {
    const p = await open(changed('game.js', "- 36 * dx / d - 28", "+ 36 * dx / d - 28")); await p.start();
    const pts = p.path('c')[0], [, tx, ty] = p.$('#snail').getAttribute('transform').match(/translate\(([-\d.]+) ([-\d.]+)\)/).map(Number);
    expect((tx + 28 - pts[0][0]) * (pts[3][0] - pts[0][0]) + (ty + 22 - pts[0][1]) * (pts[3][1] - pts[0][1])).toBeGreaterThan(0);
    p.w.close();
  });
  const hands = async (game) => {
    const p = await open(game); await p.start();
    const pts = p.path('c')[0], half = Math.floor(pts.length / 2), out = {};
    p.ptr('pointerdown', ...pts[0]); for (const q of pts.slice(1, half)) p.ptr('pointermove', ...q);
    out.half = p.LT().tr.k;
    // a second finger and a palm come down and wander: nothing moves on
    p.ptr('pointerdown', ...pts[half], { pointerId: 2 }); for (const q of pts.slice(half)) p.ptr('pointermove', ...q, { pointerId: 2 }); p.ptr('pointerup', ...pts.at(-1), { pointerId: 2 });
    out.second = p.LT().tr.k; out.stepAfterSecond = p.kind();
    // off the path: the trail stays, the snail waits and says so, kindly
    p.ptr('pointermove', 10, 10); p.ptr('pointermove', 340, 20); await p.pass(1500);
    out.off = p.LT().tr.k; out.note = p.note(); out.waits = p.$('#snail').classList.contains('wait');
    // the finger is lifted and comes back later: on from there
    p.ptr('pointerup', 340, 20); await p.pass(3000);
    out.lifted = p.LT().tr.k;
    p.ptr('pointerdown', 100, 200, { pointerId: 7, width: 90, height: 70 });   // a palm first: too wide to be a finger
    out.palm = p.LT().tr.k;
    p.ptr('pointerup', 100, 200, { pointerId: 7, width: 90, height: 70 });
    await p.draw([pts.slice(half - 2)], { pointerId: 3 }); await p.pass(700);
    out.done = p.kind(); out.errors = p.errors;
    p.w.close();
    return out;
  };
  it('one finger writes: a second finger and a palm are ignored, off the path the snail waits, a lifted finger goes on', async () => {
    const r = await hands(GAME);
    expect(r.half).toBeGreaterThan(20);
    expect(r).toMatchObject({ second: r.half, stepAfterSecond: 'trace', off: r.half, note: 'The snail is waiting on the path.', waits: true, lifted: r.half, palm: r.half, done: 'dot', errors: [] });
  });
  it('planted: a pad that takes every pointer lets the second finger write', async () => {
    const r = await hands(changed('game.js', 'if(pen !== null) return;\n', '\n'));
    expect(r.stepAfterSecond).not.toBe('trace');
  });
  it('a touch while a pen writes, or just after, is the side of the hand', async () => {
    const p = await open(); await p.start();
    const pts = p.path('c')[0];
    await p.draw([pts.slice(0, 12)], { pointerType: 'pen' });
    const k = p.LT().tr.k; expect(k).toBeGreaterThan(5);
    await p.draw([pts.slice(10)], { pointerId: 4, pointerType: 'touch' });
    expect(p.LT().tr.k).toBe(k);
    await p.draw([pts.slice(10)], { pointerType: 'pen' }); await p.pass(700);
    expect(p.kind()).toBe('dot');
    p.w.close();
  });
});

describe('writing alone', () => {
  it('a right letter passes after a moment, the snail writes the model over it, and the letter is learnt', async () => {
    const p = await open(); await p.start(); await p.to(0, 1);
    expect(p.kind()).toBe('copy'); expect(p.$('#gap').innerHTML).toBe('<b>c</b>at'); expect(p.$('#wipe').hidden).toBe(true);
    await p.draw(p.hand('c', { shaky: 3, scale: 0.8 }));
    expect(p.$('#ink').innerHTML).toContain('<path'); expect(p.$('#wipe').hidden).toBe(false); expect(p.$('#check').hidden).toBe(false);
    await p.pass(800); expect(p.$('#over').innerHTML).toContain('<path'); expect(p.$('#ink').classList.contains('under')).toBe(true);
    await p.pass(3000);
    expect(p.kind()).toBe('mem'); expect(p.$('#ink').innerHTML).toBe(''); expect(p.$('#task').textContent).toBe(p.T('mem'));
    await p.draw(p.hand('c', { slant: 0.2, scale: 1.2 })); await p.pass(6000);
    expect(p.G.roundKey).toBe('0:2'); expect(p.G.S.known).toBe('c'); expect(p.G.S.shaky).toBe('');
    expect(p.errors).toEqual([]);
    p.w.close();
  });
  const alone = async (game, strokesOf, tries = 1) => {
    const p = await open(game); await p.start(); await p.to(0, 1);
    await p.draw(p.hand('c')); await p.pass(4000);
    const out = { notes: [], kinds: [] };
    for (let i = 0; i < tries; i++) { await p.draw(strokesOf(p)); await p.pass(2700); out.notes.push(p.note()); await p.pass(4000); out.kinds.push(`${p.kind()}${p.LT().step.again ? ' again' : ''}`); }
    out.key = p.G.roundKey; out.save = JSON.parse(p.w.localStorage.getItem(KEY)); out.p = p;
    return out;
  };
  it('backwards: "the other way round", the lines are empty again; the second time the path comes back, and nothing is lost', async () => {
    const r = await alone(GAME, (p) => p.hand('c', { back: 'all' }), 2);
    expect(r.notes[0]).toBe('The other way round. Watch the snail.'); expect(r.kinds).toEqual(['mem', 'trace again']); expect(r.key).toBe('0:1');
    expect(r.p.$('#task').textContent).toBe(r.p.T('trace'));
    await r.p.trace('c'); await r.p.pass(700); expect(r.p.kind()).toBe('mem');
    await r.p.draw(r.p.hand('c')); await r.p.pass(6000);
    expect(r.p.G.roundKey).toBe('0:2'); expect(r.p.G.S.shaky).toBe('c');   // it comes back sooner
    r.p.w.close();
  });
  it('another letter is named, a missing dot is missed, a scribble is looked at together; "I am done" asks at once and "rub out" costs nothing', async () => {
    let r = await alone(GAME, (p) => p.hand('a')); expect(r.notes).toEqual(['You wrote a. Watch the snail.']); r.p.w.close();
    r = await alone(GAME, () => [[[60, 60], [300, 90], [80, 200], [310, 300], [100, 120], [250, 330]]]); expect(r.notes).toEqual(['Let\'s look at it together.']); expect(r.kinds).toEqual(['mem']);
    const p = r.p;
    await p.draw(p.hand('a')); p.$('#wipe').click(); await p.pass(5000);
    expect(p.note()).toBe(''); expect(p.$('#ink').innerHTML).toBe(''); expect(p.kind()).toBe('mem'); expect(p.LT().step.miss).toBe(1);
    await p.draw(p.hand('c')); p.$('#check').click(); await p.pass(200); expect(p.$('#over').innerHTML).toContain('<path');
    await p.pass(6000); expect(p.G.roundKey).toBe('0:2');
    p.w.close();
  });
  it('the Hebrew bar from right to left: said in Hebrew, and the pad is never mirrored', async () => {
    const p = await open(GAME, 'he'); await p.start(); await p.to(2, 6);   // alone: t
    expect(p.LT().step.ch).toBe('t'); expect(p.$('#tray').dir).toBe('ltr'); expect(p.w.getComputedStyle(p.$('#world')).direction).toBe('ltr');
    await p.draw(p.hand('t', { back: [1] })); await p.pass(2700);
    expect(p.note()).toBe('לכיוון השני. הסתכלו על החילזון.');
    p.w.close();
  });
  it('planted: a page that takes whatever was written passes the letter written backwards', async () => {
    const r = await alone(changed('game.js', 'if(r.ok){\n    if(s.slot', 'if(r){\n    if(s.slot'), (p) => p.hand('c', { back: 'all' }));
    expect(r.key).toBe('0:2');
    r.p.w.close();
  });
});

describe('what to do stays in sight, and nothing is said over the picture', () => {
  // the line of the bar that a child reads: its text, and whether the page's own style shows it
  const todo = (p) => ({ text: p.$('#todo').textContent, shown: p.w.getComputedStyle(p.$('#todo')).display !== 'none' && !p.$('#todo').hidden });
  for (const lang of ['en', 'he', 'es']) it(`${lang}: in every step the instruction stands in the bar, also after the word was shown, after a wrong try and with the sound off`, async () => {
    const p = await open(GAME, lang); await p.start();
    const want = async (key) => { expect(todo(p), `${key}, ${lang}`).toEqual({ text: p.T(key).replace(/<[^>]+>/g, ''), shown: true }); };
    await want('trace'); p.$('#show').click(); await p.pass(50); await want('trace');
    await p.trace('c'); await p.pass(700); await want('dot'); p.$('#show').click(); await p.pass(50); await want('dot'); expect(p.$('#task').textContent).toBe('cat');
    await p.to(0, 1); await want('copy'); await p.draw(p.hand('c')); await p.pass(4000); await want('mem');
    await p.draw(p.hand('c', { back: 'all' })); await p.pass(2700);
    expect(todo(p)).toEqual({ text: p.T('direction'), shown: true }); expect(p.$('#todo').classList.contains('msg')).toBe(true);   // what the game says takes the line for a moment
    await p.pass(5000); await want('mem'); expect(p.$('#todo').classList.contains('msg')).toBe(false); expect(p.$('#task').textContent).toBe('_at');
    p.$('#snd').click(); await p.to(0, 8); await want('word'); await p.to(8, 0); await want('trace'); await p.trace('L'); await p.pass(700); await want('big');
    expect(p.errors).toEqual([]);
    p.w.close();
  });
  it('the bubble over the garden is not painted: what it says stands in the bar ("Yes!" too), and screen readers still get it', async () => {
    const p = await open(); await p.start(); await p.to(0, 1);
    await p.draw(p.hand('c')); await p.pass(4000); await p.draw(p.hand('c')); await p.pass(2600);
    for (let i = 0; i < 40 && p.$('#clue').textContent !== 'Yes!'; i++) await p.pass(100);
    expect(p.$('#clue').textContent).toBe('Yes!'); expect(p.$('#todo').textContent).toBe('Yes!');
    expect(GAME.files['index.html']).toMatch(/#clue\{[^}]*clip-path:inset\(50%\)/); expect(p.$('#clue').getAttribute('role')).toBe('status');
    p.w.close();
  });
  it('the small letters of the word keep their place on the lines: one frame from the top line to the baseline for all of them', async () => {
    const p = await open(); await p.start(); await p.to(0, 8);
    await p.draw(p.hand('d')); await p.pass(4000); await p.draw(p.hand('a')); await p.pass(4000);
    const boxes = [...p.$('#gap').querySelectorAll('.slot svg')].map((s) => s.getAttribute('viewBox').split(' ').map(Number));
    expect(boxes).toHaveLength(2);
    for (const b of boxes) { expect(b[1]).toBe(32); expect(b[3]).toBe(216); }   // from above the top line (40) to below the baseline (240), whatever the letter
    expect(p.$('#gap .slot svg').innerHTML).toContain('class="base"');
    // the baseline is as long as its slot, so as long as the word: it once ran across the whole screen, through the picture
    for (const s of p.$('#gap').querySelectorAll('.slot svg')) { const [x, , w] = s.getAttribute('viewBox').split(' ').map(Number), [, from, to] = s.querySelector('.base').getAttribute('d').match(/^M([-\d.]+) [-\d.]+H([-\d.]+)$/).map(Number); expect([from, to]).toEqual([x, x + w]); }
    await p.to(1, 8); await p.draw(p.hand('d')); await p.pass(4000);   // dog: g hangs below the line
    expect(p.$('#gap .slot svg').getAttribute('viewBox').split(' ').map(Number).slice(1).filter((_, i) => i !== 1)).toEqual([32, 316]);
    p.w.close();
  });
  it('where a stroke goes back over itself only the arrows of the piece to come are shown: never two on one spot', async () => {
    const p = await open(); await p.start();
    const spots = () => [...p.$('#guide').querySelectorAll('.arrow')].map((a) => a.getAttribute('transform').match(/translate\(([-\d.]+) ([-\d.]+)\)/).slice(1).map(Number));
    const where = { d: [0, 5], a: [0, 2], b: [4, 2], p: [4, 5], h: [4, 0], n: [3, 2], r: [3, 0], m: [3, 5], u: [5, 0] };
    for (const [ch, [l, r]] of Object.entries(where)) {
      await p.to(l, r); expect(p.LT().step).toMatchObject({ kind: 'trace', ch });
      const pts = p.path(ch)[0];
      for (const part of [0, 0.3, 0.55, 0.8]) {
        if (part) await p.draw([pts.slice(0, Math.floor(pts.length * part))]);
        if (p.kind() !== 'trace' || p.LT().step.ch !== ch) break;
        const a = spots();
        if (pts.length - p.LT().tr.k > 12) expect(a.length, `${ch} at ${part}: an arrow shows the way`).toBeGreaterThan(0);   // on the last bit the end is in sight
        for (const x of a) for (const y of a) if (x !== y) expect(Math.hypot(x[0] - y[0], x[1] - y[1]), `${ch} at ${part}: two arrows on one spot`).toBeGreaterThan(14);
      }
    }
    p.w.close();
  });
});

describe('after the review of 12-28: a pause, the direction while tracing, what is said, the numbers', () => {
  const said = (p) => (p.$('#todo').classList.contains('msg') ? p.$('#todo').textContent : '');
  const where = (ch) => { for (let l = 0; l < D.LEVELS.length; l++) { const r = D.LEVELS[l].plan.findIndex((t) => t.letter === ch && (t.kind === 'quick' || t.kind === 'learn')); if (r >= 0) return [l, r]; } return null; };
  it('a child who stops to think loses nothing: the first line of t waits, after a long while a hint, never a wipe, never a lost try', async () => {
    const p = await open(); await p.start(); await p.to(2, 6);   // t alone: the lines, then from memory
    expect(p.LT().step).toMatchObject({ kind: 'copy', ch: 't' });
    const t = p.hand('t');
    await p.draw([t[0]]); await p.pass(5000);
    expect([said(p), p.LT().ink, p.LT().step.miss, p.kind()]).toEqual(['', 1, 0, 'copy']); expect(p.$('#ink').innerHTML).toContain('<path');
    await p.pass(6000);
    expect([said(p), p.LT().ink, p.LT().step.miss]).toEqual([p.T('goOn'), 1, 0]); expect(p.$('#check').classList.contains('call')).toBe(true);
    await p.pass(20000); expect([p.LT().ink, p.LT().step.miss, p.kind()]).toEqual([1, 0, 'copy']);   // and it goes on waiting
    await p.draw([t[1]]); await p.pass(4000);
    expect(p.kind()).toBe('mem');
    // the button says "I am done" early: a t without its bar is then read as it stands
    await p.draw([t[0]]); p.$('#check').click(); await p.pass(200); expect(said(p)).not.toBe(''); expect(p.LT().step.miss + p.LT().step.back).toBe(0);
    await p.pass(6000); expect(p.LT().step.miss).toBe(1);
    p.w.close();
  });
  it('i without its dot: "the dot is missing", the line stays and the dot can be added; no try is lost', async () => {
    const p = await open(); await p.start(); await p.to(2, 3);
    expect(p.LT().step).toMatchObject({ kind: 'copy', ch: 'i' });
    const i = p.hand('i');
    await p.draw([i[0]]); p.$('#check').click(); await p.pass(300);
    expect(said(p)).toBe(p.T('dotGone')); await p.pass(5000);
    expect([p.LT().ink, p.LT().step.miss, p.kind()]).toEqual([1, 0, 'copy']);
    await p.draw([i[1]]); await p.pass(4000); expect(p.kind()).toBe('mem');
    p.w.close();
  });
  it('tracing teaches the direction: the bar of t from the right is not taken, the game says so at once and the snail shows that stroke again; nothing traced is lost', async () => {
    const p = await open(GAME, 'he'); await p.start(); await p.to(2, 5);
    expect(p.LT().step).toMatchObject({ kind: 'trace', ch: 't' });
    const [stem, bar] = p.path('t');
    await p.draw([stem]); expect(p.LT().tr).toMatchObject({ s: 1, k: 0 });
    p.ptr('pointerdown', ...bar.at(-1)); p.ptr('pointerup', ...bar.at(-1)); await p.pass(100);   // one touch on the far end
    expect(p.LT().tr).toMatchObject({ s: 1, k: 0 }); expect(p.kind()).toBe('trace');
    await p.draw([bar.slice().reverse()]); await p.pass(100);
    expect(p.LT().tr).toMatchObject({ s: 1, k: 0 }); expect(p.kind()).toBe('trace');
    expect(said(p)).toBe('לכיוון השני. הסתכלו על החילזון.'); expect(p.$('#snail').innerHTML).not.toBe(''); expect(p.$('#trail').classList.contains('show')).toBe(true);
    await p.pass(4000);
    expect(p.$('#trail').classList.contains('show')).toBe(false); expect(p.LT().tr).toMatchObject({ s: 1, k: 0 }); expect(p.$('#trail').innerHTML).toContain('<path');   // the stem is still there
    await p.draw([bar]); await p.pass(700); expect(p.kind()).toBe('dot');
    // a line from the bottom up, and o with the clock
    await p.to(2, 0); await p.draw([p.path('l')[0].slice().reverse()]); await p.pass(100);
    expect(said(p)).toBe('לכיוון השני. הסתכלו על החילזון.'); expect(p.LT().tr).toMatchObject({ s: 0, k: 0 });
    await p.to(1, 0); await p.draw([p.path('o')[0].slice().reverse()]); await p.pass(100);
    expect(said(p)).toBe('לכיוון השני. הסתכלו על החילזון.'); expect(p.kind()).toBe('trace');
    p.w.close();
  });
  it('what is said names only what is on the pad: no arrows outside the printed sheet, and the snail is there whenever it is named', async () => {
    const all = (lang) => Object.entries(new Function('window', `${GAME.files['l10n.js']}; return window.CDE_STRINGS`)({})[lang]);
    for (const lang of ['en', 'he', 'es']) expect(all(lang).filter(([k, v]) => k !== 'sheetHow' && /arrow|חיצ|חץ|flecha/i.test(v)).map(([k]) => k), lang).toEqual([]);
    const snail = /snail|חילזון|caracol/;
    for (const lang of ['en', 'he', 'es']) {
      const p = await open(GAME, lang); await p.start(); await p.to(0, 1);
      await p.draw(p.hand('c')); await p.pass(4000);
      for (const strokes of [p.hand('c', { back: 'all' }), p.hand('a')]) {
        await p.draw(strokes); p.$('#check').click(); await p.pass(400);
        expect(said(p), lang).toMatch(snail); expect(p.$('#snail').innerHTML, `${lang}: "${said(p)}" and no snail`).not.toBe('');
        await p.pass(6000);
        if (p.kind() !== 'mem') break;
      }
      p.w.close();
    }
  });
  it('another letter is told as "You wrote a", never as "This is a"; a right picture written another way is not called another letter', async () => {
    const p = await open(); await p.start(); await p.to(4, 3);   // b alone
    expect(p.LT().step).toMatchObject({ kind: 'copy', ch: 'b' });
    await p.draw(p.hand('d')); p.$('#check').click(); await p.pass(300);
    expect(said(p)).toBe('You wrote d. Watch the snail.');
    await p.pass(6000);
    const b = C.letter('b').s[0].p, bowl = b.slice(Math.floor(b.length * 0.45)).reverse(), at = ([x, y]) => [x + C.ox('b'), y + OY];
    await p.draw([b.slice(0, 51).map(at), bowl.map(at)]); p.$('#check').click(); await p.pass(300);   // the stem, then the bowl the other way round
    expect(said(p)).toBe(p.T('way')); expect(said(p)).not.toMatch(/You wrote/);
    p.w.close();
  });
  it('the number 1 of a stroke stays readable beside the 2 that starts on the same point: on the pad and on the sheet', async () => {
    const p = await open(); await p.start();
    for (const ch of 'ABDEFMNPR') {
      await p.to(...where(ch)); expect(p.LT().step).toMatchObject({ kind: 'trace', ch });
      const nums = [...p.$('#guide').querySelectorAll('text')].map((t) => [t.textContent, +t.getAttribute('x'), +t.getAttribute('y')]);
      expect(nums.map((n) => n[0]).slice(0, 2), ch).toEqual(['1', '2']);
      for (const a of nums) for (const b of nums) if (a !== b) expect(Math.hypot(a[1] - b[1], a[2] - b[2]), `${ch}: ${a[0]} and ${b[0]} on the pad`).toBeGreaterThanOrEqual(24);
    }
    for (const L of D.LEVELS) {
      const page = new p.w.DOMParser().parseFromString(p.LT().sheet(L), 'text/html');
      for (const g of page.querySelectorAll('svg > g')) {
        const c = [...g.querySelectorAll('circle.num')].map((x) => [+x.getAttribute('cx'), +x.getAttribute('cy'), +x.getAttribute('r')]);
        for (const a of c) for (const b of c) if (a !== b) expect(Math.hypot(a[0] - b[0], a[1] - b[1]), `sheet ${L.letters}: two numbers on each other`).toBeGreaterThanOrEqual(a[2] + b[2]);
      }
      expect(page.querySelectorAll('circle.num').length).toBe(page.querySelectorAll('svg text').length);
    }
    p.w.close();
  });
  it('a capital written small is taken, with a word about its size and the model at its full height', async () => {
    const p = await open(); await p.start(); await p.to(10, 0);   // C: trace, then from memory
    await p.trace('C'); await p.pass(700); expect(p.LT().step).toMatchObject({ kind: 'mem', ch: 'C' });
    await p.draw(write(C, 'c', { at: [C.ox('c'), OY] }, random(1))); await p.pass(900);
    expect(said(p)).toBe(p.T('size'));
    const g = p.$('#over g').getAttribute('transform'); expect(g).toBe(`translate(${C.ox('C').toFixed(1)} ${OY.toFixed(1)}) scale(1.000)`);
    await p.pass(8000); expect(p.G.roundKey).toBe('10:1');
    p.w.close();
  });
  it('letters come back by turns: on later days the ones asked longest ago, the hard ones first; in Spanish nothing but the level is kept', async () => {
    const d = new Date(), today = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    let save = JSON.stringify({ lvl: 2, round: 0, done: [0, 1], snd: true, known: 'cadogq', shaky: '', day: 20261201 }); const seen = [];
    for (let day = 0; day < 3; day++) {
      const p = await open(GAME, 'en', { saved: [KEY, save] }); await p.start();
      const warm = p.LT().R.steps.filter((x) => x.warm).map((x) => x.ch); seen.push(warm.join(''));
      for (const ch of warm) { await p.draw(p.hand(ch)); await p.pass(4000); }
      save = JSON.stringify({ ...JSON.parse(p.w.localStorage.getItem(KEY)), ...{ known: p.G.S.known, day: 20261201 } });
      p.w.close();
    }
    expect(seen).toEqual(['ca', 'do', 'gq']);
    let p = await open(GAME, 'en', { saved: [KEY, JSON.stringify({ lvl: 2, round: 0, done: [], snd: true, known: 'cadogq', shaky: 'g', day: 20261201 })] });
    expect(p.LT().R.steps.filter((x) => x.warm).map((x) => x.ch).join('')).toBe('gc'); p.w.close();
    // Spanish (and Arabic): their privacy pages do not name the letters, so they are not kept there
    p = await open(GAME, 'es', { saved: [KEY, JSON.stringify({ lvl: 0, round: 1, done: [], snd: true, known: 'ca', shaky: 'a', day: 20261201 })] }); await p.start();
    expect(p.LT().R.steps.map((x) => x.kind)).toEqual(['copy', 'mem']);
    await p.draw(p.hand('c')); await p.pass(4000); await p.draw(p.hand('c')); await p.pass(6000);
    expect(p.G.roundKey).toBe('0:2'); expect(Object.keys(JSON.parse(p.w.localStorage.getItem(KEY))).sort()).toEqual(['done', 'lvl', 'round', 'snd']);
    p.w.close();
    expect(today).toBeGreaterThan(20261201);
  });
  it('the privacy page names what is kept, in English and in Hebrew, in the paragraph on what is stored', async () => {
    const { readFileSync, readdirSync } = await import('node:fs'), line = (f) => readFileSync(`src/utils/${f}`, 'utf8').split('\n').filter((l) => /^\s*privacyStorageDesc:/.test(l));
    expect(line('i18n.js')[0]).toMatch(/Letter Trail the letters learnt, the letters that were hard and the day of the last game/);
    expect(line('i18n-he.js')[0]).toMatch(/Letter Trail האותיות שנלמדו, האותיות שהיו קשות ויום המשחק האחרון/);
    // the other languages' pages do not change now, so nothing of it is kept there
    for (const f of readdirSync('src/utils').filter((x) => /^i18n-(?!he)\w+\.js$/.test(x))) expect(line(f).join(''), f).not.toMatch(/Letter Trail/);
    expect(line('i18n.js').slice(1).join('')).not.toMatch(/Letter Trail/);
    expect(GAME.files['game.js']).toMatch(/var KEEPS = !window\.CDE_FIT \|\| window\.CDE_FIT\.keeps\(LANG\)/);
  });
});

describe('a clue is never the answer, and costs nothing', () => {
  it('tracing: begun, nothing written is lost; from memory: the word again and its other letters, never the letter; also after 15 quiet seconds', async () => {
    const p = await open(); await p.start();
    await p.draw([p.path('c')[0].slice(0, 25)]);
    const k = p.LT().tr.k; expect(k).toBeGreaterThan(10);
    p.$('#help').click(); await p.pass(3000);
    expect(p.LT().tr.k).toBe(k); expect(p.$('#trail').innerHTML).toContain('<path');
    await p.pass(16000); expect(p.LT().tr.k).toBe(k);   // the clue that comes by itself
    await p.to(0, 4);
    const ch = p.LT().step.ch, n = p.plays.length;
    await p.pass(16000);
    expect(p.plays.length).toBe(n + 1); expect(p.$('#gap').textContent).toBe(D.KEY[ch].replace(ch, '')); expect(p.$('#model').innerHTML).toBe(''); expect(p.$('#gap b')).toBe(null);
    expect(p.kind()).toBe('mem'); expect(p.LT().step.miss).toBe(0); expect(p.errors).toEqual([]);
    p.w.close();
  });
});

describe('what is kept', () => {
  it('only the level, the task, finished levels, the sound, letters and a day: never a stroke', async () => {
    const p = await open(); await p.start(); await p.to(0, 1);
    await p.draw(p.hand('c')); await p.pass(4000); await p.draw(p.hand('c')); await p.pass(6000);
    const keys = Array.from({ length: p.w.localStorage.length }, (_, i) => p.w.localStorage.key(i)), s = JSON.parse(p.w.localStorage.getItem(KEY));
    expect(keys.filter((k) => k !== 'cde_fit' && k !== 'cde_played')).toEqual([KEY]);
    expect(Object.keys(s).sort()).toEqual(['day', 'done', 'known', 'lvl', 'round', 'shaky', 'snd']);
    expect(s).toMatchObject({ lvl: 0, round: 2, done: [], known: 'c', shaky: '' }); expect(String(s.day)).toMatch(/^20\d{6}$/);
    for (const st of [p.w.localStorage, p.w.sessionStorage]) for (let i = 0; i < st.length; i++) expect(st.getItem(st.key(i)), st.key(i)).not.toMatch(/\d\.\d+\s*,\s*\d/);   // no row of points anywhere
    p.w.close();
  });
  it('on a later day two letters from before come first, the shaky one before the oldest; on the same day they do not', async () => {
    const save = (day) => [KEY, JSON.stringify({ lvl: 0, round: 6, done: [], snd: true, known: 'cad', shaky: 'a', day })];
    const d = new Date(), today = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    let p = await open(GAME, 'en', { saved: save(20261201) });
    expect(p.G.roundKey).toBe('0:6'); expect(p.LT().R.steps.map((s) => `${s.kind} ${s.ch}`)).toEqual(['mem a', 'mem c', 'copy d', 'mem d']); expect(p.$('#task').textContent).toBe(p.T('warm'));
    expect(JSON.parse(p.w.localStorage.getItem(KEY)).day).toBe(today);
    p.w.close();
    p = await open(GAME, 'en', { saved: save(today) }); expect(p.LT().R.steps.map((s) => s.kind)).toEqual(['copy', 'mem']); p.w.close();
    p = await open(GAME, 'en', { saved: [KEY, '{"lvl":2,"round":1,"known":["x"],"shaky":"<b>","day":"soon"}'] }); expect(p.G.S).toMatchObject({ lvl: 2, round: 1, known: '', shaky: '', day: expect.any(Number) }); expect(p.errors).toEqual([]); p.w.close();
    p = await open(GAME, 'en', { saved: [KEY, 'not json'] }); expect(p.G.roundKey).toBe('0:0'); expect(p.errors).toEqual([]); p.w.close();
  });
});

describe('the word at the end of a level, the dots, and the sheets', () => {
  it('the word is written letter by letter into slots that fill from the left, in the child\'s own writing', async () => {
    const p = await open(); await p.start(); await p.to(0, 8);
    expect(p.LT().R.kind).toBe('word'); expect(p.$('#task').textContent).toBe(p.T('word')); expect(p.$('#pic').getAttribute('src')).toBe('/images/dad.webp');
    const slots = () => [...p.$('#gap').querySelectorAll('.slot')].map((s) => (s.querySelector('svg') ? 'ink' : s.textContent) + (s.classList.contains('here') ? '*' : ''));
    expect(slots()).toEqual(['*', '', '']);
    await p.draw(p.hand('d')); await p.pass(4000); expect(slots()).toEqual(['ink', '*', '']);
    await p.draw(p.hand('a')); await p.pass(4000); expect(slots()).toEqual(['ink', 'ink', '*']);
    await p.draw(p.hand('d')); await p.pass(8000);
    expect(slots()).toEqual(['ink', 'ink', 'ink']);   // the whole word in the child's own writing, behind the card
    expect(p.$('#card').hidden).toBe(false); expect(p.$('#nextLevelBtn').textContent).toContain('o g q'); expect(p.G.S.done).toEqual([0]);
    expect(p.w.localStorage.getItem(KEY)).not.toMatch(/\d+\.\d+,/);
    p.w.close();
  });
  it('without drawing: the first Tab brings the dots, the next one glows while tracing, arrow keys walk them, and from memory none glows', async () => {
    const p = await open(); await p.start();
    expect(p.$('#dots').hidden).toBe(true);
    p.w.document.dispatchEvent(new p.w.KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    expect(p.$('#dots').hidden).toBe(false); expect(p.$('#mode').getAttribute('aria-pressed')).toBe('true');
    expect(p.$('#dots').querySelectorAll('button.glow')).toHaveLength(1); expect(p.$('#dots .glow').dataset.id).toBe(C.way('c').seq[0]);
    p.$('#dots .glow').click(); await p.pass(100);
    expect(p.$('#dots .glow').dataset.id).toBe(C.way('c').seq[1]);
    p.$('#dots .glow').click(); await p.pass(100); expect(p.$('#trail').innerHTML).toContain('<path'); expect(p.$('#dots .glow').dataset.id).toBe(C.way('c').seq[2]);
    await p.to(0, 4); expect(p.kind()).toBe('mem'); expect(p.$('#dots').querySelectorAll('button.glow')).toHaveLength(0); expect(p.$('#dots').querySelectorAll('button').length).toBeGreaterThanOrEqual(10);
    p.$('#mode').click(); expect(p.$('#dots').hidden).toBe(true);
    p.w.close();
  });
  it('for parents: thirteen pencil sheets from the text below the game, this level\'s sheet from the list of levels; each with its letters, start dots, arrows and empty lines', async () => {
    const p = await open();
    p.$('#printAll').click();
    const pages = [...p.$('#sheets').querySelectorAll('.pg')];
    expect(pages).toHaveLength(13); expect(p.prints.n).toBe(1);
    expect(pages.map((x) => x.querySelector('h2').textContent)).toEqual(D.LEVELS.map((l) => `Letter Trail: ${[...l.letters].join(' ')}`));
    pages.forEach((x, i) => { const n = D.LEVELS[i].letters.length; expect(x.querySelectorAll('svg text').length, `sheet ${i + 1}: a number on every stroke`).toBeGreaterThanOrEqual(n + D.LEVELS[i].word.length); expect(x.querySelector('svg').getAttribute('viewBox')).toMatch(/^0 0 1000 (\d+)$/); expect(+x.querySelector('svg').getAttribute('viewBox').split(' ')[3]).toBeLessThanOrEqual(1350); });
    p.$('#lvl').click(); await p.pass(100);
    expect(p.$('#sheetBtn').textContent).toContain(p.T('sheet')); p.$('#sheetBtn').click();
    expect(p.$('#sheets').querySelectorAll('.pg')).toHaveLength(1); expect(p.prints.n).toBe(2);
    // the sheets are for paper only, and the page claims no result
    expect(GAME.files['index.html']).toMatch(/#sheets\{display:none;\}/); expect(GAME.files['index.html']).not.toMatch(/improve|better handwriting|proven|research shows/i);
    p.w.close();
  });
});

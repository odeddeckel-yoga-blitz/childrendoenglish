// Ask It! (/games/ask-it/), the page itself in jsdom: the real page, its real scripts, a stand-in for the sound.
// Kept here: the teach cards come once; nothing marks the answer before the tap; a gap or build round says only the answer until
// the question is right; after a first miss the game says what went wrong without the right word, after a second one the right
// question stands; six first-try rights make a level, tapping everything does not; what is saved. The rounds themselves:
// askIt.test.js. Sizes and looks: e2e/ask-it.spec.js.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { openGame, closeGame, tick } from './helpers/gamePage.js';

vi.setConfig({ testTimeout: 30000 });
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const AI = () => window.AI, T = (k) => window.CDE_T(k), strip = (s) => s.replace(/<[^>]+>/g, '');
const clip = (s) => `${AI().C.slug(s)}.mp3`;
let g;
const open = (lang = 'en', seen = true) => { if (seen) localStorage.setItem('cde_ai_best', JSON.stringify({ t_three: 1, t_five: 1 })); g = openGame('ask-it', `?lang=${lang}`); g.start(); return g; };
// the round is answered right (every tile of a built question), then the game goes on by itself
const solve = () => { let n = 0; while (!AI().S.answered && AI().dbg.stepForTest() && n++ < 20); };
const onward = async () => { const k = AI().roundKey; for (let t = 0; t < 15000 && AI().roundKey === k; t += 100) await tick(100); };
const right = async () => { solve(); await onward(); };
const miss = () => AI().dbg.missForTest();
// a whole wrong question: the tiles as they lie
const missBuild = () => { for (const b of $$('.bank .opt')) if (b.getAttribute('aria-disabled') !== 'true' && !AI().S.answered && $$('.qslot:not(.full)').length) b.click(); };

beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); });
afterEach(() => { closeGame(); vi.useRealTimers(); for (const k of ['AI', 'AI_CORE', 'AI_ART', 'TBC_ART', 'WI_ART']) delete window[k]; });

describe('Ask It!: the teach cards', () => {
  it('a first visit: three cards, each with the word, what it asks about, a picture and one spoken example; then the first round', async () => {
    open('en', false);
    for (const [i, w] of ['Who', 'What', 'Where'].entries()) {
      expect($('.tword').textContent).toBe(`${w}?`); expect($('.tgloss')).toBeNull(); expect($('.tasks').textContent).toBe(strip(T(`asks_${w}`)));
      expect($('.teach .pic.room svg')).toBeTruthy(); expect($('.tcount').textContent).toBe(`${i + 1} / 3`); expect($$('.dot')).toHaveLength(0);
      const t = AI().C.teach(w); expect($('.tex').textContent).toBe(`${t.q} ${t.ans}`);
      await tick(2500); expect(g.said.slice(-3)).toEqual([clip(`${w}?`), clip(t.q), clip(t.ans)]);
      expect(AI().roundKey).toBe(`teach:${w}`); $('#nextBtn').click();
    }
    expect(AI().roundKey).toBe('0:1'); expect($$('.dot')).toHaveLength(6);
    expect(JSON.parse(localStorage.getItem('cde_ai_best'))).toEqual({ t_three: 1 });
  });
  it('seen once, they do not come again; in Hebrew the card says what the word means, and no round does before the tap', async () => {
    open('he', false); expect($('.tgloss').textContent).toBe('מי'); expect($('.tword').getAttribute('dir')).toBe('ltr');
    for (let i = 0; i < 3; i++) $('#nextBtn').click();
    for (const l of [0, 1, 2, 3, 4]) {
      localStorage.setItem('cde_ai_best', JSON.stringify({ t_three: 1, t_five: 1 })); AI().dbg.startLevel(l);
      for (let i = 0; i < 12; i++) { expect($('.tword')).toBeNull(); expect([...$('#app').querySelectorAll('*')].flatMap((e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue)).join(' '), `level ${l + 1}`).not.toMatch(/(^|[\s(])(מי|מה|איפה|מתי|כמה)([\s?.,)]|$)/); AI().dbg.startLevel(l); }
    }
  });
});

describe('Ask It!: a round with a gap', () => {
  it('before the tap nothing is marked and only the answer is said; the question is said when it is right', async () => {
    open(); const r = AI().r; await tick(900);
    expect(r.mode).toBe('gap'); expect($('.gap').textContent.trim()).toBe(''); expect($('.ans').textContent).toBe(r.ans);
    expect($$('#app .ok, #app .no, #app .right, #app .filled')).toHaveLength(0); expect(new Set($$('#app .opt').map((b) => b.className)).size).toBe(1);
    expect($$('#app .opt').map((b) => b.textContent).sort()).toEqual(['What', 'Where', 'Who']);
    expect(g.said).toEqual([clip(r.ans)]); expect($('#app').textContent).not.toContain(r.q);
    solve(); expect($('.gap').textContent).toBe(r.a); expect($('.gap.filled')).toBeTruthy(); expect($$('.dot.done')).toHaveLength(1);
    await tick(1500); expect(g.said.slice(1)).toEqual([clip(r.q), clip(r.ans)]);
    await onward(); expect(AI().roundKey).toBe('0:2'); expect(AI().r).not.toBe(r);
  });
  it('a first miss: what the tapped word asks about and what the answer is, not the right word; the child tries again', async () => {
    open(); const r = AI().r, wrong = r.opts.find((o) => o !== r.a); await tick(900);
    $$('#app .opt').find((b) => b.textContent === wrong).click();
    const fb = $('.feedback').textContent;
    expect(fb).toBe(`${strip(T(`asks_${wrong}`))} ${T(`is_${r.kind}`)}`); expect(fb).not.toContain(r.a);
    expect($('#nextBtn')).toBeNull(); expect($$('#app .right, #app .ok')).toHaveLength(0); expect($$('.dot.done')).toHaveLength(0);
    expect(g.said).toEqual([clip(r.ans)]);   // the question is still not said
    await tick(1200); expect($('.gap').textContent.trim()).toBe('');   // the wrong word has left the gap
    solve(); expect($$('.dot.done'), 'right at the second try fills no dot').toHaveLength(0); expect($('.gap').textContent).toBe(r.a);
  });
  it('a second miss: the right question stands with one line that says why, and Next goes on', async () => {
    open(); const r = AI().r; await tick(900);
    miss(); miss();
    expect($('.gap').textContent).toBe(r.a); expect($$('#app .opt.right').map((b) => b.textContent)).toEqual([r.a]);
    expect($('.feedback .lead').textContent).toBe(strip(T(`so_${r.kind}`))); expect($$('.dot.done')).toHaveLength(0);
    await tick(1500); expect(g.said.slice(-2)).toEqual([clip(r.q), clip(r.ans)]);
    $('#nextBtn').click(); await onward(); expect(AI().roundKey).toBe('0:2');
  });
});

describe('Ask It!: a level', () => {
  it('six first-try rights: the card with three stars, kept on the device, and the way to the next level with its teach cards', async () => {
    open(); const keys = [];
    for (let i = 0; i < 6; i++) { expect($$('.dot.done')).toHaveLength(i); keys.push(AI().r.key); await right(); }
    expect(new Set(keys).size, 'a round twice').toBe(6);
    expect($('#app .card h2').textContent).toBe('Level done!'); expect($$('.stars .on')).toHaveLength(3);
    expect(JSON.parse(localStorage.getItem('cde_ai_best'))).toEqual({ t_three: 1, t_five: 1, three: 3 });
    expect(Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter((k) => !/^cde_(fit|played)$/.test(k)), 'nothing else is kept').toEqual(['cde_ai_best']);
    localStorage.setItem('cde_ai_best', JSON.stringify({ t_three: 1, three: 3 }));
    $('#nextLevelBtn').click(); expect(AI().S.lvl).toBe(1); expect($('.tword').textContent).toBe('When?');
    $('#nextBtn').click(); expect($('.tword').textContent).toBe('How many?'); $('#nextBtn').click();
    expect(AI().roundKey).toBe('1:1'); expect($$('#app .opt')).toHaveLength(5);
  });
  it('tapping everything does not finish a level: after nine rounds it is offered once more, and the question words can be seen again', async () => {
    open();
    for (let i = 0; i < 9; i++) { expect($('#app .card')).toBeNull(); miss(); miss(); $('#nextBtn').click(); await onward(); }
    expect($('#app .card h2').textContent).toBe('Almost!'); expect($('#nextLevelBtn')).toBeNull(); expect($$('.stars')).toHaveLength(0);
    expect(JSON.parse(localStorage.getItem('cde_ai_best')).three).toBeUndefined();
    $('#teachBtn').click(); expect($('.tword').textContent).toBe('Who?');
  });
  it('a miss now and then: the level still ends, with fewer stars', async () => {
    open();
    for (let i = 0; i < 8 && !$('#app .card'); i++) { if (i < 2) { miss(); solve(); await onward(); } else await right(); }
    expect($$('.stars .on')).toHaveLength(2); expect(AI().S.asked).toBe(8);
  });
  it('all five levels to the end, then rounds without end and without dots', async () => {
    open();
    for (let l = 0; l < 5; l++) {
      expect(AI().S.lvl).toBe(l);
      for (let i = 0; i < 6; i++) await right();
      if (l < 4) { localStorage.setItem('cde_ai_best', JSON.stringify({ t_three: 1, t_five: 1 })); $('#nextLevelBtn').click(); }
    }
    expect($('#keepBtn')).toBeTruthy(); expect($('#againBtn')).toBeTruthy();
    $('#keepBtn').click(); expect(AI().S.free).toBe(true); expect($$('.dot')).toHaveLength(0); expect($('.hud-level').textContent).toBe('Free play');
    const modes = new Set(); for (let i = 0; i < 12; i++) { modes.add(AI().r.mode); await right(); }
    expect(modes.size).toBeGreaterThan(1);
  });
});

describe('Ask It!: building the question', () => {
  const start = (l = 2) => { open(); g.said.length = 0; AI().dbg.startLevel(l); return AI().r; };
  it('empty places, lower-case tiles with one too many; the tiles in the right order make the question, its first word with a capital', async () => {
    const r = start(); await tick(900);
    expect($$('.qslot')).toHaveLength(r.target.length); expect($$('.bank .opt').map((b) => b.textContent)).toEqual(r.tiles); expect(r.tiles).toHaveLength(r.target.length + 1);
    for (const w of r.tiles) expect(w === w.toLowerCase() || AI().C.KIDS.includes(w), w).toBe(true);
    expect($('.qmark').textContent).toBe('?'); expect(g.said).toEqual([clip(r.ans)]); expect($$('#app .ok, #app .no, #app .lock')).toHaveLength(0);
    solve();
    expect($$('.qslot .placed').map((b) => b.textContent).join(' ')).toBe(AI().C.shown(r.target)); expect($('.qline.ok')).toBeTruthy(); expect($$('.dot.done')).toHaveLength(1);
    await tick(1500); expect(g.said.slice(1)).toEqual([clip(r.q), clip(r.ans)]);
  });
  it('a tap on a placed tile takes it back', () => {
    const r = start(); const first = $$('.bank .opt')[0]; first.click();
    expect($$('.qslot.full')).toHaveLength(1); expect(first.classList.contains('used')).toBe(true);
    $('.qslot .placed').click(); expect($$('.qslot.full')).toHaveLength(0); expect(first.classList.contains('used')).toBe(false); expect(AI().r).toBe(r);
  });
  it('a first wrong question: one line on the kind of mistake, the tiles in the right place stay, the others go back; a second one shows the question', async () => {
    const r = start(); missBuild();
    const seq = r.tiles.slice(0, r.target.length), res = AI().C.built(r, seq), keep = AI().C.inPlace(r, seq).filter(Boolean).length;
    expect(res.ok).toBe(false); expect($('.qline.no')).toBeTruthy(); expect($('#nextBtn')).toBeNull();
    expect($('.feedback').textContent).not.toContain(AI().C.shown(r.target)); expect($('.feedback').textContent.length).toBeGreaterThan(10);
    await tick(1300);
    expect($$('.qslot.full')).toHaveLength(keep); expect($$('.qslot.lock')).toHaveLength(keep); expect($$('.dot.done')).toHaveLength(0);
    if (keep < r.target.length - 1) { missBuild(); }
    if (!AI().S.answered) { solve(); expect($$('.dot.done')).toHaveLength(0); return; }
    expect($('.qline.shown')).toBeTruthy(); expect($$('.qslot .placed').map((b) => b.textContent).join(' ')).toBe(AI().C.shown(r.target));
    expect($('.feedback .lead').textContent).toBe(strip(T(`so_${r.kind}`))); expect($('#nextBtn')).toBeTruthy();
  });
  it('level 4: the extra tile is the other of is / are, and the line after it says so', async () => {
    let r = start(3); for (let i = 0; i < 40 && !r.many; i++) { AI().dbg.startLevel(3); r = AI().r; }
    expect(r.extra).toBe('is'); expect(r.target).toContain('are');
    const wrong = r.target.map((w) => (w === 'are' ? 'is' : w));
    for (const w of wrong) $$('.bank .opt').find((b) => b.textContent === w).click();
    expect($('.feedback').textContent).toBe(strip(T('why_be')));
    AI().dbg.startLevel(3); let m = AI().r; for (let i = 0; i < 60 && m.target[0] !== 'how'; i++) { AI().dbg.startLevel(3); m = AI().r; }
    const swap = m.target.slice(); [swap[swap.length - 1], swap[swap.length - 2]] = [swap[swap.length - 2], swap[swap.length - 1]];
    for (const w of swap) $$('.bank .opt').find((b) => b.textContent === w).click();
    expect($('.feedback').textContent).toBe(strip(T('why_many')));
    // while the wrong question is red nothing can be moved
    const full = $$('.qslot.full').length; $('.qslot .placed').click(); expect($$('.qslot.full')).toHaveLength(full);
  });
});

describe('Ask It!: listen and answer', () => {
  it('the question is said, its words wait behind a button; four answers, the right one fills a dot', async () => {
    open(); g.said.length = 0; AI().dbg.startLevel(4); const r = AI().r; await tick(900);
    expect(g.said).toEqual([clip(r.q)]); expect($('#app').textContent).not.toContain(r.q); expect($('.sent.veil').hidden).toBe(true);
    expect($$('#app .opt').map((b) => b.textContent)).toEqual(r.opts); expect(r.opts).toHaveLength(4);
    $('#showBtn').click(); expect($('.sent').textContent).toBe(r.q); expect($('.sent').hidden).toBe(false); expect($('#showBtn')).toBeNull();
    solve(); expect($$('.dot.done')).toHaveLength(1);
  });
  it('a miss: an answer of another kind is told by its kind, an answer of the right kind sends the child back to the picture', async () => {
    open(); AI().dbg.startLevel(4); const r = AI().r;
    $$('#app .opt').find((b) => b.textContent === r.others[0]).click();
    expect($('.feedback').textContent).toBe(`${strip(T(`asks_${r.word}`))} ${T(`is_${r.kinds[r.others[0]]}`)}`); expect($('.sent').textContent).toBe(r.q);
    AI().dbg.startLevel(4); const r2 = AI().r;
    $$('#app .opt').find((b) => b.textContent === r2.false).click(); expect($('.feedback').textContent).toBe(T('look'));
  });
  it('the loudspeaker after a right answer says it again and the game still goes on; the last card says "every question" only when it was so', async () => {
    open(); const k = AI().roundKey; solve(); await tick(300); $('#sayBtn').click(); await tick(200); $('#sayBtn').click();
    await onward(); expect(AI().roundKey).not.toBe(k); expect(AI().S.answered).toBe(false);
    AI().dbg.startLevel(4); for (let i = 0; i < 6; i++) await right();
    expect($('#app .card p').textContent).toBe(T('endSome'));
  });
});

describe('Ask It!: sound and languages', () => {
  it('only the game\'s own clips are played, one per text the game knows', async () => {
    open(); for (let i = 0; i < 6; i++) await right();
    const known = new Set(AI().C.says().map((s) => clip(s)));
    expect(g.said.length).toBeGreaterThan(12); for (const s of g.said) expect(known.has(s), s).toBe(true);
  });
  it('the rule and the worksheet: each language to its own page; in Spanish the line waits for its page', () => {
    open('he'); expect(T('sheet')).toContain('href="/he/english-grammar/question-words/"'); expect($('#menu .sheet').hidden).toBe(false); closeGame();
    open('en'); expect($('#menu .sheet a').getAttribute('href')).toBe('/grammar/question-words/'); expect($('#menu .sheet').hidden).toBe(false); closeGame();
    open('es'); expect($('#menu .sheet').hidden).toBe(true);
  });
  it.each(['he', 'es'])('%s: what to do is in the language, the English is marked as English and left to right', async (lang) => {
    open(lang); await tick(300);
    expect($('.hud-label').textContent).toBe(strip(T('ask_three'))); expect($('.hud-label').textContent).not.toBe('Which question word is missing?');
    for (const e of [$('.sent'), $('.ans'), $('.opts')]) { expect(e.getAttribute('lang')).toBe('en'); expect(e.getAttribute('dir')).toBe('ltr'); }
    miss(); for (const b of $$('.feedback bdi')) { expect(b.getAttribute('dir')).toBe('ltr'); expect(b.getAttribute('lang')).toBe('en'); }
    expect($$('.feedback bdi')).toHaveLength(1);
  });
});

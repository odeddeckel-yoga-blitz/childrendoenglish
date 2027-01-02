// What a child sees in any game, as rules a machine can check. The spec is e2e/child-view.spec.js; which games exist comes from
// the hub list. Two halves: the RULES run in the page and return faults as "code: what" (no pixels in it, so a fault can be
// listed); the DRIVERS say, per game, what an answer is. An answer is always a real touch at the middle of what the child sees:
// a game's own solveForTest() only NAMES the control (its .click() is caught, not run), so a covered answer cannot pass.

// phone sizes, small one first: every screen that stands still is looked at in both
export const SIZES = [[360, 640], [390, 844]];

// ---- before the page loads: the same deal every time, short waits, clips that "play" for a moment, and the rules ----
export async function install(page) {
  await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  await page.addInitScript(() => {
    let s = 20261227;
    Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const st = window.setTimeout.bind(window), si = window.setInterval.bind(window), FAST = 8;   // the game's own order of things, eight times quicker
    window.setTimeout = (f, ms, ...a) => st(f, (+ms || 0) / FAST, ...a);
    window.setInterval = (f, ms, ...a) => si(f, Math.max(10, (+ms || 0) / FAST), ...a);
    window.__plays = [];
    const over = (el, v) => Object.defineProperty(el, 'ended', { value: v, configurable: true });
    HTMLMediaElement.prototype.play = function () {
      window.__plays.push(this.src); over(this, false); const n = (this.__n = (this.__n || 0) + 1);
      st(() => { if (this.__n !== n) return; over(this, true); this.dispatchEvent(new Event('ended')); }, 40);
      return Promise.resolve();
    };
    HTMLMediaElement.prototype.pause = function () { this.__n = (this.__n || 0) + 1; };
    if (window.speechSynthesis) window.speechSynthesis.speak = () => {};
  });
  await page.addInitScript(rules);
}

// ---- the rules, in the page as window.__cv ----
function rules() {
  const W = () => document.documentElement.clientWidth, H = () => document.documentElement.clientHeight;   // not innerWidth: a phone zooms out when something is too wide
  const box = (e) => e.getBoundingClientRect();
  const all = (sel, root = document) => [...root.querySelectorAll(sel)];
  const shown = (e) => !!e && e.getClientRects().length > 0 && box(e).width > 2 && box(e).height > 2 && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  const words = (e) => (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim();
  const name = (e) => e.id ? '#' + e.id : e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : '');
  const rgb = (c) => { const n = (c.match(/[\d.]+/g) || []).map(Number); return n.length < 4 ? [...n.slice(0, 3), 1] : n; };
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  const ground = (e) => { for (let n = e; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c[3] > 0.5) return c.slice(0, 3); } return [255, 255, 255]; };
  // a solid button: its own colour stands out from what it lies on. A white button with a line round it does not.
  const solid = (e) => { const c = rgb(getComputedStyle(e).backgroundColor); return c[3] > 0.5 && ratio(c.slice(0, 3), ground(e.parentElement)) >= 3; };
  const paints = (e) => { const s = getComputedStyle(e); return rgb(s.backgroundColor)[3] > 0.1 || s.backgroundImage !== 'none' || parseFloat(s.borderTopWidth) > 0 || /^(IMG|SVG|PATH|USE)$/i.test(e.tagName) || [...e.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim()); };
  const area = (r) => Math.max(0, Math.min(r.right, W()) - Math.max(r.left, 0)) * r.height;
  const loud = (e) => area(box(e)) * (solid(e) ? 2 : 1) * (paints(e) || all('*', e).some(paints) ? 1 : 0);   // a hit area nobody sees is not loud
  const controls = (root = document) => all('a[href],button,[role=button]', root).filter((e) => shown(e) && !e.disabled);
  const EDGE = 0.1;   // a tenth of a button may hang over the edge: letters are a little wider on some machines
  const inView = (r) => r.top >= -r.height * EDGE && r.bottom <= H() + r.height * EDGE && r.left >= -r.width * EDGE && r.right <= W() + r.width * EDGE;

  // can a finger hit it, without scrolling first? '' or why not
  const reach = (e) => {
    if (!shown(e)) return 'not shown';
    const r = box(e), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (!inView(r)) return r.bottom > H() + r.height * EDGE ? 'below the screen' : 'off the screen';
    const hit = document.elementFromPoint(x, y);
    return hit && (hit === e || e.contains(hit)) ? '' : 'under ' + (hit ? name(hit) : 'nothing');
  };
  const lines = (e) => {
    const out = [], w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (!n.nodeValue.trim() || !shown(n.parentElement) || n.parentElement.closest('script,style,.vh')) continue;
      const g = document.createRange(); g.selectNodeContents(n);
      for (const r of g.getClientRects()) if (r.width > 1 && r.height > 1) out.push({ r, e: n.parentElement });
    }
    return out;
  };
  // is this text there to be read: on the screen, and nothing painted on top of it (also what a finger would go through)
  const covered = (e) => {
    const off = document.createElement('style'); off.textContent = '*{pointer-events:auto !important}'; document.head.appendChild(off);
    try {
      for (const { r } of lines(e)) for (const x of [r.left + 3, r.left + r.width / 2, r.right - 3]) {
        const y = r.top + r.height / 2; if (x < 0 || x > W() || y < 0 || y > H()) continue;
        for (const o of document.elementsFromPoint(x, y)) { if (o === e || e.contains(o) || o.contains(e)) break; if (o.tagName !== 'CANVAS' && paints(o) && o.checkVisibility({ checkOpacity: true })) return name(o.closest('svg') || o); }
      }
      return '';
    } finally { off.remove(); }
  };
  const readable = (e) => {
    if (!shown(e)) return 'not shown';
    const l = lines(e); if (!l.length) return 'empty';
    if (l.some(({ r }) => r.bottom > H() + 2)) return 'below the screen';
    if (l.some(({ r }) => r.top < -2)) return 'above the screen';
    const c = covered(e); return c ? 'under ' + c : '';
  };
  // text that is cut: past the side of the screen, past the edge of a box that hides what sticks out, or out of its own button
  const cut = () => {
    const out = new Set();
    for (const { r, e } of lines(document.body)) {
      if (e.closest('section.about, .about, .tag, #field') || r.top > H() || r.bottom < 0) continue;
      let scrolls = false, why = '';
      for (let a = e; a && a !== document.body; a = a.parentElement) {
        const s = getComputedStyle(a), b = box(a);
        if (/auto|scroll/.test(s.overflowX) && a.scrollWidth > a.clientWidth + 2) { scrolls = true; break; }
        if (s.overflowX !== 'visible' && s.display !== 'inline' && (r.left < b.left - 1.5 || r.right > b.right + 1.5)) why = why || 'cut at the side';
        if (/hidden|clip/.test(s.overflowY) && s.display !== 'inline' && (r.top < b.top - r.height * 0.25 || r.bottom > b.bottom + r.height * 0.25)) why = why || 'cut above or below';
        if (a.matches('button,a,.pill') && s.display !== 'inline' && (r.left < b.left - 1.5 || r.right > b.right + 1.5)) why = why || 'sticks out of its button';
      }
      if (!scrolls && (r.left < -1.5 || r.right > W() + 1.5)) why = 'runs off the side of the screen';
      if (why) out.add(`cut text: ${why} in ${name(e.closest('button,a,p,h2,.pill') || e)}`);
    }
    return [...out];
  };

  // 1. the start screen: one action leads, on the first screen, under a finger
  const start = (sel) => {
    const go = document.querySelector(sel), out = [], why = reach(go);
    if (why) return [`start: ${sel} is ${why}`];
    const mine = loud(go);
    for (const c of controls()) if (c !== go && inView(box(c)) && !go.contains(c) && loud(c) > mine * 0.67) out.push(`start: ${name(c)} is as strong as ${sel}`);
    return out;
  };
  // 2. in play: something says what to do, and it and every answer can be read or tapped without scrolling
  const play = (o) => {
    const out = [], ask = all(o.ask).filter((e) => shown(e) && words(e).length > 1), can = ask.filter((e) => !readable(e));
    if (!ask.length) out.push('play: nothing says what to do'); else if (!can.length) out.push(`play: the instruction ${name(ask[0])} is ${readable(ask[0])}`);
    else if (window.CDE_LANG === 'he' && !can.some((e) => /[֐-׿]/.test(words(e)))) out.push('play: the instruction is not in Hebrew');
    if (!o.canvas && !all(o.opts).some((e) => shown(e) && !e.disabled)) out.push('play: no answers to tap');
    return [...out, ...answers(o)];
  };
  const answers = (o) => {
    const out = [], opts = all(o.opts).filter((e) => shown(e) && !e.disabled);
    for (const e of opts) { const row = e.closest('.row'); if (row && row.scrollWidth > row.clientWidth + 2) continue; const w = reach(e), c = w ? '' : covered(e); if (w) out.push(`play: an answer (${name(e)}) is ${w}`); if (c) out.push(`play: the word on an answer is under ${c}`); }
    return [...new Set(out)];
  };
  // 3. after a wrong answer: a line that can be read, new since the tap, and a way to go on under the finger
  const said = (sel) => all(sel).filter(shown).map(words).join('|');
  const red = () => { const c = document.getElementById('cv'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 150 && d[i + 1] < 90 && d[i + 2] < 90) n++; return n; };
  const wrong = (o, before) => {
    if (o.drawn) return red() > before + 150 ? [] : ['wrong answer: no visible reaction'];   // drawn on the canvas: the picture turns red
    const out = [], now = all(o.say).filter((e) => shown(e) && words(e));
    if (said(o.say) === before || !now.length) out.push('wrong answer: no visible reaction');
    else if (!now.some((e) => !readable(e))) out.push(`wrong answer: the reaction (${name(now[0])}) is ${readable(now[0])}`);
    const next = all('#app .next, #nextBtn').filter(shown)[0], w = next ? reach(next) : '';
    if (w) out.push(`wrong answer: the button to go on is ${w}`);
    if (!next && !o.canvas && !all(o.opts).some((e) => shown(e) && !e.disabled)) out.push('wrong answer: no way to go on');
    return out;
  };
  // 4 and 5. the cards. A way out counts with everything that belongs to it: the picture, the lines and the box around the link.
  const card = () => all('#app .card, #card .card, #over.show, #win.show').filter(shown)[0] || null;
  const leads = (root) => controls(root).filter((e) => e.matches('[data-kdm-primary]'))[0] || controls(root).filter((e) => e.matches('.primary'))[0] || null;
  const whole = (e, root, keep) => {   // the biggest painted box around e that holds no other choice
    let best = e;
    for (let n = e.parentElement; n && n !== root && !n.contains(keep) && !n.querySelector('h2'); n = n.parentElement) {
      if (controls(n).some((c) => c !== e)) break;
      const s = getComputedStyle(n); if (rgb(s.backgroundColor)[3] > 0.1 || parseFloat(s.borderLeftWidth) > 0 || n.querySelector('img')) best = n;
    }
    return best;
  };
  const leaves = (e) => e.matches('a[href]') && !!e.getAttribute('href');
  const title = (root) => {
    const h = all('h2', root).filter(shown)[0]; if (!h) return ['card: no heading'];
    const w = readable(h); if (w) return [`card: the heading is ${w}`];
    const t = lines(h).map((l) => l.r);
    for (const e of all('button,a,img,svg,p', root)) {
      if (!shown(e) || h.contains(e) || e.contains(h) || e.closest('.x')) continue; const r = box(e);
      if (t.some((q) => Math.min(q.right, r.right) - Math.max(q.left, r.left) > 2 && Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top) > q.height * 0.2)) return [`card: ${name(e)} lies on the heading`];
    }
    return [];
  };
  const level = () => {
    const root = card(); if (!root) return ['level end: no card'];
    const out = title(root), go = leads(root); if (!go || leaves(go)) return [...out, 'level end: no button goes on in this game'];
    const why = reach(go), mine = loud(go); if (why) out.push(`level end: the button to go on is ${why}`);
    for (const c of controls(root)) {
      if (c === go) continue; const w = whole(c, root, go), r = box(w), l = Math.max(loud(c), area(r));
      if (leaves(c)) {
        if (mine < 1.5 * l) out.push(`level end: the way out (${name(w)}) is nearly as large as going on`);
        if (r.top < box(go).bottom - 1) out.push(`level end: the way out (${name(w)}) stands above or beside going on`);
        if (solid(c)) out.push(`level end: the way out (${name(w)}) is as strong a button as going on`);
      } else if (l >= mine) out.push(`level end: ${name(c)} is as strong as going on`);
    }
    return out;
  };
  const end = () => {
    const root = card(); if (!root) return ['game end: no card'];
    const out = title(root), strong = controls(root).filter(solid), go = leads(root);
    if (!go) return [...out, 'game end: no button leads'];
    if (strong.length !== 1) out.push(`game end: ${strong.length} strong buttons (${strong.map(name).join(', ')})`);
    const why = reach(go), mine = loud(go); if (why) out.push(`game end: the next step is ${why}`);
    for (const c of controls(root)) if (c !== go && loud(c) * 1.25 >= mine) out.push(`game end: ${name(c)} is as strong as the next step`);
    return out;
  };

  // ---- hands: which controls the game's own test hook would press, and where they are now ----
  let picked = [];
  const named = (fn) => { const real = HTMLElement.prototype.click, got = []; HTMLElement.prototype.click = function () { got.push(this); }; try { fn(); } finally { HTMLElement.prototype.click = real; } return got; };
  const pick = (list) => { picked = card() ? [] : (list || []).filter(Boolean); return picked.length; };   // no answers through a card
  const hold = (e) => { picked = [e]; return at(0); };
  const at = (i) => { const e = picked[i]; if (card() && e.nodeType && !card().contains(e)) return null; if (!e.nodeType) return { ...e, why: '' }; const row = e.closest('.row'); if (row && row.scrollWidth > row.clientWidth + 2) e.scrollIntoView({ block: 'nearest', inline: 'center' });   // a row of words is made to be pushed along
    const why = reach(e); if (why) e.scrollIntoView({ block: 'center', inline: 'center' }); const r = box(e); return { x: r.left + r.width / 2, y: r.top + r.height / 2, why, name: name(e) }; };
  window.__cv = { red, start, play, answers, wrong, said, level, end, cut, card, leads, named, pick, hold, at, shown, reach, all, box };
}

// ---- the games. right / wrong run in the page and return the controls to touch, in order ([] = not now). ----
const hook = (g, fn) => new Function(`return __cv.named(() => window.${g}.dbg.${fn}())`);
// the games with one build: a menu, .opt answers, a line under them, a card after each level
const base = { start: '#startBtn', ask: '#app .hud-label, #app .tip, #app .feedback', opts: '#app .opt', say: '#app .feedback', key: () => `${document.querySelector('#app .hud-level')?.textContent}/${document.querySelectorAll('#app .dot.done').length}` };
const twelve = (g, more = {}) => ({ ...base, right: hook(g, 'solveForTest'), wrong: hook(g, more.miss || 'missForTest'), ...more });

// every game made from the starter (public/games/game-shell.js) has the same test contract, so its entry is one word: '<id>': onShell
export const onShell = {
  start: '#hear', ask: '#hearText, #task', opts: '#tray button', say: '#clue, #task', key: () => window.CDE_GAME.roundKey,
  right: hook('CDE_GAME', 'solveForTest'), wrong: hook('CDE_GAME', 'missForTest'),
  last: () => { const g = window.CDE_GAME, n = g.levels.length - 1; Object.assign(g.S, { lvl: n, round: g.levels[n].rounds - 1 }); g.go(n); },
};

export const GAMES = {
  // on the shell; the walk presses its dots (the way without drawing), real strokes are drawn in e2e/letter-trail.spec.js.
  // A level has 9 to 12 tasks of about a dozen touches: the walk takes one of each kind (a new letter, the same letter alone,
  // a review, the word), or a level would not end within the minute the walk gives it.
  'letter-trail': { ...onShell, ask: '#hearText, #todo', say: '#todo, #task', ready: () => {
    window.LT.setDots(true);
    window.CDE_DATA.LEVELS.forEach((l) => { const p = l.plan; l.plan = [p[0], p[1], p.find((t) => t.kind === 'review'), p[p.length - 1]]; l.rounds = l.plan.length; });
  } },
  'beginning-sounds': twelve('BS'),
  'feelings': twelve('FE'),
  'opposites': twelve('OPP'),
  'odd-one-out': twelve('OO'),
  'true-or-false': twelve('TF'),
  'simon-says': twelve('SS'),
  'rhyme-time': twelve('RT', { miss: 'wrongForTest', ask: '#app .prompt' }),
  'missing-letter': twelve('ML', { miss: 'wrongForTest' }),
  'shopping-list': twelve('SL', { miss: 'wrongForTest' }),
  'sentence-builder': twelve('SB', { opts: '#app .tile' }),
  'letter-drop': twelve('LD', { miss: 'wrongForTest', opts: '#app .none', canvas: true, falling: true, ready: () => window.LD.LEVELS.forEach((l) => { l.fall /= 6; l.gap /= 6; }) }),
  'picture-bingo': twelve('PB', { miss: 'wrongForTest', ask: '#fb, #sayBtn', opts: '#app .sq, #notOn', say: '#fb', key: () => document.querySelector('#hud')?.getAttribute('data-call') }),
  'where-is-it': twelve('GR', { key: () => window.GR.roundKey }),
  'pronoun-swap': twelve('GR', { key: () => window.GR.roundKey }),
  'yesterday-i': twelve('GR', { key: () => window.GR.roundKey }),
  'word-memory': {
    ...base, ask: '#app .tip', opts: '#app .mc:not(.done)', say: '#wmMoves', key: () => String(window.WM.dbg.state.found),
    right: hook('WM', 'solveForTest'),
    wrong: () => { const s = window.WM.dbg.state; if (s.lock || s.up.length || s.queued.length) return []; const a = s.deck.findIndex((c) => !c.done), b = s.deck.findIndex((c) => !c.done && c.id !== s.deck[a].id); return [a, b].map((i) => document.querySelector(`#app .mc[data-i="${i}"]`)); },
  },
  'letter-twins': {
    ...base,
    right: () => { const w = (document.querySelector('#app .pic')?.src.match(/\/images\/(\w+)\./) || [])[1], b = w && document.querySelector(`#app .opt[data-letter="${w[0]}"]`); return b && !document.querySelector('#app .opt.ok') ? [b] : []; },
    wrong: () => { const w = (document.querySelector('#app .pic')?.src.match(/\/images\/(\w+)\./) || [])[1]; return document.querySelector('#app .opt.ok') ? [] : [...document.querySelectorAll('#app .opt')].filter((b) => b.dataset.letter !== w[0]).slice(0, 1); },
  },
  'read-it': {   // sixteen levels: the first three are played
    ...base, trim: () => window.RI_LEVELS.splice(3),
    right: () => { const t = window.__riState().target; return document.querySelector('#app .opt.ok') ? [] : [document.querySelector(`#app .opt[data-word="${t}"]`)]; },
    wrong: () => { const t = window.__riState().target; return document.querySelector('#app .opt.ok') ? [] : [...document.querySelectorAll('#app .opt')].filter((b) => b.dataset.word !== t).slice(0, 1); },
  },
  'sound-pairs': {   // the target is only heard: the last clip that played
    ...base, ask: '#app .tip, #app .teach-h, #app .hud-label', before: '#teachGo', trim: () => window.SP_LEVELS.splice(3),
    right: () => { const w = (window.__plays.at(-1) || '').match(/pairs\/([\w-]+)\.mp3/), b = w && document.querySelector('#sayBtn') && document.querySelector(`#app .opt[data-word="${w[1]}"]`); return b && !document.querySelector('#app .opt.ok') ? [b] : []; },
    wrong: () => { const w = (window.__plays.at(-1) || '').match(/pairs\/([\w-]+)\.mp3/); return w && document.querySelector('#sayBtn') && document.querySelector(`#app .opt[data-word="${w[1]}"]`) && !document.querySelector('#app .opt.ok') ? [...document.querySelectorAll('#app .opt')].filter((b) => b.dataset.word !== w[1]).slice(0, 1) : []; },
  },
  // no start screen: the first round is the first screen, and hearing the order is the first thing to do
  'three-blue-cats': {
    start: '#hear', ask: '#hearText, #wish', opts: '#tray .t', say: '#say, #wish', key: () => window.TBC.roundKey,
    right: hook('TBC', 'solveForTest'),
    wrong: () => { const [b] = window.__cv.named(() => window.TBC.dbg.solveForTest()); return b ? [[...document.querySelectorAll('#tray .t')].find((t) => t !== b)] : []; },
    last: () => { Object.assign(window.TBC.S, { lvl: 7, wish: 5 }); window.TBC.go(7); },
  },
  'robot-chef': {
    start: '#hear', ask: '#hearText, #wish', opts: '#tray .t', say: '#say, #note, #wish', key: () => window.RC.roundKey,
    ready: () => window.RC.setBeat(60),
    right: hook('RC', 'solveForTest'),
    wrong: () => { const [b] = window.__cv.named(() => window.RC.dbg.solveForTest()); return b ? [[...document.querySelectorAll('#tray .t')].find((t) => t !== b && t.dataset.k === b.dataset.k)] : []; },
    last: () => { const l = window.RC.D.LEVELS; Object.assign(window.RC.S, { lvl: l.length - 1, round: l.at(-1).rounds.length - 1 }); window.RC.go(l.length - 1); },
  },
  'treasure-map': {
    start: '#hear', ask: '#hearText, #say', opts: '#spots .node:not(.off), #close .hit, #tray .t', say: '#clue, #say', key: () => window.TM.roundKey,
    ready: () => window.TM.setPace(60, 60),
    right: hook('TM', 'solveForTest'),
    wrong: () => { if (window.TM.busy) return []; const l = window.__cv.named(() => window.TM.dbg.solveForTest()), b = l.pop(); return b ? [...l, [...document.querySelectorAll('#spots .node')].find((n) => n !== b && +n.dataset.n !== window.TM.cur)] : []; },
    last: () => { const l = window.TM.D.LEVELS; Object.assign(window.TM.S, { lvl: l.length - 1, rd: l.at(-1).rounds.length - 1 }); window.TM.go(l.length - 1); },
  },
  'who-is-it': {   // the first screen also calls with the loudspeaker; in the last two levels the player listens, then tells
    start: '#hear', ask: '#pick, #say, #line, #todo, #hear', opts: '#tray:not(.rest) .t, .kid:not(.out)', say: '#say, #fact', key: () => window.WI.roundKey,
    right: hook('WI', 'stepForTest'),
    // "his" for a girl: the word is struck through and the voice says again who it is
    wrong: () => {
      if (window.WI.phase !== 'build') return [];
      const g = window.WI.R.g, b = document.querySelector(`#tray .t[data-k="sub"][data-w="${g === 'she' ? 'his' : 'her'}"], #tray .t[data-k="sub"][data-w="${g === 'she' ? 'he' : 'she'}"]`);
      return b ? [b] : [];
    },
    last: () => { Object.assign(window.WI.S, { lvl: 7, round: 5, free: '' }); window.WI.go(7); },
  },
  'word-in-the-wall': {
    start: '#hear', ask: '#hearText, #tip', opts: '#board .tile, #goOn', say: '#board .said', key: () => window.WITW.roundKey,
    ready: () => window.WITW.setStay(12000),   // both words stand there long enough for two phones
    right: hook('WITW', 'solveForTest'), wrong: hook('WITW', 'missForTest'),
    last: () => { window.WITW.play(10); },
  },
  // three arcade games: no card between levels, the run ends when it is lost (or, in the forge, won)
  'word-zapper': {
    start: '#startBtn', ask: '#targetEn, #targetHe', opts: '#sayBtn', say: '#none', drawn: true, canvas: true, runs: true, key: () => String(window.WZ.dbg.score),
    right: () => { const c = document.getElementById('cv').getBoundingClientRect(), t = window.WZ.dbg.spritesForTest().find((s) => s.right); return t ? [{ x: c.left + t.x, y: c.top + t.y }] : []; },
    wrong: () => { const c = document.getElementById('cv').getBoundingClientRect(), t = window.WZ.dbg.spritesForTest().find((s) => !s.right); return t ? [{ x: c.left + t.x, y: c.top + t.y }] : []; },
    lose: () => { if (window.WZ.dbg.screen === 'play') window.WZ.dbg.dropTarget(); },
  },
  'category-conveyor': {
    start: '#startBtn', ask: '#feedback', opts: '#bins button', say: '#feedback', canvas: true, runs: true, key: () => String(window.CC.dbg.score),
    right: () => { window.CC.dbg.state.speedMul = 5; const c = window.CC.dbg.activeCat(); if (c) window.CC.dbg.state.speedMul = 0.2; return c ? [document.getElementById('bin-' + c)] : []; },
    wrong: () => { window.CC.dbg.state.speedMul = 5; const c = window.CC.dbg.activeCat(); if (c) window.CC.dbg.state.speedMul = 0.2; return c ? [[...document.querySelectorAll('#bins button')].find((b) => b.id !== 'bin-' + c)] : []; },
    lose: () => { const s = window.CC.dbg.state; if (s.items[0]) s.items[0].x = 1e6; },
  },
  'spelling-forge': {
    start: '#startBtn', ask: '#statusLine', opts: '#pad .tile:not(.used)', say: '#statusLine', runs: true, key: () => `${window.SF.state.level}:${window.SF.state.wordIdx}`,
    right: () => { const s = window.SF.state, used = []; if (s.locked || s.autoFilling || s.screen !== 'play') return []; return s.word.en.split('').filter((ch, k) => !s.slots[k].ch).map((ch) => { const i = s.tiles.findIndex((t, k) => t.ch === ch && !t.used && !used.includes(k)); used.push(i); return document.querySelector(`.tile[data-tile="${i}"]`); }); },
    wrong: () => { const s = window.SF.state, used = [], w = s.word.en.split(''), swap = w.findIndex((c) => c !== w[0]); if (s.locked || s.slots.some((q) => q.ch)) return []; [w[0], w[swap]] = [w[swap], w[0]]; return w.map((ch) => { const i = s.tiles.findIndex((t, k) => t.ch === ch && !t.used && !used.includes(k)); used.push(i); return document.querySelector(`.tile[data-tile="${i}"]`); }); },
    last: () => { const s = window.SF.state; s.level = 8; s.wordIdx = 2; },
  },
};

// ---- a child at the phone ----
export class Child {
  constructor(page, id) { this.page = page; this.id = id; this.g = GAMES[id] || onShell; this.blocked = []; }
  async tap(x, y) { await this.page.touchscreen.tap(x, y); }
  // touch what `how` names, one after the other. false = the game was not ready within `ms`
  async answer(how, ms = 9000) {
    const until = Date.now() + ms;
    for (;;) {
      const n = await this.page.evaluate(`__cv.pick((${how})())`);
      if (n) {
        for (let i = 0; i < n; i++) {
          const p = await this.page.evaluate((k) => window.__cv.at(k), i);
          if (!p) return false;   // a card came up in between
          if (p.why && !this.g.falling) this.blocked.push(`touch: ${p.name} is ${p.why}`);
          await this.tap(p.x, p.y);
        }
        return true;
      }
      if (Date.now() > until || await this.page.evaluate(() => !!window.__cv.card())) return false;
      await this.page.waitForTimeout(25);
    }
  }
  // one round: right answers until the game is a step further (a word or a list takes several touches)
  async round(ms = 15000) {
    const was = await this.key(), until = Date.now() + ms;
    while (Date.now() < until) {
      if (await this.key() !== was || await this.page.evaluate(() => !!window.__cv.card())) return true;
      await this.answer(this.g.right, 200); await this.page.waitForTimeout(25);
    }
    return false;
  }
  async press(sel) { const p = await this.page.evaluate((s) => window.__cv.hold(s ? document.querySelector(s) : window.__cv.leads(window.__cv.card())), sel || ''); if (p) await this.tap(p.x, p.y); }   // no name: the button that leads on the card
  key() { return this.page.evaluate(`(${this.g.key})()`); }
  // right answers until a card stands there; `each` is called once in every new round
  async playOn(each = null, ms = 60000) {
    const until = Date.now() + ms; let last = null;
    while (Date.now() < until) {
      if (await this.page.evaluate(() => !!window.__cv.card())) return true;
      const more = await this.page.evaluate((s) => { const b = document.querySelector('#app .next, #nextBtn' + (s ? ', ' + s : '')); return b && window.__cv.shown(b) && !b.disabled ? window.__cv.pick([b]) : 0; }, this.g.before || '');
      if (more) { const p = await this.page.evaluate(() => window.__cv.at(0)); if (p) await this.tap(p.x, p.y); await this.page.waitForTimeout(40); continue; }
      if (each) { const k = await this.key(); if (k !== last) { last = k; await each(); } }
      if (await this.answer(this.g.right, 400) && each) await each();   // and the line that says it was right
      await this.page.waitForTimeout(25);
    }
    return false;
  }
}

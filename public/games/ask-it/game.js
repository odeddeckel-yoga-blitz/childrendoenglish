/* Ask It! (/games/ask-it/): a room and an answer are shown, the child makes the question. core.js holds the words, the rounds and
   what is right; art.js draws the room; this file is the page. The look, the six dots and the cards are those of the grammar
   games (../grammar.css, ../sticker.css); the sound goes through ../word-audio.js (one voice, recorded clips only).
   Three kinds of round:
     gap   — the question with a gap: tap a question word and it moves into the gap.
     build — empty places and loose word tiles, one tile too many: tap the tiles in order; a tap on a placed tile takes it back.
     pick  — the question is said (its words on request): tap the answer that is true for the picture.
   How a level goes: new question words are first shown on teach cards (the word, what it means in the player's language, one
   example). Then six dots: a dot is filled when the first try of a round is right. After a first wrong try the game says what
   went wrong without giving the word, and the child tries again; after a second one the right question stands and one line says
   why. Six dots within L.most rounds finish the level; with fewer it is offered once more. No timer, no lives, no streak.
   Kept by src/__tests__/askItPlay.test.js and e2e/ask-it.spec.js: nothing marks the answer before the tap; a gap or build round
   says only the answer until the question is right; one sentence at a time; a clip that cannot load leaves the words.
   Counts (daily totals, the names every game has): g_open / g_start / g_lvl / g_cmp @ ask-it. Saved on the device (cde_ai_best):
   the stars of each level and which teach cards were seen. Test contract: window.AI. */
(function(){
'use strict';
var GAME = 'ask-it', KEY = 'cde_ai_best', C = window.AI_CORE, A = window.AI_ART, LEVELS = C.LEVELS, GOAL = C.GOAL;
var T = function(k){ return window.CDE_T ? window.CDE_T(k) : k; };
var IC = window.CDE_IC || function(){ return ''; };
var LANG = window.CDE_LANG || 'en';
var app = document.getElementById('app'), menu = document.getElementById('menu');

function el(tag, cls, text){ var n = document.createElement(tag); if(cls) n.className = cls; if(text != null) n.textContent = text; return n; }
// our own static strings only (they carry drawn icons and <bdi> around English), never a sentence of a round
function elh(tag, cls, html){ var n = document.createElement(tag); if(cls) n.className = cls; n.innerHTML = html; return n; }
function btn(cls, html, id, fn){ var b = elh('button', cls, html); b.type = 'button'; if(id) b.id = id; b.addEventListener('click', fn); return b; }
function english(n){ n.setAttribute('lang', 'en'); n.setAttribute('dir', 'ltr'); return n; }
function clip(s){ return '/games/' + GAME + '/audio/' + C.slug(s) + '.mp3'; }
function beacon(ev){
  try{
    if(navigator.webdriver || localStorage.getItem('cde_internal') === '1' || !navigator.sendBeacon) return;
    navigator.sendBeacon('/api/land', JSON.stringify({ batch: [{ e: ev, i: GAME }], l: LANG === 'he' || LANG === 'es' ? LANG : 'en' }));
  }catch(e){}
}
beacon('g_open');

// ---- one voice: sentences one after the other; a new call cuts the last ----
var talk = 0, talking = false;
function say(list, cb){
  var my = ++talk, i = 0; talking = true;
  (function next(){
    if(my !== talk) return;
    if(i >= list.length){ talking = false; if(cb) cb(); return; }
    var s = list[i++];
    if(window.cdeSay) window.cdeSay(s, null, clip(s));
    if(window.cdeSayDone) window.cdeSayDone(6000, next); else next();
  })();
}
function hush(){ talk++; talking = false; if(window.cdeHush) window.cdeHush(); }
function talkIdle(){ return !talking; }

// ---- on the device: the stars of each level, and the levels whose teach cards were seen (t_<level>) ----
function best(){ try{ var b = JSON.parse(localStorage.getItem(KEY) || '{}'); return b && typeof b === 'object' && !Array.isArray(b) ? b : {}; }catch(e){ return {}; } }
function keep(k, n){ var b = best(); if(b[k] >= n) return; b[k] = n; try{ localStorage.setItem(KEY, JSON.stringify(b)); }catch(e){} }
function firstOpen(){ var b = best(); for(var i = 0; i < LEVELS.length; i++) if(!b[LEVELS[i].id]) return i; return 0; }

var S = { lvl: 0, from: 0, asked: 0, good: 0, free: false, wrong: 0, answered: false, started: false, weak: 0, r: null, teach: null }, seen = [], roundId = 0, rnd = Math.random;
function deal(){
  if(S.free) S.from = (S.from + 1 + Math.floor(rnd() * (LEVELS.length - 1))) % LEVELS.length;
  var r; for(var k = 0; k < 40; k++){ r = C.deal(S.from, rnd); if(seen.indexOf(r.key) < 0) break; }
  seen.push(r.key); if(seen.length > 8) seen.shift();
  return r;
}
function header(label){
  var h = el('div', 'hud');
  h.appendChild(el('div', 'hud-level', S.free ? T('free') : T('level') + ' ' + (S.lvl + 1) + ' ' + T('of') + ' ' + LEVELS.length));
  h.appendChild(elh('div', 'hud-label', label));
  if(!S.free && !S.teach){ var d = el('div', 'dots'); d.setAttribute('role', 'img'); for(var i = 0; i < GOAL; i++) d.appendChild(el('span', 'dot')); h.appendChild(d); dots(d); }
  return h;
}
function dots(d){ d = d || app.querySelector('.dots'); if(!d) return; [].forEach.call(d.children, function(x, i){ x.className = 'dot' + (i < S.good ? ' done' : '') + (i === S.good ? ' now' : ''); }); d.setAttribute('aria-label', S.good + ' / ' + GOAL); }
function picture(scene, mode){ var p = elh('div', 'pic room' + (mode ? ' m-' + mode : ''), A.scene(scene)); p.setAttribute('aria-hidden', 'true'); return p; }
// the answer of the round, in a bubble with its loudspeaker
function answerRow(text, onSay){
  var row = el('div', 'ans-row'), b = english(el('p', 'ans', text)), sp = btn('say', IC('volume-2'), 'sayBtn', onSay);
  sp.setAttribute('aria-label', T('hear')); row.appendChild(b); row.appendChild(sp); return row;
}

// ---- the teach cards of a level ----
function teachCards(i, then){
  var words = LEVELS[i].teach, k = 0;
  S.lvl = S.from = i; S.free = false; S.teach = true; S.r = null;
  function card(){
    var my = ++roundId, t = C.teach(words[k]), kept = app.contains(document.activeElement);
    S.teach = t; app.textContent = ''; app.classList.remove('revealed'); app.appendChild(header(T('teachHead')));
    var c = el('div', 'teach'), w = english(el('p', 'tword', t.word + '?')), g = T('gloss_' + t.word);
    c.appendChild(w); if(g) c.appendChild(el('p', 'tgloss', g));
    c.appendChild(elh('p', 'tasks', T('asks_' + t.word)));
    c.appendChild(picture(t.scene));
    var ex = english(el('p', 'tex')); ex.appendChild(el('b', '', t.q)); ex.appendChild(document.createTextNode(' ')); ex.appendChild(el('span', '', t.ans)); c.appendChild(ex);
    var row = el('div', 'trow'), sp = btn('say', IC('volume-2'), 'sayBtn', function(){ say([t.word + '?', t.q, t.ans]); }); sp.setAttribute('aria-label', T('hear'));
    var last = k === words.length - 1, nx = btn('next', T(last ? 'teachGo' : 'next'), 'nextBtn', function(){ if(my !== roundId) return; hush(); k++; if(last){ keep('t_' + LEVELS[i].id, 1); S.teach = null; then(); } else card(); });
    row.appendChild(sp); row.appendChild(nx); c.appendChild(row);
    c.appendChild(el('p', 'tcount', (k + 1) + ' / ' + words.length));
    app.appendChild(c); if(kept || k) nx.focus({ preventScroll: true });
    say([t.word + '?', t.q, t.ans]);
  }
  card();
}

function startLevel(i, free){
  hush(); S.teach = null;
  if(!free && LEVELS[i].teach && !best()['t_' + LEVELS[i].id]){ teachCards(i, function(){ startLevel(i); }); return; }
  S.lvl = S.from = i; S.free = !!free; S.asked = S.good = 0; seen = []; round();
}
function round(){ S.r = deal(); S.asked++; S.wrong = 0; S.answered = false; draw(); }

function draw(){
  var r = S.r, my = ++roundId, live = function(){ return my === roundId; }, kept = app.contains(document.activeElement), L = LEVELS[S.from];
  S.answered = false; S.wrong = 0; app.textContent = ''; app.classList.remove('revealed'); app.appendChild(header(T('ask_' + L.id)));
  app.appendChild(picture(r.scene, r.mode === 'build' && r.target.length > 6 ? 'build m-long' : r.mode));   // a long question: the picture gives way on a short phone
  var fb = el('div', 'feedback'); fb.setAttribute('role', 'status');
  function tip(){ var t = app.querySelector('.tip'); if(t) app.removeChild(t); }
  function go(b){ if(b) b.disabled = true; if(window.cdeSayDone) window.cdeSayDone(6000, function(){ if(live()) next(); }); else next(); }
  function nextBtn(){ var nx = btn('next', T('next'), 'nextBtn', function(){ hush(); go(nx); }); fb.appendChild(nx); if(app.contains(document.activeElement) || document.activeElement === document.body) nx.focus({ preventScroll: true }); }
  function lead(cls, html){ fb.textContent = ''; fb.className = 'feedback ' + cls; var p = elh('p', 'lead', html); fb.appendChild(p); return p; }
  // after a right answer the game goes on when the question and the answer have been said; a tap on the loudspeaker says them
  // again and goes on after that (it must not cut the way on)
  var onward = null;
  function again(){ say(S.answered ? [r.q, r.ans] : [r.mode === 'pick' ? r.q : r.ans], S.answered ? onward : null); }
  function right(){ if(!S.wrong && !S.free){ S.good++; dots(); } S.answered = true; lead('yes', T('right')); onward = function(){ if(live()) setTimeout(function(){ if(live() && talkIdle()) next(); }, 500); }; say([r.q, r.ans], onward); }
  function reveal(){ S.answered = true; app.classList.add('revealed'); lead('not known', T('so_' + r.kind)); say([r.q, r.ans]); nextBtn(); }

  if(r.mode === 'gap'){
    var line = english(el('div', 'sent')), gap = el('span', 'gap', ' '), two = r.s.split('___'), btns = [];
    gap.setAttribute('role', 'img'); gap.setAttribute('aria-label', T('gapWord'));
    line.appendChild(document.createTextNode(two[0])); line.appendChild(gap); line.appendChild(document.createTextNode(two[1]));
    var qrow = el('div', 'sent-row'); qrow.appendChild(line); app.appendChild(qrow);
    app.appendChild(answerRow(r.ans, again));
    var box = english(el('div', 'opts toks'));
    var fill = function(w, cls){ gap.textContent = w; gap.className = 'gap ' + cls; gap.removeAttribute('role'); gap.removeAttribute('aria-label'); };
    r.opts.forEach(function(o){
      var b = btn('opt', '', '', function(){
        if(S.answered || !live() || b.getAttribute('aria-disabled') === 'true') return;
        tip();
        if(o === r.a){ b.classList.add('ok'); btns.forEach(function(x){ x.setAttribute('aria-disabled', 'true'); }); fill(o, 'filled'); right(); return; }
        S.wrong++; b.classList.add('no'); b.setAttribute('aria-disabled', 'true');
        if(S.wrong >= 2){ btns.forEach(function(x){ x.setAttribute('aria-disabled', 'true'); if(x.getAttribute('data-opt') === r.a) x.classList.add('right'); }); fill(r.a, 'filled'); reveal(); return; }
        fill(o, 'tried'); setTimeout(function(){ if(live() && !S.answered){ gap.textContent = ' '; gap.className = 'gap'; gap.setAttribute('role', 'img'); gap.setAttribute('aria-label', T('gapWord')); } }, 1100);
        lead('not', T('asks_' + o) + ' ' + T('is_' + r.kind));
      });
      b.textContent = o; b.setAttribute('data-opt', o); btns.push(b); box.appendChild(b);
    });
    app.appendChild(box); app.appendChild(fb);
    if(kept) btns[0].focus({ preventScroll: true });
    say([r.ans]);
  }

  if(r.mode === 'build'){
    var n = r.target.length, placed = [], locked = [], slots = [], tiles = [];
    var qline = english(el('div', 'qline')); qline.setAttribute('role', 'group'); qline.setAttribute('aria-label', T('yourQ'));
    for(var i = 0; i < n; i++){ placed.push(-1); locked.push(false); var s = el('span', 'qslot'); slots.push(s); qline.appendChild(s); }
    qline.appendChild(el('span', 'qmark', '?'));
    app.appendChild(qline);
    app.appendChild(answerRow(r.ans, again));
    var bank = english(el('div', 'opts toks bank')); bank.setAttribute('role', 'group'); bank.setAttribute('aria-label', T('words'));
    var paint = function(){
      slots.forEach(function(sl, k){
        sl.textContent = ''; sl.className = 'qslot' + (placed[k] >= 0 ? ' full' : '') + (locked[k] ? ' lock' : '');
        if(placed[k] < 0) return;
        var w = r.tiles[placed[k]], pb = btn('placed', '', '', function(){ take(k); }); pb.textContent = k ? w : C.cap(w); pb.setAttribute('data-w', w);
        if(locked[k] || S.answered) pb.setAttribute('aria-disabled', 'true');
        sl.appendChild(pb);
      });
      tiles.forEach(function(t, k){ var used = placed.indexOf(k) >= 0; t.classList.toggle('used', used); t.setAttribute('aria-disabled', String(used || S.answered)); });
    };
    var refocus = function(){ var t = tiles.filter(function(x){ return !x.classList.contains('used'); })[0]; if(t) t.focus({ preventScroll: true }); };
    var busy = false;   // the red moment after a wrong question: nothing moves until the tiles have gone back
    var take = function(k){ if(busy || S.answered || !live() || locked[k] || placed[k] < 0) return; var t = tiles[placed[k]]; placed[k] = -1; paint(); t.focus({ preventScroll: true }); };
    var put = function(k){
      if(busy || S.answered || !live() || placed.indexOf(k) >= 0) return;
      var at = placed.indexOf(-1); if(at < 0) return;
      var had = document.activeElement === tiles[k];
      tip(); placed[at] = k; paint();
      if(had) refocus();   // the tile has left the row: the keyboard goes on at the next loose one
      if(placed.indexOf(-1) < 0) check();
    };
    var check = function(){
      var seq = placed.map(function(k){ return r.tiles[k]; }), res = C.built(r, seq);
      if(res.ok){ S.answered = true; qline.classList.add('ok'); paint(); right(); return; }
      S.wrong++;
      if(S.wrong >= 2){ S.answered = true; r.target.forEach(function(w, k){ placed[k] = r.tiles.indexOf(w); locked[k] = true; }); qline.classList.add('shown'); paint(); reveal(); return; }
      var ok = C.inPlace(r, seq); qline.classList.add('no'); busy = true;
      lead('not', res.why === 'word' ? T('asks_' + C.WORDS.filter(function(w){ return w.toLowerCase() === r.extra; })[0]) + ' ' + T('is_' + r.kind) : T(res.why === 'order' && r.target[0] === 'how' ? 'why_many' : 'why_' + res.why));
      setTimeout(function(){ if(!live() || S.answered) return; busy = false; qline.classList.remove('no'); ok.forEach(function(good, k){ if(good) locked[k] = true; else placed[k] = -1; }); paint(); if(!app.contains(document.activeElement)) refocus(); }, 1200);
    };
    r.tiles.forEach(function(w, k){ var t = btn('opt qt', '', '', function(){ put(k); }); t.textContent = w; t.setAttribute('data-w', w); tiles.push(t); bank.appendChild(t); });
    app.appendChild(bank); app.appendChild(fb); paint();
    if(kept) tiles[0].focus({ preventScroll: true });
    say([r.ans]);
  }

  if(r.mode === 'pick'){
    var row = el('div', 'sent-row'), q = english(el('div', 'sent')), open = false, picks = [];
    var words = function(){ if(open) return; open = true; q.textContent = r.q; q.classList.remove('veil'); q.hidden = false; if(sh.parentNode) sh.parentNode.removeChild(sh); };
    q.className = 'sent veil'; q.hidden = true;   // the words wait behind the button beside the loudspeaker
    var sp = btn('say', IC('volume-2'), 'sayBtn', again); sp.setAttribute('aria-label', T('hear'));
    var sh = btn('show', T('show'), 'showBtn', function(){ var f = document.activeElement === sh; words(); if(f) sp.focus({ preventScroll: true }); });
    row.appendChild(q); row.appendChild(sh); row.appendChild(sp); app.appendChild(row);
    var list = english(el('div', 'opts lines'));
    r.opts.forEach(function(o){
      var b = btn('opt', '', '', function(){
        if(S.answered || !live() || b.getAttribute('aria-disabled') === 'true') return;
        tip();
        if(o === r.a){ b.classList.add('ok'); picks.forEach(function(x){ x.setAttribute('aria-disabled', 'true'); }); words(); right(); return; }
        S.wrong++; b.classList.add('no'); b.setAttribute('aria-disabled', 'true'); words();
        if(S.wrong >= 2){ picks.forEach(function(x){ x.setAttribute('aria-disabled', 'true'); if(x.getAttribute('data-opt') === r.a) x.classList.add('right'); }); reveal(); return; }
        lead('not', r.kinds[o] === r.kind ? T('look') : T('asks_' + r.word) + ' ' + T('is_' + r.kinds[o]));
      });
      b.textContent = o; b.setAttribute('data-opt', o); picks.push(b); list.appendChild(b);
    });
    app.appendChild(list); app.appendChild(fb);
    if(kept) picks[0].focus({ preventScroll: true });
    if(window.cdeNoSound) window.cdeNoSound(function(){ if(live()) words(); });   // a device that stays silent: the words have to say it
    say([r.q]);
  }
  if(S.asked === 1 && S.lvl === 0 && !S.free && T('tip')) app.appendChild(elh('p', 'tip', T('tip')));
}

function next(){
  if(S.free) return round();
  if(S.good >= GOAL) return won();
  if(S.asked >= LEVELS[S.lvl].most) return notYet();
  round();
}
var clean = {};
function stars(n){ var s = el('div', 'stars'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', n + ' / 3'); for(var i = 0; i < 3; i++) s.appendChild(elh('span', i < n ? 'st on' : 'st', IC('star'))); return s; }
function card(){ roundId++; hush(); S.r = null; app.textContent = ''; app.classList.remove('revealed'); var c = el('div', 'card'); app.appendChild(c); return c; }
function won(){
  var n = S.asked <= GOAL ? 3 : S.asked <= GOAL + 2 ? 2 : 1, last = S.lvl === LEVELS.length - 1, c = card();
  keep(LEVELS[S.lvl].id, n); beacon('g_lvl'); if(n === 1) S.weak++; clean[S.lvl] = n === 3;
  c.appendChild(stars(n)); c.appendChild(elh('h2', '', T(last ? 'allDone' : 'levelDone')));
  if(last) return end(c);
  // the next level is THE button here; another game is offered as in every game: small, below, now and then (next-game.js)
  var nx = btn('primary nxt', T('nextLevel'), 'nextLevelBtn', function(){ startLevel(S.lvl + 1); });
  c.appendChild(nx); c.appendChild(btn('ghost', T('retry'), 'retryBtn', function(){ startLevel(S.lvl); })); nx.focus();
  if(window.CDE_LEVEL) window.CDE_LEVEL({ game: GAME, level: S.lvl, stars: n, at: c });
}
// fewer than six dots: nothing is taken away, the same level is offered once more
function notYet(){
  var c = card(); S.weak++; c.appendChild(el('h2', '', T('almost'))); c.appendChild(el('p', '', T('onceMore')));
  var a = btn('primary nxt', T('retry'), 'retryBtn', function(){ startLevel(S.lvl); }); c.appendChild(a); a.focus();
  if(LEVELS[S.lvl].teach) c.appendChild(btn('ghost', T('seeWords'), 'teachBtn', function(){ teachCards(S.lvl, function(){ startLevel(S.lvl); }); }));
  if(window.CDE_LEVEL) window.CDE_LEVEL({ game: GAME, level: S.lvl, fail: true, at: c });
}
function end(c){
  // "every question was right" only when it was: all five levels in this visit, each in six rounds
  beacon('g_cmp'); var good = LEVELS.every(function(L, i){ return clean[i]; }); c.appendChild(el('p', '', T(good ? 'allRight' : 'endSome'))); S.weak = 0;
  var again = btn('ghost', T('playAgain'), 'againBtn', function(){ startLevel(0); }), more = btn('primary nxt', IC('play') + ' ' + T('keep'), 'keepBtn', function(){ startLevel(0, true); });
  c.appendChild(again); c.appendChild(more);
  if(window.CDE_END) window.CDE_END({ game: GAME, again: again, more: more, good: good });
  (c.querySelector('[data-kdm-primary]') || again).focus();
}

// ---- the start screen: Start goes on at the first level without stars; a level can also be picked ----
function begin(i){ if(!S.started){ S.started = true; beacon('g_start'); } menu.hidden = true; if(window.scrollY) window.scrollTo(0, 0); startLevel(i); }
// the switch of the Spanish rule pages: the same value as ES_PAGES in ../grammar-engine.js (a test holds the two together)
var ES_PAGES=false;
var rule = menu.querySelector('.sheet'); if(rule && LANG === 'es' && !ES_PAGES) rule.hidden = true;   // the rule and the worksheet: no Spanish page yet
document.getElementById('startBtn').addEventListener('click', function(){ begin(firstOpen()); });
var pickRow = document.getElementById('levels'), have = best();
if(pickRow) LEVELS.forEach(function(L, i){ var n = have[L.id] || 0, b = btn('ghost lv', (n ? IC('star') + ' ' : '') + T('level') + ' ' + (i + 1), '', function(){ begin(i); }); b.setAttribute('data-lv', i); pickRow.appendChild(b); });
document.addEventListener('visibilitychange', function(){ if(document.visibilityState === 'hidden' && !S.answered) hush(); });

// test / debug contract: no shortcuts, the helpers tap the real buttons
function press(sel, attr, v){ var b = [].filter.call(app.querySelectorAll(sel), function(x){ return x.getAttribute(attr) === v && x.getAttribute('aria-disabled') !== 'true'; })[0]; if(b) b.click(); return !!b; }
window.AI = { S: S, C: C, LEVELS: LEVELS, GAME: GAME, GOAL: GOAL, clip: clip, setRandom: function(f){ rnd = f; }, get r(){ return S.r; },
  get roundKey(){ return menu.hidden ? S.teach ? 'teach:' + S.teach.word : S.r ? (S.free ? 'free' : S.lvl) + ':' + S.asked : '' : ''; },
  dbg: { startLevel: startLevel, redraw: draw, show: function(r){ S.r = r; draw(); },
    // one right step: a teach card on, a right word, the next right tile, the right answer; false when there is nothing to tap
    solveForTest: function(){ return window.AI.dbg.stepForTest(); },
    stepForTest: function(){
      if(S.teach){ var nb = document.getElementById('nextBtn'); if(nb) nb.click(); return !!nb; }
      var r = S.r; if(!r || S.answered) return false;
      if(r.mode === 'gap' || r.mode === 'pick') return press('.opt', 'data-opt', r.a);
      var at = app.querySelectorAll('.qslot.full').length; return at < r.target.length && press('.bank .opt', 'data-w', r.target[at]);
    },
    missForTest: function(){
      var r = S.r; if(!r || S.answered || S.teach) return false;
      if(r.mode !== 'build'){ var o = r.opts.filter(function(x){ return x !== r.a; }); for(var i = 0; i < o.length; i++) if(press('.opt', 'data-opt', o[i])) return true; return false; }
      var left = [].filter.call(app.querySelectorAll('.bank .opt'), function(b){ return b.getAttribute('aria-disabled') !== 'true'; });
      var at = app.querySelectorAll('.qslot.full').length, bad = left.filter(function(b){ return b.getAttribute('data-w') !== r.target[at]; })[0] || left[0];
      if(bad) bad.click(); return !!bad;
    } } };
})();

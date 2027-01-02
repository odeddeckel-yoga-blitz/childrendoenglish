/* Who Is It? (/games/who-is-it/). A group of drawn children, one of them is the secret child. The player builds a question from
   English word tiles ("Does she have red hair?"), a recorded voice answers, and the ones who do not fit sit down. Then the
   other way round: the game describes and the player finds the child, and at last the player describes and the game finds.
   core.js holds the words, the rounds and what is true; art.js the drawings; this file the page.
   Rules kept here: one voice (one Audio element, never the device's voice, no two sounds at once); a sentence that is not
   English never stands on the line; help gives a clue, not the answer; no timer, no lives, nothing is lost. A round with
   three wrong taps is played once more with new children, so tapping everyone does not finish a level.
   Progress stays on the device (cde_wi). Beacons (cookieless daily totals): g_open / g_start / g_lvl / g_cmp @ who-is-it and
   ge @ who-is-it_next. Test contract: window.WI. */
(function(){
'use strict';
var GAME = 'who-is-it', KEY = 'cde_wi', DIR = '/games/who-is-it/audio/';
var C = window.WI_CORE, A = window.WI_ART, TR = window.WI_TR;
var LANG = window.CDE_LANG || 'en';
var T = function(k){ return window.CDE_T ? window.CDE_T(k) : k; };
var IC = window.CDE_IC || function(){ return ''; };
var $ = function(id){ return document.getElementById(id); };
function el(tag, cls, html){ var n = document.createElement(tag); if(cls) n.className = cls; if(html != null) n.innerHTML = html; return n; }
var FREE = { ask: 'freeAsk', listen: 'freeListen', tell: 'freeTell' };

// ---- saved on the device: level, round, finished levels, the endless game that is on, sound ----
var S = { lvl: 0, round: 0, done: [], free: '', snd: true };
try{
  var o = JSON.parse(localStorage.getItem(KEY) || 'null');
  if(o && C.LEVELS[o.lvl]){
    S.lvl = o.lvl; S.round = o.round >= 0 && o.round < C.ROUNDS ? Math.floor(o.round) : 0; S.free = FREE[o.free] ? o.free : ''; S.snd = o.snd !== false;
    S.done = (Array.isArray(o.done) ? o.done : []).filter(function(i, n, l){ return !!C.LEVELS[i] && l.indexOf(i) === n; });
  }
}catch(e){}
// A new child with grade 3, 4 or 5-6 chosen on the home page starts at the level for that grade (../grade-start.js, from src/data/gameHub.js);
// a place kept here wins. When the first round there takes three wrong tries, the list of levels opens on the level below, once.
var GS = window.CDE_GRADE_START, SUG = GS ? GS.own(GAME, o) : 0; if(C.LEVELS[SUG] && SUG > 0) S.lvl = SUG; else SUG = 0;
var easier = GS ? GS.once(SUG) : function(){ return -1; };
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }
function beacon(ev, item){
  try{
    if(navigator.webdriver || localStorage.getItem('cde_internal') === '1' || !navigator.sendBeacon) return;
    navigator.sendBeacon('/api/land', JSON.stringify({ batch: [{ e: ev, i: item }], l: LANG === 'he' || LANG === 'es' ? LANG : 'en' }));
  }catch(e){}
}
beacon('g_open', GAME);

// ---- one voice: a list of clips, one after the other. A new one cuts the last. A clip that can't load is skipped (the words are on the screen). ----
var ch = null, now = 0, cap = null, started = false;
// A device whose sound output hangs: the clip is loaded and "plays", but its time stays at 0 and no end or error ever comes.
// watch() sees it after STUCK ms with enough of the clip there (a slow line is still loading, so it is not that). Then the game goes on
// as with the sound off, a description shows its words, and sound is tried again with every new round and when the child taps to hear.
var STUCK = 1500, stuck = false, eye = null;
function watch(id, dead){
  var t = 0; if(id !== now) return; clearTimeout(eye);
  eye = setTimeout(function tick(){
    if(id !== now) return;
    if(ch.currentTime > 0){ moved(); return; }
    t = ch.readyState >= 3 && !ch.paused ? t + 250 : 0;
    if(t >= STUCK){ stuck = true; ch.pause(); dead(); } else eye = setTimeout(tick, 250);
  }, 250);
}
function moved(){ stuck = false; }
function src(s){ return DIR + C.slug(s) + '.mp3'; }
function tileSrc(w){ return DIR + 'w-' + C.slug(w) + '.mp3'; }
function voice(list, cb, each){
  var id = ++now, i = -1; clearTimeout(cap); clearTimeout(eye);
  function next(){
    if(id !== now) return;
    clearTimeout(cap); clearTimeout(eye); i++;
    if(i >= list.length){ if(ch) ch.onended = ch.onerror = null; if(cb) cb(); return; }
    if(each) each(i);
    var my = i, once = function(){ if(my === i) next(); }, silent = function(k){ if(id === now && k === i && phase === 'listen' && !shown) show(); };   // no sound came: the words have to say it
    if(!S.snd || stuck){ if(stuck) silent(my); cap = setTimeout(next, 650); return; }
    try{
      if(!ch) ch = new Audio();
      ch.onended = function(){ if(id === now) moved(); once(); }; ch.onerror = function(){ silent(my); once(); }; ch.src = list[i];
      var p = ch.play(); if(p && p.catch) p.catch(function(e){ if(!e || e.name !== 'AbortError'){ silent(my); setTimeout(once, 500); } });
    }catch(e){}
    if(my !== i || id !== now) return;
    cap = setTimeout(once, 7000); watch(id, function(){ silent(my); once(); });
  }
  if(!S.snd && ch) try{ ch.pause(); }catch(e){}
  next();
}
function hush(){ now++; clearTimeout(cap); clearTimeout(eye); if(ch) try{ ch.pause(); }catch(e){} }
var AC = null;
function chime(){
  if(!S.snd) return;
  try{
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if(AC.state === 'suspended') AC.resume();
    [523, 659, 784].forEach(function(f, i){
      var t = AC.currentTime + i * .09, os = AC.createOscillator(), g = AC.createGain();
      os.type = 'triangle'; os.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.07, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .26);
      os.connect(g); g.connect(AC.destination); os.start(t); os.stop(t + .28);
    });
  }catch(e){}
}
// after the first touch: this round's clips, one at a time, so a word sounds at once on a slow line
var warmed = {}, queue = [], warming = false;
function warm(list){
  if(navigator.connection && navigator.connection.saveData) return;
  list.forEach(function(s){ if(!warmed[s]){ warmed[s] = 1; queue.push(s); } });
  if(!warming && S.snd && started) pull();
}
function pull(){ var s = queue.shift(); warming = !!s; if(!s || !window.fetch) return; fetch(s).then(function(r){ return r.blob(); }).then(pull, pull); }

// ---- the round ----
var R = null, P = {}, on = [], phase = '', wrong = 0, redo = false, roundId = 0, freeN = 0, q = null, shown = false, clueKey = '', clueStep = 0, idle = null, poses = [], tags = {}, rnd = Math.random, WAIT = 20000;
function ph(p){ phase = p; $('app').setAttribute('data-phase', p); }
function calmly(){ try{ return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } }
function later(ms, f){ var my = roundId; setTimeout(function(){ if(my === roundId) f(); }, ms); }
function mode(){ return R.L.mode; }
function ones(){ return on.map(function(i){ return R.kids[i]; }); }
// the endless games use what has been learnt; right after level 1 that is clothes and things
function pool(){ var p = ['top', 'hat', 'thing']; if(S.done.indexOf(1) >= 0) p.push('glasses'); if(S.done.indexOf(2) >= 0) p.push('hair'); if(S.done.indexOf(3) >= 0) p.push('feel'); return p; }
function make(big){
  if(!S.free) return C.round(S.lvl, S.round, big, rnd);
  if(S.free === 'listen') return C.round(6, freeN, big, rnd, pool());
  if(S.free === 'tell') return C.round(7, freeN, big, rnd);
  var l = [1, 2, 3, 4, 5].filter(function(i){ return i < 3 || S.done.indexOf(i - 1) >= 0; });
  return C.round(l[Math.floor(rnd() * l.length)], freeN, big, rnd);
}
function newRound(speak, note){
  roundId++; stuck = false; hush(); clearTimeout(idle); closeCard();
  P = {}; wrong = 0; q = null; shown = false; tags = {}; clue();
  R = make(true); setUp();
  if(R.kids.length === 12 && grid().w < 57){ R = make(false); setUp(); }   // a small phone: nine children who can be seen
  save(); label();
  if(note) say(T('once'), LANG);
  if(started) warmRound();
  var m = mode();
  if(m === 'listen'){ if(speak && started) later(note ? 900 : 350, tellLines); }
  else if(m === 'ask'){
    if(speak && started) voice([src(C.intro(R.g))]);
    later(calmly() ? 0 : 900, function(){ sitAll(R.kids.map(function(K, i){ return i; }).filter(function(i){ return R.kids[i].g !== R.g; }), who); });
  }
  rest();
}
function setUp(){
  on = R.kids.map(function(K, i){ return i; }); poses = on.map(function(){ return 'stand'; });
  // the others of a question round are out from the start: "It is a girl"
  if(mode() === 'ask') on = on.filter(function(i){ return R.kids[i].g === R.g; });
  P = C.start(R.L); ph(mode() === 'listen' ? 'listen' : 'build');
  panel(false); tray(); kids(); line(); fit(); place();
}

// ---- the children ----
var field = $('kids'), cells = [];
function kids(){
  field.innerHTML = ''; cells = [];
  R.kids.forEach(function(K, i){
    var b = el('button', 'kid'); b.type = 'button'; b.lang = 'en'; b.setAttribute('data-i', i);
    b.innerHTML = '<span class="fig"></span><span class="tag" lang="en" hidden></span>';
    b.addEventListener('click', function(){ tapKid(i); });
    field.appendChild(b); cells.push(b); pose(i, 'stand');
  });
  if(mode() === 'tell'){ cells[R.who].classList.add('mark'); cells[R.who].appendChild(el('span', 'star', A.ui('star'))); }
}
function pose(i, p){
  poses[i] = p; var b = cells[i], K = R.kids[i];
  b.firstChild.innerHTML = A.childSvg(K, p); b.classList.toggle('out', p === 'sit'); b.classList.toggle('win', p === 'wave');
  b.setAttribute('aria-disabled', String(p === 'sit'));
  b.setAttribute('aria-label', about(K) + (p === 'sit' ? ' (sitting down)' : ''));
}
function about(K){ return [K.g === 'he' ? 'A boy' : 'A girl', K.tc + ' ' + K.top, K.hat && K.hat + ' hat', K.hl + ' ' + K.hc + ' hair', K.gl && 'glasses', K.thing && K.thing, K.feel].filter(Boolean).join(', '); }
function tag(i, t){ var s = cells[i].querySelector('.tag'); s.textContent = t || ''; s.hidden = !t; }
function grid(){   // the biggest children that fit: columns, rows, size
  var w = field.clientWidth || 320, h = field.clientHeight || 220, n = R.kids.length, b = null;
  for(var c = 2; c <= n; c++){ var r = Math.ceil(n / c), u = Math.min(w / c, h / r * .75, 210); if(!b || u > b.w + .5) b = { w: u, c: c, r: r }; }
  b.W = w; b.H = h; b.h = b.w / .75; return b;
}
function place(){
  if(!R || !cells.length) return;
  var g = grid(), n = cells.length, gx = Math.min(g.W / g.c, g.w * 1.25), gy = Math.min(g.H / g.r, g.h * 1.12), top = g.H - gy * g.r;
  cells.forEach(function(b, i){
    var r = Math.floor(i / g.c), m = Math.min(g.c, n - r * g.c), x = (g.W - m * gx) / 2 + (i - r * g.c) * gx, s = b.style;
    s.width = Math.max(44, g.w).toFixed(1) + 'px'; s.height = g.h.toFixed(1) + 'px'; s.left = (x + (gx - g.w) / 2).toFixed(1) + 'px'; s.top = (top * .6 + r * gy + (gy - g.h) / 2).toFixed(1) + 'px';
    s.fontSize = Math.max(12, Math.min(20, g.w * .16)).toFixed(1) + 'px'; s.zIndex = 2 + r;
  });
}
// children sit down one after the other, each with the word that says why
function who(K){ return C.tag(K, null); }   // boy / girl
function why(K){ return K.g !== R.g ? who(K) : C.tag(K, q); }
function sitAll(list, word, cb){
  list.forEach(function(i, k){ later(calmly() ? 0 : k * 330, function(){ pose(i, 'sit'); tag(i, word(R.kids[i])); later(2200, function(){ tag(i, ''); }); }); });
  on = on.filter(function(i){ return list.indexOf(i) < 0; });
  if(cb) later(calmly() ? 700 : list.length * 330 + 900, cb);
}

// ---- the line, the message under it, the tiles ----
function line(){
  var b = $('line'), m = mode(); b.innerHTML = '';
  $('bar').classList.remove('done');
  if(m === 'listen'){ b.textContent = T('listenWho'); b.lang = LANG; b.dir = 'auto'; }
  else {
    b.lang = 'en'; b.dir = 'ltr';
    var ps = C.parts(P, R.L);
    ps.forEach(function(x, i){
      if(i) b.appendChild(document.createTextNode(' '));
      if(typeof x === 'string') b.appendChild(document.createTextNode(x));
      else { var g = el('span', 'gap' + (x.gap === 'any' ? ' wide' : '')); b.appendChild(g); if(i === ps.length - 1) b.appendChild(document.createTextNode(m === 'tell' ? '.' : '?')); }
    });
  }
  if(phase === 'build'){ if(m === 'tell') say(T('pickTell'), LANG); else { say(C.intro(R.g), 'en'); $('pick').hidden = false; } }   // who it is, in English, and what to do, in the player's language
  if(phase === 'listen') say('', LANG);
  $('hear').hidden = m === 'tell' && phase === 'build';
  trans(false); marks();
}
var said = [];   // the English sentences a tap on "translate" puts into the player's language
function say(t, lang, html){
  $('pick').hidden = true;   // one thing to do at a time: a message takes its place
  var s = $('say'); if(html) s.innerHTML = t; else s.textContent = t; s.lang = lang; s.dir = lang === 'en' ? 'ltr' : 'auto'; s.classList.toggle('ui', lang !== 'en' || !!html);
}
function mine(){ if(mode() === 'listen') return shown ? R.lines : []; return phase === 'build' ? said.length ? said : mode() === 'ask' ? [C.intro(R.g)] : [] : q ? [C.text(q, R.L)].concat(said) : said; }
function trans(open){
  var t = $('trans'), l = LANG === 'en' ? [] : mine();
  $('tr').hidden = !l.length; t.hidden = !(open && l.length); t.textContent = t.hidden ? '' : l.map(function(s){ return TR(s, LANG); }).join(' ');
  t.lang = LANG; t.dir = LANG === 'he' ? 'rtl' : 'ltr'; $('tr').setAttribute('aria-expanded', String(!t.hidden)); refit();
}
function tray(){
  var h = $('tray'); h.innerHTML = ''; h.hidden = mode() === 'listen'; $('panel').hidden = mode() !== 'listen';
  R.rows.forEach(function(row){
    var d = el('div', 'row');
    row.forEach(function(g){
      g[1].forEach(function(w){
        var b = el('button', 't t-' + g[0]); b.type = 'button'; b.textContent = w; b.setAttribute('data-k', g[0]); b.setAttribute('data-w', w);
        b.addEventListener('click', function(){ tapTile(g[0], w); }); d.appendChild(b);
      });
    });
    h.appendChild(d);
  });
  if(mode() === 'listen') lines();
}
function used(k, w){ return { aux: [P.aux], sub: [P.sub], noun: [P.noun], col: [P.k === 'pos' ? P.a : P.col, P.k === 'pos' ? P.b : 0], item: [P.item], have: P.k === 'have' ? [P.a, P.b] : [], feel: P.k === 'feel' ? [P.a, P.b] : [], len: [P.len], hc: [P.hc] }[k].indexOf(w) >= 0; }
function marks(){ [].forEach.call(document.querySelectorAll('#tray .t'), function(b){ b.setAttribute('aria-pressed', String(used(b.getAttribute('data-k'), b.getAttribute('data-w')))); }); }
// While the children sit down the tiles rest; the panel says what to do now.
function panel(open){
  $('tray').classList.toggle('rest', open); if(open) $('tray').setAttribute('inert', ''); else $('tray').removeAttribute('inert');
  if(mode() === 'listen') return;
  var p = $('panel'); p.hidden = !open; p.innerHTML = '';
  if(open){ var b = el('p', 'big'); b.id = 'fact'; b.lang = 'en'; b.dir = 'ltr'; b.setAttribute('aria-live', 'polite'); var i = el('p', 'do'); i.id = 'todo'; i.textContent = T('sit'); i.dir = 'auto'; p.appendChild(i); p.appendChild(b); }
}
// A row of tiles wraps while the children keep enough room; what is left slides sideways inside its row.
function fit(){
  var h = $('tray'); if(h.hidden) return;
  var all = $('app').clientHeight, wide = getComputedStyle($('app')).gridTemplateColumns.split(' ').length > 1, room = all - $('bar').offsetHeight - $('sayRow').offsetHeight - (wide ? 0 : all * .42);
  [].forEach.call(h.children, function(r){ r.classList.add('slide'); r.classList.toggle('over', r.scrollWidth > r.clientWidth + 2); });
  [].forEach.call(h.querySelectorAll('.over'), function(r){ r.classList.remove('slide', 'over'); if(h.offsetHeight > room) r.classList.add('slide', 'over'); });
}
function refit(){ fit(); place(); }
function label(){
  var n = S.free ? T(FREE[S.free]) : T('level') + ' ' + (S.lvl + 1) + ' <bdi class="of" dir="ltr">' + (S.round + 1) + '/' + C.ROUNDS + '</bdi>';
  $('lvl').innerHTML = A.ui('star') + '<span dir="auto">' + n + '</span>';
}

function start(){ if(started) return; started = true; beacon('g_start', GAME); hearLook(); warmRound(); }
// the first screen: a large "Tap and listen", because no page may speak before the first touch; after it a small loudspeaker
function hearLook(){
  var f = !started && mode() !== 'tell'; $('hear').classList.toggle('call', f); $('bar').classList.toggle('first', f);
  $('hear').innerHTML = A.ui('on') + (f ? '<span dir="auto">' + T('tapListen') + '</span>' : ''); $('hear').setAttribute('aria-label', T(f ? 'tapListen' : 'hear')); refit();
}
function warmRound(){
  if(mode() === 'listen'){ warm(R.lines.map(src)); return; }
  var w = []; R.rows.forEach(function(r){ r.forEach(function(g){ w = w.concat(g[1]); }); });
  warm([src(C.intro(R.g))].concat(w.map(tileSrc), mode() === 'ask' ? ['Yes, it is.', "No, it isn't.", 'Yes, ' + R.g + ' does.', 'No, ' + R.g + " doesn't.", 'Yes, ' + R.g + ' is.', 'No, ' + R.g + " isn't."].map(src) : [], C.all(R.L, R.rows, R.g).slice(0, 40).map(function(x){ return src(C.text(x, R.L)); })));
}

// ---- building ----
function tapTile(k, w){
  if(phase !== 'build') return;
  start(); clue(); rest(); said = [];
  var r = C.tap(P, k, w, { L: R.L, g: R.g }); P = r.P;
  if(!r.err && C.done(P, R.L)){ line(); go1(); return; }
  line();
  if(r.err === 'gender'){ wrong++; notThis(w); nudge('sayRow'); voice([src(C.intro(R.g))]); return; }   // the word struck through, then "It is a girl. Who is she?"
  if(r.err) say(T(r.err === 'aux' ? (mode() === 'tell' ? 'e_has' : P.k === 'have' ? 'e_does' : 'e_is') : P.k === 'pos' ? 'e_his' : 'e_he'), LANG, true);
  if(used(k, w) || r.err) voice([tileSrc(w)]); else hush();
}
function notThis(w){ var s = el('s'); s.textContent = w; $('pick').hidden = true; $('say').insertBefore(document.createTextNode(' '), $('say').firstChild); $('say').insertBefore(s, $('say').firstChild); }
function nudge(id){ var e = $(id); e.classList.remove('nudge'); void e.offsetWidth; e.classList.add('nudge'); }
function go1(){ q = P; if(mode() === 'tell') told(); else asked(); }
function asked(){
  ph('talk'); clearTimeout(idle); say('', 'en'); said = []; trans(false);
  var a = C.answer(q, R.kids[R.who]);
  voice([src(C.text(q, R.L)), src(a)], answered, function(i){ if(i === 1){ said = [a]; say(a, 'en'); trans(false); } });
}
function toSit(){ var o = C.outcome(q, R.kids[R.who]); return on.filter(function(i){ return C.outcome(q, R.kids[i]) !== o; }); }
function answered(){
  var l = toSit();
  if(!l.length){ again('stay'); return; }
  if(S.round < (R.L.auto || 0) && !S.free){ sitAll(l, why, go2); return; }
  ph('sit'); panel(true); rest();
}
function again(note){ ph('build'); P = C.start(R.L); q = null; said = []; panel(false); line(); refit(); if(note) say(T(note), LANG); rest(); }
function go2(){ if(on.length === 1) win(); else again(); }
function told(){
  ph('talk'); clearTimeout(idle); say('', 'en'); said = []; trans(false);
  var W = R.kids[R.who], t = C.text(q, R.L);
  voice([src(t)], function(){
    if(!C.holds(q, W)){   // not true of this child: what is true, then the line is free again
      var f = C.fact(W, q); wrong++; nudge('sayRow'); say(f, 'en'); said = [f];
      voice([src(f)], function(){ ph('build'); P = C.start(R.L); q = null; line(); say(f, 'en'); trans(false); rest(); }); return;
    }
    var l = on.filter(function(i){ return !C.holds(q, R.kids[i]); });
    if(!l.length){ again('stayTell'); return; }
    sitAll(l, why, go2);
  });
}

// ---- tapping a child ----
function tapKid(i){
  start();
  if(phase === 'build'){ say(T(mode() === 'tell' ? 'marked' : 'askFirst'), LANG); nudge('sayRow'); return; }
  if(on.indexOf(i) < 0 || (phase !== 'sit' && phase !== 'listen')) return;
  rest(); clue();
  var K = R.kids[i], f;
  if(phase === 'sit'){
    f = C.fact(K, q);
    if(toSit().indexOf(i) < 0){   // this one fits: "She has long red hair. She stays."
      var s = (K.g === 'he' ? 'He' : 'She') + ' stays.'; wrong++; shake(i); $('fact').textContent = f + ' ' + s; said = [C.answer(q, R.kids[R.who]), f, s]; trans(false); voice([src(f), src(s)]); return;
    }
    pose(i, 'sit'); on = on.filter(function(x){ return x !== i; }); $('fact').textContent = f; said = [C.answer(q, R.kids[R.who]), f];
    if(toSit().length){ voice([src(f)]); return; }
    ph('talk'); $('todo').textContent = ''; clearTimeout(idle); trans(false); voice([src(f)], function(){ later(150, go2); }); return;
  }
  if(C.fits(K, R.kids[R.who], R.facts)){ win(); return; }
  f = C.against(K, R); wrong++; pose(i, 'sit'); on = on.filter(function(x){ return x !== i; }); say(f, 'en'); stopLines(); voice([src(f)]);
}
function shake(i){ var b = cells[i]; b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); }
function win(){
  ph('won'); clearTimeout(idle); clue(); stopLines(); panel(false); $('tray').classList.add('rest');
  var i = R.who; R.kids.forEach(function(K, k){ if(k !== i && poses[k] !== 'sit') pose(k, 'sit'); tag(k, ''); });
  pose(i, 'wave'); tag(i, "That's me!"); say('', 'en'); said = [];
  $('line').textContent = T('yes'); $('line').lang = LANG; $('line').dir = 'auto'; $('bar').classList.add('done'); trans(false); sparks(i);
  var t0 = Date.now(), my = roundId;
  voice([src("That's me!")], function(){ if(my !== roundId) return; chime(); later(Math.max(900, 2000 - (Date.now() - t0)), advance); });
}
function sparks(i){
  if(calmly()) return;
  for(var k = 0; k < 9; k++){ var s = el('span', 'spark', A.ui('star')); s.style.setProperty('--a', k * 40 + 'deg'); cells[i].appendChild(s); }
}
function advance(){
  if(phase !== 'won') return; ph('');
  $('tray').classList.remove('rest');
  if(S.free){ freeN++; newRound(true); return; }
  var low = easier(S.lvl, false, wrong);
  if(wrong >= 3 && !redo){ redo = true; newRound(low < 0, true); if(low >= 0) levelList(low); return; }
  redo = false;
  if(S.round < C.ROUNDS - 1){ S.round++; newRound(true); return; }
  if(S.done.indexOf(S.lvl) < 0) S.done.push(S.lvl);
  beacon('g_lvl', GAME);
  var n = S.lvl, last = n === C.LEVELS.length - 1;
  if(last) beacon('g_cmp', GAME); else S.lvl++;
  S.round = 0; save(); levelCard(n, last);
}

// ---- listening ----
function lines(){
  var p = $('panel'); p.innerHTML = '';
  R.lines.forEach(function(t, i){
    var b = el('button', 'ln', A.ui('on')); b.type = 'button'; b.setAttribute('data-n', i); b.setAttribute('aria-label', T('hear') + ' ' + (i + 1));
    var s = el('span', 'lt'); if(shown){ s.textContent = t; s.lang = 'en'; s.dir = 'ltr'; b.removeAttribute('aria-label'); } else s.innerHTML = '<i></i><i></i><i></i><i></i>';
    b.appendChild(s); b.addEventListener('click', function(){ if(phase !== 'listen') return; start(); rest(); stuck = false; lit(i); voice([src(t)], function(){ lit(-1); }); });
    p.appendChild(b);
  });
  if(!shown){ var w = el('button', 'show'); w.type = 'button'; w.id = 'showBtn'; w.textContent = T('show'); w.dir = 'auto'; w.addEventListener('click', function(){ if(phase !== 'listen') return; start(); show(); }); p.appendChild(w); }
}
function show(){ var f = document.activeElement && document.activeElement.id === 'showBtn'; shown = true; lines(); trans(false); if(f) $('panel').querySelector('.ln').focus(); }
function lit(i){ [].forEach.call(document.querySelectorAll('#panel .ln'), function(b, k){ b.classList.toggle('lit', k === i); }); }
function stopLines(){ lit(-1); }
function tellLines(){ if(phase !== 'listen') return; if(!S.snd && !shown) show(); voice(R.lines.map(src), function(){ lit(-1); }, lit); }

// ---- help: the sound of a missing word, then its first letter; in the other steps the sentence again. Never the answer itself. ----
function clue(){ clueStep = 0; clueKey = ''; }
function help(){
  if(phase === 'listen'){ if(!shown) show(); tellLines(); rest(); return; }
  if(phase === 'sit'){
    voice([src(C.text(q, R.L)), src(C.answer(q, R.kids[R.who]))]); nudge('todo'); clueStep++;
    if(clueStep > 1) on.forEach(function(i){ tag(i, C.tag(R.kids[i], q)); later(3200, function(){ tag(i, ''); }); });
    rest(); return;
  }
  if(phase !== 'build') return;
  var m = C.missing(P, R, ones()); if(!m) return;
  if(clueKey !== m.w){ clueKey = m.w; clueStep = 0; }
  clueStep = Math.min(2, clueStep + (S.snd && !stuck ? 1 : 2));
  if(clueStep === 1) say(T('clue'), LANG); else say('<span dir="auto">' + T('clue2') + '</span> <b class="letter" lang="en" dir="ltr">' + m.w.charAt(0) + '</b>', LANG, true);
  if(started) voice([tileSrc(m.w)]);
  rest();
  var b = document.querySelector('#tray .t[data-w="' + m.w + '"]'), r = b && b.closest('.row');   // its row comes into reach on a phone, the word is not marked
  if(r && r.scrollWidth > r.clientWidth) r.scrollLeft = b.offsetLeft - r.offsetLeft - r.clientWidth / 2 + b.offsetWidth / 2;
}
function rest(){
  clearTimeout(idle);
  if(started && clueStep < 2 && (phase === 'build' || phase === 'sit')) idle = setTimeout(function(){ if($('card').hidden && document.visibilityState !== 'hidden') help(); }, WAIT);
}

// ---- cards: after a level, and the level list. Both always hold the way on. ----
function link(cls, href, html, ev){ var a = el('a', cls, html); a.href = href; if(ev) a.addEventListener('click', function(){ beacon('ge', ev); }); return a; }
function nextGame(){ var way = window.CDE_WAY, c = way.gameCard(way.next(GAME), 'next'); c.go.classList.remove('go'); c.go.addEventListener('click', function(){ beacon('ge', GAME + '_next'); }); return c.box; }
function allGames(){ return link('txt', { he: '/he/english-games/', es: '/es/primaria/' }[LANG] || '/games/', IC('gamepad-2') + ' ' + T('all')); }
function btn(cls, html, id, fn){ var b = el('button', cls, html); b.type = 'button'; if(id) b.id = id; b.addEventListener('click', fn); return b; }
function openCard(title, cls){
  hush(); clearTimeout(idle); if(phase === 'talk') roundId++;   // what was about to happen waits: shut() takes it up
  var c = $('card'), box = el('div', 'card ' + (cls || '')), h = el('h2'); h.textContent = title; h.id = 'cardTitle'; h.tabIndex = -1;
  c.innerHTML = ''; box.appendChild(h); c.appendChild(box); c.hidden = false; $('app').setAttribute('inert', ''); if(LANG === 'he') box.dir = 'rtl';
  return box;
}
function closeCard(){ if($('card').hidden) return; $('card').hidden = true; $('card').innerHTML = ''; $('app').removeAttribute('inert'); }
function go(lvl, free){ S.free = free || ''; freeN = 0; redo = false; if(!free){ if(lvl !== S.lvl) S.round = 0; S.lvl = lvl; } $('tray').classList.remove('rest'); start(); newRound(true); }
function stars(){ var s = el('div', 'stars'); s.setAttribute('aria-hidden', 'true'); C.LEVELS.forEach(function(l, i){ s.appendChild(el('span', '', A.ui(S.done.indexOf(i) >= 0 ? 'star' : 'starOff'))); }); return s; }
function freeBtn(m, cls){ return btn(cls || 'ghost', T(m === 'listen' && S.done.length < 6 ? 'listen' : FREE[m]), m + 'Btn', function(){ go(0, m); }); }
function levelCard(n, last){
  var box = openCard(last ? T('allDone') : T('done').replace('{n}', n + 1), 'end');
  box.appendChild(stars());
  if(last){
    var p = el('p'); p.textContent = T('allText'); box.appendChild(p);
    var a = btn('ghost', T('again'), 'againBtn', function(){ go(0); }), more = freeBtn('ask', 'primary nxt'); box.appendChild(a);
    if(window.CDE_END) window.CDE_END({ game: GAME, again: a, more: more, good: true }); else box.appendChild(more);
    var row = el('div', 'frees'); ['listen', 'tell'].forEach(function(m){ row.appendChild(freeBtn(m)); }); box.appendChild(row);
  } else {
    // the next level is THE button here; another game is offered as in every game: small, below, now and then (next-game.js)
    box.appendChild(btn('primary nxt', IC('play') + ' ' + T('nextLevel') + ': ' + T(C.LEVELS[n + 1].id), 'nextLevelBtn', function(){ go(n + 1); }));
    box.appendChild(freeBtn('listen'));
    if(window.CDE_LEVEL) window.CDE_LEVEL({ game: GAME, level: n, at: box });
  }
  if(last && !box.querySelector('.cde-row')) box.appendChild(allGames());   // the shared end card brings its own
  (box.querySelector('[data-kdm-primary]') || box.querySelector('.primary')).focus();
}
function levelList(low){
  var box = openCard(T('levels'), 'list'), g = el('div', 'lv');
  C.LEVELS.forEach(function(l, i){
    var b = btn('ghost' + (!S.free && i === S.lvl ? ' on' : ''), A.ui(S.done.indexOf(i) >= 0 ? 'star' : 'starOff') + '<span>' + (i + 1) + '. ' + T(l.id) + '</span>', '', function(){ go(i); });
    b.setAttribute('data-lvl', i); g.appendChild(b);
  });
  box.appendChild(g);
  var h = el('h3'); h.textContent = T('endless'); box.appendChild(h);
  var row = el('div', 'frees'); ['ask', 'listen', 'tell'].forEach(function(m){ row.appendChild(btn('ghost' + (S.free === m ? ' on' : ''), T(FREE[m]), m + 'Btn', function(){ go(0, m); })); }); box.appendChild(row);
  box.appendChild(nextGame()); box.appendChild(allGames());
  var x = btn('x', IC('x'), 'closeBtn', shut); x.setAttribute('aria-label', T('close')); box.appendChild(x);
  $('cardTitle').focus();
  var lowBtn = low >= 0 && g.querySelector('[data-lvl="' + low + '"]'); if(lowBtn) lowBtn.focus();
}
// back to the round that was on; a sentence the card cut off is taken up again
function shut(){ closeCard(); if(phase === 'talk') redoTalk(); else rest(); $('lvl').focus(); }
function redoTalk(){
  R.kids.forEach(function(K, i){ if(on.indexOf(i) < 0 && poses[i] !== 'sit') pose(i, 'sit'); tag(i, ''); });
  if(on.length === 1) win(); else if(mode() === 'tell') told(); else if(toSit().length) asked(); else again();
}

// ---- buttons ----
function soundIcon(){ $('snd').innerHTML = A.ui(S.snd ? 'on' : 'off'); $('snd').setAttribute('aria-pressed', String(S.snd)); $('snd').setAttribute('aria-label', T('sound')); }
$('hear').addEventListener('click', function(){
  start(); rest(); stuck = false;
  if(phase === 'listen') tellLines();
  else if(phase === 'sit') voice([src(C.text(q, R.L)), src(C.answer(q, R.kids[R.who]))]);
  else if(phase === 'build' && mode() === 'ask') voice([src(C.intro(R.g))]);
});
$('help').innerHTML = A.ui('help'); $('help').setAttribute('aria-label', T('help')); $('help').addEventListener('click', function(){ start(); help(); });
$('tr').addEventListener('click', function(){ trans($('trans').hidden); rest(); });
$('snd').addEventListener('click', function(){ S.snd = !S.snd; stuck = false; save(); soundIcon(); if(!S.snd && ch){ try{ ch.pause(); }catch(e){} if(phase === 'talk') redoTalk(); else if(phase === 'won'){ hush(); later(900, advance); } else hush(); } if(!S.snd && phase === 'listen' && !shown) show(); });
$('lvl').addEventListener('click', function(){ if(phase !== 'won') levelList(); });
$('card').addEventListener('click', function(e){ if(e.target === $('card') && $('closeBtn')) shut(); });
document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && !$('card').hidden && $('closeBtn')) shut(); });
document.addEventListener('visibilitychange', function(){ if(document.visibilityState === 'hidden'){ if(phase === 'build' || phase === 'sit' || phase === 'listen') hush(); clearTimeout(idle); } else rest(); });
var rz = null; window.addEventListener('resize', function(){ clearTimeout(rz); rz = setTimeout(refit, 60); });
if(window.ResizeObserver) new ResizeObserver(function(){ place(); }).observe(field);   // a message of three lines takes room from the children
if(document.fonts && document.fonts.ready) document.fonts.ready.then(refit);   // the rows were measured before the letters came
$('pick').textContent = T('pick'); $('pick').lang = LANG;
$('place').innerHTML = A.PLACE; $('who').innerHTML = A.ui('who');
field.setAttribute('aria-label', T('kids')); $('tray').setAttribute('aria-label', T('words'));
window.CDE_PLAYING = function(){ return $('card').hidden; };   // when the pause button shows (next-game.js)
if(window.CDE_WAY) window.CDE_WAY.sync();
soundIcon(); newRound(false); hearLook();

// test / debug contract (no shortcuts: step() taps the real tiles and children)
window.WI = {
  S: S, C: C, get R(){ return R; }, get P(){ return P; }, get phase(){ return phase; }, get on(){ return on; }, get wrong(){ return wrong; }, go: go,
  setWait: function(ms){ WAIT = ms; rest(); }, setRandom: function(f){ rnd = f; }, get roundId(){ return roundId; },
  get roundKey(){ return S.free ? 'free-' + S.free + ':' + freeN : S.lvl + ':' + S.round + (redo ? '+' : ''); },
  dbg: { stepForTest: function(){   // one right tap; false while the voice is talking
    if(phase === 'listen'){ cells[R.who].click(); return true; }
    if(phase === 'sit'){ cells[toSit()[0]].click(); return true; }
    if(phase !== 'build') return false;
    var m = C.missing(P, R, ones()), l = m && [].filter.call(document.querySelectorAll('#tray .t'), function(b){ return b.getAttribute('data-w') === m.w && b.getAttribute('data-k') === m.k; })[0];
    if(!l) return false; l.click(); return true;
  } }
};
})();

/* Treasure Map (/games/treasure-map/). A drawn island with streets and places. The child hears the way in English and walks a
   small pirate along it (rounds 'a'), or gives the directions from word tiles and the pirate does exactly that, also into the
   pond (rounds 'b'). core.js makes the maps and proves that each way has exactly one reading; data.js holds the levels.
   The directions are SPOKEN: written beside the pictures they could be matched letter by letter without any English. The
   words show after a first wrong try, when the child taps "show the words", and when there is no sound to hear (words()).
   A place shows its drawing, never its written name; the name comes when the child has been there.
   Rules kept here: the map is never mirrored; one voice (one Audio element, never the device's voice), a tapped word is said
   once; a wrong try says what it was ("You turned right.") and then the direction again; the third wrong try brings a new map,
   so tapping everything does not win; no timer, no lives, no streak, and no treasure is ever lost. Progress and the treasures
   stay on the device (cde_tm).
   Beacons (cookieless aggregates, same guards as land-beacon.js): g_open / g_start / g_lvl / g_cmp @ treasure-map and
   ge @ treasure-map_next. Test contract: window.TM. */
(function(){
'use strict';
var GAME = 'treasure-map', KEY = 'cde_tm', DIR = '/games/treasure-map/audio/';
var D = window.TM_DATA, C = window.TM_CORE, A = window.TM_ART;
var LANG = window.CDE_LANG || 'en';
var T = function(k){ return window.CDE_T ? window.CDE_T(k) : k; };
var IC = window.CDE_IC || function(){ return ''; };
var $ = function(id){ return document.getElementById(id); };
var MISSES = 3;                      // so many wrong tries on one map, then a new one
var pace = { walk: 420, rest: 1100 };

// ---- saved on the device ----
var S = { lvl: 0, rd: 0, done: [], free: false, n: 0, seed: 0, found: [], snd: true };
function fresh(){ return Math.floor(Math.random() * 1e9); }
function realFind(f){ var q = String(f).split('|'); return D.TREASURES.indexOf(q[0]) >= 0 && (!q[1] || (D.COLORS.indexOf(q[1]) >= 0 && D.OWN_ART.indexOf(q[0]) < 0)); }
try{
  var o = JSON.parse(localStorage.getItem(KEY) || 'null');
  if(o && D.LEVELS[o.lvl]){
    S.lvl = o.lvl; S.rd = D.LEVELS[o.lvl].rounds[o.rd] ? o.rd : 0; S.free = !!o.free; S.n = o.n > 0 ? Math.floor(o.n) : 0; S.seed = +o.seed || 0; S.snd = o.snd !== false;
    S.done = (o.done || []).filter(function(i){ return !!D.LEVELS[i]; }); S.found = (o.found || []).filter(realFind);
  }
}catch(e){}
if(!S.seed) S.seed = fresh();
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }

function beacon(ev, item){
  try{
    if(navigator.webdriver || localStorage.getItem('cde_internal') === '1' || !navigator.sendBeacon) return;
    navigator.sendBeacon('/api/land', JSON.stringify({ batch: [{ e: ev, i: item }], l: LANG === 'he' || LANG === 'es' ? LANG : 'en' }));
  }catch(e){}
}
beacon('g_open', GAME);

// ---- one voice: a list of clips, one after the other. A new list cuts the last one; a clip that can't load stays silent. ----
var ch = null, now = 0, after = null, cap = null, talking = false, mute = false;   // mute: a clip could not be played
function slug(s){ return s.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
function src(s){ return DIR + slug(s) + '.mp3'; }
function wsrc(w){ return DIR + 'w-' + slug(w) + '.mp3'; }
// A device whose sound output hangs: the clip is loaded and "plays", but its time stays at 0 and no end or error ever comes.
// watch() sees it after STUCK ms with enough of the clip there (a slow line is still loading, so it is not that). Then the game goes on
// as with the sound off, words shown, and tries again on the next map or when the child taps to hear.
// The first clip that moves brings everything back.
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
function moved(){ mute = stuck = false; }
function voice(list, cb){
  var id = ++now; clearTimeout(cap); after = cb || null; talking = true; next(list.slice());
  function next(l){
    if(id !== now) return;
    clearTimeout(cap); clearTimeout(eye);
    if(!l.length){ talking = false; var f = after; after = null; if(f) f(); return; }
    if(!S.snd || stuck){ if(ch) ch.pause(); cap = setTimeout(function(){ next([]); }, 300); return; }
    var past = false, on = function(){ if(!past){ past = true; next(l.slice(1)); } }, bad = function(){ if(past || id !== now) return; mute = true; if(R) words(); on(); };
    try{
      if(!ch) ch = new Audio();
      ch.onended = function(){ moved(); on(); }; ch.onerror = bad; ch.src = l[0];
      var p = ch.play(); if(p && p.catch) p.catch(function(e){ if(!e || e.name !== 'AbortError') bad(); });
    }catch(e){ bad(); }
    if(id !== now || past) return;
    watch(id, function(){ past = true; mute = true; if(R) words(); next([]); });
    cap = setTimeout(on, 6500);
  }
}
function hush(){ now++; after = null; talking = false; clearTimeout(cap); clearTimeout(eye); if(ch) try{ ch.pause(); }catch(e){} }
var AC = null;
function tones(l, type, gap, len){
  if(!S.snd) return;
  try{
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if(AC.state === 'suspended') AC.resume();
    l.forEach(function(f, i){
      var t = AC.currentTime + i * gap, os = AC.createOscillator(), g = AC.createGain();
      os.type = type; os.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.08, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + len);
      os.connect(g); g.connect(AC.destination); os.start(t); os.stop(t + len + .02);
    });
  }catch(e){}
}
var warmed = {}, queue = [], warming = false;   // the clips this map can need, one at a time, after the first touch
function warm(list){
  if(navigator.connection && navigator.connection.saveData) return;
  list.forEach(function(s){ if(!warmed[s]){ warmed[s] = 1; queue.push(s); } });
  if(!warming && S.snd && started) pull();
}
function pull(){ var s = queue.shift(); warming = !!s; if(!s || !window.fetch) return; fetch(s).then(function(r){ return r.blob(); }).then(pull, pull); }

// ---- the round of the moment ----
var R = null, cur = 0, face = 0, at = 0, miss = 0, stage = 'map', busy = false, started = false, roundId = 0, told = [], pick = null, handsOn = false, helped = 0, twist = 0, kid = 0, wait = [], look = null, shown = false, heard = false;
function level(){ return D.LEVELS[S.lvl]; }
function spec(){ return S.free ? D.FREE[S.n % D.FREE.length] : level().rounds[S.rd]; }
function key(){ return S.free ? 'free:' + S.n : S.lvl + ':' + S.rd; }
function el(tag, cls, html){ var n = document.createElement(tag); if(cls) n.className = cls; if(html != null) n.innerHTML = html; return n; }
function btn(cls, html, id, fn){ var b = el('button', cls, html); b.type = 'button'; if(id) b.id = id; b.addEventListener('click', fn); return b; }
function later(fn, ms){ var my = roundId; return setTimeout(function(){ if(my === roundId) fn(); }, ms); }
var world = $('world'), map = $('map'), close = $('close'), pir = $('pirate');

function enter(speak){
  roundId++; busy = false; stuck = false; hush(); closeCard(); clue('');
  R = C.round(spec(), S.seed + '/' + key() + '/' + twist);
  told = []; pick = null; handsOn = false; helped = 0; wait = []; miss = 0; look = null; shown = heard = false;
  kid = S.free ? S.n % A.kids : S.lvl % A.kids;
  stage = R.map ? 'map' : 'scene';
  cur = R.map ? R.map.start : 0; face = R.map ? R.map.face : 0; at = 0;
  world.setAttribute('data-stage', stage);
  if(R.map) drawMap(); else drawScene();
  bar(); tray(); layout(); save();
  if(started) warmRound();
  if(speak && started) sayAll();
}
function redeal(){ twist++; var b = R.m === 'b'; enter(false); clue(T(b ? 'newMapTell' : 'newMap'), 3000); if(b) return; later(sayAll, 500); }
function sayAll(){
  var first = !heard; heard = true; if(first && R.m === 'a'){ bar(); layout(); }
  if(R.m === 'a') voice(R.parts.filter(function(p, i){ return stage === 'scene' ? p.t === 'where' : p.t !== 'where' || i === 0; }).map(function(p){ return src(C.say(p)); }), hint);
  else if(LANG === 'en') voice([src(D.SAY[stage === 'scene' ? 'tellLook' : 'tellWay'])]);
}
// the way was heard: everything that can be tapped now glows softly, once
var hintT = null;
function hint(){
  var l = stage === 'scene' ? chests.map(function(c){ return c.b; }) : nodes.filter(function(b, i){ return i !== cur && (!walking() || C.dirOf(R.map, cur, i) >= 0); });
  unhint(); l.forEach(function(b){ if(b && !b.disabled) b.classList.add('hint'); }); hintT = setTimeout(unhint, 1500);
}
function unhint(){ clearTimeout(hintT); [].forEach.call(document.querySelectorAll('.hint'), function(b){ b.classList.remove('hint'); }); }
function pending(){ for(var i = 0; i < R.done.length; i++) if(R.done[i] > at) return i; return R.parts.length - 1; }   // the direction the child is at now
function warmRound(){
  var l = R.m === 'a' ? R.parts.map(function(p){ return src(C.say(p)); }) : tileList().map(wsrc);
  if(R.m === 'a' && R.map) l = l.concat(R.parts.some(function(p){ return p.t === 'goto' || p.t === 'stopat' && R.parts.length === 1; }) ? Object.keys(R.map.places).map(function(n){ return src(C.say({ t: 'is', p: R.map.places[n] })); }) : ['left', 'right', 'straight'].map(function(k){ return src(D.SAY[k]); }));
  warm(l.concat(src(C.found(nextFind().split('|')[0]))));
}
function start(){ if(started) return; started = true; beacon('g_start', GAME); warmRound(); }

// ---- the bar: what the pirate is told (a), or what the child should do (b) ----
function bar(){
  barring = true; words(); barring = false;
  var a = R.m === 'a', say = $('say'), l = R.parts.filter(function(p){ return a && (stage === 'scene' ? p.t === 'where' : p.t !== 'where'); });
  $('bar').classList.remove('done'); say.innerHTML = ''; $('trans').hidden = true; $('tr').setAttribute('aria-expanded', 'false');
  if(a){
    var p0 = pending();
    if(!words()){   // one speaker for the direction of the moment, and a bead for each direction: how far he is
      var now1 = stage === 'scene' ? l[0] : l[Math.min(p0, l.length - 1)], d = btn('part dot', A.ui('on'), 'step', function(){ if(busy) return; start(); heard = true; stuck = false; voice([src(C.say(now1))]); });
      d.setAttribute('aria-label', T('step')); d.title = T('step');
      if(l.length > 1 && heard){ say.appendChild(d); say.appendChild(el('span', 'beads', l.map(function(p, i){ return '<i class="' + (i < p0 ? 'did' : i === p0 ? 'here' : '') + '"></i>'; }).join(''))); }
    } else l.forEach(function(p, i){
      var b = btn('part' + (stage === 'map' && i < p0 && p.t !== 'start' ? ' did' : ''), '', '', function(){ if(busy) return; start(); heard = true; stuck = false; voice([src(C.say(p))]); });
      b.lang = 'en'; b.dir = 'ltr'; b.textContent = C.say(p); say.appendChild(b); say.appendChild(document.createTextNode(' '));
    });
    say.lang = 'en'; say.dir = 'ltr'; $('trans').textContent = LANG === 'en' ? '' : l.map(function(p){ return C.tr(p, LANG); }).join(' ');
  } else { var s = el('span', 'task'); s.textContent = T(stage === 'scene' ? 'tellLook' : 'tellWay'); say.appendChild(s); say.lang = LANG; say.dir = LANG === 'he' ? 'rtl' : 'ltr'; $('trans').textContent = ''; }
  // two looks: a large loudspeaker with "Tap and listen", or a small one beside the words, or beside the beads of a long way
  var listen = a && !words(), big = listen && (!heard || l.length < 2);
  $('bar').classList.toggle('listen', big); $('hear').classList.toggle('call', listen && !heard);
  $('hearText').hidden = !big; $('hearText').textContent = T(heard ? 'hearAgain' : 'hear'); $('hear').setAttribute('aria-label', T(heard ? 'hearAgain' : 'hear'));
  $('tr').hidden = !a || LANG === 'en' || !words(); $('words').hidden = !a || words(); $('hear').hidden = !a && LANG !== 'en';
  $('hands').hidden = stage !== 'map' || !turning(); $('help').hidden = !$('hands').hidden || (stage === 'map' && !a);
  if(listen && !heard) $('hands').hidden = $('help').hidden = true;   // first of all: listen
  $('again').hidden = a || stage === 'scene';
  $('lvl').innerHTML = A.ui('star') + '<span class="w" dir="auto">' + (S.free ? IC('map') + '<b class="lt">' + T('freeTitle') + '</b>' : '<b class="lt">' + T('level') + ' ' + (S.lvl + 1) + ' </b><bdi class="of" dir="ltr">' + (S.rd + 1) + '/' + level().rounds.length + '</bdi>') + '</span>';
  $('lvl').setAttribute('aria-label', S.free ? T('freeTitle') : T('level') + ' ' + (S.lvl + 1) + ', ' + (S.rd + 1) + '/' + level().rounds.length);
  $('bar').classList.toggle('long', a && words() && l.length > 1);   // on a phone the written way gets a row of its own
  shelfCount();
}
// Are the written directions on the screen? Asked with true, or after a wrong try: from now on, for this map.
function words(on){
  var was = shown; if(on || mute || !S.snd || miss) shown = true;
  if(shown && !was && R && R.m === 'a' && !barring){ barring = true; bar(); layout(); barring = false; }
  return shown;
}
var barring = false;
function turning(){ return !!R.map && (R.m === 'a' ? R.parts.some(function(p){ return p.t === 'turn'; }) : C.tiles(R).indexOf('turn left') >= 0); }
function shelfCount(){ $('shelf').innerHTML = A.ui('chest') + '<bdi dir="ltr">' + S.found.length + '</bdi>'; }

// ---- the map ----
var nodes = [];
function xy(n){ return [n % R.map.cols * 100, Math.floor(n / R.map.cols) * 100]; }
function walking(){ return R.parts.length && R.parts[0].t === 'start'; }   // the way is told street by street (from level 3)
function drawMap(){
  var m = R.map, i, b, bx = A.box(m);
  map.hidden = false; close.hidden = true; close.innerHTML = '';
  $('land').innerHTML = '<svg viewBox="' + bx.join(' ') + '" aria-hidden="true" focusable="false">' + A.land(m) + '</svg>';
  $('spots').innerHTML = ''; nodes = [];
  if(R.m === 'a') for(i = 0; i < m.cols * m.rows; i++){
    if(!walking() && !m.places[i]) continue;
    b = el('button', 'node'); b.type = 'button'; b.setAttribute('data-n', i); b.setAttribute('aria-label', m.places[i] || (i === m.pond ? 'water' : T('crossing') + ' ' + (i + 1))); if(m.places[i] || i === m.pond) b.lang = 'en';
    b.addEventListener('click', tapNode.bind(null, i)); $('spots').appendChild(b); nodes[i] = b;
  }
  $('goal').hidden = R.m === 'a'; $('goal').innerHTML = A.chest(false);
  pir.className = ''; pose(); reach();
}
// which crossings can be walked to now: only these glow, so nobody has to guess what can be tapped
function reach(){
  nodes.forEach(function(b, i){ b.classList.toggle('near', walking() && C.dirOf(R.map, cur, i) >= 0); });
}
function pose(){
  pir.innerHTML = A.pirate(kid, face);
  $('ahead').hidden = !R.map || stage !== 'map' || !(walking() || R.m === 'b');
  place();
}
var U = 1, OX = 0, OY = 0;
function px(e, x, y, w, h){ e.style.left = x.toFixed(1) + 'px'; e.style.top = y.toFixed(1) + 'px'; e.style.width = w.toFixed(1) + 'px'; if(h) e.style.height = h.toFixed(1) + 'px'; }
// a narrow phone: what does not fit is left out whole ("1/6", or the little map), never cut in the middle of a word
function pill(){ var l = $('lvl'), w = l.querySelector('.w'); l.classList.remove('short'); if(w && w.scrollWidth > w.clientWidth) l.classList.add('short'); }
if(document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ pill(); });   // our font is wider than the one shown until it arrives
function layout(){
  pill();
  var r = world.getBoundingClientRect(), w = r.width || 320, h = r.height || 380, top = 56;
  if(stage === 'scene'){ sceneLayout(w, h, top); return; }
  var b = A.box(R.map); U = Math.min((w - 4) / b[2], (h - top - 4) / b[3]); OX = (w - b[2] * U) / 2 - b[0] * U; OY = top + (h - top - b[3] * U) / 2 - b[1] * U;
  px($('land'), OX + b[0] * U, OY + b[1] * U, b[2] * U, b[3] * U);
  // a crossing and the place beside it are one thing to tap, and never closer than 44 px to the next one
  nodes.forEach(function(e, i){ var p = xy(i), s = Math.max(24 * U, 22), hw = R.map.places[i]; px(e, OX + p[0] * U - s, OY + p[1] * U - (hw ? 60 * U : s), hw ? s + 62 * U : 2 * s, hw ? 60 * U + s : 2 * s); e.style.setProperty('--cx', s + 'px'); e.style.setProperty('--cy', (hw ? 60 * U : s) + 'px'); });
  place();
}
function place(){
  if(!R.map || stage !== 'map') return;
  var p = xy(cur), v = [C.DX[face], C.DY[face]];
  px(pir, OX + (p[0] - 21) * U, OY + (p[1] - 46) * U, 42 * U, 53.5 * U);
  px($('ahead'), OX + (p[0] + v[0] * 33 - 8) * U, OY + (p[1] + v[1] * 33 - 8 + (face === 0 ? -20 : 0) + (v[0] ? -12 : 0)) * U, 16 * U, 16 * U); $('ahead').style.transform = 'rotate(' + (face * 90 + 180) + 'deg)';
  if(R.m === 'b'){ var g = xy(end()); px($('goal'), OX + (g[0] - 19) * U, OY + (g[1] - 26) * U, 38 * U, 34 * U); }
  D.HANDS.forEach(function(s, i){
    var e = $('hand-' + s), d = C.sideDir(face, s), show = handsOn && stage === 'map'; e.hidden = !show; if(!show) return;
    e.innerHTML = '<i style="transform:rotate(' + d * 90 + 'deg)">' + A.ui('arrow') + '</i><b lang="en">' + s + '</b>'; e.setAttribute('data-d', d);
    var w = 62, h = 44, W = world.clientWidth || 320, x = OX + p[0] * U + C.DX[d] * (24 * U + w / 2) - w / 2, y = OY + (p[1] - 16) * U + C.DY[d] * (32 * U + h / 2) - h / 2;
    px(e, Math.max(2, Math.min(W - w - 2, x)), Math.max(56, y), w, h); if(i) return;
  });
}
function end(){ return R.path[R.path.length - 1]; }
function moveTo(n, cb){ cur = n; pir.classList.add('walk'); pose(); reach(); later(function(){ pir.classList.remove('walk'); cb(); }, pace.walk); }

// ---- rounds 'a': the child walks the pirate ----
function tapNode(n){
  if(busy || stage !== 'map') return;
  start(); clue(''); if(!heard && !words()){ sayAll(); return; }   // nothing heard yet: the first tap says it
  if(!walking()){ goTo(n); return; }
  if(n === cur) return;
  var d = straightTo(n); if(d < 0){ clue(T('along'), 2600); reach(); return; }
  busy = true; walkOn(n, d);
}
function straightTo(n){ for(var d = 0; d < 4; d++){ var x = cur; while((x = C.step(R.map, x, d)) >= 0){ if(x === n) return d; if(x === R.map.pond) break; } } return -1; }
function walkOn(n, d){
  var x = C.step(R.map, cur, d), how = C.rel(face, d), was;
  if(x !== R.path[at + 1]){ wrongWay(x, d, how); return; }
  was = pending(); face = d; at++;
  tones([330], 'sine', .1, .08);
  moveTo(x, function(){
    marks();
    if(at === R.path.length - 1){ arrived(); return; }
    if(cur !== n){ walkOn(n, d); return; }
    busy = false;
    if(pending() !== was && R.parts[was].t !== 'go' && !talking) voice([src(C.say(R.parts[pending()]))]);
  });
}
function marks(){ var p0 = pending(); if(!words()){ var f = document.activeElement; f = f && f.id === 'step'; bar(); if(f && $('step')) $('step').focus(); return; } [].forEach.call($('say').children, function(b, i){ b.classList.toggle('did', i < p0 && R.parts[i].t !== 'start' || at === R.path.length - 1); }); }
// a wrong street: he takes a few steps, says what it was, and comes back. Into the pond: splash, and he laughs.
function wrongWay(x, d, how){
  var f0 = face, c0 = cur, wet = x === R.map.pond; miss++; words();
  face = d; cur = x; pir.classList.add('walk'); if(!wet) pir.classList.add('half'); pose(); half(c0, x, wet);
  var again = src(C.say(R.parts[pending()]));
  later(function(){
    if(wet) splash(x);
    clue(wet ? D.SAY.splash : D.SAY[how], 0, true); tones([240, 200], 'sine', .12, .16);
    voice([src(wet ? D.SAY.splash : D.SAY[how])], function(){ later(function(){
      cur = c0; face = f0; pir.classList.remove('half', 'wet'); pose(); reach();
      later(function(){ pir.classList.remove('walk'); busy = false; if(miss >= MISSES){ redeal(); return; } clue(''); voice([again]); }, pace.walk);
    }, 350); });
  }, pace.walk);
}
function half(a, b, all){ if(all) return; var p = xy(a), q = xy(b); pir.style.left = (OX + ((p[0] + q[0]) / 2 - 21) * U).toFixed(1) + 'px'; pir.style.top = (OY + ((p[1] + q[1]) / 2 - 46) * U).toFixed(1) + 'px'; }
function splash(n){
  var p = xy(n), e = el('div', 'splash', A.ui('splash')); px(e, OX + (p[0] - 34) * U, OY + (p[1] - 50) * U, 68 * U, 70 * U); $('fx').appendChild(e); pir.classList.add('wet'); setTimeout(function(){ e.remove(); }, 1200);
}
function goTo(n){   // "Go to the school.": the pirate knows the way, the child has to know the word
  var i = pending(), p = R.parts[i], x = R.map.places[n]; if(n === cur) return;
  busy = true;
  if(x !== p.p){
    miss++; words(); clue(C.say({ t: 'is', p: x }), 0, true); nodes[n].classList.add('no');
    voice([src(C.say({ t: 'is', p: x }))], function(){ later(function(){ nodes[n].classList.remove('no'); busy = false; if(miss >= MISSES){ redeal(); return; } clue(''); voice([src(C.say(p))]); }, 250); });
    return;
  }
  var way = C.shortest(R.map, cur, n).slice(1);
  (function go(){
    if(way.length){ var y = way.shift(); face = C.dirOf(R.map, cur, y); at++; tones([330], 'sine', .1, .08); moveTo(y, go); return; }
    fade(false); at = R.done[i]; marks();
    if(i === R.done.length - 1 || R.parts[i + 1].t === 'where'){ arrived(); return; }
    busy = false; if(!talking) voice([src(C.say(R.parts[i + 1]))]);
  })();
}
function arrived(){
  busy = true; pir.classList.add('joy');
  if(R.scene){ later(function(){ stage = 'scene'; busy = false; handsOn = false; world.setAttribute('data-stage', stage); drawScene(); bar(); tray(); layout(); sayAll(); }, 700); return; }
  chestOpens();
}

// ---- rounds 'b': the pirate does what the tiles say ----
function tileList(){ return R.m === 'a' ? [] : stage === 'map' ? C.tiles(R) : D.PREPS.concat(R.scene.ab.map(C.the)); }
function tray(){
  var h = $('tray'), b = R.m === 'b', row; h.innerHTML = ''; h.hidden = !b; $('toldRow').hidden = !b; if(!b) return;
  (stage === 'map' ? [C.tiles(R)] : [D.PREPS, R.scene.ab.map(C.the)]).forEach(function(l, k){
    row = el('div', 'row'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', T('tiles'));
    l.forEach(function(w){ var t = btn('t ' + (stage === 'map' ? 't-go' : k ? 't-at' : 't-prep'), '', '', tapTile.bind(null, w)); t.lang = 'en'; t.textContent = w; t.setAttribute('data-w', w); row.appendChild(t); });
    h.appendChild(row);
  });
  toldLine();
}
function sentence(w){ return w.charAt(0).toUpperCase() + w.slice(1) + '.'; }
function toldLine(){
  var t = $('told'); t.innerHTML = '';
  if(stage === 'scene'){
    var q = pick || { p: [] }, gap = '<i class="gap">&nbsp;</i>', two = q.prep === 'between', a = function(i){ return q.p[i] ? 'the ' + q.p[i] : gap; };
    t.innerHTML = 'Look ' + (q.prep || gap) + ' ' + a(0) + (two ? ' and ' + a(1) : '') + (q.prep && q.p[two ? 1 : 0] ? '.' : '');
  } else t.textContent = told.slice(-4).map(sentence).join(' ');
  t.lang = 'en'; t.dir = 'ltr'; $('toldRow').classList.toggle('empty', !t.textContent);
  [].forEach.call(document.querySelectorAll('#tray .t'), function(b){ var w = b.getAttribute('data-w'); if(stage === 'scene') b.setAttribute('aria-pressed', String(!!pick && (pick.prep === w || pick.p.map(C.the).indexOf(w) >= 0))); });
}
function tapTile(w){
  start();
  if(stage === 'scene'){ if(!busy) tellLook(w); return; }
  if(busy){ if(wait.length < 3 && !over) wait.push(w); return; }
  obey(w);
}
var over = false;   // the treasure is found: no more tiles for this map
// He stands on the chest and nothing was told yet: the chest wiggles at once, and "stop" glows once only when no tile was
// tapped for a while (QUIET): the child who knows the word is not shown it. Walked on past it: the chest wiggles, and where
// no turn can bring him back the button that starts the way again glows.
var QUIET = 2500, cueT = null;
function onChest(){ return stage === 'map' && R.m === 'b' && cur === end() && !over; }
function glow(e){ if(!e) return; e.classList.remove('hint'); void e.offsetWidth; e.classList.add('hint'); }
function wiggle(){ var g = $('goal'); g.classList.remove('wig'); void g.offsetWidth; g.classList.add('wig'); }
function cue(past){
  clearTimeout(cueT);
  if(wait.length || stage !== 'map' || R.m !== 'b' || over) return;
  if(onChest()){ wiggle(); cueT = later(function(){ if(onChest() && !busy) glow(document.querySelector('#tray .t[data-w="stop"]')); }, QUIET); return; }
  if(past){ wiggle(); if(!C.tiles(R).some(function(t){ return /^turn/.test(t); })) glow($('again')); }
}
function obey(w){
  var c = C.obey(R.map, cur, face, w), c0 = cur, f0 = face, was = onChest(); busy = true; over = false; clue(''); fade(false); unhint(); clearTimeout(cueT);
  told.push(w); toldLine();
  function ready(){ busy = false; if(wait.length) obey(wait.shift()); else cue(was && cur !== c0); }
  function sorry(text, keep){ wait = []; miss += keep ? 0 : 1; voice([wsrc(w), src(text)], function(){ later(function(){ if(miss >= MISSES){ redeal(); return; } clue(''); ready(); }, 500); }); later(function(){ clue(text, 0, true); }, 450); }
  if(!c.ok){ pir.classList.add('shrug'); later(function(){ pir.classList.remove('shrug'); }, 700); sorry(D.SAY[c.why], true); return; }
  if(w === 'stop'){
    if(cur !== end()){ pir.classList.add('shrug'); later(function(){ pir.classList.remove('shrug'); }, 700); sorry(D.SAY.nothing); return; }
    wait = []; over = true; voice([wsrc(w)], function(){ arrived(); }); return;
  }
  face = c.f;
  if(c.n === cur){ voice([wsrc(w)]); pose(); later(ready, 260); return; }
  if(c.n === R.map.pond){   // exactly as told
    wait = []; cur = c.n; pir.classList.add('walk'); pose();
    voice([wsrc(w), src(D.SAY.splash)], function(){ later(function(){ cur = c0; face = f0; told.pop(); toldLine(); pir.classList.remove('wet'); pose(); later(function(){ pir.classList.remove('walk'); clue(''); ready(); }, pace.walk); }, 500); });
    later(function(){ splash(cur); clue(D.SAY.splash, 0, true); tones([300, 220, 160], 'sine', .08, .2); }, pace.walk); return;
  }
  voice([wsrc(w)]); tones([330], 'sine', .1, .08); moveTo(c.n, ready);
}
$('again').addEventListener('click', function(){ if(busy || !R.map || R.m !== 'b') return; hush(); clue(''); unhint(); clearTimeout(cueT); told = []; wait = []; cur = R.map.start; face = R.map.face; pose(); toldLine(); });

// ---- the close-up: next to, behind, in front of, between ----
var chests = [];
function drawScene(){
  map.hidden = true; close.hidden = false; close.innerHTML = ''; chests = []; pick = null; ['backway', 'frontway'].forEach(function(k){ close.appendChild(el('div', 'way')).id = k; }); $('ahead').hidden = true; D.HANDS.forEach(function(s){ $('hand-' + s).hidden = true; });
  R.scene.ab.forEach(function(p, i){ var e = el('div', 'big', A.place(p)); e.setAttribute('data-place', p); e.setAttribute('data-i', i); close.appendChild(e); });
  R.scene.spots.forEach(function(s, i){
    var c = el('div', 'chest ' + s.prep.replace(/ /g, '-'), A.chest(false)), b;
    close.appendChild(c); chests.push({ s: s, e: c, b: null });
    if(R.m === 'a'){ b = btn('hit', '', '', tapChest.bind(null, i)); b.setAttribute('aria-label', T('chest') + ' ' + (i + 1)); b.setAttribute('data-c', i); close.appendChild(b); chests[i].b = b; }
  });
  var w = el('div', 'who', A.pirate(kid, 0)); w.id = 'who'; close.appendChild(w);
}
function spotXY(s, u, w, base){   // where a chest stands: [middle, foot]
  var ab = R.scene.ab, i = ab.indexOf(s.p[0]), x = w / 2 + (i ? 72 : -72) * u;
  if(s.prep === 'between') return [w / 2, base];
  if(s.prep === 'next to') return [w / 2 + (i ? 142 : -142) * u, base];
  if(s.prep === 'in front of') return [x, base + 25 * u];
  // behind: on the back street, half hidden by the house; it looks out on the side where no other chest stands (never above
  // the roof: that would be "on the house"). A chest alone (the child tells where it is) looks out on the OUTER side, away
  // from the other place, and mostly hidden: in the gap between the two it would read as "between" or "next to".
  var alone = R.scene.spots.length < 2, inner = !alone && R.scene.spots.some(function(o){ return o.prep === 'next to' && o.p[0] === s.p[0]; }), d = alone ? 37 : 46;
  return [x + (inner === !i ? d : -d) * u, base - 23 * u];
}
var SU = 1, SB = 0;
function sceneLayout(w, h, top){
  var u = Math.min(w / 336, (h - top) / 212, 2.6), base = top + (h - top - 212 * u) / 2 + 134 * u, all = close.children; SU = u; SB = base;
  [].forEach.call(all, function(e){ if(!e.classList.contains('big')) return; var i = +e.getAttribute('data-i'); px(e, w / 2 + (i ? 72 : -72) * u - 47 * u, base - 94 * u, 94 * u, 96 * u); });
  px($('backway'), 0, base - 33 * u, w, 16 * u); px($('frontway'), 0, base + 44 * u, w, 30 * u);
  chests.forEach(function(c){
    var p = spotXY(c.s, u, w, base), k = (c.s.prep === 'behind' ? 41 : 45) * u, s = Math.max(46, 46 * u); px(c.e, p[0] - k / 2, p[1] - k * .88, k, k * .9);
    if(c.b) px(c.b, Math.max(0, Math.min(w - s, p[0] - s / 2)), p[1] - k * .45 - s / 2, s, s);
  });
  whoAt(look);
}
function whoAt(s){   // the pirate: at the bottom of the picture, or where he was told to look
  var w = world.clientWidth || 320, e = $('who'), u = SU, k = 46 * u, p = s ? spotXY(s, u, w, SB) : [w / 2, SB + 76 * u]; if(!e) return;
  if(s) p = [p[0], p[1] + (s.prep === 'behind' ? -2 : 5) * u];
  px(e, p[0] - k / 2, p[1] - k * 1.25, k, k * 1.28); e.style.zIndex = !s ? 6 : s.prep === 'behind' ? 1 : 5;
}
function tapChest(i){
  if(busy) return; start(); clue(''); fade(false); busy = true;
  var c = chests[i], good = same(c.s, R.scene.goal);
  if(good){ chestOpens(c); return; }
  miss++; words(); c.e.innerHTML = A.chest(true) + '<span class="sock">' + A.ui('sock') + '</span>';
  var s = C.say({ t: 'here', w: c.s }); clue(s, 0, true); tones([240, 200], 'sine', .12, .16);
  voice([src(s)], function(){ later(function(){ c.e.innerHTML = A.chest(false); busy = false; if(miss >= MISSES){ redeal(); return; } clue(''); voice([src(C.say(R.parts[R.parts.length - 1]))]); }, 350); });
}
function same(a, b){ return a.prep === b.prep && a.p.slice().sort().join() === b.p.slice().sort().join(); }
function tellLook(w){
  var isPrep = D.PREPS.indexOf(w) >= 0, p = w.slice(4), q = pick || (pick = { p: [] }), need; clue(''); fade(false);
  if(isPrep){ q.prep = q.prep === w ? null : w; if(q.prep !== 'between') q.p = q.p.slice(0, 1); }
  else if(q.p.indexOf(p) >= 0) q.p = q.p.filter(function(x){ return x !== p; });
  else if(q.prep === 'between') q.p.push(p); else q.p = [p];
  need = q.prep === 'between' ? 2 : 1; toldLine();
  if(!q.prep || q.p.length < need){ voice([wsrc(w)]); return; }
  busy = true;
  var t = { prep: q.prep, p: q.prep === 'between' ? pairOf(q.p) : q.p.slice() }, good = C.looksRight(t, R.scene.goal);
  look = good ? R.scene.goal : t; whoAt(look);
  if(good){ voice([wsrc(w)], function(){ chestOpens(chests[0]); }); return; }
  miss++;
  var s = C.say({ t: 'here', w: t }); later(function(){ clue(s, 0, true); $('who').classList.add('shrug'); }, 700);
  voice([wsrc(w), src(s)], function(){ later(function(){ look = null; whoAt(null); $('who').classList.remove('shrug'); pick = null; busy = false; if(miss >= MISSES){ redeal(); return; } clue(''); toldLine(); }, 500); });
}
function pairOf(p){ return D.PAIRS.filter(function(q){ return q.indexOf(p[0]) >= 0 && q.indexOf(p[1]) >= 0; })[0]; }

// ---- the treasure: always another one; what was found stays on the shelf ----
function nextFind(){
  var i, k, l = D.TREASURES, c;
  for(i = 0; i < l.length; i++) if(S.found.indexOf(l[i]) < 0) return l[i];
  for(k = 0; k < D.COLORS.length; k++) for(i = 0; i < l.length; i++){ c = l[(i + k * 5) % l.length]; if(D.OWN_ART.indexOf(c) < 0 && S.found.indexOf(c + '|' + D.COLORS[k]) < 0) return c + '|' + D.COLORS[k]; }
  return l[S.found.length % l.length];   // all 186 are there: they come round again
}
function pic(f){ var q = f.split('|'); return A.treasure(q[0], q[1]); }
function chestOpens(c){
  busy = true; over = true; wait = []; clue('');
  var f = nextFind(), name = f.split('|')[0], x, y, w = world.clientWidth || 320, h = world.clientHeight || 380, my = ++roundId;
  if(S.found.indexOf(f) < 0) S.found.push(f); save();
  if(R.m === 'a') words(true); $('bar').classList.add('done');
  if(c){ c.e.innerHTML = A.chest(true); } else if(R.m === 'b') $('goal').innerHTML = A.chest(true);
  var k = Math.min(170, w * .44, (h - 60) * .5), e = el('div', 'find', '<div class="glow"></div><div class="tr">' + pic(f) + '</div><div class="box">' + A.chest(true) + '</div>');
  x = (w - k) / 2; y = 56 + (h - 56 - k * 1.5) / 2; px(e, x, y, k, k * 1.5); $('fx').appendChild(e);
  tones([523, 659, 784, 1047], 'triangle', .09, .28);
  var out = false, t0 = Date.now();
  function on(){
    if(out || my !== roundId) return; out = true;
    setTimeout(function(){ if(my !== roundId) return; e.classList.add('away'); shelfCount(); $('shelf').classList.add('got'); setTimeout(function(){ $('shelf').classList.remove('got'); }, 600); setTimeout(function(){ e.remove(); if(my === roundId) advance(); }, 420); }, Math.max(pace.rest, pace.rest * 2 - (Date.now() - t0)));
  }
  clue(C.found(name), 0, true); setTimeout(function(){ if(my === roundId) voice([src(C.found(name))], on); }, 380);
}
function advance(){
  over = false; busy = false; twist = 0; S.seed = fresh();
  if(S.free){ S.n++; save(); enter(true); return; }
  if(S.rd < level().rounds.length - 1){ S.rd++; save(); enter(true); return; }
  if(S.done.indexOf(S.lvl) < 0) S.done.push(S.lvl);
  beacon('g_lvl', GAME);
  var n = S.lvl, last = n === D.LEVELS.length - 1; S.rd = 0;
  if(last) beacon('g_cmp', GAME); else S.lvl++;
  save(); levelCard(n, last);
}

// ---- help: never the answer itself. Places and chests: two or three wrong ones step back. Turns: his left and right hand. ----
function fade(on, keep){ nodes.forEach(function(b, i){ var f = on && keep.indexOf(i) < 0; b.disabled = f; b.classList.toggle('off', f); var g = document.querySelector('#land [data-n="' + i + '"]'); if(g) g.setAttribute('opacity', f ? '.25' : '1'); }); chests.forEach(function(c, i){ var f = on && keep.indexOf(i) < 0; if(c.b) c.b.disabled = f; c.e.classList.toggle('off', f); }); }
function help(){
  if(busy) return; start(); helped++;
  if(R.m === 'b'){   // the close-up: the sound of the word that says where the chest is
    voice([wsrc(helped % 2 ? R.scene.goal.prep : C.the(R.scene.goal.p[0]))]); clue(T('clue'), 2600); return;
  }
  var list, goal;
  if(stage === 'scene'){ list = chests.map(function(c, i){ return i; }); goal = chests.findIndex(function(c){ return same(c.s, R.scene.goal); }); }
  else { list = Object.keys(R.map.places).map(Number).filter(function(n){ return n !== cur; }); goal = +list.filter(function(n){ return R.map.places[n] === R.parts[pending()].p; })[0]; }
  if(helped > 1){ var r = C.rng(C.hash(S.seed + key() + pending())), no = list.filter(function(n){ return n !== goal; }).sort(function(){ return r() - .5; }).slice(0, stage === 'scene' ? 1 : 2); fade(true, no.concat(goal)); clue(T('fewer'), 2600); }
  voice([src(C.say(R.parts[stage === 'scene' ? R.parts.length - 1 : pending()]))]);
}
$('help').addEventListener('click', help);
$('hands').addEventListener('click', function(){ if(busy) return; start(); handsOn = !handsOn; $('hands').setAttribute('aria-pressed', String(handsOn)); place(); if(handsOn && R.m === 'a') voice([src(C.say(R.parts[pending()]))]); });

var clueT = null;
function clue(text, ms, en){
  var c = $('clue'); clearTimeout(clueT); c.hidden = !text; c.textContent = text || ''; c.lang = en ? 'en' : LANG; c.dir = !en && LANG === 'he' ? 'rtl' : 'ltr';
  if(text && ms) clueT = setTimeout(function(){ c.hidden = true; }, ms);
}

// ---- cards: after a level, the level list, the shelf ----
function link(cls, href, html, ev){ var a = el('a', cls, html); a.href = href; if(ev) a.addEventListener('click', function(){ beacon('ge', ev); }); return a; }
function nextGame(){ var way = window.CDE_WAY, c = way.gameCard(way.next(GAME), 'next'); c.go.classList.remove('go'); c.go.addEventListener('click', function(){ beacon('ge', GAME + '_next'); }); return c.box; }
function allGames(){ return link('txt', { he: '/he/english-games/', es: '/es/primaria/' }[LANG] || '/games/', IC('gamepad-2') + ' ' + T('all')); }
function openCard(title, cls){
  hush(); clue('');
  var c = $('card'), box = el('div', 'card ' + (cls || '')), h = el('h2'); h.textContent = title; h.id = 'cardTitle'; h.tabIndex = -1;
  c.innerHTML = ''; box.appendChild(h); c.appendChild(box); c.hidden = false; $('app').setAttribute('inert', ''); if(LANG === 'he') box.dir = 'rtl';
  return box;
}
function closeCard(){ if($('card').hidden) return; $('card').hidden = true; $('card').innerHTML = ''; $('app').removeAttribute('inert'); }
function closeX(box){ var x = btn('x', IC('x'), 'closeBtn', shut); x.setAttribute('aria-label', T('close')); box.appendChild(x); }
var backTo = 'lvl';
function shut(){ closeCard(); $(backTo).focus(); }
function go(lvl, free){ S.free = !!free; if(!free){ S.rd = lvl === S.lvl ? S.rd : 0; S.lvl = lvl; } twist = 0; over = false; start(); enter(true); }
function stars(){ var s = el('div', 'stars'); s.setAttribute('aria-hidden', 'true'); D.LEVELS.forEach(function(l, i){ s.appendChild(el('span', '', A.ui(S.done.indexOf(i) >= 0 ? 'star' : 'starOff'))); }); return s; }
function name(l){ return T(l.id === 'all' ? 'mix' : l.id); }
function finds(list, tap){ var g = el('div', 'finds'); list.forEach(function(f){ var n = f.split('|')[0], e = tap ? btn('fi', pic(f), '', function(){ stuck = false; voice([src(C.found(n))]); }) : el('span', 'fi', pic(f)); if(tap){ var w = el('span', 'nm'); w.lang = 'en'; w.dir = 'ltr'; w.textContent = n; e.appendChild(w); } g.appendChild(e); }); return g; }
function levelCard(n, last){
  var box = openCard(last ? T('allDone') : T('done').replace('{n}', n + 1), 'end'), free = btn('ghost', T('free'), 'freeBtn', function(){ go(0, true); });
  box.appendChild(stars()); var g = finds(S.found.slice(-6)); g.classList.add('few'); g.setAttribute('aria-hidden', 'true'); box.appendChild(g);
  if(last){
    var p = el('p'); p.textContent = T('allText'); box.appendChild(p);
    var again = btn('primary', T('playAgain'), 'againBtn', function(){ S.rd = 0; go(0); });
    box.appendChild(again);
    if(window.CDE_END) window.CDE_END({ game: GAME, again: again, good: true });
    box.insertBefore(free, box.querySelector('.cde-end'));
  } else {
    // the next level is THE button here; another game is offered as in every game: small, below, now and then (next-game.js)
    box.appendChild(btn('primary nxt', IC('play') + ' ' + T('nextLevel') + ': ' + name(D.LEVELS[n + 1]), 'nextLevelBtn', function(){ go(n + 1); }));
    box.appendChild(free);
    if(window.CDE_LEVEL) window.CDE_LEVEL({ game: GAME, level: n, at: box });
  }
  if(last && !box.querySelector('.cde-row')) box.appendChild(allGames());
  (box.querySelector('[data-kdm-primary]') || box.querySelector('.primary')).focus();
}
function levelList(){
  backTo = 'lvl';
  var box = openCard(T('levels'), 'list'), g = el('div', 'lv');
  D.LEVELS.forEach(function(l, i){
    var b = btn('ghost' + (!S.free && i === S.lvl ? ' on' : ''), A.ui(S.done.indexOf(i) >= 0 ? 'star' : 'starOff') + '<span>' + (i + 1) + '. ' + name(l) + '</span>', '', function(){ go(i); });
    b.setAttribute('data-lvl', i); g.appendChild(b);
  });
  box.appendChild(g);
  box.appendChild(btn('primary', T('free'), 'freeBtn', function(){ go(0, true); }));
  box.appendChild(nextGame()); box.appendChild(allGames()); closeX(box);
  $('cardTitle').focus();
}
function shelf(){
  backTo = 'shelf'; start();
  var box = openCard(T('shelf'), 'list'), p = el('p'); p.textContent = T(S.found.length ? 'shelfText' : 'shelfEmpty'); box.appendChild(p);
  if(S.found.length) box.appendChild(finds(S.found.slice().reverse(), true)); closeX(box); $('cardTitle').focus();
}

// ---- buttons ----
function soundIcon(){ $('snd').innerHTML = A.ui(S.snd ? 'on' : 'off'); $('snd').setAttribute('aria-pressed', String(S.snd)); $('snd').setAttribute('aria-label', T('sound')); }
$('hearIcon').innerHTML = A.ui('on'); $('hear').addEventListener('click', function(){ if(busy) return; start(); stuck = false; sayAll(); });
$('help').innerHTML = A.ui('help'); $('help').setAttribute('aria-label', T('help'));
$('hands').innerHTML = A.ui('hands'); $('hands').setAttribute('aria-label', T('hands')); $('hands').title = T('hands'); $('hands').setAttribute('aria-pressed', 'false');
$('again').innerHTML = A.ui('again'); $('again').setAttribute('aria-label', T('again')); $('again').title = T('again');
$('ahead').innerHTML = A.ui('face'); $('toldRow').setAttribute('aria-label', T('told')); $('shelf').setAttribute('aria-label', T('shelf')); $('map').setAttribute('aria-label', T('map'));
$('words').innerHTML = '<span lang="en">abc</span>'; $('words').setAttribute('aria-label', T('words')); $('words').title = T('words');
$('words').addEventListener('click', function(){ if(busy) return; start(); words(true); });
$('tr').addEventListener('click', function(){ var t = $('trans'); t.hidden = !t.hidden; t.lang = LANG; t.dir = LANG === 'he' ? 'rtl' : 'ltr'; $('tr').setAttribute('aria-expanded', String(!t.hidden)); layout(); });
$('snd').addEventListener('click', function(){ S.snd = !S.snd; stuck = false; save(); if(!S.snd) words(); if(!S.snd && ch) ch.pause(); soundIcon(); if(!S.snd && talking){ var f = after; now++; after = null; talking = false; clearTimeout(cap); if(f) f(); } });
$('lvl').addEventListener('click', function(){ if(!busy) levelList(); });
$('shelf').addEventListener('click', function(){ if(!busy) shelf(); });
$('card').addEventListener('click', function(e){ if(e.target === $('card') && $('closeBtn')) shut(); });
document.addEventListener('keydown', function(e){
  if(e.key === 'Escape' && !$('card').hidden && $('closeBtn')){ shut(); return; }
  var d = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key);   // the arrow keys walk as on the page
  if(d < 0 || !$('card').hidden || !R.map || R.m !== 'a' || !walking() || stage !== 'map' || (window.CDE_WAY && window.CDE_WAY.paused)) return;
  var x = C.step(R.map, cur, d); if(x >= 0){ e.preventDefault(); tapNode(x); }
});
document.addEventListener('visibilitychange', function(){ if(document.visibilityState === 'hidden' && ch && !busy) hush(); });
var rz = null; window.addEventListener('resize', function(){ clearTimeout(rz); rz = setTimeout(layout, 60); });
if(document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
window.CDE_PLAYING = function(){ return $('card').hidden; };   // when the pause button shows (next-game.js)
if(window.CDE_WAY) window.CDE_WAY.sync();
soundIcon(); $('trans').hidden = true; $('sea').innerHTML = A.sea();
enter(false);

// test / debug contract (no shortcuts: solve() taps the real buttons)
window.TM = {
  S: S, D: D, C: C, go: go, get R(){ return R; }, get cur(){ return cur; }, get face(){ return face; }, get at(){ return at; }, get miss(){ return miss; }, get stage(){ return stage; }, get shown(){ return shown; }, get busy(){ return busy; }, get told(){ return told; },
  get roundKey(){ return key(); }, get twist(){ return twist; }, src: src, wsrc: wsrc, setPace: function(w, r){ pace.walk = w; pace.rest = r; },
  setSeed: function(n){ S.seed = n; twist = 0; enter(false); },
  dbg: { solveForTest: function(){
    if(busy || !$('card').hidden) return false;
    var b, w; if(R.m === 'a' && !heard){ $('hear').click(); }
    if(stage === 'scene'){
      if(R.m === 'a'){ b = chests.filter(function(c){ return same(c.s, R.scene.goal); })[0].b; }
      else { var g = R.scene.goal, q = pick || { p: [] }; w = q.prep !== g.prep ? g.prep : C.the(g.p.filter(function(p){ return q.p.indexOf(p) < 0; })[0]); }
    } else if(R.m === 'a'){ if(walking()) b = nodes[R.path[at + 1]]; else { var n = R.path[R.done[pending()]]; b = nodes[n]; } }
    else w = C.tell(R.map, cur, face, end(), C.tiles(R))[0];
    if(w) b = document.querySelector('#tray .t[data-w="' + w + '"]');
    if(!b) return false; b.click(); return true;
  } }
};
})();

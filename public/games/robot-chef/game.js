/* Robot Chef (/games/robot-chef/). A child in the kitchen asks for something out loud; the player builds the order for the robot
   from English word tiles, and the robot does it at once, exactly as told: a cut tomato is cut, a cake in the oven rises.
   What was asked is SPOKEN; it stands on the screen only after a try that was different, after "show the words", or when no
   sound can be heard. So nobody can win by looking for the same letters (src/__tests__/robotChefPlay.test.js counts it).
   Rules kept here: one voice (one Audio element, never the device's voice); help gives the sound of a missing word, then its first
   letter, never the tile; an order that was not asked for is done, shown and taken back; no timer, no lives, nothing is lost.
   Level 1 (the order is only the food): a wrong food costs little. The robot says only its first part ("put the fish"), takes it
   back at once and the request is heard again; the note and the words come only with the second wrong food of a request
   (with the sound off the note comes at once: nothing else would say why the food went back).
   Progress and the shelf stay on the device (cde_rc).
   Beacons (cookieless aggregates, same guards as land-beacon.js): g_open / g_start / g_lvl / g_cmp @ robot-chef and
   ge @ robot-chef_next. Test contract: window.RC. */
(function(){
'use strict';
var GAME = 'robot-chef', KEY = 'cde_rc';
var D = window.RC_DATA, C = window.RC_CORE, A = window.RC_ART;
var LANG = window.CDE_LANG || 'en';
var T = function(k){ return window.CDE_T ? window.CDE_T(k) : k; };
var IC = window.CDE_IC || function(){ return ''; };
var $ = function(id){ return document.getElementById(id); };
var ROWS = [['seq'], ['act'], ['det'], ['food'], ['prep', 'at']], SHELF = 12;
var FREE = { id: 'free', act: D.ACTS, det: D.DETS, prep: D.PREPS, at: Object.keys(D.PLACES) };

// ---- saved on the device: level, round, finished levels, the shelf, sound ----
var S = { lvl: 0, round: 0, done: [], shelf: [], free: false, snd: true, page: 0 };
function sound_(d){   // a dish from an old or broken save must not stop the game
  return d && d.N && Array.isArray(d.N.items) && d.N.items.length && d.N.items.every(function(i){
    return i && (i.f === 'mix' ? Array.isArray(i.parts) && i.parts.length : D.FOODS[i.f]) && (i.parts || []).every(function(p){ return D.FOODS[p]; }) &&
      (i.at === 'plate' || i.at === 'bowl' || d.N.items.some(function(q){ return q.id === i.at && q !== i; })); });
}
try{
  var o = JSON.parse(localStorage.getItem(KEY) || 'null');
  if(o && D.LEVELS[o.lvl]){
    S.lvl = o.lvl; S.round = D.LEVELS[o.lvl].rounds[o.round] ? o.round : 0; S.free = !!o.free; S.snd = o.snd !== false;
    S.done = (o.done || []).filter(function(i){ return !!D.LEVELS[i]; });
    S.shelf = (Array.isArray(o.shelf) ? o.shelf : []).filter(sound_).slice(-SHELF);
  }
}catch(e){}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }

function beacon(ev, item){
  try{
    if(navigator.webdriver || localStorage.getItem('cde_internal') === '1' || !navigator.sendBeacon) return;
    navigator.sendBeacon('/api/land', JSON.stringify({ batch: [{ e: ev, i: item }], l: LANG === 'he' || LANG === 'es' ? LANG : 'en' }));
  }catch(e){}
}
beacon('g_open', GAME);

// ---- one voice: a clip, or a few in a row (an order is said in two or three parts). The next one cuts the last one. ----
// opt.fail(blocked): it cannot be heard. blocked = the browser waits for a first touch.
var ch = null, now = 0, after = null, cap = null;
function wordSrc(w, k){ return C.clip('word', k === 'at' ? 'the ' + w : w); }
function finish(id){ if(id !== now) return; clearTimeout(cap); clearTimeout(eye); var f = after; after = null; if(f) f(); }
// A device whose sound output hangs: the clip is loaded and "plays", but its time stays at 0 and no end or error ever comes.
// watch() sees it after STUCK ms with enough of the clip there (a slow line is still loading, so it is not that). Then the game goes on
// as with the sound off, words shown, and tries again with the next request (free kitchen: the next order) or when the child taps to hear.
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
function moved(){ stuck = false; if(mute){ mute = false; shown = true; } }   // the words stay for this request
function voice(list, cb, opt){
  var id = ++now, i = 0; after = cb || null; opt = opt || {}; clearTimeout(cap); clearTimeout(eye); list = [].concat(list);
  if(!S.snd || stuck){ if(ch) ch.pause(); cap = setTimeout(function(){ finish(id); }, 500); return; }
  function fail(blocked){ if(id !== now) return; if(opt.fail){ now++; after = null; clearTimeout(cap); clearTimeout(eye); opt.fail(blocked); } else next(); }
  function next(){
    if(id !== now) return;
    if(i >= list.length){ finish(id); return; }
    try{
      if(!ch) ch = new Audio();
      ch.onended = function(){ moved(); next(); }; ch.onerror = function(){ fail(false); };
      ch.src = list[i++];
      var p = ch.play(); if(p && p.catch) p.catch(function(e){ if(!e || e.name !== 'AbortError') fail(!!e && e.name === 'NotAllowedError'); });
    }catch(e){ fail(false); return; }
    watch(id, function(){ mute = true; if(opt.fail) fail(false); else { if(!busy){ bar(); fit(); } finish(id); } });
    clearTimeout(cap); cap = setTimeout(function(){ if(id !== now) return; if(ch.currentTime === 0) fail(false); else cap = setTimeout(next, 20000); }, 5000);   // never came · never ended
  }
  next();
}
function hush(){ now++; after = null; clearTimeout(cap); clearTimeout(eye); if(ch) try{ ch.pause(); }catch(e){} }
var AC = null;
function chime(){
  if(!S.snd) return;
  try{
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if(AC.state === 'suspended') AC.resume();
    [523, 659, 784, 1047].forEach(function(f, i){
      var t = AC.currentTime + i * .09, os = AC.createOscillator(), g = AC.createGain();
      os.type = 'triangle'; os.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.09, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .28);
      os.connect(g); g.connect(AC.destination); os.start(t); os.stop(t + .3);
    });
  }catch(e){}
}
// after the first touch: the clips that can come next, one at a time, so a word sounds at once on a slow line
var warmed = {}, queue = [], warming = false;
function warm(list){
  if(navigator.connection && navigator.connection.saveData) return;
  list.forEach(function(s){ if(!warmed[s]){ warmed[s] = 1; queue.push(s); } });
  if(!warming && S.snd && started) pull();
}
function pull(){ var s = queue.shift(); warming = !!s; if(!s || !window.fetch) return; fetch(s).then(function(r){ return r.blob(); }).then(pull, pull); }

// ---- state of the moment ----
var P = {}, K = C.empty(), left = [], touched = 0, busy = false, started = false, last = null, shown = false, mute = false, heard = 0, asking = false;
var clueKey = '', clueStep = 0, idle = null, roundId = 0, act = null, hot = '';
function level(){ return S.free ? FREE : D.LEVELS[S.lvl]; }
function round(){ return S.free ? null : level().rounds[S.round]; }
function words(k){ if(k === 'food') return S.free ? D.PAGES[S.page] : round().food || level().food; return level()[k] || []; }
function plain(){ var f = level().fixed, n = {}, k; if(f && f.act) for(k in f) n[k] = f[k]; return n; }   // the part of the order a level gives
function readable(){ return shown || mute || !S.snd; }
function el(tag, cls, html){ var n = document.createElement(tag); if(cls) n.className = cls; if(html != null) n.innerHTML = html; return n; }

// ---- the kitchen ----
var stage = $('stage'), els = {}, shownKey = {}, view = C.scene(390, 257), drawn = null;
function put(e, x, y, w){ e.style.left = (x / 2).toFixed(2) + '%'; e.style.top = (y / 1.04).toFixed(2) + '%'; e.style.width = (w / 2).toFixed(2) + '%'; }
function pic(id, key, html){ if(shownKey[id] !== key){ shownKey[id] = key; $(id).innerHTML = html(); } }
function draw(X, mood){
  X = X || K; X.hot = hot; drawn = { X: X, mood: mood };
  var atOven = X.items.some(function(i){ return i.at === 'oven'; }), bare = X.items.some(function(i){ return i.at === 'robot'; }), seen = {};
  pic('back', X.open + atOven + hot, function(){ return A.back(X, view); });
  pic('front', X.open + hot, function(){ return A.front(X, view); });
  pic('robot', (mood || 'ok') + bare, function(){ return A.robot(mood || 'ok', bare); });
  C.layout(X, '', view.k).forEach(function(q){
    var e = els[q.id], key = JSON.stringify([q.it.f, q.it.n, q.it.cut, q.it.cook, q.it.dirty, q.it.wet, q.it.clean, q.it.dizzy, q.it.poured, q.it.parts, typeof q.it.at, q.ctx, q.open, q.lid]);
    seen[q.id] = 1;
    if(!e){ e = els[q.id] = el('div', 'it new'); stage.appendChild(e); }
    put(e, q.x - q.w / 2, q.y - q.w * .94, q.w); e.style.zIndex = q.z;
    if(e.getAttribute('data-key') !== key){ e.setAttribute('data-key', key); e.setAttribute('data-f', q.it.f); e.innerHTML = q.lid ? A.lid(q.it) : A.food(q.it, q.ctx, q.open); }
  });
  Object.keys(els).forEach(function(id){ if(!seen[id]){ els[id].remove(); delete els[id]; } });
  if($('keep')) $('keep').disabled = !C.dish(X, touched);
}
function shelfPic(){
  var h = $('onShelf'); h.innerHTML = '';
  S.shelf.slice(-3).forEach(function(d, i){ var e = el('span', 'kept', A.dish(d.N)); var w = Math.min(19.5, view.shelf.w / 3.2); put(e, view.shelf.x + 2 + i * (view.shelf.w - 3) / 3, view.shelf.y + .6 - w * 46 / 44, w); h.appendChild(e); });
}
// the room for the kitchen changes with the rows of words and the length of a request: robot, window and shelf follow
function measure(){
  var r = $('world').getBoundingClientRect(), v = r.width && r.height > 80 ? C.scene(r.width, r.height) : view, box = $('robot').style;
  if($('counter').firstChild && v.u === view.u && v.k === view.k && v.up === view.up && v.side === view.side) return;
  view = v; shownKey = {};
  stage.style.bottom = (v.low * v.u).toFixed(1) + 'px'; box.width = (26 * v.k).toFixed(2) + '%'; box.left = (50.5 - 13 * v.k).toFixed(2) + '%'; box.top = ((84 - 90 * v.k) / 1.04).toFixed(2) + '%';
  $('counter').innerHTML = A.counter(v); if(drawn) draw(drawn.X, drawn.mood); shelfPic();
}
// the long arm: from the shoulder to whatever the robot works on
function reach(tool, X, id, food){
  var h = $('tool'), arm = $('arm'), q = tool && C.layout(X, '', view.k).filter(function(y){ return y.id === id; })[0], at, w;
  if(!q || tool === 'no' || tool === 'eat' || tool === 'yum' || tool === 'bake'){ h.innerHTML = ''; arm.innerHTML = ''; return; }
  w = { cut: Math.max(24, q.w * 1.2), wash: 27, mix: 25, cook: 17, put: Math.max(12, q.w * .8), pour: 24 }[tool];
  at = { cut: [q.x, q.y + 2], wash: [q.x, q.y - 1], mix: [140, 83], cook: [183, 52], put: [q.x, q.y - q.w * .3], pour: [q.x, q.y - 1] }[tool];
  h.innerHTML = A.tool(tool === 'put' ? 'grip' : tool, food); h.className = 'use-' + tool; put(h, at[0] - w / 2, at[1] - w, w);
  var sx = 101 + (at[0] < 95 ? -21 : 21) * view.k, sy = 84 - 30 * view.k, top = at[1] - w * 1.02;
  arm.innerHTML = tool === 'cook' ? '' : '<svg viewBox="0 0 200 104" aria-hidden="true"><path d="M' + sx + ' ' + sy + ' Q' + ((sx + at[0]) / 2) + ' ' + Math.min(sy - 34, top - 8) + ' ' + at[0] + ' ' + (top + 2) + '" fill="none" stroke="#5f83ad" stroke-width="5" stroke-linecap="round"/></svg>';
}
function sparks(){
  for(var i = 0; i < 10; i++){
    var s = el('span', 'spark', A.ui('star')); s.style.setProperty('--x', Math.cos(i * .63) * 38 + 'cqw'); s.style.setProperty('--y', Math.sin(i * .63) * 30 + 'cqh');
    $('world').appendChild(s); setTimeout(function(x){ x.remove(); }, 1200, s);
  }
}
function talk(text){ $('talk').textContent = text || ''; $('talk').hidden = !text; }

// ---- the robot at work: the order is said while it is done, then the robot's own words. done() when all of it is over. ----
var MOOD = { no: 'no', yum: 'yum' };
var BEAT = 850;
function perform(res, clips, food, done){
  var my = act = { t: null }, i = 0, two = 0;
  function part(){ if(my === act && ++two === 2){ act = null; hot = ''; done(); } }
  function mood(f){ return MOOD[f.tool] || (/wet|mess/.test(res.line) && f === res.frames[res.frames.length - 1] ? 'wet' : f.tool ? 'work' : 'happy'); }
  (function beat(){
    if(my !== act) return;
    var f = res.frames[i++];
    if(!f){ hot = ''; reach(''); draw(K, res.no ? 'no' : /table|hot for|wet|mess/.test(res.line) ? (/wet|mess/.test(res.line) ? 'wet' : 'oops') : res.frames[i - 2] && res.frames[i - 2].tool === 'yum' ? 'yum' : 'happy'); part(); return; }
    hot = f.tool === 'cook' ? 'pan' : f.tool === 'bake' ? 'oven' : '';
    draw(f.K, mood(f)); reach(f.tool, f.K, f.id, food);
    if(els[f.id]) els[f.id].classList.toggle('shake', f.tool === 'no');
    my.t = setTimeout(beat, BEAT);
  })();
  voice(clips, function(){ if(my !== act) return; if(!res.line){ part(); return; } talk(res.line); voice(C.clip('line', res.line), part); });
}
// a tap on the next word does not wait for the robot: its work is finished at once
function settle(){ if(act){ clearTimeout(act.t); act = null; } hot = ''; reach(''); talk(''); if(undo){ var u = undo; undo = null; clearTimeout(u.t); takeBack(u); } else draw(); }
var undo = null;
function takeBack(u){ K = u.K; if(!u.soft) shown = true; bar(); draw(K, 'think'); note(u.soft ? '' : T(u.later ? 'later' : 'other')); }
// level 1: the level gives everything but the food, so one tap on a food word is a whole order
function foodOnly(L){ var f = L && L.fixed; return !!f && !!f.act && !!f.prep && !!f.at; }
var wrongs = 0;   // wrong orders in this request

// ---- the words ----
function tray(){
  var h = $('tray'); h.innerHTML = '';
  ROWS.forEach(function(kinds){
    var row = el('div', 'row');
    kinds.forEach(function(k){
      var list = words(k); if(!list.length) return;
      var g = el('div', 'g'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', T('k_' + k));
      list.forEach(function(w){
        var b = el('button', 't t-' + k); b.type = 'button'; b.lang = 'en'; b.textContent = k === 'at' ? 'the ' + w : w; b.setAttribute('data-k', k); b.setAttribute('data-w', w);
        b.addEventListener('click', function(){ tapWord(k, w); });
        g.appendChild(b);
      });
      row.appendChild(g);
    });
    if(S.free && kinds[0] === 'food'){
      var m = el('button', 'more', IC('refresh-cw')); m.type = 'button'; m.id = 'moreBtn'; m.setAttribute('aria-label', T('more')); m.title = T('more');
      m.addEventListener('click', function(){ S.page = (S.page + 1) % D.PAGES.length; tray(); $('moreBtn').focus(); warm(words('food').map(function(w){ return wordSrc(w); })); });
      var line = el('div', 'line'); line.appendChild(row); line.appendChild(m); h.appendChild(line); return;   // beside the words, never over one
    }
    if(row.firstChild) h.appendChild(row);
  });
  marks(); fit();
}
// A row of words wraps while the kitchen keeps about a third of the screen; what is left slides sideways inside its row.
function fit(){
  var h = $('tray'), all = $('app').clientHeight, wide = getComputedStyle($('app')).gridTemplateColumns.split(' ').length > 1;
  var room = all - $('wishBar').offsetHeight - $('sayRow').offsetHeight - (wide ? 0 : all * .38);
  [].forEach.call(h.querySelectorAll('.row'), function(r){ r.classList.add('slide'); r.classList.toggle('over', r.scrollWidth > r.clientWidth + 2); });
  [].forEach.call(h.querySelectorAll('.over'), function(r){
    r.classList.remove('slide', 'over');
    if(h.offsetHeight > room) r.classList.add('slide', 'over');
  });
}
function marks(){
  [].forEach.call(document.querySelectorAll('#tray .t'), function(b){
    var k = b.getAttribute('data-k'), w = b.getAttribute('data-w'), can = C.uses(P.act, k);
    b.setAttribute('aria-pressed', String(can && (P[k] === w || (k === 'det' && w === 'the' && !P.det))));
    b.setAttribute('aria-disabled', String(!can));   // "cut" takes no place: those words rest
  });
}
function say(){
  var h = $('say'), done = last && !Object.keys(P).some(function(k){ return P[k] !== plain()[k]; }), some = Object.keys(P).length;
  h.innerHTML = '';
  if(done) h.textContent = last.text;
  else if(some) C.pieces(P, level(), K).forEach(function(x, i){ if(i) h.appendChild(document.createTextNode(' ')); var s = el('span', x.gap ? 'gap' : ''); s.textContent = x.t; h.appendChild(s); });
  else h.textContent = T('pick');
  some = done || some; h.classList.toggle('long', h.textContent.length > 30); h.lang = some ? 'en' : LANG; h.dir = some ? 'ltr' : 'auto';
  $('sayRow').classList.toggle('empty', !some); $('sayRow').classList.toggle('said', !!done);
  $('again').hidden = !done; $('clear').hidden = !!done || !Object.keys(P).some(function(k){ return P[k] !== plain()[k]; });
}
function start(){ if(started) return; started = true; beacon('g_start', GAME); warmLevel(); }
function warmLevel(){
  var r = round(), next = !S.free && level().rounds[S.round + 1];
  warm([r, next].filter(Boolean).map(function(x){ return C.clip('say', x.say); }));
  warm(C.ORDER.reduce(function(a, k){ return a.concat(words(k).map(function(w){ return wordSrc(w, k); })); }, []));
}
function tapWord(k, w){
  if(busy) return;
  start(); settle(); note(''); clue(0);
  if(S.free && last) stuck = false;
  if(!C.uses(P.act, k)){ last = null; say(); voice(wordSrc(w, k)); rest(); return; }
  last = null;
  P = C.tap(P, k, w, level());
  if(!C.need(P, level()).length){ obey(); return; }
  marks(); say(); rest();
  if(P[k] === w || (k === 'det' && P.det)) voice(wordSrc(w, k)); else hush();
}
function obey(){
  var L = level(), R = round(), before = K, order = P, j = R && C.judge(order, R, left, L, K), good = !!j && j.i != null, res = C.run(K, order), my = roundId;
  last = { text: C.sentence(order, K, L), clips: C.voiceOf(order, K) };
  var cheap = !!R && !good && foodOnly(L) && S.snd && !mute;   // no sound: nothing would say the request again, so the note says why
  if(R && !good){ wrongs++; undo = { K: before, later: !!j, soft: cheap && wrongs === 1 }; }
  K = res.K; if(res.id) touched = res.id;
  if(good){ left = left.filter(function(i){ return i !== j.i && j.also.indexOf(i) < 0; }); clueStep = 0; }
  if(good && !left.length) busy = true;
  P = plain(); marks(); say(); bar(); clearTimeout(idle);
  perform(res, cheap ? last.clips.slice(0, 1) : last.clips, order.food, function(){
    if(my !== roundId) return;
    if(busy){ thanks(); return; }
    if(undo){ undo.t = setTimeout(function(){ var u = undo; undo = null; if(!u || my !== roundId) return; talk(''); takeBack(u); rest(); if(!level().listen && S.snd && !mute) ask(); }, cheap ? 0 : 900); return; }
    rest();
  });
}
function thanks(){
  var my = ++roundId, t0 = Date.now(), n = (S.lvl + S.round) % D.THANKS.length, it = C.root(K, C.byId(K, touched));
  if(it && ['pan', 'oven', 'onoven'].indexOf(it.at) >= 0) it.at = 'plate';   // served
  talk(''); note(''); draw(K, 'happy');
  $('wishBar').style.minHeight = $('wishBar').offsetHeight + 'px'; $('wishBar').classList.remove('ear', 'tall'); $('wishBar').classList.add('done'); $('wish').textContent = D.THANKS[n]; $('wish').lang = 'en'; $('wish').dir = 'ltr'; $('trans').hidden = true; sparks();
  voice(C.clip('line', D.THANKS[n]), function(){ if(my !== roundId) return; chime(); setTimeout(function(){ if(my === roundId) advance(); }, Math.max(700, 1900 - (Date.now() - t0))); });
}
function advance(){
  var next = level().rounds[S.round + 1];
  busy = false;
  if(next){ S.round++; save(); newRound(next.c ? K : null, true); return; }
  if(S.done.indexOf(S.lvl) < 0) S.done.push(S.lvl);
  beacon('g_lvl', GAME);
  var end = S.lvl === D.LEVELS.length - 1, n = S.lvl;
  if(end) beacon('g_cmp', GAME); else S.lvl++;
  S.round = 0; save(); levelCard(n, end);
}

// ---- the customer ----
function ask(){
  var r = round(), my = roundId; if(!r) return;
  asking = true; stuck = false; $('hear').classList.remove('call'); bar();
  voice(C.clip('say', r.say), function(){ if(my !== roundId) return; asking = false; heard++; bar(); }, { fail: function(blocked){
    if(my !== roundId) return; asking = false;
    if(blocked) $('hear').classList.add('call'); else mute = true;   // no sound to be had: the words stand there
    bar();
  } });
}
function bar(){
  var r = round(), on = readable(), b = $('wishBar');
  b.classList.remove('done', 'other'); b.style.minHeight = ''; b.classList.toggle('tall', !!r && on && r.say.length > 60); b.classList.toggle('free', !r); b.classList.toggle('ear', !!r && !on);
  $('hear').hidden = !r; $('help').hidden = !r; $('words').hidden = !r || on; $('tr').hidden = !r || !on || LANG === 'en';
  $('keep').hidden = $('clean').hidden = $('shelf').hidden = !!r; $('who').hidden = !r;
  var spent = !!r && !!level().listen && heard >= 2 && !on; $('hear').setAttribute('aria-disabled', String(spent));   // recipes: once more, then the head has to do it
  $('hearText').hidden = on; $('hearText').textContent = T(heard || asking ? 'hear' : 'tapHear'); $('hear').setAttribute('aria-label', T(heard || asking || on ? 'hear' : 'tapHear'));   // the big button is the first thing to do
  $('wish').textContent = !r ? T('freeText') : on ? r.say : '';
  $('wish').lang = r && on ? 'en' : LANG; $('wish').dir = r && on ? 'ltr' : 'auto'; $('wish').classList.toggle('long', !!r && on && r.say.length > 60);
  if(!r || !on){ $('trans').hidden = true; $('trans').textContent = ''; $('tr').setAttribute('aria-expanded', 'false'); }
  var d = $('dots'), n = r ? r.steps.length : 0; d.hidden = n < 2; d.innerHTML = ''; d.setAttribute('aria-label', T('dots') + ' ' + (n - left.length) + '/' + n);
  for(var i = 0; i < n; i++) d.appendChild(el('i', i < n - left.length ? 'on' : ''));
}
function newRound(keep, speak){
  var r = round(); roundId++; busy = false; stuck = false; hush(); if(act) clearTimeout(act.t); if(undo) clearTimeout(undo.t); act = undo = last = null; hot = ''; reach(''); talk(''); note(''); clue(0);
  P = plain(); shown = false; heard = 0; wrongs = 0; $('hear').classList.add('call'); asking = false; left = r ? r.steps.map(function(s, i){ return i; }) : [];
  K = keep || (r ? before(S.lvl, S.round) : C.empty()); touched = 0;
  if(r) $('who').innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true">' + window.RC_KIDS[(S.lvl * 3 + S.round) % window.RC_KIDS.length] + '</svg>';
  $('lvl').innerHTML = A.ui('star') + '<span dir="auto">' + (r ? T('level') + ' ' + (S.lvl + 1) + ' <bdi class="of" dir="ltr">' + (S.round + 1) + '/' + level().rounds.length + '</bdi>' : T('freeTitle')) + '</span>';
  bar(); tray(); say(); draw(); shelfPic(); rest();
  if(started) warmLevel();
  if(speak && r) ask();
}
// the kitchen at the start of a round; "Now cut the carrot" goes on with what the rounds before it left
function before(l, n){
  var R = D.LEVELS[l].rounds[n], X;
  if(!R.c) return C.start(R);
  X = before(l, n - 1);
  D.LEVELS[l].rounds[n - 1].steps.map(C.parse).forEach(function(s){ X = C.run(X, { act: s.act[0], det: s.det, food: s.food[0], prep: s.prep && s.prep[0], at: s.at && s.at[0] }).K; });
  return X;
}
function enter(speak){ closeCard(); newRound(null, speak); save(); }

// ---- help: the sound of one missing word, then its first letter. Never the tile itself. ----
function note(text){ $('note').textContent = text || ''; $('note').hidden = !text; $('note').dir = LANG === 'he' ? 'rtl' : 'ltr'; }
function clue(step){
  if(!step){ clueStep = 0; clueKey = ''; $('clue').hidden = true; return; }
  $('clue').innerHTML = '<span>' + T(step === 1 ? 'clue' : 'clue2') + '</span>' + (step === 2 ? '<b class="letter" lang="en" dir="ltr">' + clueKey.charAt(0) + '</b>' : '');
  $('clue').dir = LANG === 'he' ? 'rtl' : 'ltr'; $('clue').hidden = false;
}
function wanted(){   // the next step, or the one the child has begun
  var R = round(), low = Math.min.apply(null, left.map(function(i){ return C.rank(R, i); })), open = left.filter(function(i){ return C.rank(R, i) === low; });
  var i = open.filter(function(q){ var s = C.parse(R.steps[q]); return P.food && s.food && s.food.indexOf(P.food) >= 0; })[0]; if(i == null) i = open[0];
  return C.missing(P, C.parse(R.steps[i]), i, level(), K);
}
function help(){
  if(!round() || busy || !left.length) return;
  if(act || undo) settle();
  var m = wanted(); if(!m) return;
  if(clueKey !== m.w){ clueKey = m.w; clueStep = 0; }
  note(''); clueStep = Math.min(2, clueStep + (S.snd && !stuck ? 1 : 2)); clue(clueStep); rest(); if(started) voice(wordSrc(m.w, m.k));
  // bring the right row's words into reach on a phone, without marking one
  var b = document.querySelector('#tray .t[data-k="' + m.k + '"][data-w="' + m.w + '"]'), r = b && b.closest('.row');
  if(r && r.scrollWidth > r.clientWidth) r.scrollLeft = b.offsetLeft - r.offsetLeft - r.clientWidth / 2 + b.offsetWidth / 2;
}
var WAIT = 20000;
function rest(){
  clearTimeout(idle);
  if(started && round() && clueStep < 2) idle = setTimeout(function(){ if(!busy && !act && !undo && !asking && $('card').hidden && document.visibilityState !== 'hidden') help(); else rest(); }, WAIT);
}

// ---- cards: after a level, the level list, the shelf ----
function link(cls, href, html){ var a = el('a', cls, html); a.href = href; return a; }
// The next game: the shared picker and card (next-game.js), as in every game.
function nextGame(){ var way = window.CDE_WAY, c = way.gameCard(way.next(GAME), 'next'); c.go.classList.remove('go'); c.go.addEventListener('click', function(){ beacon('ge', GAME + '_next'); }); return c.box; }
function allGames(){ return link('txt', { he: '/he/english-games/', es: '/es/primaria/' }[LANG] || '/games/', IC('gamepad-2') + ' ' + T('all')); }
function btn(cls, html, id, fn){ var b = el('button', cls, html); b.type = 'button'; if(id) b.id = id; b.addEventListener('click', fn); return b; }
function openCard(title, cls){
  hush(); clearTimeout(idle);
  if(act || undo) settle();
  var c = $('card'), box = el('div', 'card ' + (cls || '')), h = el('h2'); h.textContent = title; h.id = 'cardTitle'; h.tabIndex = -1;
  c.innerHTML = ''; box.appendChild(h); c.appendChild(box); c.hidden = false; $('app').setAttribute('inert', ''); if(LANG === 'he') box.dir = 'rtl';
  return box;
}
function closeCard(){ if($('card').hidden) return; $('card').hidden = true; $('card').innerHTML = ''; $('app').removeAttribute('inert'); }
function go(lvl, free){ S.free = !!free; if(!free){ if(lvl !== S.lvl) S.round = 0; S.lvl = lvl; } if(!started) start(); enter(true); }
function stars(){ var s = el('div', 'stars'); s.setAttribute('aria-hidden', 'true'); D.LEVELS.forEach(function(l, i){ s.appendChild(el('span', '', A.ui(S.done.indexOf(i) >= 0 ? 'star' : 'starOff'))); }); return s; }
function levelCard(n, end){
  var box = openCard(end ? T('allDone') : T('done').replace('{n}', n + 1), 'end'), free = btn(end ? 'primary nxt' : 'ghost', T('free'), 'freeBtn', function(){ go(0, true); });
  box.appendChild(stars());
  if(end){
    var p = el('p'); p.textContent = T('allText'); box.appendChild(p);
    var again = btn('ghost', T('replay'), 'againBtn', function(){ go(0); });
    box.appendChild(again);
    if(window.CDE_END) window.CDE_END({ game: GAME, again: again, more: free, good: true }); else box.appendChild(free);
  } else {
    // the next level is THE button here; another game is offered as in every game: small, below, now and then (next-game.js)
    box.appendChild(btn('primary nxt', IC('play') + ' ' + T('nextLevel') + ': ' + T(D.LEVELS[n + 1].id), 'nextLevelBtn', function(){ go(n + 1); }));
    box.appendChild(free);
    if(window.CDE_LEVEL) window.CDE_LEVEL({ game: GAME, level: n, at: box });
  }
  if(end && !box.querySelector('.cde-row')) box.appendChild(allGames());   // the shared end card brings its own
  (box.querySelector('[data-kdm-primary]') || box.querySelector('.primary')).focus();
}
function closer(box, back){ var x = btn('x', IC('x'), 'closeBtn', function(){ shut(back); }); x.setAttribute('aria-label', T('close')); box.appendChild(x); $('cardTitle').focus(); }
function levelList(){
  var box = openCard(T('levels'), 'list'), g = el('div', 'lv');
  D.LEVELS.forEach(function(l, i){
    var b = btn('ghost' + (!S.free && i === S.lvl ? ' on' : ''), A.ui(S.done.indexOf(i) >= 0 ? 'star' : 'starOff') + '<span>' + (i + 1) + '. ' + T(l.id) + '</span>', '', function(){ go(i); });
    b.setAttribute('data-lvl', i); g.appendChild(b);
  });
  box.appendChild(g);
  box.appendChild(btn('primary', T('free'), 'freeBtn', function(){ go(0, true); }));
  box.appendChild(nextGame()); box.appendChild(allGames()); closer(box, 'lvl');
}
function shelfCard(){
  var box = openCard(T('shelf'), 'list'), g = el('div', 'dishes');
  if(!S.shelf.length){ var p = el('p'); p.textContent = T('shelfEmpty'); box.appendChild(p); }
  S.shelf.slice().reverse().forEach(function(d){
    var n = C.name(d.N), b = btn('dish', A.dish(d.N) + '<span></span>', '', function(){ stuck = false; voice(n.words.map(function(w){ return wordSrc(w); })); });
    b.lang = 'en'; b.dir = 'ltr'; b.lastChild.textContent = n.text; g.appendChild(b);
  });
  box.appendChild(g); closer(box, 'shelf');
}
function shut(back){ hush(); closeCard(); rest(); $(back || 'lvl').focus(); }
function keepIt(){
  var N = C.dish(K, touched); if(busy || !N) return;
  start(); settle(); hush();
  S.shelf.push({ N: N }); while(S.shelf.length > SHELF) S.shelf.shift(); save();
  var ids = N.items.map(function(i){ return i.id; }); K.items = K.items.filter(function(i){ return ids.indexOf(i.id) < 0; }); touched = 0;
  shelfPic(); draw(K, 'happy'); note(T('kept')); chime();
}

// ---- buttons ----
function soundIcon(){ $('snd').innerHTML = A.ui(S.snd ? 'on' : 'off'); $('snd').setAttribute('aria-pressed', String(S.snd)); $('snd').setAttribute('aria-label', T('sound')); }
function icon(id, pic, label){ $(id).innerHTML = A.ui(pic); $(id).setAttribute('aria-label', T(label)); $(id).title = T(label); }
$('hearIcon').innerHTML = A.ui('on'); icon('words', 'words', 'words'); icon('help', 'help', 'help'); icon('clear', 'clear', 'clear'); icon('again', 'on', 'again'); icon('clean', 'clean', 'clean'); icon('shelf', 'shelf', 'shelf');
$('hear').addEventListener('click', function(){
  if(busy || !round()) return; start(); if(act || undo) settle(); rest();
  if($('hear').getAttribute('aria-disabled') === 'true') return;
  ask();
});
$('words').addEventListener('click', function(){ if(busy) return; start(); if(act || undo) settle(); shown = true; bar(); fit(); rest(); if(!asking) ask(); });
$('help').addEventListener('click', function(){ start(); help(); });
$('again').addEventListener('click', function(){ if(last && !busy){ if(act || undo) settle(); stuck = false; voice(last.clips); rest(); } });
$('clear').addEventListener('click', function(){ if(busy) return; hush(); P = plain(); clue(0); note(''); marks(); say(); rest(); });
$('tr').addEventListener('click', function(){ var r = round(); if(!r || !readable()) return; var t = $('trans'); t.textContent = r[LANG] || ''; t.hidden = !t.hidden; $('wishBar').classList.toggle('other', !t.hidden); t.lang = LANG; t.dir = LANG === 'he' ? 'rtl' : 'ltr'; $('tr').setAttribute('aria-expanded', String(!t.hidden)); fit(); rest(); });
$('keep').addEventListener('click', keepIt);
$('clean').addEventListener('click', function(){ if(busy) return; start(); settle(); hush(); K = C.empty(); touched = 0; P = plain(); last = null; note(''); marks(); say(); draw(); });
$('shelf').addEventListener('click', function(){ start(); shelfCard(); });
$('snd').addEventListener('click', function(){ S.snd = !S.snd; save(); if(!S.snd && ch) ch.pause(); if(!S.snd){ asking = false; if(after) finish(now); } else mute = stuck = false; soundIcon(); if(!busy){ bar(); fit(); } });
$('lvl').addEventListener('click', function(){ if(!busy) levelList(); });
$('card').addEventListener('click', function(e){ if(e.target === $('card') && $('closeBtn')) $('closeBtn').click(); });
document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && !$('card').hidden && $('closeBtn')) $('closeBtn').click(); });
document.addEventListener('visibilitychange', function(){ if(document.visibilityState === 'hidden'){ if(ch && !busy && !act){ hush(); asking = false; } clearTimeout(idle); } else rest(); });
var rz = null; window.addEventListener('resize', function(){ clearTimeout(rz); rz = setTimeout(fit, 60); });
if(document.fonts && document.fonts.ready) document.fonts.ready.then(fit);   // the rows were measured before the letters came
measure(); if(window.ResizeObserver) new ResizeObserver(measure).observe($('world')); else window.addEventListener('resize', measure);
window.CDE_PLAYING = function(){ return $('card').hidden; };   // when the pause button shows (next-game.js)
if(window.CDE_WAY) window.CDE_WAY.sync();   // next-game.js looked once already, before this script could answer
$('sayRow').setAttribute('aria-label', T('orders')); soundIcon();
enter(true);   // speaks at once where the browser allows it; otherwise the speaker button calls

// test / debug contract (no shortcuts: solveForTest() taps the real tiles)
window.RC = {
  S: S, D: D, C: C, get P(){ return P; }, get K(){ return K; }, get busy(){ return busy; }, get moving(){ return !!act || !!undo; }, get left(){ return left.slice(); }, get round(){ return round(); },
  wordSrc: wordSrc, go: go, setWait: function(ms){ WAIT = ms; rest(); }, setBeat: function(ms){ BEAT = ms; },
  get roundKey(){ return S.free ? 'free' : S.lvl + ':' + S.round; },
  dbg: { wantedForTest: function(){ return round() && left.length ? wanted() : null; }, solveForTest: function(){
    if(!round() || busy || !left.length) return false;
    if(undo) return false;
    var m = wanted(); if(!m) return false;
    var b = document.querySelector('#tray .t[data-k="' + m.k + '"][data-w="' + m.w + '"]'); if(!b) return false; b.click(); return true;
  } }
};
})();

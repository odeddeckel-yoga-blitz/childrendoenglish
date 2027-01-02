/* Word in the Wall (/games/word-in-the-wall/). The child is a word of three blocks on legs: h-a-t. A wall rolls in and SAYS the
   next word, "hut". One block has to change before the wall arrives. Right: through the hole with a pop, and you are that word now.
   Wrong: flat like a pancake for a moment, both words are said slowly, and the next wall is slower. It never ends.
   Rules kept here: the wall never shows the English word. When nothing can be heard it shows a picture or the word in the child's
   language, never the English (copying letters would need no English at all). One recorded voice for all words, never the device's
   voice. No lives, nothing is lost; the first levels wait for the child, and "The walls wait for me" makes every wall wait.
   Progress stays on the device (cde_witw). The rules of the walls: core.js.
   Beacons (cookieless aggregates, same guards as land-beacon.js): g_open / g_start / g_lvl / g_cmp @ word-in-the-wall and
   ge @ word-in-the-wall_next. Test contract: window.WITW. */
(function(){
'use strict';
var GAME = 'word-in-the-wall', KEY = 'cde_witw';
var D = window.WITW_DATA, C = window.WITW_CORE, A = window.WITW_ART;
var LANG = window.CDE_LANG || 'en';
var T = function(k, o){ var s = window.CDE_T ? window.CDE_T(k) : k; Object.keys(o || {}).forEach(function(n){ s = s.replace('{' + n + '}', o[n]); }); return s; };
var IC = window.CDE_IC || function(){ return ''; };
var $ = function(id){ return document.getElementById(id); };
var RM = false; try{ RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
var STAND = .25;   // where a waiting wall stands
var CLIPS = '/games/' + GAME + '/audio/';

// ---- saved on the device: level, finished levels, every word the child has been, the best run, sound, waiting walls ----
var S = { lvl: 0, run: false, done: [], been: [], best: 0, snd: true, still: false };
try{
  var o = JSON.parse(localStorage.getItem(KEY) || 'null');
  if(o && D.LEVELS[o.lvl]){
    S.lvl = o.lvl; S.run = !!o.run; S.snd = o.snd !== false; S.still = !!o.still; S.best = +o.best || 0;
    S.done = (Array.isArray(o.done) ? o.done : []).filter(function(i){ return !!D.LEVELS[i]; });
    S.been = (Array.isArray(o.been) ? o.been : []).filter(function(w, i, a){ return C.known(w) && a.indexOf(w) === i; });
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

// ---- one voice. opt: slow · fail(blocked) when it cannot be heard; blocked = the browser waits for a first touch ----
var ch = null, now = 0, after = null, cap = null;
function finish(id){ if(id !== now) return; clearTimeout(cap); clearTimeout(eye); var f = after; after = null; if(f) f(); }
// A device whose sound output hangs: the clip is loaded and "plays", but its time stays at 0 and no end or error ever comes.
// watch() sees it after STUCK ms with enough of the clip there (a slow line is still loading, so it is not that). Then this wall shows
// its picture or the home word, as after a lost recording. Every wall still asks for its clip: a short look (SHORT) is enough while the
// output is known to hang, and the first clip that moves brings everything back.
var STUCK = 1500, stuck = false, eye = null;
function watch(id, dead){
  var t = 0; if(id !== now) return; clearTimeout(eye);
  eye = setTimeout(function tick(){
    if(id !== now) return;
    if(ch.currentTime > 0){ moved(); return; }
    t = ch.readyState >= 3 && !ch.paused ? t + 250 : 0;
    if(t >= (stuck ? SHORT : STUCK)){ stuck = true; ch.pause(); dead(); } else eye = setTimeout(tick, 250);
  }, 250);
}
var SHORT = 500;
function moved(){ stuck = false; silent = 0; }
function voice(word, cb, opt){
  var id = ++now; after = cb || null; opt = opt || {}; clearTimeout(cap); clearTimeout(eye);
  if(!S.snd){ if(ch) ch.pause(); cap = setTimeout(function(){ finish(id); }, 600); return; }
  function fail(blocked){ if(id !== now) return; clearTimeout(cap); clearTimeout(eye); if(opt.fail){ now++; after = null; opt.fail(blocked); } else finish(id); }
  try{
    if(!ch) ch = new Audio();
    ch.onended = function(){ if(id === now) moved(); finish(id); }; ch.onerror = function(){ fail(false); };
    ch.src = CLIPS + word + '.mp3'; ch.playbackRate = opt.slow ? .8 : 1;
    var p = ch.play(); if(p && p.catch) p.catch(function(e){ if(!e || e.name !== 'AbortError') fail(!!e && e.name === 'NotAllowedError'); });
  }catch(e){ fail(false); return; }
  cap = setTimeout(function(){ fail(false); }, 6000);   // never came or never ended
  watch(id, function(){ fail(false); });
}
function hush(){ now++; after = null; clearTimeout(cap); clearTimeout(eye); if(ch) try{ ch.pause(); }catch(e){} }
var warmed = {}, queue = [], warming = false;   // after the first touch: the words that can come next, one at a time
function warm(list){
  if(navigator.connection && navigator.connection.saveData) return;
  list.forEach(function(w){ if(!warmed[w]){ warmed[w] = 1; queue.push(w); } });
  if(!warming && S.snd && started) pull();
}
function pull(){ var w = queue.shift(); warming = !!w; if(!w || !window.fetch) return; fetch(CLIPS + w + '.mp3').then(function(r){ return r.blob(); }).then(pull, pull); }
var AC = null;
function tone(f1, f2, len, type, vol, at){
  if(!S.snd) return;
  try{
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if(AC.state === 'suspended') AC.resume();
    var t = AC.currentTime + (at || 0), os = AC.createOscillator(), g = AC.createGain();
    os.type = type; os.frequency.setValueAtTime(f1, t); os.frequency.exponentialRampToValueAtTime(f2, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    os.connect(g); g.connect(AC.destination); os.start(t); os.stop(t + len + .02);
  }catch(e){}
}
function pop(){ tone(260, 980, .12, 'sine', .22); tone(784, 1047, .16, 'triangle', .08, .1); }
function splat(){ tone(190, 48, .26, 'triangle', .28); tone(90, 210, .2, 'sine', .14, .5); }

// ---- state of the moment ----
var st = null, wall = null, made = null, phase = 'wait', x = 0, rush = false, wallNo = 0, count = 0, missed = 0, started = false, mute = false, silent = 0, heard = false, roundId = 0, askedAgain = 0, idle = null;
// mute: this wall's recording did not come · silent: how many in a row did not
// phase: 'wait' the wall stands (the word was not heard yet, or this level waits) · 'roll' it comes · 'out' an answer is being shown
function level(){ return S.run ? D.RUN : D.LEVELS[S.lvl]; }
function dumb(){ return mute || !S.snd; }                                    // nothing to hear: picture or home word instead
function home(w){ return LANG === 'he' ? D.WORDS[w][0] : LANG === 'es' ? D.WORDS[w][1] : ''; }
function waits(){ return RM || S.still || !!level().wait || st.late >= 2; }   // two walls came and nobody answered: the next one waits
function el(tag, cls, html){ var n = document.createElement(tag); if(cls) n.className = cls; if(html != null) n.innerHTML = html; return n; }

// ---- the word on legs ----
function blocks(w, was){
  var h = $('word'), u = C.units(w), o = was ? C.units(was) : u; h.innerHTML = '';
  u.forEach(function(c, i){ var b = el('span', 'bk bk' + i + (c.length > 1 ? ' two' : '') + (c !== o[i] ? ' new' : '')); b.textContent = c; h.appendChild(b); });
  $('me').setAttribute('data-word', w);
}
function mood(m){ $('head').innerHTML = A.head(m); $('me').className = m === 'flat' ? 'flat' : phase === 'roll' ? 'run' : ''; }
function bubble(w){
  var b = $('bubble'), p = A.pic(w), t = home(w); b.innerHTML = p; b.hidden = !p && !t;
  if(t){ var s = el('span'); s.textContent = t; s.lang = LANG; s.dir = 'auto'; b.appendChild(s); }
}
// ---- the wall: x = 0 far away … 1 here … more = already past ----
function place(){
  var s = .3 + .7 * Math.pow(x, 1.7), y = far * Math.min(1, Math.pow((1 - Math.min(1, x)) / (1 - STAND), 1.3));
  $('wall').style.transform = 'translate(-50%,' + (-y).toFixed(1) + 'px) scale(' + s.toFixed(3) + ')';
}
// Far away the wall stands at the end of the road (back() in art.js draws it 160 of 300 down), but always with its sign above the
// head of the word and its top below the buttons, on a low screen too.
var far = 0;
function measure(){
  var h = $('world').clientHeight, w = $('world').clientWidth, b = $('me').offsetWidth / 3.2, foot = h * .07;
  far = Math.max(2.2 * b, Math.min(140 * Math.max(w / 400, h / 300) - foot, h - foot - 1.25 * b - 62)); place();
}
var last = 0, looping = false;
function clock(){ return window.CDE_NOW ? window.CDE_NOW() : performance.now(); }
function loop(){ if(looping || RM) return; looping = true; last = clock(); window.requestAnimationFrame(step); }
function step(){
  var t = clock(), dt = Math.min(60, t - last) / 1000; last = t; looping = false;
  if(phase === 'roll'){
    if(rush) x = Math.min(1, x + dt * 2.6);
    else { var top = waits() ? Math.max(STAND, x) : 1; x = Math.min(top, x + dt * (waits() ? .4 : 1 / st.pace)); }
    place();
    if(x >= 1){ arrive(); return; }
    if(!rush && waits() && x >= STAND) return;   // it stands there until the child has chosen
    loop();
  }
}

// ---- a new wall ----
function nextWall(speak, instead){   // instead: this wall takes the place of one that made no sound and has no picture
  var L = level(), my = ++roundId;
  if(!instead) mute = silent >= 3;   // one lost recording: the next wall speaks again. Three in a row: help stands there at once, and the voice is only tried (ask)
  st.can = dumb() && LANG === 'en' ? function(w){ return !!A.pic(w); } : null;   // no sound, no home language: only words that have a picture
  wall = C.next(st, L);
  if(!wall){ st.w = start(L); st.last = []; wall = C.next(st, L); if(!wall){ st.can = null; wall = C.next(st, L); } }
  made = null; x = 0; rush = false; heard = false; askedAgain = 0; phase = 'wait'; wallNo++;
  blocks(wall.from); mood('ok');
  $('wall').className = ''; $('brick').innerHTML = A.wall(wallNo); $('paper').className = ''; place(); if(RM){ x = STAND; place(); }
  board(); bar(); pill();
  warm([wall.to].concat(C.near(wall.to).slice(0, 6)));
  if(speak) ask(); else setTimeout(function(){ if(my === roundId) bar(); }, 0);
}
function start(L){ var a = L.from.split(' '); return a[Math.floor(Math.random() * a.length)]; }
function ask(){
  var my = roundId; if(phase === 'out' || !wall) return;
  if(dumb()){ heard = true; bar(); go(); if(S.snd) voice(wall.to, null, { fail: function(){} }); return; }   // nobody waits for it; when it moves, the next wall speaks again
  voice(wall.to, function(){ if(my !== roundId || phase === 'out') return; silent = 0; heard = true; bar(); go(); }, { fail: function(blocked){
    if(my !== roundId) return;
    if(blocked){ bar(); return; }
    silent++; mute = true; if(LANG === 'en' && !A.pic(wall.to)){ nextWall(true, true); return; }   // a word without a picture cannot be shown: another one
    heard = true; bar(); go();
  } });
}
function go(){ if(phase === 'wait'){ phase = 'roll'; mood('ok'); loop(); } rest(); }
function rest(){   // a child who does nothing hears the word again, twice at most
  clearTimeout(idle); var my = roundId;
  if(started && !dumb() && askedAgain < 2) idle = setTimeout(function(){ if(my !== roundId || phase === 'out' || !$('card').hidden || document.visibilityState === 'hidden') return; if(waits()){ askedAgain++; ask(); } }, WAIT);
}
var WAIT = 14000, STAY = 700;   // STAY: how long both words still stand there after they were said

// ---- the bar: hear it again, or (nothing to hear) the picture and the home word ----
function bar(){
  var see = dumb(), b = $('hear');
  b.hidden = see; $('see').hidden = !see;
  $('hearText').textContent = T(heard ? 'hear' : 'tapHear'); b.classList.toggle('call', !heard);
  if(see && wall){
    $('seePic').innerHTML = A.pic(wall.to); $('seeWord').textContent = home(wall.to); $('seeWord').hidden = !home(wall.to); $('seeAsk').textContent = T('see');
  }
  $('sign').innerHTML = see && wall ? A.pic(wall.to) || A.ui('on') : A.ui('on');
}
function pill(){
  var L = S.run ? '<span dir="auto">' + T('walls') + ' <bdi class="of" dir="ltr">' + count + '</bdi></span>' : '<span dir="auto">' + T('level') + ' ' + (S.lvl + 1) + ' <bdi class="of" dir="ltr">' + count + '/' + D.ROUNDS + '</bdi></span>';
  $('lvl').innerHTML = A.ui('wall') + L;
}
// ---- the letters: three columns, each under its block ----
function board(){
  var h = $('board'), had = document.activeElement && h.contains(document.activeElement) ? document.activeElement.getAttribute('data-p') : null; h.innerHTML = ''; h.className = '';
  $('tip').textContent = T(level().small ? 'pick' : 'pickBig');
  wall.offers.forEach(function(list, p){
    var c = el('div', 'col col' + p + (list.length ? '' : ' off')); c.setAttribute('role', 'group');
    list.forEach(function(u){
      var b = el('button', 'tile'); b.type = 'button'; b.textContent = u; b.lang = 'en'; b.setAttribute('data-p', p); b.setAttribute('data-u', u); b.setAttribute('aria-label', T('letter', { u: u, n: p + 1 }));
      b.addEventListener('click', function(){ choose(p, u); }); c.appendChild(b);
    });
    h.appendChild(c);
  });
  if(had != null){ var f = h.querySelector('[data-p="' + had + '"]') || h.querySelector('.tile'); if(f) f.focus(); }
}
function choose(p, u){
  if(!wall || made || phase === 'out') return;
  first(); hush(); clearTimeout(idle);
  made = C.swap(wall.from, p, u); st.used = x; phase = 'roll'; rush = true;
  blocks(made, wall.from); mood('ok'); $('board').className = 'shut';
  [].forEach.call(document.querySelectorAll('#board .tile'), function(b){ b.setAttribute('aria-disabled', 'true'); if(b.getAttribute('data-p') === String(p) && b.getAttribute('data-u') === u) b.classList.add('on'); });
  if(RM) setTimeout(arrive, 350); else loop();
}
function first(){ if(started) return; started = true; beacon('g_start', GAME); if(wall) warm([wall.to].concat(C.near(wall.to).slice(0, 6))); }

// ---- the wall is here ----
function arrive(){
  if(phase === 'out') return;
  var my = roundId, w = wall, ok = C.answer(st, w, made, st.used || 0); phase = 'out'; clearTimeout(idle); hush();
  if(ok){
    count++; if(S.been.indexOf(w.to) < 0) S.been.push(w.to); if(S.run && count > S.best) S.best = count; save(); pill();
    $('paper').className = 'torn'; $('wall').className = 'past'; mood('wow'); bubble(w.to); pop(); say('');
    if(count % D.ROUNDS === 0) beacon('g_lvl', GAME);
    setTimeout(function(){
      if(my !== roundId) return; $('bubble').hidden = true;
      if(!S.run && count >= D.ROUNDS) finishLevel(); else nextWall(true);
    }, RM ? 900 : level().wait ? 1100 : 850);
    return;
  }
  missed++; mood('flat'); splat(); $('wall').className = 'hit';
  setTimeout(function(){ if(my === roundId) both(w, C.pair(w, made)); }, RM ? 300 : 750);
}
// after a mistake: the wall's word and the one it was taken for, written now, the block that differs marked, both said slowly
function both(w, two){
  var my = roundId, h = $('board'), at = C.diff(two[0], two[1]), cards, wait = null;
  $('wall').className = 'gone'; blocks(w.from); mood('ok');
  h.className = 'both'; h.innerHTML = '';
  cards = two.map(function(v, i){
    var b = el('button', 'said said' + i); b.type = 'button'; b.setAttribute('data-word', v);
    var cap = el('span', 'cap'); cap.textContent = T(i ? 'not' : 'said'); b.appendChild(cap);
    var word = el('span', 'big'); word.lang = 'en'; word.dir = 'ltr'; C.units(v).forEach(function(u, j){ var s = el(j === at ? 'b' : 'span'); s.textContent = u; word.appendChild(s); }); b.appendChild(word);
    var g = home(v); if(g){ var m = el('span', 'mean'); m.textContent = g; m.lang = LANG; m.dir = 'auto'; b.appendChild(m); }
    b.addEventListener('click', function(){ if(my !== roundId) return; clearTimeout(wait); light(i); voice(v, function(){ light(-1); wait = setTimeout(on, STAY + 500); }, { slow: true }); });
    h.appendChild(b); return b;
  });
  function light(i){ cards.forEach(function(c, j){ c.classList.toggle('now', i === j); }); }
  function on(){ if(my === roundId) nextWall(true); }
  var next = el('button', 'on', '<span></span>' + IC(LANG === 'he' ? 'arrow-left' : 'arrow-right')); next.type = 'button'; next.id = 'goOn'; next.firstChild.textContent = T('go'); next.dir = LANG === 'he' ? 'rtl' : 'ltr'; next.addEventListener('click', function(){ hush(); clearTimeout(wait); on(); }); h.appendChild(next);
  $('tip').textContent = ''; say(T('said') + ': ' + two[0] + ', ' + T('not') + ' ' + two[1]);
  light(0);
  voice(two[0], function(){ if(my !== roundId) return; light(1); wait = setTimeout(function(){ voice(two[1], function(){ if(my !== roundId) return; light(-1); wait = setTimeout(on, STAY); }, { slow: true }); }, 250); }, { slow: true });
}
function say(t){ $('note').textContent = t; }

// ---- cards: after a level, the level list ----
function link(cls, href, html){ var a = el('a', cls, html); a.href = href; return a; }
function nextGame(){ var way = window.CDE_WAY, c = way.gameCard(way.next(GAME), 'next'); c.go.classList.remove('go'); c.go.addEventListener('click', function(){ beacon('ge', GAME + '_next'); }); return c.box; }
function allGames(){ return link('txt', { he: '/he/english-games/', es: '/es/primaria/' }[LANG] || '/games/', IC('gamepad-2') + ' ' + T('all')); }
function btn(cls, html, id, fn){ var b = el('button', cls, html); b.type = 'button'; if(id) b.id = id; b.addEventListener('click', fn); return b; }
function openCard(title, cls){
  roundId++; hush(); clearTimeout(idle); phase = 'out';
  var c = $('card'), box = el('div', 'card ' + (cls || '')), h = el('h2'); h.textContent = title; h.id = 'cardTitle'; h.tabIndex = -1;
  c.innerHTML = ''; box.appendChild(h); c.appendChild(box); c.hidden = false; $('app').setAttribute('inert', ''); if(LANG === 'he') box.dir = 'rtl';
  return box;
}
function closeCard(){ if($('card').hidden) return; $('card').hidden = true; $('card').innerHTML = ''; $('app').removeAttribute('inert'); }
function play(lvl, run){   // a level, or the walls without end, from its first wall
  closeCard(); S.run = !!run; if(!run) S.lvl = lvl; save();
  var pace = st ? st.pace : C.PACE.start; st = C.state(start(level())); st.pace = Math.max(run ? 5 : 7, Math.min(C.PACE.max, pace)); count = missed = 0; $('bubble').hidden = true; say('');
  nextWall(true);
}
function been(){ var p = el('p', 'been'); p.textContent = T('been', { n: S.been.length, m: C.WORDS.length }); return p; }
function stars(n){ var s = el('div', 'stars'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', n + ' / 3'); for(var i = 0; i < 3; i++) s.appendChild(el('span', '', A.ui(i < n ? 'star' : 'starOff'))); return s; }
function finishLevel(){
  var n = S.lvl, end = n === D.LEVELS.length - 1, good = missed <= 1 ? 3 : missed <= 4 ? 2 : 1;
  if(S.done.indexOf(n) < 0) S.done.push(n);
  if(end) beacon('g_cmp', GAME); else S.lvl++;
  if(end) S.run = true; save();
  var box = openCard(end ? T('allDone') : T('done', { n: n + 1 }), 'end'), run = btn(end ? 'primary nxt' : 'ghost', T('run'), 'runBtn', function(){ play(0, true); });
  box.appendChild(stars(good)); box.appendChild(been());
  if(end){
    var p = el('p'); p.textContent = T('allText'); box.appendChild(p);
    var again = btn('ghost', T('replay'), 'againBtn', function(){ play(0); }); box.appendChild(again);
    if(window.CDE_END) window.CDE_END({ game: GAME, again: again, more: run, good: true }); else box.appendChild(run);
  } else {
    // the next level is THE button here; another game is offered as in every game: small, below, now and then (next-game.js)
    var b = btn('primary nxt', IC('play') + ' ' + T('nextLevel') + ': ', 'nextLevelBtn', function(){ play(n + 1); }); b.appendChild(name(D.LEVELS[n + 1])); box.appendChild(b);
    box.appendChild(run);
    if(window.CDE_LEVEL) window.CDE_LEVEL({ game: GAME, level: n, stars: good, at: box });
  }
  if(end && !box.querySelector('.cde-row')) box.appendChild(allGames());
  (box.querySelector('[data-kdm-primary]') || box.querySelector('.primary')).focus();
}
function name(L){   // "a or i?" with two words of it, or a plain name
  var s = el('span', 'nm'), t = el('span'); s.appendChild(t);
  if(L.pair) pairName(t, L.pair); else t.textContent = L.id === 'sh' ? 'sh, ch, th' : T(L.id === 'all' ? 'all5' : L.id);
  t.dir = L.pair && LANG === 'he' ? 'rtl' : 'auto';   // "a או i?" begins with a Latin letter: auto laid it out left to right
  if(L.ex){ var e = el('bdi', 'ex', L.ex); e.lang = 'en'; e.dir = 'ltr'; s.appendChild(e); }
  return s;
}
function pairName(t, pair){   // the words of the language around the two letters, each letter in its own <bdi dir="ltr">
  T('pair', { a: '\u0000a\u0000', b: '\u0000b\u0000' }).split('\u0000').forEach(function(part, i){
    if(i % 2){ var b = el('bdi'); b.textContent = pair[part === 'a' ? 0 : 1]; b.lang = 'en'; b.dir = 'ltr'; t.appendChild(b); }
    else if(part) t.appendChild(document.createTextNode(part));
  });
}
function levelList(){
  var box = openCard(T('levels'), 'list'), g = null;
  box.appendChild(been());
  D.LEVELS.forEach(function(L, i){
    if(i === 0 || !L.small && D.LEVELS[i - 1].small){ var h = el('h3'); h.textContent = T(L.small ? 'small' : 'big'); box.appendChild(h); g = el('div', 'lv'); box.appendChild(g); }
    var b = btn('ghost' + (!S.run && i === S.lvl ? ' on' : ''), A.ui(S.done.indexOf(i) >= 0 ? 'star' : 'starOff'), '', function(){ first(); play(i); });
    b.appendChild(name(L)); b.setAttribute('data-lvl', i); g.appendChild(b);
  });
  box.appendChild(btn('primary', T('run') + (S.best ? ' <bdi dir="ltr">(' + S.best + ')</bdi>' : ''), 'runBtn', function(){ first(); play(0, true); }));
  var l = el('label', 'still'), c = el('input'); c.type = 'checkbox'; c.id = 'still'; c.checked = S.still; c.addEventListener('change', function(){ S.still = c.checked; save(); }); l.appendChild(c); l.appendChild(document.createTextNode(T('still'))); box.appendChild(l);
  box.appendChild(nextGame()); box.appendChild(allGames());
  var q = btn('x', IC('x'), 'closeBtn', shut); q.setAttribute('aria-label', T('close')); box.appendChild(q); $('cardTitle').focus();
}
function shut(){ closeCard(); $('bubble').hidden = true; nextWall(true); $('lvl').focus(); }

// ---- buttons ----
function soundIcon(){ $('snd').innerHTML = A.ui(S.snd ? 'on' : 'off'); $('snd').setAttribute('aria-pressed', String(S.snd)); $('snd').setAttribute('aria-label', T('sound')); }
$('hear').addEventListener('click', function(){ if(phase === 'out' || made) return; first(); stuck = false; ask(); });
$('sign').parentNode.addEventListener('click', function(){ if(phase === 'out' || made || dumb()) return; first(); ask(); });   // a tap on the wall itself
$('snd').addEventListener('click', function(){
  S.snd = !S.snd; save(); mute = stuck = false; silent = 0; soundIcon(); if(!S.snd && ch) ch.pause();
  if(phase === 'out'){ if(!S.snd && after) finish(now); return; }
  if(made) return;
  if(!S.snd && LANG === 'en' && !A.pic(wall.to)) nextWall(true); else ask();
});
$('lvl').addEventListener('click', levelList);
$('card').addEventListener('click', function(e){ if(e.target === $('card') && $('closeBtn')) $('closeBtn').click(); });
document.addEventListener('keydown', function(e){
  if(!$('card').hidden){ if(e.key === 'Escape' && $('closeBtn')) $('closeBtn').click(); return; }
  if(e.ctrlKey || e.metaKey || e.altKey || !/^[a-z]$/i.test(e.key) || window.CDE_WAY && window.CDE_WAY.paused) return;
  var t = [].filter.call(document.querySelectorAll('#board .tile'), function(b){ return b.getAttribute('data-u') === e.key.toLowerCase(); });
  if(t.length === 1) t[0].click(); else if(t.length) t[(t.indexOf(document.activeElement) + 1) % t.length].focus();   // the same letter under two blocks: go to it, Enter takes it
});
document.addEventListener('visibilitychange', function(){ if(document.visibilityState === 'hidden'){ clearTimeout(idle); } else { last = clock(); if(phase === 'roll') loop(); rest(); } });
window.CDE_PLAYING = function(){ return $('card').hidden; };   // when the pause button shows (next-game.js)
if(window.CDE_WAY) window.CDE_WAY.sync();
$('back').innerHTML = A.back(); $('legs').innerHTML = A.legs(); $('paperArt').innerHTML = A.paper(); $('hearIcon').innerHTML = A.ui('on'); soundIcon();
measure(); if(window.ResizeObserver) new ResizeObserver(measure).observe($('world')); else window.addEventListener('resize', measure);
play(S.lvl, S.run);   // speaks at once where the browser allows it; otherwise the large button calls

// test / debug contract (choose() is what a tap does)
window.WITW = {
  S: S, C: C, D: D, get st(){ return st; }, get wall(){ return wall; }, get phase(){ return phase; }, get x(){ return x; }, get count(){ return count; }, get dumb(){ return dumb(); }, play: play,
  get roundKey(){ return (S.run ? 'run' : S.lvl) + ':' + wallNo; }, setWait: function(ms){ WAIT = ms; rest(); }, setStay: function(ms){ STAY = ms; },
  dbg: { solveForTest: function(){ if(!wall || made || phase === 'out') return false; var b = document.querySelector('#board .tile[data-p="' + wall.p + '"][data-u="' + C.units(wall.to)[wall.p] + '"]'); if(!b) return false; b.click(); return true; },
    missForTest: function(){ if(!wall || made || phase === 'out') return false; var u = C.units(wall.to)[wall.p], b = [].filter.call(document.querySelectorAll('#board .tile'), function(t){ return !(t.getAttribute('data-p') === String(wall.p) && t.getAttribute('data-u') === u); })[0]; if(!b) return false; b.click(); return true; } }
};
})();

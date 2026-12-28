/* What every new game has in common, once: saving, one voice, the task bar (hear first, read later), the level pill, the card
   after a level, the level list, the last card, pause and counting. The game itself (what is dealt, drawn and tapped) stays in
   its own folder. Load it after ../cde-l10n.js, ../fit.js, ../next-game.js, ../end-card.js and the game's l10n.js; its look is
   game-shell.css. Guide: templates/next-game/GUIDE.md. Tests: src/__tests__/gameStarter.test.js.

   var G = CDE_SHELL({
     id, levels: [{ id: text key of its name, rounds: n, pick: text key of "what to do" }],
     load(), save(text)          this device; the key stands in the game's own file, where storageKeys.test.js finds it
     deal()                      a new round: draw it, then call G.ask()
     right(), wrong()            the control a right / a wrong answer would tap now (tests only; null = not now)
     help()                      optional: a clue, never the answer. Also by itself after 15 quiet seconds
     end                         optional: text key of the title of the last card })
   G.open()                      the page is ready: the first round
   G.ask({ say: [clips], text: 'milk, egg', tr: 'its translation' })
   G.ready()                     false = nothing was heard yet (it is said now), or the game is busy: do not count this tap
   G.done(clips)                 solved: the last clips are heard, then the words, "Yes!" and the next round or the card
   G.again(ms)                   after ms the same round, dealt anew
   G.voice(clips, then)  G.say()  G.show()  G.note(text, ms)  G.warm(clips)  G.T  G.el  G.btn  G.S

   Rules kept here: one Audio element, never the device's voice; the words of the task are not on the screen until a wrong try,
   "show the words", or a clip that cannot be heard (no file, blocked, a sound output that hangs), and every new round is tried aloud again; after a level the NEXT LEVEL
   leads, another game is a small offer below it; no timer, no lives; nothing is lost.
   Beacons (cookieless aggregates, same guards as land-beacon.js): g_open / g_start / g_lvl / g_cmp @ id, ge @ id_next. */
(function(){
'use strict';
// the texts every game needs, word for word as in the games before (a game may set its own under the same key)
var TEXTS = {
  en: { hear: 'Tap and listen', hearAgain: 'Hear it again', show: 'Show the words', help: 'Help', tr: '', yes: 'Yes!', levels: 'Levels', level: 'Level', done: 'Level {n} done!',
    nextLevel: 'Next level', all: 'All games', sound: 'Sound', close: 'Close', again: 'Play from level 1' },
  he: { hear: 'לחצו והקשיבו', hearAgain: 'לשמוע שוב', show: 'להראות את המילים', help: 'עזרה', tr: 'תרגום', yes: 'כן!', levels: 'שלבים', level: 'שלב', done: 'שלב {n} הושלם!',
    nextLevel: 'לשלב הבא', all: 'כל המשחקים', sound: 'צליל', close: 'לסגור', again: 'לשחק משלב 1' },
  es: { hear: 'Toca y escucha', hearAgain: 'Escuchar otra vez', show: 'Ver las palabras', help: 'Ayuda', tr: 'Traducir', yes: '¡Sí!', levels: 'Niveles', level: 'Nivel', done: '¡Nivel {n} completado!',
    nextLevel: 'Siguiente nivel', all: 'Todos los juegos', sound: 'Sonido', close: 'Cerrar', again: 'Jugar desde el nivel 1' }
};
var OWN = window.CDE_STRINGS = window.CDE_STRINGS || {};
Object.keys(TEXTS).forEach(function(l){ var o = OWN[l] = OWN[l] || {}; Object.keys(TEXTS[l]).forEach(function(k){ if(o[k] == null) o[k] = TEXTS[l][k]; }); });

var LANG = window.CDE_LANG || 'en', RTL = LANG === 'he';
var T = function(k){ return window.CDE_T(k); }, IC = function(n){ return window.CDE_IC(n); };
var $ = function(id){ return document.getElementById(id); };
var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M12 3.2l2.7 5.5 6 .9-4.4 4.2 1.1 6-5.4-2.8-5.4 2.8 1.1-6L3.3 9.6l6-.9z"/></svg>';
function el(tag, cls, html){ var n = document.createElement(tag); if(cls) n.className = cls; if(html != null) n.innerHTML = html; return n; }
function btn(cls, html, id, fn){ var b = el('button', cls, html); b.type = 'button'; if(id) b.id = id; b.addEventListener('click', fn); return b; }

window.CDE_SHELL = function(o){
  var L = o.levels, S = window.S = { lvl: 0, round: 0, done: [], snd: true };   // window.S: game-clicks.js reads the level there
  try{
    var old = JSON.parse(o.load() || 'null');
    if(old && L[old.lvl]){
      S.lvl = old.lvl; S.round = old.round > 0 && old.round < L[old.lvl].rounds ? Math.floor(old.round) : 0; S.snd = old.snd !== false;
      S.done = (Array.isArray(old.done) ? old.done : []).filter(function(i){ return !!L[i]; });
    }
  }catch(e){}
  function save(){ try{ o.save(JSON.stringify(S)); }catch(e){} }
  function beacon(ev, item){
    try{
      if(navigator.webdriver || localStorage.getItem('cde_internal') === '1' || !navigator.sendBeacon) return;
      navigator.sendBeacon('/api/land', JSON.stringify({ batch: [{ e: ev, i: item }], l: LANG === 'he' || LANG === 'es' ? LANG : 'en' }));
    }catch(e){}
  }

  // ---- one voice: a list of clips, one after the other. A new list cuts the last one. ----
  var ch = null, now = 0, after = null, cap = null;
  // A device whose sound output hangs: the clip is loaded and "plays", but its time stays at 0 and no end or error ever comes.
  // watch() sees it after STUCK ms with enough of the clip there (a slow line is still loading, so it is not that). Then the game goes
  // on as with the sound off, words shown, and tries again with the next round (SHORT ms are enough then, and its words stand there
  // at once) or when the child taps to hear. The first clip that moves brings everything back.
  var STUCK = 1500, SHORT = 400, STEP = 100, stuck = false, mute = false, eye = null;   // stuck: do not ask for clips now · mute: the last clip hung
  function moved(){ stuck = mute = false; }
  function watch(id, dead){
    var t = 0; clearTimeout(eye);
    eye = setTimeout(function tick(){
      if(id !== now) return;
      if(ch.currentTime > 0){ moved(); return; }
      t = ch.readyState >= 3 && !ch.paused ? t + STEP : 0;
      if(t >= (mute ? SHORT : STUCK)){ stuck = mute = true; ch.pause(); dead(); } else eye = setTimeout(tick, STEP);
    }, STEP);
  }
  function voice(list, then){
    var id = ++now; clearTimeout(cap); after = then || null; list = [].concat(list || []);
    (function next(i){
      if(id !== now) return;
      clearTimeout(cap); clearTimeout(eye);
      if(i >= list.length){ var f = after; after = null; if(f) f(); return; }
      if(!S.snd || stuck){ if(ch) ch.pause(); cap = setTimeout(function(){ next(list.length); }, 300); return; }
      var past = false, on = function(){ if(!past && id === now){ past = true; next(i + 1); } };
      var bad = function(){ if(!past && id === now){ show(); on(); } };   // blocked, no file, a slow line: now the words have to say it
      try{
        if(!ch) ch = new Audio();
        ch.onplaying = function(){ if(!past && id === now){ clearTimeout(cap); cap = setTimeout(on, 8000); } };
        ch.onended = function(){ moved(); on(); }; ch.onerror = bad; ch.src = list[i];
        var p = ch.play(); if(p && p.catch) p.catch(function(e){ if(!e || e.name !== 'AbortError') bad(); });
      }catch(e){ bad(); }
      if(past || id !== now) return;
      cap = setTimeout(bad, 4000);
      watch(id, function(){ past = true; show(); next(list.length); });
    })(0);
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

  // ---- the task: heard first. Its words come after a wrong try, with "show the words", or when it cannot be heard. ----
  var task = { say: [], text: '', tr: '' }, shown = false, heard = false, started = false, busy = false, aloud = false, roundId = 0, idle = null;
  function later(fn, ms){ var my = roundId; return setTimeout(function(){ if(my === roundId) fn(); }, ms); }
  function start(){ if(started) return; started = true; beacon('g_start', o.id); warm([]); }
  function ask(t){ task = t; shown = !S.snd || mute; heard = false; bar(); warm(t.say); if(aloud && started) say(); }
  function say(){ start(); stuck = false; heard = true; bar(); voice(task.say); }
  function show(){ if(!shown){ shown = true; bar(); } }
  function ready(){ if(busy) return false; start(); if(!heard && !shown){ say(); return false; } heard = true; rest(); return true; }
  function bar(){
    var b = $('bar'), t = $('task');
    b.classList.remove('done'); b.classList.toggle('listen', !shown);
    if(shown) t.textContent = task.text; else t.innerHTML = T(L[S.lvl].pick);
    t.lang = shown ? 'en' : LANG; t.dir = !shown && RTL ? 'rtl' : 'ltr';
    $('hear').classList.toggle('call', !heard && !shown); $('hearText').hidden = shown; $('hearText').textContent = T(heard ? 'hearAgain' : 'hear'); $('hear').setAttribute('aria-label', T(heard || shown ? 'hearAgain' : 'hear'));
    $('show').hidden = shown; $('tr').hidden = !shown || LANG === 'en' || !task.tr;
    $('trans').hidden = true; $('trans').textContent = shown && LANG !== 'en' ? task.tr : ''; $('tr').setAttribute('aria-expanded', 'false');
  }
  var noteT = null;
  function note(text, ms){ var c = $('clue'); clearTimeout(noteT); c.textContent = text || ''; c.hidden = !text; c.lang = LANG; c.dir = RTL ? 'rtl' : 'ltr'; if(text && ms) noteT = setTimeout(function(){ c.hidden = true; }, ms); }
  function rest(){ clearTimeout(idle); if(started && o.help) idle = setTimeout(function(){ if(!busy && $('card').hidden && document.visibilityState !== 'hidden') o.help(); }, 15000); }

  // ---- rounds and levels ----
  function enter(speak){
    roundId++; busy = stuck = false; hush(); closeCard(); note(''); aloud = !!speak;
    $('lvl').innerHTML = STAR + '<span dir="auto">' + T('level') + ' ' + (S.lvl + 1) + ' <bdi class="of" dir="ltr">' + (S.round + 1) + '/' + L[S.lvl].rounds + '</bdi></span>';
    o.deal(); save(); rest();
  }
  function again(ms){ busy = true; later(function(){ enter(true); }, ms); }
  function done(clips){
    busy = true; clearTimeout(idle);
    voice(clips, function(){ show(); $('bar').classList.add('done'); note(T('yes')); chime(); later(next, 1800); });
    function next(){
      if(S.round + 1 < L[S.lvl].rounds){ S.round++; enter(true); return; }
      var n = S.lvl, last = n === L.length - 1;
      if(S.done.indexOf(n) < 0) S.done.push(n);
      beacon('g_lvl', o.id); S.round = 0; if(last) beacon('g_cmp', o.id); else S.lvl++;
      busy = false; save(); levelCard(n, last);
    }
  }
  function go(lvl){ if(lvl !== S.lvl) S.round = 0; S.lvl = lvl; start(); enter(true); }

  // ---- cards ----
  function name(i){ return T(L[i].id); }
  function openCard(title, cls){
    hush(); clearTimeout(idle); note('');
    var c = $('card'), box = el('div', 'card ' + cls), h = el('h2'); h.textContent = title; h.id = 'cardTitle'; h.tabIndex = -1;
    c.innerHTML = ''; box.appendChild(h); c.appendChild(box); c.hidden = false; $('app').setAttribute('inert', ''); if(RTL) box.dir = 'rtl';
    return box;
  }
  function closeCard(){ if($('card').hidden) return; $('card').hidden = true; $('card').innerHTML = ''; $('app').removeAttribute('inert'); }
  function shut(){ closeCard(); rest(); $('lvl').focus(); }
  function levelCard(n, last){
    var box = openCard(T(last && o.end || 'done').replace('{n}', n + 1), 'end'), s = el('div', 'stars'); s.setAttribute('aria-hidden', 'true');
    L.forEach(function(l, i){ s.appendChild(el('span', S.done.indexOf(i) >= 0 ? 'on' : '', STAR)); }); box.appendChild(s);
    if(last){
      var again = btn('primary', T('again'), 'againBtn', function(){ go(0); }); box.appendChild(again);
      window.CDE_END({ game: o.id, again: again, good: true });
    } else {
      // the next level is THE button here; another game is offered as in every game: small, below, now and then (next-game.js)
      box.appendChild(btn('primary nxt', IC('play') + ' ' + T('nextLevel') + ': ' + name(n + 1), 'nextLevelBtn', function(){ go(n + 1); }));
      window.CDE_LEVEL({ game: o.id, level: n, at: box });
    }
    (box.querySelector('[data-kdm-primary]') || box.querySelector('.primary')).focus();
  }
  function levelList(){
    var box = openCard(T('levels'), 'list'), g = el('div', 'lv'), way = window.CDE_WAY;
    L.forEach(function(l, i){ g.appendChild(btn('ghost' + (i === S.lvl ? ' on' : ''), '<i class="' + (S.done.indexOf(i) >= 0 ? 'on' : '') + '">' + STAR + '</i><span>' + (i + 1) + '. ' + name(i) + '</span>', '', function(){ go(i); })); });
    box.appendChild(g);
    var c = way.gameCard(way.next(o.id), 'next'); c.go.classList.remove('go'); c.go.addEventListener('click', function(){ beacon('ge', o.id + '_next'); }); box.appendChild(c.box);
    var a = el('a', 'txt', IC('gamepad-2') + ' ' + T('all')); a.href = { he: '/he/english-games/', es: '/es/primaria/' }[LANG] || '/games/'; box.appendChild(a);
    var x = btn('x', IC('x'), 'closeBtn', shut); x.setAttribute('aria-label', T('close')); box.appendChild(x);
    $('cardTitle').focus();
  }

  // ---- the page's own buttons ----
  function soundIcon(){ $('snd').innerHTML = IC(S.snd ? 'volume-2' : 'volume-x'); $('snd').setAttribute('aria-pressed', String(S.snd)); $('snd').setAttribute('aria-label', T('sound')); }
  $('hearIcon').innerHTML = IC('volume-2');
  $('hear').addEventListener('click', function(){ if(busy) return; say(); rest(); });
  $('show').addEventListener('click', function(){ if(busy) return; start(); show(); rest(); $('hear').focus(); });
  $('tr').addEventListener('click', function(){ var t = $('trans'); t.hidden = !t.hidden; t.lang = LANG; t.dir = RTL ? 'rtl' : 'ltr'; $('tr').setAttribute('aria-expanded', String(!t.hidden)); rest(); });
  $('help').hidden = !o.help; $('help').textContent = '?'; $('help').setAttribute('aria-label', T('help')); $('help').addEventListener('click', function(){ if(busy) return; start(); o.help(); rest(); });
  $('snd').addEventListener('click', function(){ S.snd = !S.snd; stuck = mute = false; save(); soundIcon(); if(S.snd) return; if(!busy) show(); var f = after; hush(); if(f) f(); });
  $('lvl').addEventListener('click', function(){ if(!busy) levelList(); });
  $('card').addEventListener('click', function(e){ if(e.target === $('card') && $('closeBtn')) shut(); });
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && !$('card').hidden && $('closeBtn')) shut(); });
  document.addEventListener('visibilitychange', function(){ if(document.visibilityState === 'hidden'){ if(!busy) hush(); clearTimeout(idle); } else rest(); });
  window.CDE_PLAYING = function(){ return $('card').hidden; };   // when the pause button shows (next-game.js)
  soundIcon(); beacon('g_open', o.id);

  // test contract, the same in every game made with this file: solveForTest() / missForTest() tap the real control
  function tapFor(which){ var b = busy || !$('card').hidden ? null : o[which](); if(b) b.click(); return !!b; }
  window.CDE_GAME = { S: S, levels: L, go: go, get busy(){ return busy; }, get shown(){ return shown; }, get task(){ return task.text; }, get roundKey(){ return S.lvl + ':' + S.round; },
    dbg: { solveForTest: function(){ return tapFor('right'); }, missForTest: function(){ return tapFor('wrong'); } } };

  return { S: S, T: T, el: el, btn: btn, open: function(){ enter(false); window.CDE_WAY.sync(); },   // next-game.js looked once already, before this script could answer
    ask: ask, say: say, show: show, ready: ready, voice: voice, warm: warm, note: note, done: done, again: again };
};
})();

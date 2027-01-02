/* Three Blue Cats (/games/three-blue-cats/). The child taps English words and the drawn world does what they say at once:
   "three small blue cats sleep under the table". A girl asks for things in recorded sentences (48 wishes in 8 levels,
   data.js), and in free play every order works. English is what steers: the tiles are words only, never with a picture,
   and a wish is HEARD FIRST: its sentence is not on the screen (else a child matches letters and needs no English). The
   sentence comes after a word the wish does not ask for (level 1: the first; from level 2: the second, and after the first
   she says the wish again), with "show the words", or when there is no sound to hear it by (off, blocked, failed; in level 1
   also when words are tapped without listening). Once fulfilled it stands there, its words marked.
   Rules kept here: one voice (one Audio element, so two words can never sound together, and never the device's voice);
   help gives a clue (the sound of a missing word, then its first letter), never the answer; no timer, no lives, no
   streak, nothing is lost. Progress and the world stay on the device (cde_tbc).
   Beacons (cookieless aggregates, same guards as land-beacon.js): g_open / g_start / g_lvl / g_cmp @ three-blue-cats and
   ge @ three-blue-cats_next. Test contract: window.TBC. */
(function(){
'use strict';
var GAME = 'three-blue-cats', KEY = 'cde_tbc';
var D = window.TBC_DATA, C = window.TBC_CORE, A = window.TBC_ART;
var LANG = window.CDE_LANG || 'en';
var T = function(k){ return window.CDE_T ? window.CDE_T(k) : k; };
var IC = window.CDE_IC || function(){ return ''; };
var $ = function(id){ return document.getElementById(id); };
var ROWS = [['thing'], ['color'], ['num', 'size'], ['act'], ['prep', 'at']], KEEP = 8;

// ---- saved on the device: level, wish, finished levels, the kept things of each scene, sound ----
var S = { lvl: 0, wish: 0, done: [], world: { garden: [], home: [], sea: [] }, free: false, snd: true, page: 0, scene: 'garden' };
try{
  var o = JSON.parse(localStorage.getItem(KEY) || 'null');
  if(o && D.LEVELS[o.lvl] && o.world){
    S.lvl = o.lvl; S.wish = D.LEVELS[o.lvl].wishes[o.wish] ? o.wish : 0; S.free = !!o.free; S.snd = o.snd !== false; if(S.world[o.scene]) S.scene = o.scene;
    S.done = (o.done || []).filter(function(i){ return !!D.LEVELS[i]; });
    Object.keys(S.world).forEach(function(k){ S.world[k] = (o.world[k] || []).filter(function(p){ return p && D.THINGS[p.thing]; }).slice(-KEEP); });
  }
}catch(e){}
// A new child with grade 3, 4 or 5-6 chosen on the home page starts at the level for that grade (../grade-start.js, from src/data/gameHub.js);
// a place kept here wins. When the first round there takes three wrong tries, the list of levels opens on the level below, once.
var GS = window.CDE_GRADE_START, SUG = GS ? GS.own(GAME, o) : 0; if(D.LEVELS[SUG] && SUG > 0) S.lvl = SUG; else SUG = 0;
var easier = GS ? GS.once(SUG) : function(){ return -1; };
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }

function beacon(ev, item){
  try{
    if(navigator.webdriver || localStorage.getItem('cde_internal') === '1' || !navigator.sendBeacon) return;
    navigator.sendBeacon('/api/land', JSON.stringify({ batch: [{ e: ev, i: item }], l: LANG === 'he' || LANG === 'es' ? LANG : 'en' }));
  }catch(e){}
}
beacon('g_open', GAME);

// ---- one voice. A new word cuts the last one; a clip that can't load stays silent (the words are on the screen). ----
var ch = null, now = 0, after = null, cap = null;
function slug(s){ return s.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
var CLIP_V={socks:2,panda:2,pizza:2,'a-hundred':2,bake:2,bear:2,cannon:2,cereal:2,drawer:2,fat:2,igloo:2,kite:2,pasta:2,pig:2,pink:2,scarf:2,scissors:2,xylophone:2,yarn:2,zoo:2,'a-quarter-to':2,alphabet:2,better:2,bird:2,bus:2,'bus-stop':2,calculator:2,candle:2,canoe:2,cap:2,cape:2,cheese:2,chimney:2,chocolate:2,choose:2,clothes:2,cold:2,comb:2,compass:2,costume:2,daughter:2,dinner:2,dirty:2,doctor:2,drawing:2,drum:2,dry:2,duck:2,east:2,end:2,fairy:2,farm:2,feather:2,fence:2,flag:2,flat:2,floor:2,glacier:2,glue:2,grandson:2,gray:2,group:2,hanukkah:2,hard:2,hedgehog:2,hen:2,'hot-dog':2,iron:2,jar:2,jeep:2,jungle:2,keyboard:2,lemonade:2,letter:2,lollipop:2,menorah:2,motorcycle:2,mouth:2,noisemaker:2,noon:2,'on-the-right':2,oven:2,painter:2,pencil:2,playground:2,poor:2,pupil:2,purim:2,quail:2,quilt:2,rabbit:2,rain:2,rich:2,ship:2,shoes:2,short:2,show:2,singer:2,soccer:2,they:2,thumb:2,toilet:2,tooth:2,violin:2,wall:2,whale:2,wheel:2,windmill:2,world:2,writer:2,yoga:2,bathtub:2,bone:2,hockey:2,owl:2,towel:2,van:2,wood:2,year:2,zigzag:2,scarlet:2,bath:2}; // recorded again: a new address, as in src/data/clipVersions.js
function wordSrc(w){ return D.OWN.indexOf(w) >= 0 ? '/games/three-blue-cats/audio/w-' + slug(w) + '.mp3' : '/audio/' + slug(w) + '.mp3' + (CLIP_V[slug(w)] ? '?v=' + CLIP_V[slug(w)] : ''); }
function wishSrc(w){ return '/games/three-blue-cats/audio/' + slug(w.en) + '.mp3'; }
var late = null, heard = false;   // heard: the girl's voice has started for this wish
function finish(id){ if(id !== now) return; clearTimeout(cap); clearTimeout(late); clearTimeout(eye); var f = after; after = null; if(f) f(); }
// no sound came (blocked, a missing file, a slow line): the sentence has to say it
function silent(id){ if(id === now && !busy) showWords(); }
// A device whose sound output hangs: the clip is loaded and "plays", but its time stays at 0 and no end or error ever comes.
// watch() sees it after STUCK ms with enough of the clip there (a slow line is still loading, so it is not that). Then the game goes on
// as with the sound off, words shown, and tries again with the next wish (free play: the next word) or when the child taps to hear.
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
var mute = false;   // no sound came out: the next wish shows its words at once, until a clip moves
function moved(){ mute = stuck = false; }
function voice(src, cb, isWish){
  var id = ++now; after = cb || null; clearTimeout(cap); clearTimeout(late); clearTimeout(eye);
  if(!S.snd || stuck){ if(ch) ch.pause(); cap = setTimeout(function(){ finish(id); }, 300); return; }
  try{
    if(!ch) ch = new Audio();
    ch.onplaying = function(){ if(id !== now) return; clearTimeout(late); if(isWish){ heard = true; bar(); } };
    ch.onended = function(){ moved(); finish(id); };
    ch.onerror = function(){ silent(id); finish(id); };
    ch.src = src;
    if(isWish) late = setTimeout(function(){ silent(id); }, 4000);
    var p = ch.play(); if(p && p.catch) p.catch(function(e){ if(!e || e.name !== 'AbortError'){ silent(id); finish(id); } });
    watch(id, function(){ mute = true; silent(id); finish(id); });
  }catch(e){ silent(id); }
  cap = setTimeout(function(){ finish(id); }, 6000);
}
function hush(){ now++; after = null; clearTimeout(cap); clearTimeout(late); clearTimeout(eye); if(ch) try{ ch.pause(); }catch(e){} }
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
// after the first touch: this level's clips, one at a time, so a word sounds at once on a slow line
var warmed = {}, queue = [], warming = false;
function warm(list){
  if(navigator.connection && navigator.connection.saveData) return;
  list.forEach(function(s){ if(!warmed[s]){ warmed[s] = 1; queue.push(s); } });
  if(!warming && S.snd && started) pull();
}
function pull(){
  var s = queue.shift(); warming = !!s; if(!s || !window.fetch) return;
  fetch(s).then(function(r){ return r.blob(); }).then(pull, pull);
}

// ---- state of the moment ----
var P = {}, busy = false, started = false, scene = 'garden', clueKey = '', clueStep = 0, idle = null, roundId = 0;
function level(){ return D.LEVELS[S.lvl]; }
function wish(){ return S.free ? null : level().wishes[S.wish]; }
function words(k){
  if(!S.free) return level()[k] || [];
  return { thing: D.PAGES[S.page], color: Object.keys(D.COLORS), num: Object.keys(D.NUMS), size: D.SIZES, act: Object.keys(D.ACTS), prep: D.PREPS, at: Object.keys(D.PLACES) }[k];
}

function el(tag, cls, html){ var n = document.createElement(tag); if(cls) n.className = cls; if(html != null) n.innerHTML = html; return n; }

// ---- the world ----
var world = $('world'), stage = $('stage'), ones = [], places = {}, shownScene = '';
var SCENES = {
  garden: '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="100" fill="#bfe8ff"/><path fill="#5fb651" d="M0 58 Q18 46 36 55 T72 51 T100 54 V100 H0Z"/><path fill="#7ccf6a" d="M0 68 Q28 58 55 66 T100 64 V100 H0Z"/></svg>',
  home: '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="100" fill="#ffe7c9"/><path fill="#fbd9ae" d="M8 0H16V70H8Z M24 0H32V70H24Z M40 0H48V70H40Z M56 0H64V70H56Z M72 0H80V70H72Z M88 0H96V70H88Z"/><rect y="68" width="100" height="32" fill="#d99a66"/><rect y="68" width="100" height="2.5" fill="#fff6e6"/><ellipse cx="50" cy="90" rx="38" ry="8" fill="#8fc7e8"/><ellipse cx="50" cy="90" rx="31" ry="5.5" fill="#b8def4"/><rect x="4" y="43" width="92" height="2.5" fill="#a8683f"/></svg>',
  sea: '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="100" fill="#d5f1ff"/><path fill="#58b7ea" d="M0 62 Q6 59 12 62 T25 62 T37 62 T50 62 T62 62 T75 62 T87 62 T100 62 V100 H0Z"/><rect y="76" width="100" height="24" fill="#3d9fd8"/><path fill="#f3d58e" d="M0 91 Q25 85 50 90 T100 88 V100 H0Z"/></svg>'
};
var KEPT_Y = { garden: .615, home: .435, sea: .9 };
function size(){   // 1 unit: the world is always at least 100 units wide and 62 high
  var r = world.getBoundingClientRect(), w = r.width || 320, h = r.height || 200, u = Math.min(w / 100, h / 62);
  return { w: w, h: h, u: u, W: w / u, H: h / u, top: 58 / u };
}
function at(e, x, y, w, h){ e.style.left = x.toFixed(1) + 'px'; e.style.top = y.toFixed(1) + 'px'; e.style.width = w.toFixed(1) + 'px'; if(h) e.style.height = h.toFixed(1) + 'px'; }

function extras(act, thing, inBed){
  var h = '';
  if(act === 'sleep') h = (inBed ? '' : '<span class="blanket"></span>') + '<span class="zz">z z</span>';
  if(act === 'eat') h = '<span class="cookie">' + A.ui('cookie') + '</span>';
  if(act === 'sing') h = '<span class="nt a">' + A.ui('note') + '</span><span class="nt b">' + A.ui('note') + '</span>';
  if(act === 'swim' && scene !== 'sea') h = '<span class="water"><svg viewBox="0 0 120 40" aria-hidden="true"><path fill="#58b7ea" d="M0 12 Q10 2 20 12 T40 12 T60 12 T80 12 T100 12 T120 12 V28 Q60 48 0 28Z"/></svg></span>';
  return h;
}
function body(p){
  var fly = p.act === 'fly' && !A.ownWings(p.thing);
  return (fly ? '<span class="wing l">' + A.ui('wing') + '</span><span class="wing r">' + A.ui('wing') + '</span>' : '') +
    '<span class="body">' + A.draw(p.thing || 'blob', p.color, p.act === 'sleep') + '</span>' + extras(p.act, p.thing, p.prep === 'in' && p.at === 'bed');
}
function draw(){
  var z = size(), n = Object.keys(P).length ? C.count(P) : 0, L = n ? C.compose(P, z.W, z.H, z.top) : null, i;
  if(P.at) scene = D.PLACES[P.at].scene;
  if(scene !== shownScene){
    shownScene = scene; $('sky').innerHTML = SCENES[scene]; world.setAttribute('data-scene', scene);
    Object.keys(places).forEach(function(k){ places[k].back.remove(); places[k].front.remove(); }); places = {};
  }
  C.placesOf(scene).forEach(function(k){
    var g = L && L.place && L.place.at === k ? L.place : null, p = places[k], q = g || C.placeAt(k, z.W, z.H, z.top);
    if(!p){ p = places[k] = { back: el('div', 'place'), front: el('div', 'place front'), open: null }; stage.appendChild(p.back); stage.appendChild(p.front); }
    if(p.open !== !!(g && g.open)){ p.open = !!(g && g.open); p.back.innerHTML = A.place(k, p.open ? 'back' : 'full'); p.front.innerHTML = p.open ? A.place(k, 'front') : ''; }
    [p.back, p.front].forEach(function(e){ at(e, (q.x - q.w / 2) * z.u, (q.y - q.h) * z.u, q.w * z.u, q.h * z.u); });
    // a place that would stand in the way of the one the words are about steps out of the picture
    p.back.classList.toggle('away', !g && !!(L && L.span) && q.x + q.w / 2 > L.span[0] - 1 && q.x - q.w / 2 < L.span[1] + 1);
  });
  while(ones.length > n) ones.pop().remove();
  for(i = 0; i < n; i++){
    var e = ones[i], it = L.items[i], w = it.w * z.u;
    if(!e){ e = ones[i] = el('div', 'one new'); stage.appendChild(e); }
    at(e, it.x * z.u - w / 2, it.y * z.u - w, w, w);
    e.style.zIndex = it.z; e.style.setProperty('--amp', (L.amp * 100).toFixed(0) + '%'); e.style.setProperty('--d', (i * -.13) + 's'); e.style.fontSize = Math.max(12, w * .2).toFixed(0) + 'px';
    e.className = 'one' + (e.classList.contains('new') ? ' new' : '') + (P.act ? ' do-' + P.act : '') + (P.thing && A.looksLeft(P.thing) ? ' left' : '') + (scene === 'sea' || P.prep === 'in' ? ' nosh' : '');
    var key = [P.thing, P.color, P.act, P.prep === 'in' && P.at === 'bed', scene === 'sea'].join('|');
    if(e.getAttribute('data-key') !== key){ e.setAttribute('data-key', key); e.innerHTML = '<span class="sh"></span><span class="pose">' + body(P) + '</span>'; }
  }
  kept(z);
  var s = C.sentence(P);
  $('say').textContent = s || T('pick');
  $('say').classList.toggle('long', s.length > 36); $('say').lang = s ? 'en' : LANG; $('say').dir = s ? 'ltr' : 'auto';
  $('sayRow').classList.toggle('empty', !s);
  $('clear').hidden = !s; if($('keep')) $('keep').disabled = !P.thing;
}
function kept(z){
  var h = $('kept'), list = S.world[scene], s = Math.max(20, 8.5 * z.u), key = scene + JSON.stringify(list) + Math.round(z.w) + 'x' + Math.round(z.h);
  if(h.getAttribute('data-key') === key) return;
  h.setAttribute('data-key', key); h.innerHTML = '';
  list.forEach(function(p, i){
    var m = Math.min(3, C.count(p)), k = s * ({ big: 1.25, small: .75 }[p.size] || 1);
    for(var j = 0; j < m; j++){ var e = el('span', 'k', A.draw(p.thing, p.color, p.act === 'sleep')); at(e, z.w * (.075 + i * .1215) - k / 2 + (j - (m - 1) / 2) * k * .34, z.h * KEPT_Y[scene] - k * .96, k); h.appendChild(e); }
  });
}
function sparks(){
  for(var i = 0; i < 10; i++){
    var s = el('span', 'spark', A.ui('star')); s.style.setProperty('--x', Math.cos(i * .63) * 38 + 'cqw'); s.style.setProperty('--y', Math.sin(i * .63) * 30 + 'cqh');
    stage.appendChild(s); setTimeout(function(x){ x.remove(); }, 1200, s);
  }
}

// ---- the words ----
function tray(){
  var h = $('tray'); h.innerHTML = '';
  ROWS.forEach(function(kinds){
    var row = el('div', 'row');
    kinds.forEach(function(k){
      var list = words(k); if(!list.length) return;
      var g = el('div', 'g'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', T('k_' + k));
      list.forEach(function(w){
        var b = el('button', 't t-' + k); b.type = 'button'; b.lang = 'en'; b.textContent = w; b.setAttribute('data-k', k); b.setAttribute('data-w', w);
        b.addEventListener('click', function(){ tapWord(k, w); });
        g.appendChild(b);
      });
      row.appendChild(g);
    });
    if(S.free && kinds[0] === 'thing'){
      var m = el('button', 'more', IC('refresh-cw')); m.type = 'button'; m.id = 'moreBtn'; m.setAttribute('aria-label', T('more')); m.title = T('more');
      m.addEventListener('click', function(){ S.page = (S.page + 1) % D.PAGES.length; tray(); $('moreBtn').focus(); warm(words('thing').map(wordSrc)); });
      var line = el('div', 'line'); line.appendChild(row); line.appendChild(m); h.appendChild(line); return;   // beside the words, never over one
    }
    if(row.firstChild) h.appendChild(row);
  });
  marks(); fit();
}
// A row of words wraps while the world keeps about a third of the screen; what is left slides sideways inside its row.
function fit(){
  var h = $('tray'), all = $('app').clientHeight, wide = getComputedStyle($('app')).gridTemplateColumns.split(' ').length > 1;
  var room = all - $('wishBar').offsetHeight - $('sayRow').offsetHeight - (wide ? 0 : all * .36);
  [].forEach.call(h.querySelectorAll('.row'), function(r){ r.classList.add('slide'); r.classList.toggle('over', r.scrollWidth > r.clientWidth + 2); });
  [].forEach.call(h.querySelectorAll('.over'), function(r){
    r.classList.remove('slide', 'over');
    if(h.offsetHeight > room) r.classList.add('slide', 'over');
  });
}
function marks(){ [].forEach.call(document.querySelectorAll('#tray .t'), function(b){ b.setAttribute('aria-pressed', String(P[b.getAttribute('data-k')] === b.getAttribute('data-w'))); }); }
function start(){ if(started) return; started = true; beacon('g_start', GAME); $('hear').classList.remove('call'); warmLevel(); }
function warmLevel(){
  var w = wish(), next = !S.free && level().wishes[S.wish + 1];
  warm([w && wishSrc(w), next && wishSrc(next)].filter(Boolean));
  warm(C.ORDER.reduce(function(a, k){ return a.concat(words(k)); }, []).map(wordSrc));
}
function tapWord(k, w){
  if(busy) return;
  start(); clue(0); if(S.free) stuck = false;
  var was = P[k] === w, g = wish();
  P = C.tap(P, k, w, { prep: words('prep'), at: words('at'), scene: scene, goal: g && g.g });
  marks(); draw(); rest();
  var on = P[k] === w;
  if(g && C.match(P, g.g)){ solved(on ? wordSrc(w) : null); return; }
  // Listening comes before reading: a wrong word first brings her voice back, and only another wrong word the sentence.
  // (Level 1 gives the sentence at once, also to a child who has not found the loudspeaker.)
  var right = g && C.wants(g.g, k, w), again = null;
  if(g && on && !right) slips++;
  if(g && on && !shown){
    if(!right && wrong.indexOf(w) < 0) wrong.push(w);
    if(S.lvl === 0 ? !right || !heard : wrong.length > 1) showWords();
    else if(!right || !heard) again = function(){ voice(wishSrc(g), null, true); };   // when the tapped word has ended
  }
  if(on) voice(wordSrc(w), again); else if(was) hush();
}
function solved(src){
  var my = ++roundId, w = wish(); busy = true; clearTimeout(idle);
  function cheer(){
    if(my !== roundId) return;
    // now reading teaches: the whole sentence, with the words that did it marked
    shown = true; bar(); $('wishBar').classList.add('done'); $('wish').innerHTML = '';
    C.pieces(w, P).forEach(function(q){ var e = document.createElement(q[1] ? 'mark' : 'span'); e.textContent = q[0]; $('wish').appendChild(e); });
    $('clue').innerHTML = '<span>' + T('yes') + '</span>'; $('clue').dir = 'auto'; $('clue').hidden = false;
    fit(); draw(); sparks(); chime();
    setTimeout(function(){ if(my === roundId) advance(); }, 2800);
  }
  if(src) voice(src, cheer); else cheer();
}
function advance(){
  var next = level().wishes[S.wish + 1];
  if(!next || !next.c) keepIt();
  busy = false;
  var low = S.free ? -1 : easier(S.lvl, false, slips);
  if(next){ S.wish++; save(); showWish(low < 0); if(low >= 0) levelList(low); return; }
  if(S.done.indexOf(S.lvl) < 0) S.done.push(S.lvl);
  beacon('g_lvl', GAME);
  var last = S.lvl === D.LEVELS.length - 1, n = S.lvl;
  if(last) beacon('g_cmp', GAME); else { S.lvl++; S.wish = 0; }
  if(last) S.wish = 0;
  save(); levelCard(n, last);
}
function keepIt(){
  if(!P.thing) return;
  var c = {}, l = S.world[scene]; ['thing', 'color', 'num', 'size', 'act'].forEach(function(k){ if(P[k]) c[k] = P[k]; });
  l.push(c); while(l.length > KEEP) l.shift();
  P = {}; S.scene = scene; save();
}

// ---- the wish bar ----
// two looks: a large loudspeaker and "show the words", or the sentence with a small loudspeaker (and its translation)
var shown = false, wrong = [], slips = 0;   // wrong: the words tapped for this wish that it does not ask for
function bar(){
  var w = wish(), text = !w || shown;
  $('wishBar').classList.toggle('listen', !text); $('words').hidden = !text; $('show').hidden = text;
  $('hear').hidden = !w; $('keep').hidden = !!w; $('tr').hidden = !w || !shown || LANG === 'en';
  $('hearText').hidden = text; $('hearText').textContent = T(heard ? 'hearAgain' : 'hear');
  $('wish').textContent = w ? (shown ? w.en : '') : T('freeText'); $('wish').lang = w ? 'en' : LANG; $('wish').dir = w ? 'ltr' : 'auto';
  $('trans').textContent = w && shown && w[LANG] || '';
}
function showWords(){ if(shown || !wish()) return; shown = true; bar(); fit(); draw(); }
function showWish(speak){
  var w = wish();
  $('wishBar').classList.remove('done'); clue(0); $('help').hidden = !w;
  $('trans').hidden = true; $('tr').setAttribute('aria-expanded', 'false');
  stuck = false; shown = !S.snd || mute; heard = false; wrong = []; slips = 0; bar();
  $('lvl').innerHTML = A.ui('star') + '<span dir="auto">' + (w ? T('level') + ' ' + (S.lvl + 1) + ' <bdi class="of" dir="ltr">' + (S.wish + 1) + '/' + level().wishes.length + '</bdi>' : T('freeTitle')) + '</span>';
  marks(); draw(); fit(); rest();
  if(speak && w && started) voice(wishSrc(w), null, true);
  if(started) warmLevel();
}
function enter(speak){
  roundId++; busy = false; hush(); P = {}; closeCard();
  var w = wish(), k;   // back in the middle of "Now put it under the table!": what it goes on with is there again
  if(w && w.c) for(k in level().wishes[S.wish - 1].g) P[k] = level().wishes[S.wish - 1].g[k];
  scene = S.free ? S.scene : level().scene;
  while(ones.length) ones.pop().remove();
  tray(); showWish(speak); save();
}

// ---- help: the sound of one missing word, then its first letter. Never the tile itself. ----
function clue(step){
  if(!step){ clueStep = 0; clueKey = ''; $('clue').hidden = true; return; }
  $('clue').innerHTML = '<span>' + T(step === 1 ? 'clue' : 'clue2') + '</span>' + (step === 2 ? '<b class="letter" lang="en" dir="ltr">' + clueKey.charAt(0) + '</b>' : '');
  $('clue').dir = LANG === 'he' ? 'rtl' : 'ltr'; $('clue').hidden = false;
}
function help(){
  var w = wish(); if(!w || busy) return;
  var m = C.missing(P, w.g); if(!m) return;
  if(clueKey !== m.w){ clueKey = m.w; clueStep = 0; }
  clueStep = Math.min(2, clueStep + (S.snd && !stuck ? 1 : 2)); clue(clueStep); rest(); if(started) voice(wordSrc(m.w));
  // bring the right row's words into reach on a phone, without marking one
  var b = document.querySelector('#tray .t[data-w="' + m.w + '"]'), r = b && b.closest('.row');
  if(r && r.scrollWidth > r.clientWidth) r.scrollLeft = b.offsetLeft - r.offsetLeft - r.clientWidth / 2 + b.offsetWidth / 2;
}
function rest(){
  clearTimeout(idle);
  if(started && wish() && clueStep < 2) idle = setTimeout(function(){ if(!busy && $('card').hidden && document.visibilityState !== 'hidden') help(); }, WAIT);
}
var WAIT = 15000;

// ---- cards: after a level, and the level list. Both always hold the way on: next game, free play, all games. ----
function link(cls, href, html, ev){ var a = el('a', cls, html); a.href = href; if(ev) a.addEventListener('click', function(){ beacon('ge', ev); }); return a; }
// The next game: the shared picker and card (next-game.js), as in every game.
function nextGame(){ var way = window.CDE_WAY, c = way.gameCard(way.next(GAME), 'next'); c.go.classList.remove('go'); c.go.addEventListener('click', function(){ beacon('ge', GAME + '_next'); }); return c.box; }
function allGames(){ return link('txt', { he: '/he/english-games/', es: '/es/primaria/' }[LANG] || '/games/', IC('gamepad-2') + ' ' + T('all')); }
function btn(cls, html, id, fn){ var b = el('button', cls, html); b.type = 'button'; if(id) b.id = id; b.addEventListener('click', fn); return b; }
function openCard(title, cls){
  hush(); clearTimeout(idle);
  var c = $('card'), box = el('div', 'card ' + (cls || '')), h = el('h2'); h.textContent = title; h.id = 'cardTitle'; h.tabIndex = -1;
  c.innerHTML = ''; box.appendChild(h); c.appendChild(box); c.hidden = false; $('app').setAttribute('inert', ''); if(LANG === 'he') box.dir = 'rtl';
  return box;
}
function closeCard(){ if($('card').hidden) return; $('card').hidden = true; $('card').innerHTML = ''; $('app').removeAttribute('inert'); }
function go(lvl, free){ S.free = !!free; if(!free){ if(lvl !== S.lvl) S.wish = 0; S.lvl = lvl; } started || start(); enter(true); }
function stars(){ var s = el('div', 'stars'); s.setAttribute('aria-hidden', 'true'); D.LEVELS.forEach(function(l, i){ s.appendChild(el('span', '', A.ui(S.done.indexOf(i) >= 0 ? 'star' : 'starOff'))); }); return s; }
function levelCard(n, last){
  var box = openCard(last ? T('allDone') : T('done').replace('{n}', n + 1), 'end'), free = btn('ghost', T('free'), 'freeBtn', function(){ go(0, true); });
  box.appendChild(stars());
  if(last){
    var p = el('p'); p.textContent = T('allText'); box.appendChild(p);
    var again = btn('primary', T('again'), 'againBtn', function(){ go(0); });
    box.appendChild(again);
    if(window.CDE_END) window.CDE_END({ game: GAME, again: again, good: true });
    box.appendChild(free);
  } else {
    // the next level is THE button here; another game is offered as in every game: small, below, now and then (next-game.js)
    box.appendChild(btn('primary nxt', IC('play') + ' ' + T('nextLevel') + ': ' + T(D.LEVELS[n + 1].id === 'all' ? 'mix' : D.LEVELS[n + 1].id), 'nextLevelBtn', function(){ go(n + 1); }));
    box.appendChild(free);
    if(window.CDE_LEVEL) window.CDE_LEVEL({ game: GAME, level: n, at: box });
  }
  if(last && !box.querySelector('.cde-row')) box.appendChild(allGames());   // the shared end card brings its own
  (box.querySelector('[data-kdm-primary]') || box.querySelector('.primary')).focus();
}
function levelList(low){
  var box = openCard(T('levels'), 'list'), g = el('div', 'lv');
  D.LEVELS.forEach(function(l, i){
    var b = btn('ghost' + (!S.free && i === S.lvl ? ' on' : ''), A.ui(S.done.indexOf(i) >= 0 ? 'star' : 'starOff') + '<span>' + (i + 1) + '. ' + T(l.id === 'all' ? 'mix' : l.id) + '</span>', '', function(){ go(i); });
    b.setAttribute('data-lvl', i); g.appendChild(b);
  });
  box.appendChild(g);
  box.appendChild(btn('primary', T('free'), 'freeBtn', function(){ go(0, true); }));
  box.appendChild(nextGame()); box.appendChild(allGames());
  var x = btn('x', IC('x'), 'closeBtn', shut); x.setAttribute('aria-label', T('close')); box.appendChild(x);
  $('cardTitle').focus();
  var lowBtn = low >= 0 && g.querySelector('[data-lvl="' + low + '"]'); if(lowBtn) lowBtn.focus();
}
function shut(){ closeCard(); rest(); $('lvl').focus(); }

// ---- buttons ----
function soundIcon(){ $('snd').innerHTML = A.ui(S.snd ? 'on' : 'off'); $('snd').setAttribute('aria-pressed', String(S.snd)); $('snd').setAttribute('aria-label', T('sound')); }
$('hearIcon').innerHTML = A.ui('on'); $('hear').setAttribute('aria-label', T('hear'));
$('hear').addEventListener('click', function(){ if(busy) return; start(); rest(); stuck = false; if(wish()) voice(wishSrc(wish()), null, true); });
$('show').addEventListener('click', function(){ if(busy) return; showWords(); rest(); ($('tr').hidden ? $('hear') : $('tr')).focus(); });
$('help').innerHTML = A.ui('help'); $('help').setAttribute('aria-label', T('help')); $('help').addEventListener('click', function(){ start(); help(); });
$('clear').innerHTML = A.ui('clear'); $('clear').setAttribute('aria-label', T('clear'));
$('clear').addEventListener('click', function(){ if(busy) return; hush(); P = {}; clue(0); marks(); draw(); rest(); });
$('tr').addEventListener('click', function(){ if(!wish() || !shown) return; var t = $('trans'); t.hidden = !t.hidden; t.lang = LANG; t.dir = LANG === 'he' ? 'rtl' : 'ltr'; $('tr').setAttribute('aria-expanded', String(!t.hidden)); fit(); draw(); rest(); });
$('keep').addEventListener('click', function(){ if(busy || !P.thing) return; hush(); keepIt(); marks(); draw(); $('say').textContent = T('kept'); chime(); });
$('snd').addEventListener('click', function(){ S.snd = !S.snd; mute = stuck = false; save(); if(!S.snd && ch) ch.pause(); if(!S.snd && after) finish(now); soundIcon(); if(!S.snd && !busy) showWords(); });
$('lvl').addEventListener('click', function(){ if(!busy) levelList(); });
$('card').addEventListener('click', function(e){ if(e.target === $('card') && $('closeBtn')) shut(); });
document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && !$('card').hidden && $('closeBtn')) shut(); });
document.addEventListener('visibilitychange', function(){ if(document.visibilityState === 'hidden'){ if(ch && !busy) hush(); clearTimeout(idle); } else rest(); });
var rz = null; window.addEventListener('resize', function(){ clearTimeout(rz); rz = setTimeout(function(){ fit(); draw(); }, 60); });
if(document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ fit(); draw(); });   // the rows were measured before the letters came
$('girl').innerHTML = A.ui('girl');
window.CDE_PLAYING = function(){ return $('card').hidden; };   // when the pause button shows (next-game.js)
if(window.CDE_WAY) window.CDE_WAY.sync();   // next-game.js looked once already, before this script could answer
$('sayRow').setAttribute('aria-label', T('orders')); soundIcon();
enter(false);

// test / debug contract (no shortcuts: solve() taps the real tiles)
window.TBC = {
  S: S, D: D, C: C, get P(){ return P; }, get busy(){ return busy; }, get scene(){ return scene; }, get wish(){ return wish(); },
  wordSrc: wordSrc, wishSrc: wishSrc, go: go, setWait: function(ms){ WAIT = ms; rest(); },
  get shown(){ return shown; }, get heard(){ return heard; },
  get roundKey(){ return S.free ? 'free' : S.lvl + ':' + S.wish; },
  dbg: { solveForTest: function(){
    var w = wish(), m; if(!w || busy) return false;
    m = C.missing(P, w.g); if(!m) return false;
    var b = document.querySelector('#tray .t[data-w="' + m.w + '"]'); if(!b) return false; b.click(); return true;
  } }
};
})();

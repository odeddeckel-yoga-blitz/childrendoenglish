"use strict";
/* chrome strings by interface language (../cde-l10n.js + ./l10n.js); d = English fallback */
function L10N(k,d){try{var v=window.CDE_T&&window.CDE_T(k);return v!=null?v:d;}catch(e){return d;}}
/* a sentence from ./l10n.js with its {slots} filled; the English word being taught stays left-to-right */
function say10n(k,o){ return String(L10N(k,'')).replace(/\{(\w+)\}/g,function(m,n){ return o&&o[n]!=null?o[n]:m; }); }
function enWord(w){ return '<bdi dir="ltr" lang="en"><b>'+w+'</b></bdi>'; }
/* ============================================================
   CATEGORY CONVEYOR — English sorting arcade (ChildrenDoEnglish)
   Word photos ride a conveyor belt. When a photo is inside the
   glowing ACTIVE zone, tap the bin of its category to sort it:
   correct → hop into the bin + combo scoring; wrong (level 1) →
   the bin bounces it back out with a buzz, the item continues.
   FROM LEVEL 2 the game needs English (owner 12-25): more and more
   words ride in CLOSED BOXES that say their word (again on a tap)
   and open only when they are sorted. No sound (off, blocked, not
   loaded) → the English word is printed on the box; it is also
   printed when the box comes round again. The bins carry the English
   topic word with its drawing; the home-language words show on a tap
   (#binTr). A wrong tap shows nothing: the box comes round once more
   and says its word again; after the second miss it opens, shows
   where it belongs and rides there. Only first tries lead to the
   next level. Pretend children: src/__tests__/conveyorEnglish.test.js.
   A word that rides out unsorted costs one of 3 shields in level 1.
   From level 2 it comes round once more instead, nothing is lost:
   a child who is not sure and listens again must never be worse off
   than one who taps any bin (a wrong tap costs no shield). Out again:
   it opens and shows its bin; only a word nobody touched in both
   rounds costs a shield. 0 shields ends
   the run (score / best / play again). 2 bins (LV1-2) → 3 bins
   (LV3-5) → 4 bins (LV6-8). Four fast correct sorts in a row
   speed the belt up and level up; a miss rubber-bands speed down.
   speechSynthesis speaks each word as it enters the active zone.
   External file (not inline) because the site CSP is
   script-src 'self'. Zero inline handlers for the same reason.
   With ?topic= (or a topic button) that topic is a bin of every
   level, against topics it is clearly told apart from.
   ============================================================ */

/* ---------------- word data (the full word list, ../topic-words.js) ---------------- */
const CATS = {
  animals:  { name:'Animals',   icon:'paw-print' },
  food:     { name:'Food',      icon:'apple' },
  transport:{ name:'Transport', icon:'car' },
  clothing: { name:'Clothing',  icon:'shirt' },
  home:     { name:'Home',      icon:'house' },
  colors:   { name:'Colors',    icon:'palette' },
  nature:   { name:'Nature',    icon:'trees' },
  school:   { name:'School',    icon:'backpack' },
  toys:     { name:'Toys',      icon:'puzzle' },
  sports:   { name:'Sports',    icon:'volleyball' },
  numbers:  { name:'Numbers',   icon:'hash' },
  feelings: { name:'Feelings',  icon:'smile' },
};
// level 1: bin labels in the interface language; from level 2 the English word (en), the other one (name) on a tap
Object.keys(CATS).forEach(function(k){ CATS[k].en=CATS[k].name; var n=L10N('cat_'+k,null)||(window.CDE_LANG!=='en'&&window.CDE_WAY?CDE_WAY.topicName(k):''); if(n) CATS[k].name=n.charAt(0).toUpperCase()+n.slice(1); });
/* {id, en, he, es, cat} — id maps to /images/<id>.webp. Words that fit two bins, or none clearly, are left out
   (scripts/gen-word-bank.mjs, SORT_OUT). "tricky" items are deliberate cross-category traps (foods that are also colors and vice
   versa); they only spawn at LV6+ when BOTH the Food and Colors bins are on screen. */
const CT = window.CDE_TOPICS;
const TRICKY = { orange:'fruit', lime:'color', peach:'color', cream:'color' };
/* open: never in a closed box, because hearing it is not enough to know the bin (orange is a fruit and a color; words of ?words= that fit two topics) */
const twice = {}; CT.all.forEach(w => { twice[w.en] = (twice[w.en]||0) + 1; });
/* the same with flour, which sounds just like "flower" */
const toItem = w => ({ id:w.id, en:w.en, he:w.he, es:w.es, cat:w.t, lv:w.lv, tricky:TRICKY[w.id], open:!!(TRICKY[w.id] || w.id === 'flour' || w.mixed || w.skip || twice[w.en] > 1) });
const WORDS = CT.all.filter(w => CATS[w.t] && !w.skip && (!w.mixed || (TRICKY[w.id] && w.t === 'colors'))).map(toItem);
/* By ear, what counts is which bins stand on the belt. SOUNDS: two words of different topics that a learner can take for each other
   (one sound apart, or nearly so); neither rides in a closed box while the topic of the other one has a bin.
   FITS: a word that has one bin for an adult, but heard without a picture fits this other bin too. */
const SOUNDS = ('ship/sheep jeep/sheep cat/cab cap/cab cat/cap cat/hat bat/cat bat/hat van/fan goat/boat boat/boot bear/pear bee/pea pig/fig tie/pie bed/red bed/bread red/bread ' +
  'bird/bed bird/bread duck/truck fox/box fox/socks rock/socks mouse/house horse/house golf/wolf ten/hen ten/pen pen/hen doll/ball dice/rice map/cap vest/nest vest/vase rain/train ' +
  'three/tree four/door book/boot whale/wheel whale/wall star/car scarf/car cherry/chair belt/bell ant/pants plant/pants bean/jeans bean/green pink/pig grapes/gray globe/gloves ' +
  'paper/pepper snake/cake yak/kayak goose/juice shoes/juice sweater/water kitchen/chicken toaster/rooster pillow/yellow jealous/yellow dragon/wagon').split(' ').map(p => p.split('/'));
const FITS = { hanger:['clothing'], kitchen:['food'], oven:['food'], fridge:['food'], toaster:['food'], kettle:['food'], 'dining-room':['food'], hungry:['food'],
  'hot-dog':['animals'], fly:['transport'], raincoat:['nature'], sunglasses:['nature'], firetruck:['nature'], 'table-tennis':['home'] };
const like = {}; SOUNDS.forEach(p => { (like[p[0]] = like[p[0]]||[]).push(p[1]); (like[p[1]] = like[p[1]]||[]).push(p[0]); });
function clear(w){ const bs = bins(), at = t => t !== w.cat && bs.includes(t); return !(FITS[w.id]||[]).some(at) && !(like[w.id]||[]).some(id => at(CT.get(id).t)); }
const ALL_WORDS = WORDS.slice();   // full catalogue, kept for the empty-pool fallback in pickWord

/* Practice-ladder scoping (2026-10-07): ?words=id,id,... restricts the pool to the learner's current set (any word of the six
   first topics, also one that is left out above). Guarded: too small or only one topic = the full catalogue. */
let scoped = false;
(function(){
  try {
    const q = new URLSearchParams(location.search).get('words'); if (!q) return;
    const ids = q.split(',').map(x => x.trim()), six = Object.keys(CATS).slice(0, 6);
    const set = CT.all.filter(w => ids.includes(w.id) && six.includes(w.t)).map(toItem);
    if (set.length >= 4 && new Set(set.map(w => w.cat)).size >= 2) { scoped = true; WORDS.length = 0; set.forEach(w => WORDS.push(w)); }
  } catch(e) { /* never break the game */ }
})();

/* bins per level: 2 (LV1-2) → 3 (LV3-5) → 4 (LV6-8) */
let TOPIC = CT.asked('category-conveyor');
const BINS = [
  ['animals','food'],
  ['transport','home'],
  ['animals','food','transport'],
  ['clothing','home','food'],
  ['animals','transport','clothing'],
  ['food','colors','animals','home'],
  ['colors','food','transport','clothing'],
  ['animals','colors','home','food'],
];
const MAX_LV = 8;
/* how many of the words ride in closed boxes: none in level 1, half in level 2, most in level 3, then all */
const BOXED = [0, 0.5, 0.75, 1, 1, 1, 1, 1];
const byEar = () => S.level > 1;
/* a topic run: the topic in every level, against the topics it is clearly told apart from (far ones first) */
function topicBins(t){
  const p = CT.partners(t).filter(x => CT.sort(x).length >= 8);
  return [[t,p[0]],[t,p[1]],[t,p[0],p[2]],[t,p[1],p[3]],[t,p[2],p[3]],[t,p[0],p[1],p[2]],[t,p[1],p[2],p[3]],[t,p[0],p[2],p[3]]];
}
let LEVEL_BINS = BINS;
/* 24 pictures per bin and run are plenty; the next run takes others (the whole list would be a big download) */
let RUN = {};
function newRun(){
  LEVEL_BINS = TOPIC ? topicBins(TOPIC) : BINS; RUN = {};
  for(const c of new Set(LEVEL_BINS.flat())){ const ws = WORDS.filter(w => w.cat === c); RUN[c] = CT.shuffle(ws.filter(w => !w.tricky)).slice(0,24).concat(ws.filter(w => w.tricky)); }
}
newRun();

/* ---------------- helpers ---------------- */
const $ = id => document.getElementById(id);
const rnd = (a,b) => a + Math.random()*(b-a);
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const FONT = "Fredoka,'Fredoka F','Trebuchet MS',sans-serif", INK = '#18203a', PAGE = '#FFD23F';
const NOW = () => window.CDE_NOW ? CDE_NOW() : performance.now();   // stands still while the game is paused (next-game.js)
const RM = (() => { try { return matchMedia('(prefers-reduced-motion:reduce)').matches; } catch(e){ return false; } })();

/* ---------------- audio (WebAudio, zero assets) + speech ---------------- */
let AC = null, muted = false;
function ac(){ if(!AC){ try { AC = new (window.AudioContext||window.webkitAudioContext)(); } catch(e){} } return AC; }
function beep(freq, dur=0.12, type='sine', gain=0.15, slideTo=null){
  if(muted) return; const a = ac(); if(!a) return;
  try{
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = freq;
    if(slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, a.currentTime+dur);
    g.gain.value = gain; g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime+dur);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime+dur);
  }catch(e){}
}
function chord(base){ [0,4,7,12].forEach((s,i)=>setTimeout(()=>beep(base*Math.pow(2,s/12),0.15,'triangle',0.11), i*45)); }
function buzz(){ beep(120,0.28,'sawtooth',0.16,70); }
/* guarded speech — speaks the word as it enters the active zone.
   Only speaks once TTS voices are actually available (they load async in
   Chrome; environments with no voices, e.g. headless, must never call
   speak() — it can stall the main thread there). */
let voicesReady = false;
try{
  const ss = window.speechSynthesis;
  if(ss && typeof SpeechSynthesisUtterance !== 'undefined'){
    const chk = () => { try{ voicesReady = ss.getVoices().length > 0; }catch(e){} };
    chk();
    if(ss.addEventListener) ss.addEventListener('voiceschanged', chk);
  }
}catch(e){}
function speak(txt){
  if(muted) return;
  if(window.cdeSay) return window.cdeSay(txt, () => tts(txt)); else tts(txt);
}
/* a closed box says its word. Nothing to hear → the word is printed on it: sound off (see drawBox), no clip and no device voice,
   a browser that blocks sound, or a line so slow that nothing has come after 1.2 s */
function sayBox(it){
  it.sayAt = NOW();
  if(muted) return;
  const print = () => { it.print = true; };
  if(!window.cdeSay){ if(!tts(it.w.en, print)) print(); return; }
  const clip = window.cdeSay(it.w.en, () => { if(!tts(it.w.en, print)) print(); }, null, print);
  if(clip) setTimeout(() => { if(clip.readyState < 3) print(); }, 1200);
}
function tts(txt, failed){
  if(!voicesReady) return false;
  try{
    /* same guard as the site's land-beacon.js: automation (incl. headless
       browsers) must not reach the TTS engine — it can stall the page there */
    if(navigator.webdriver) return false;
    const u = new SpeechSynthesisUtterance(txt);
    u.lang = 'en-US'; u.rate = 0.95; u.volume = 1;
    if(failed) u.onerror = e => { if(!e || (e.error !== 'canceled' && e.error !== 'interrupted')) failed(); };
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
    return true;
  }catch(e){ return false; }
}

/* ---------------- best-score persistence ---------------- */
const AKEY = 'cde_arcade', AID = 'category-conveyor';
function readBest(){ try { return (JSON.parse(localStorage.getItem(AKEY)||'{}')[AID]||{}).best||0; } catch(e){ return 0; } }
function writeBest(b){ try { const all = JSON.parse(localStorage.getItem(AKEY)||'{}')||{}; all[AID] = {best:b}; localStorage.setItem(AKEY, JSON.stringify(all)); } catch(e){} }

/* ---------------- image cache ---------------- */
const IMGS = new Map();
function img(id){
  let m = IMGS.get(id);
  if(!m){
    m = new window.Image();
    m.src = '/images/' + id + '.webp';
    IMGS.set(id, m);
  }
  return m;
}
function preloadCats(cats){ for(const c of cats) for(const w of RUN[c]||[]) img(w.id); }

/* ---------------- state ---------------- */
const S = {
  screen:'menu', playing:false,
  items:[], parts:[], flights:[], again:[], boxShare:0,
  shake:0, beltOff:0,
  score:0, best:readBest(), runStartBest:0, met:{},
  shields:3, level:1, streak:0, combo:0, fastStreak:0, sortedInLevel:0,
  speedMul:1, spawnT:0, spawnInt:3.6,
  sorted:0, lastWordId:null, lastOk:false,
};
let nextId = 1;

function bins(){ return LEVEL_BINS[clamp(S.level,1,MAX_LV)-1]; }

/* ---------------- canvas ---------------- */
const cv = $('cv'), ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;
function resize(){
  DPR = Math.min(2, window.devicePixelRatio||1);
  W = cv.clientWidth; H = cv.clientHeight;
  cv.width = W*DPR; cv.height = H*DPR;
  ctx.setTransform(DPR,0,0,DPR,0,0);
}
window.addEventListener('resize', resize);
function geo(){
  const beltY = clamp(H*0.60, 90, H-46);
  const zoneW = clamp(W*0.26, 110, 220);
  const zx = W/2 - zoneW/2;
  return { beltY, beltL:6, beltR:W-6, zone:{x0:zx, x1:zx+zoneW} };
}
const CARD_W = 92, CARD_H = 104;

/* ---------------- spawning ---------------- */
function pickWord(){
  const bs = bins();
  const trickyOK = !TOPIC && S.level >= 6 && bs.includes('food') && bs.includes('colors');
  const from = cs => cs.flatMap(c => RUN[c]||[]).filter(w => w.id !== S.lastWordId && (trickyOK || !w.tricky) && (scoped || !byEar() || clear(w)));   // the learner's own words all come, the unclear ones as open pictures
  /* first the bin, then the word: a big topic must not fill the belt; the chosen topic gets half of the words */
  let pool = from([TOPIC && Math.random() < 0.5 ? TOPIC : bs[Math.floor(Math.random()*bs.length)]]);
  if(!pool.length) pool = from(bs);
  if(trickyOK && Math.random() < 0.28){
    const tp = from(bs).filter(w => w.tricky);
    if(tp.length) pool = tp;
  }
  if(!pool.length) pool = WORDS.filter(w => bs.includes(w.cat));
  if(!pool.length) pool = ALL_WORDS.filter(w => bs.includes(w.cat));   // scoped ?words= set has none of this level's bins
  if(S.level === 2){                                            // the first level by ear: the easy words first, each once before one comes again
    const fresh = pool.filter(w => !S.met[w.id]), l = fresh.length ? fresh : pool, lv = Math.min(...l.map(w => w.lv));
    pool = l.filter(w => w.lv === lv);
  }
  const w = pool[Math.floor(Math.random()*pool.length)];
  S.lastWordId = w.id; if(S.level === 2) S.met[w.id] = 1;
  return w;
}
function spawn(){
  const back = S.again.shift();                                // a missed one comes round first
  if(back){ Object.assign(back, { x:-CARD_W/2, yOff:0, vy:0, spoken:false, zoneAt:0, bounceGlow:0 }); S.items.push(back); return; }
  const w = pickWord();
  img(w.id); // warm the image
  let closed = false;
  if(!w.open && clear(w)){ S.boxShare += BOXED[clamp(S.level,1,MAX_LV)-1]; if(S.boxShare >= 1){ S.boxShare -= 1; closed = true; } }
  if(closed && !muted && window.cdePreload) window.cdePreload([w.en]);   // the word is ready when the box arrives
  S.items.push({ id:nextId++, w, x:-CARD_W/2, yOff:0, vy:0, spoken:false, zoneAt:0, bounceGlow:0, closed, misses:0 });
}

/* the sortable target: frontmost item whose center is inside the active zone
   (plus a small hidden grace window past the zone, kind to slow reactions) */
function activeItem(){
  const g = geo();
  const grace = 38;
  let best = null;
  for(const it of S.items) if(it.x >= g.zone.x0 && it.x <= g.zone.x1 + grace && (!best || it.x > best.x)) best = it;
  return best;
}

/* ---------------- bin tap ---------------- */
function tapBin(cat){
  if(S.screen !== 'play' || !S.playing) return;
  ac();
  const el = $('bin-'+cat);
  const f = activeItem();
  if(!f){
    beep(240,0.07,'square',0.07);
    setFeedback(CDE_IC('hourglass')+' '+L10N(byEar()?'waitBox':'wait'), 'var(--dim)');
    return;
  }
  if(f.w.cat === cat){
    correct(f, el);
  } else {
    wrong(f, cat, el);
  }
  S.lastOk = (f.w.cat === cat);
  updateHUD();
}

function correct(f, el){
  /* word memory (public/word-mem.js): first-try result per word */ if(window.CDE_WORD) CDE_WORD(f.w.id, !f.wmMiss);
  const g = geo();
  const react = f.zoneAt ? (NOW()-f.zoneAt)/1000 : 9;
  const second = byEar() && f.misses > 0;                      // the round after a miss: sorted, but no proof of knowing the word
  const fast = react < 3.0 && !second;
  S.sorted++; if(!second){ S.streak++; S.combo++; S.sortedInLevel++; }
  const pts = second ? 5 : Math.round(10 * (1 + 0.15*Math.min(S.streak,20)) * (fast?1.5:1));
  S.score += pts;
  if(S.score > S.best){ S.best = S.score; writeBest(S.best); }
  S.items = S.items.filter(x => x !== f);
  /* hop-into-the-bin flight */
  const r = el ? el.getBoundingClientRect() : null, c = cv.getBoundingClientRect();
  const tx = r ? (r.left + r.width/2 - c.left) : f.x, ty = r ? (H + 40) : H + 40;
  S.flights.push({ w:f.w, sx:f.x, sy:g.beltY + f.yOff, tx, ty, t:0, dur:0.45, hold:f.closed ? 0.75 : 0, opens:!!f.closed });   // a box opens first: here is what you heard
  S.parts.push({ txt:'+'+pts, x:f.x, y:g.beltY-70, vx:0, vy:-46, life:0.9, max:0.9, color:INK });
  burst(f.x, g.beltY, 20, '#16a34a', 5, 0.8);
  chord(392); shakeIt(Math.min(4 + S.combo, 12));
  if(el){ el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  const cc = CATS[f.w.cat];
  setFeedback(CDE_IC('circle-check')+' ' + CDE_IC(cc.icon) + ' ' + enWord(f.w.en) + (window.CDE_LANG==='he'?' ← ':' → ') + binName(cc) + ' · <bdi dir="ltr">+' + pts + '</bdi>', 'var(--grn)');
  if(!second && S.combo >= 5 && S.combo % 5 === 0) toast('◈ ' + L10N('combo') + ' <bdi dir="ltr">×' + S.combo + '</bdi> ◈');
  /* two-way adaptive: 4 fast correct sorts in a row → faster belt + next level */
  if(second){ /* counts for the score only */ }
  else if(fast){ S.fastStreak++; if(S.fastStreak >= 4){ S.fastStreak = 0; levelUp(); } }
  else S.fastStreak = 0;
  if(S.playing && S.sortedInLevel >= 10) levelUp(); // accurate-but-slow players still ramp
}

/* the name of a bin in a message: English from level 2 on */
function binName(cc){ return byEar() ? enWord(cc.en) : cc.name; }
function buzzBin(el){ if(el){ el.classList.remove('buzz'); void el.offsetWidth; el.classList.add('buzz'); } }
/* a wrong bin from level 2 on. First: no answer, the box (or picture) comes round once more and says its word again.
   Second: opened(). No shield is lost. */
function missed(f, el){
  const g = geo(), again = !f.misses++;
  S.items = S.items.filter(x => x !== f);
  S.sortedInLevel = Math.max(0, S.sortedInLevel - 2);
  beep(200,0.16,'sine',0.12,150); buzzBin(el);
  if(again){
    f.print = true;                                            // heard once already: the second time it can be read as well
    S.again.push(f);
    S.flights.push({ w:f.w, closed:f.closed, print:true, sx:f.x, sy:g.beltY + f.yOff, tx:-CARD_W, ty:g.beltY - 30, t:0, dur:0.7, hold:0, back:true });
    setFeedback(CDE_IC('repeat')+' ' + L10N('again1'), 'var(--ink)');
    return;
  }
  opened(f);
}
/* the box opens, the right bin is marked and the word rides there by itself */
function opened(f){
  if(window.CDE_WORD) CDE_WORD(f.w.id, false);
  const g = geo(), cc = CATS[f.w.cat], right = $('bin-'+f.w.cat);
  const r = right ? right.getBoundingClientRect() : null, c = cv.getBoundingClientRect();
  S.flights.push({ w:f.w, sx:Math.min(f.x, W - CARD_W*0.7), sy:g.beltY + f.yOff, tx:r ? r.left + r.width/2 - c.left : f.x, ty:H + 40, t:0, dur:0.7, hold:1.7, opens:!!f.closed });
  if(right){ right.classList.add('hint'); setTimeout(() => right.classList.remove('hint'), 2400); }
  const home = window.CDE_LANG === 'en' ? '' : ' (' + cc.name + ')';
  setFeedback(CDE_IC('package')+' ' + say10n(f.w.tricky==='fruit' ? 'trickyFruit' : f.w.tricky ? 'trickyColor' : 'opened', { w:enWord(f.w.en), i:CDE_IC(cc.icon), c:enWord(cc.en) + home }), 'var(--ink)');
}

function wrong(f, cat, el){
  f.wmMiss = true;
  S.streak = 0; S.combo = 0; S.fastStreak = 0;
  S.speedMul = Math.max(0.6, S.speedMul*0.93);               // rubber-band down
  if(byEar()) return missed(f, el);
  /* the bin bounces it out: hop + buzz, item continues on the belt */
  f.vy = RM ? 0 : -240; f.bounceGlow = 0.9;
  f.x = Math.max(CARD_W/2, f.x - 34);                        // knocked back a little
  buzz(); shakeIt(8);
  buzzBin(el);
  const right = $('bin-'+f.w.cat);
  if(right){ right.classList.add('hint'); setTimeout(()=>right.classList.remove('hint'), 1400); }
  const cc = CATS[f.w.cat];
  const o = { w:enWord(f.w.en), a:article(cc.name), c:'<b>' + (window.CDE_LANG==='en' ? cc.name.toUpperCase() : cc.name) + '</b>', i:CDE_IC(cc.icon) };
  const msg = f.w.tricky ? CDE_IC(cc.icon) + ' ' + say10n(f.w.tricky==='fruit' ? 'trickyFruit' : 'trickyColor', o)
    : CDE_IC('circle-x') + ' ' + say10n('wrongBin', o);
  setFeedback(msg, 'var(--red)');
  const g = geo();
  burst(f.x, g.beltY, 14, '#ef4444', 5, 0.7);
}
function article(n){ return /^[AEIOU]/i.test(n) ? 'an' : 'a'; }

/* from level 2: nobody was sure in time. The first time it comes round again as it was: still closed, still worth full points, and for a
   child who has listened again nothing changes at all (streak, belt). The second time it opens, when the child has listened again or
   tried a bin; a word nobody touched is lost. */
function rodeOut(f){
  f.rides = (f.rides||0) + 1;
  if(f.rides > 1 && !f.asked && !f.misses) return slipped(f);
  S.items = S.items.filter(x => x !== f);
  if(!f.asked){ S.fastStreak = 0; S.speedMul = Math.max(0.6, S.speedMul*0.93); }
  if(f.rides === 1 && !f.misses){ S.again.push(f); setFeedback(CDE_IC('repeat')+' ' + L10N(f.closed ? 'neutralBox' : 'neutral'), 'var(--ink)'); return; }
  f.wmMiss = true; S.streak = 0; S.combo = 0; S.fastStreak = Math.max(0, S.fastStreak - 1); opened(f);
}
/* item slipped off the end unsorted → shield loss */
function slipped(f){
  if(window.CDE_WORD) CDE_WORD(f.w.id, false);
  S.items = S.items.filter(x => x !== f);
  S.shields--; S.streak = 0; S.combo = 0; S.fastStreak = 0;
  S.speedMul = Math.max(0.6, S.speedMul*0.9);
  const g = geo();
  burst(W-30, g.beltY, 24, '#ef4444', 6, 1);
  buzz(); shakeIt(12);
  const cc = CATS[f.w.cat];
  setFeedback(CDE_IC('wind')+' ' + say10n('slipped', { w:enWord(f.w.en), i:CDE_IC(cc.icon), c:byEar() ? enWord(cc.en) : '<b>' + cc.name + '</b>' }), 'var(--red)');
  updateHUD();
  if(S.shields <= 0) gameOver();
}

/* ---------------- levels ---------------- */

/* play-depth beacon (cde_learn channel) — same guards as land-beacon.js:
   automation (navigator.webdriver) and owner devices (cde_internal) never count */
function learnBeacon(ev){
  try{
    if(navigator.webdriver) return;
    if(localStorage.getItem('cde_internal')==='1') return;
    var l = 'en'; try { var sl = localStorage.getItem('cde_lang'); if (['he','es','ar'].indexOf(sl) >= 0) l = sl; } catch(e) {}
    if(navigator.sendBeacon) navigator.sendBeacon('/api/land', JSON.stringify({batch:[{e:ev,i:'category-conveyor'}], l:l}));
  }catch(e){}
}
learnBeacon('g_open'); /* per-game opens (cde_land only knows the 'games' class) */

function levelUp(){
  if(!S.playing) return;
  S.sortedInLevel = 0; S.fastStreak = 0;
  S.speedMul = Math.min(3.2, S.speedMul*1.12);
  S.spawnInt = Math.max(1.7, S.spawnInt*0.92);
  if(S.level < MAX_LV){
    S.level++;
    const g = geo();
    for(const it of S.items) burst(it.x, g.beltY, 12, INK, 5, 0.7);
    S.items.length = 0; S.again.length = 0; S.boxShare = 0.5; S.met = {}; S.spawnT = 0.6;                      // sweep the belt — new bins
    renderBins(); preloadCats(bins());
    toast(CDE_IC('zap')+' ' + L10N('lv','LV ') + S.level + ' — ' + (bins().length) + L10N('bins',' BINS!'));
    learnBeacon('g_lvl');
    if(window.CDE_LEVEL) CDE_LEVEL({game:'category-conveyor',level:S.level-1});
  } else {
    toast(L10N('fasterBelt',CDE_IC('zap')+' FASTER BELT!'));
  }
  chord(523); shakeIt(6); updateHUD();
}

function gameOver(){
  S.playing = false;
  learnBeacon('g_cmp');
  try{ if(window.speechSynthesis) window.speechSynthesis.cancel(); }catch(e){}
  const isBest = S.score > 0 && S.score > S.runStartBest;
  $('overCard').innerHTML =
    L10N('lbScore',CDE_IC('star')+' Score') + ' <b>' + S.score + '</b>' +
    (isBest ? ' · <span class="newbest">' + L10N('lbNewBest',CDE_IC('star')+' NEW BEST!') + '</span>' : ' · ' + L10N('lbBest','best') + ' <b>' + S.best + '</b>') +
    '<br>' + L10N('lbSorted',CDE_IC('package')+' Sorted') + ' <b>' + S.sorted + '</b> ' + L10N('lbWords','words') + ' · ' + L10N('lbReached','reached') + ' <b><bdi>' + L10N('lvEnd','LV ') + S.level + '</bdi></b>';
  show('over');
  // a good run (level 3+ or a new best) → the next game leads; else play again
  if(window.CDE_END) CDE_END({game:'category-conveyor',again:$('againBtn'),good:S.level>=3||isBest,hide:[$('overHome')]});
  beep(140,0.5,'sawtooth',0.16,60);
}

/* ---------------- physics / loop ---------------- */
function update(dt){
  const g = geo();
  S.spawnT += dt;
  const maxOn = S.level <= 2 ? 2 : S.level <= 5 ? 3 : 4;
  const entryClear = !S.items.some(it => it.x < CARD_W + 24);
  if(S.items.length === 0 && S.spawnT >= (S.again.length ? 0.9 : 0.5)){ spawn(); S.spawnT = 0; }
  else if(S.items.length < maxOn && entryClear && S.spawnT >= S.spawnInt){ spawn(); S.spawnT = 0; }

  const v = W * 0.085 * S.speedMul * (RM ? 0.6 : 1);         // reduced motion: slower belt
  S.beltOff = (S.beltOff + v*dt) % 26;
  for(const it of S.items){
    it.x += v*dt;
    /* bounce physics after a wrong bin */
    if(it.vy !== 0 || it.yOff !== 0){
      it.vy += 900*dt; it.yOff += it.vy*dt;
      if(it.yOff > 0){ it.yOff = 0; it.vy = 0; }
    }
    if(it.bounceGlow > 0) it.bounceGlow -= dt;
    /* entering the active zone: speak the word once */
    if(!it.spoken && it.x >= g.zone.x0){
      it.spoken = true; it.zoneAt = NOW();
      if(it.closed) sayBox(it); else speak(it.w.en);
    }
  }
  for(const it of [...S.items]) if(it.x - CARD_W/2 > g.beltR) (byEar() ? rodeOut : slipped)(it);
  if(!S.playing) return;

  for(const f of S.flights){ f.t += dt; }
  S.flights = S.flights.filter(f => f.t < f.dur + f.hold);
  for(const p of S.parts){ p.x += p.vx*dt; p.y += p.vy*dt; if(!p.txt) p.vy += 150*dt; p.life -= dt; }
  S.parts = S.parts.filter(p => p.life > 0);
  S.shake *= Math.pow(0.0004, dt); if(S.shake < 0.3) S.shake = 0;
}
function burst(x,y,n,c,sp=5,lf=1){
  for(let i=0;i<n;i++){
    const a = Math.random()*Math.PI*2, s = rnd(35,70)*sp/4;
    S.parts.push({ x, y, vx:Math.cos(a)*s, vy:Math.sin(a)*s, life:rnd(0.4,1)*lf, max:lf, color:c, r:rnd(2,4.5) });
  }
}
function shakeIt(v){ if(RM) return; S.shake = Math.max(S.shake, v); }

/* ---------------- render ---------------- */
function roundRect(x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
}
function render(dt){
  ctx.fillStyle = PAGE; ctx.fillRect(0,0,W,H);
  ctx.save(); ctx.direction = 'ltr';
  if(S.shake > 0.2) ctx.translate(rnd(-S.shake,S.shake), rnd(-S.shake,S.shake));
  if(S.screen === 'play'){
    const g = geo();
    drawZone(g);
    drawBelt(g);
    for(const it of S.items) (it.closed ? drawBox : drawCard)(it.x, g.beltY + it.yOff, it.w, it.bounceGlow > 0, isActive(it,g), it);
    for(const f of S.flights){
      if(f.t < f.hold){                                        // the open box: its picture a little larger, standing still
        const k = RM ? 1 : Math.min(1, f.t/0.22), sc = (0.75 + 0.25*k) * 1.15;
        ctx.save(); ctx.translate(f.sx, f.sy - 14*k); ctx.scale(sc, sc);
        if(f.opens) drawOpenBox(); drawCard(0, f.opens ? -16*k : 0, f.w, false, true); ctx.restore(); continue;
      }
      const k = (f.t-f.hold)/f.dur, e = k*k;
      const x = f.sx + (f.tx-f.sx)*e, y = f.sy + (f.ty-f.sy)*e - Math.sin(k*Math.PI)*46;
      ctx.save(); ctx.globalAlpha = 1-k*0.5;
      const sc = f.back ? 1 : 1-k*0.55;
      ctx.translate(x,y); ctx.scale(sc,sc); ctx.translate(-x,-y);
      (f.closed ? drawBox : drawCard)(x, y, f.w, false, false, f);
      ctx.restore();
    }
  }
  drawParts();
  ctx.restore();
}
function isActive(it,g){ return it.x >= g.zone.x0 && it.x <= g.zone.x1; }
function drawZone(g){
  const y = g.beltY, x0 = g.zone.x0, w = g.zone.x1-g.zone.x0;
  const ph = RM ? 0.5 : (Math.sin(performance.now()/380)+1)/2;
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,' + (0.45+ph*0.25) + ')';
  roundRect(x0, y-CARD_H/2-26, w, CARD_H+62, 18); ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3; ctx.setLineDash([8,6]); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = INK; ctx.font = '600 17px ' + FONT; ctx.textAlign = 'center';
  ctx.fillText('↓ ' + L10N('sortNow') + ' ↓', x0+w/2, y-CARD_H/2-32);
  ctx.restore();
}
function drawBelt(g){
  const y = g.beltY + CARD_H/2, bx = g.beltL, bw = g.beltR-bx;
  ctx.fillStyle = INK;
  roundRect(bx, y-4, bw, 26, 10); ctx.fill();
  
  ctx.save(); roundRect(bx+2, y-2, bw-4, 22, 8); ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 3;
  for(let x = bx-26+S.beltOff; x < bx+bw+26; x += 26){
    ctx.beginPath(); ctx.moveTo(x, y-4); ctx.lineTo(x-9, y+24); ctx.stroke();
  }
  ctx.restore();
  /* end-of-belt danger edge */
  const grd = ctx.createLinearGradient(g.beltR-46,0,g.beltR,0);
  grd.addColorStop(0,'rgba(239,68,68,0)'); grd.addColorStop(1,'rgba(239,68,68,.30)');
  ctx.fillStyle = grd; ctx.fillRect(g.beltR-46, y-CARD_H-10, 46, CARD_H+36);
  ctx.strokeStyle = 'rgba(239,68,68,.85)'; ctx.lineWidth = 3; ctx.setLineDash([8,6]);
  ctx.beginPath(); ctx.moveTo(g.beltR-2, y-CARD_H-6); ctx.lineTo(g.beltR-2, y+22); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#ef4444'; ctx.font = '600 24px ' + FONT; ctx.textAlign = 'center';
  ctx.fillText('!', g.beltR-16, y-CARD_H-14);
}
function drawCard(x, y, w, glowRed, active){
  const cw = CARD_W, chh = CARD_H, x0 = x-cw/2, y0 = y-chh/2;
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = glowRed ? '#ef4444' : (active ? INK : '#fff');
  ctx.lineWidth = active ? 3.5 : 2;
  ctx.shadowColor = glowRed ? '#ef4444' : 'rgba(24,32,58,.25)';
  ctx.shadowBlur = active ? 16 : 7;
  roundRect(x0, y0, cw, chh, 12); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  const im = img(w.id), pad = 8, iw = cw-pad*2, ih = chh-34;
  if(im.complete && im.naturalWidth > 0){
    const s = Math.min(iw/im.naturalWidth, ih/im.naturalHeight);
    const dw = im.naturalWidth*s, dh = im.naturalHeight*s;
    ctx.drawImage(im, x-dw/2, y0+pad+(ih-dh)/2, dw, dh);
  } else {
    ctx.fillStyle = '#e2e8f0';
    roundRect(x0+pad, y0+pad, iw, ih, 8); ctx.fill();
    ctx.fillStyle = '#94a3b8'; ctx.font = '600 22px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('…', x, y0+pad+ih/2);
    ctx.textBaseline = 'alphabetic';
  }
  /* the English word, labeled beneath the photo */
  ctx.fillStyle = INK;
  let fs = 18;
  ctx.font = '600 ' + fs + 'px ' + FONT;
  while(fs > 9 && ctx.measureText(w.en).width > cw-10){ fs--; ctx.font = '600 ' + fs + 'px ' + FONT; }
  ctx.textAlign = 'center';
  ctx.fillText(w.en, x, y0+chh-9);
  ctx.restore();
}
/* a closed box: a loudspeaker on it, sound waves while it speaks; the word on a white label when there is no sound */
const BOX = '#D99A55', LID = '#E9B473', DEEP = '#B97836';
function drawBox(x, y, w, glowRed, active, it){
  const cw = CARD_W, chh = CARD_H-8, x0 = x-cw/2, y0 = y-CARD_H/2+8;
  ctx.save();
  ctx.shadowColor = 'rgba(24,32,58,.25)'; ctx.shadowBlur = active ? 16 : 7;
  ctx.fillStyle = BOX; roundRect(x0, y0, cw, chh, 12); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = LID; roundRect(x0-4, y0-4, cw+8, 26, 9); ctx.fill();
  ctx.fillStyle = DEEP; ctx.fillRect(x-9, y0-4, 18, 26);
  if(active){ ctx.strokeStyle = INK; ctx.lineWidth = 3.5; roundRect(x0-4, y0-4, cw+8, chh+4, 12); ctx.stroke(); }
  const text = muted || (it && it.print), cy = y0 + (text ? 40 : 58);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, cy, text ? 15 : 23, 0, 7); ctx.fill();
  drawSpeaker(x, cy, text ? 0.62 : 1, !muted && it && it.sayAt && NOW()-it.sayAt < 900);
  if(text){
    ctx.fillStyle = '#fff'; roundRect(x0+4, y0+chh-34, cw-8, 28, 7); ctx.fill();
    ctx.fillStyle = INK; let fs = 19; ctx.font = '600 ' + fs + 'px ' + FONT;
    while(fs > 9 && ctx.measureText(w.en).width > cw-16){ fs--; ctx.font = '600 ' + fs + 'px ' + FONT; }
    ctx.textAlign = 'center'; ctx.fillText(w.en, x, y0+chh-14);
  }
  ctx.restore();
}
function drawSpeaker(x, y, k, loud){
  ctx.save(); ctx.translate(x-3*k, y); ctx.scale(k, k);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(-11,-5); ctx.lineTo(-5,-5); ctx.lineTo(3,-12); ctx.lineTo(3,12); ctx.lineTo(-5,5); ctx.lineTo(-11,5); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(4, 0, 7, -0.8, 0.8); ctx.stroke();
  if(loud){ ctx.beginPath(); ctx.arc(4, 0, 12.5, -0.8, 0.8); ctx.stroke(); }
  ctx.restore();
}
/* the lower half of an open box, behind the picture that comes out of it; drawn around 0,0 */
function drawOpenBox(){
  const cw = CARD_W+10;
  ctx.fillStyle = LID; ctx.beginPath(); ctx.moveTo(-cw/2, 14); ctx.lineTo(-cw/2-16, 2); ctx.lineTo(-cw/2-4, 30); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cw/2, 14); ctx.lineTo(cw/2+16, 2); ctx.lineTo(cw/2+4, 30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = BOX; roundRect(-cw/2, 10, cw, CARD_H/2, 10); ctx.fill();
}
function drawParts(){
  for(const p of S.parts){
    ctx.globalAlpha = clamp(p.life/p.max, 0, 1);
    if(p.txt){ ctx.fillStyle = p.color; ctx.font = '600 20px ' + FONT; ctx.textAlign = 'center'; ctx.fillText(p.txt, p.x, p.y); }
    else { ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
}

let lastTS = 0;
function loop(ts){
  const dt = Math.min(0.05, (ts-lastTS)/1000) || 0.016; lastTS = ts;
  if(S.playing && S.screen === 'play') update(dt);
  render(dt);
  requestAnimationFrame(loop);
}

/* ---------------- HUD / feedback / bins / screens ---------------- */
function updateHUD(){
  $('shieldPill').innerHTML = CDE_IC('shield').repeat(Math.max(0,S.shields)) + '<span style="opacity:.3">' + CDE_IC('shield').repeat(Math.max(0, 3-S.shields)) + '</span>';
  $('scorePill').innerHTML = CDE_IC('star')+' ' + S.score + (S.best > 0 ? '<span class="best"> · ' + L10N('lbBest','best') + ' ' + S.best + '</span>' : '');
  $('levelPill').innerHTML = CDE_IC('zap')+' ' + L10N('lv','LV ') + S.level;
}
const neutral = () => L10N(byEar() ? 'neutralBox' : 'neutral');
/* Hebrew sentences and counters read right to left (the page itself stays ltr) */
if(window.CDE_LANG==='he') ['feedback','combo','scorePill','levelPill'].forEach(id => { $(id).dir = 'rtl'; });
let fbT = null;
function setFeedback(msg, col){
  const e = $('feedback');
  e.innerHTML = msg; e.style.color = col || 'var(--dim)';
  clearTimeout(fbT);
  fbT = setTimeout(() => { if(S.screen === 'play' && S.playing){ e.innerHTML = neutral(); e.style.color = 'var(--dim)'; } }, 2800);
}
let toastT = null;
function toast(msg){
  const e = $('combo');
  e.innerHTML = msg; e.style.opacity = 1;
  clearTimeout(toastT); toastT = setTimeout(() => { e.style.opacity = 0; }, 1000);
}
function renderBins(){
  const el = $('bins');
  el.innerHTML = ''; el.setAttribute('data-n', bins().length); el.classList.remove('home');
  const tr = $('binTr'); tr.hidden = !byEar() || window.CDE_LANG === 'en'; tr.setAttribute('aria-pressed', 'false');
  for(const cat of bins()){
    const c = CATS[cat], b = document.createElement('button');
    b.type = 'button'; b.className = 'bin'; b.id = 'bin-'+cat;
    b.setAttribute('aria-label', say10n('sortInto', { c:byEar() ? c.en : c.name }));
    const be = document.createElement('span'); be.className = 'be'; be.innerHTML = CDE_IC(c.icon);
    const bn = document.createElement('span'); bn.className = 'bn'; bn.textContent = byEar() ? c.en : c.name;
    b.appendChild(be); b.appendChild(bn);
    if(byEar()){
      bn.lang = 'en'; bn.dir = 'ltr';
      if(window.CDE_LANG !== 'en'){ const bh = document.createElement('span'); bh.className = 'bh'; bh.lang = window.CDE_LANG; bh.textContent = c.name; b.appendChild(bh); }
    }
    b.addEventListener('click', () => tapBin(cat));
    el.appendChild(b);
  }
}
const screens = ['menu','over'];
function show(s){
  S.screen = s === 'play' ? 'play' : s;
  screens.forEach(x => $(x).classList.toggle('show', x === s));
  resize();
}

/* ---------------- lifecycle ---------------- */
function start(){
  Object.assign(S, {
    playing:true, items:[], parts:[], flights:[], again:[], boxShare:0, shake:0, beltOff:0,
    score:0, shields:3, level:1, streak:0, combo:0, fastStreak:0, sortedInLevel:0,
    speedMul:1, spawnT:0.2, spawnInt:3.6, sorted:0, met:{}, lastWordId:null, lastOk:false,
  });
  S.runStartBest = S.best; newRun();
  renderBins(); preloadCats(bins());
  show('play');
  updateHUD();
  $('feedback').innerHTML = neutral(); $('feedback').style.color = 'var(--dim)';
  ac();
}

function toggleMute(){
  muted = !muted;
  $('mute').innerHTML = muted ? CDE_IC('volume-x') : CDE_IC('volume-2');
  if(muted){ try{ if(window.speechSynthesis) window.speechSynthesis.cancel(); }catch(e){} }
}

$('startBtn').addEventListener('click', start);
CDE_WAY.topic(TOPIC);
CT.chips('category-conveyor', { after:$('startBtn'), now:TOPIC, pick(t){ TOPIC = t; CDE_WAY.topic(t); } });
$('againBtn').addEventListener('click', start);
$('mute').addEventListener('click', toggleMute);
/* the words on the bins in the home language, until the next level */
$('binTr').textContent = { he:'עברית', es:'Español' }[window.CDE_LANG] || '';
$('binTr').addEventListener('click', () => $('binTr').setAttribute('aria-pressed', String($('bins').classList.toggle('home'))));
/* a tap on a box says its word again (any box on the belt, the nearest one to the finger) */
function hear(it){ if(S.screen !== 'play' || !S.playing || !it) return; it.asked = true; if(it.closed) sayBox(it); else speak(it.w.en); }
cv.addEventListener('pointerdown', e => {
  if(S.screen !== 'play' || !S.playing || !byEar()) return;
  const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, g = geo();
  if(Math.abs(y - g.beltY) > CARD_H/2 + 24) return;
  hear(S.items.filter(it => Math.abs(it.x - x) < CARD_W/2 + 12).sort((a,b) => Math.abs(a.x-x) - Math.abs(b.x-x))[0]);
});
/* keyboard: 1-4 tap the bins left-to-right, R = say it again */
window.addEventListener('keydown', e => {
  const n = parseInt(e.key, 10);
  if((e.key === 'r' || e.key === 'R') && byEar()) hear(activeItem());
  if(n >= 1 && n <= 4 && S.screen === 'play'){ const b = bins()[n-1]; if(b) tapBin(b); }
});

const mb = $('menuBest');
if(S.best > 0){ mb.style.display = ''; mb.innerHTML = L10N('yourBest',CDE_IC('trophy')+' Your best: ') + S.best; }

/* test/debug contract (used by the Playwright verification; no gameplay shortcuts) */
window.CC = {
  start, tapBin,
  dbg: {
    get state(){ return S; },
    get screen(){ return S.screen; },
    get score(){ return S.score; },
    get shields(){ return S.shields; },
    get level(){ return S.level; },
    get sorted(){ return S.sorted; },
    bins, pickWord,
    activeCat(){ const f = activeItem(); return f ? f.w.cat : null; },
    activeWord(){ const f = activeItem(); return f ? f.w.en : null; },
    names:Object.fromEntries(Object.keys(CATS).map(k => [k, CATS[k].en])), activeItem, hear, spawnForTest:spawn,
    itemsOnBelt(){ return S.items.length; },
    solved(){ return S.lastOk; },
  },
};

updateHUD();
resize(); requestAnimationFrame(loop);

/* ---- leave-guard: during an active run the home pill needs two taps ----
   First tap arms it ("Leave game? Tap again") for 3s; second tap leaves.
   On the menu / game-over screens a single tap navigates as usual. */
(function(){
  var pill=document.getElementById('homePill');
  if(!pill) return;
  var orig=pill.textContent, armedUntil=0, timer=null;
  function inRun(){
    var m=document.getElementById('menu');
    var o=document.getElementById('over')||document.getElementById('win');
    return !!m && !m.classList.contains('show') && !(o&&o.classList.contains('show'));
  }
  pill.addEventListener('click',function(e){
    if(!inRun()) return;                 // menu / end screen: navigate normally
    if(Date.now()<armedUntil) return;    // second tap within 3s: leave
    e.preventDefault();                  // first tap: arm
    armedUntil=Date.now()+3000;
    pill.textContent=L10N('leave','Leave game? Tap again');
    pill.classList.add('leave');
    clearTimeout(timer);
    timer=setTimeout(function(){armedUntil=0;pill.textContent=orig;pill.classList.remove('leave');},3000);
  });
})();

/* chrome strings by interface language (../cde-l10n.js + ./l10n.js); d = English fallback */
function L10N(k,d){try{var v=window.CDE_T&&window.CDE_T(k);return v!=null?v:d;}catch(e){return d;}}
/* error pill: friendly reload prompt if anything throws */
(function(){var s=false;window.addEventListener('error',function(){if(s)return;s=true;try{var d=document.createElement('button');d.textContent='Oops, something broke — tap to reload';d.style.cssText='position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:2147483200;background:#ef4444;color:#fff;font:bold 14px/1.2 system-ui,sans-serif;border:none;border-radius:999px;padding:10px 16px;box-shadow:0 6px 24px rgba(0,0,0,.4);cursor:pointer;';d.onclick=function(){location.reload()};(document.body||document.documentElement).appendChild(d);}catch(e){}});})();

"use strict";
/* ============================================================
   WORD ZAPPER — hear the word, zap the picture (2026)
   Endless-survival vocabulary arcade for ChildrenDoEnglish,
   modeled on the proven "Sorting Rush" pattern:
   - real site photos (/images/<id>.webp) drift down the canvas
   - the target word shows as big text AND is spoken (en-US, 0.9)
   - tap the right picture = zap (particles + chime + combo);
     wrong picture = red flash + streak reset; from level 2 on the
     asked picture also slips down a little, and three wrong taps
     for one word cost a shield (tapping everything used to be free);
     the TARGET picture reaching the ground costs one of 3 shields;
     0 = game over. Level 1 stays without this price
   - the meaning (he / es) stands under a new word, comes late for a
     word that was right twice and stays away for one that is known;
     a miss brings it back
   - two-way adaptive: 4 fast correct → faster + more pictures +
     harder words; any miss → rubber-band down
   ============================================================ */
const rnd=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const $=id=>document.getElementById(id);
const RM=(()=>{ try{ return matchMedia('(prefers-reduced-motion:reduce)').matches; }catch(e){ return false; } })();

/* ---------------- word data (curated from the site's 342-word bank; every id has
   a real photo at /images/<id>.webp). lv: 1 easy · 2 medium · 3 harder.
   grp: visually-confusable group — two words sharing a grp never fall together. */
const WORDS=[
  /* animals */
  {id:'cat',en:'cat',he:'חתול',es:'gato',lv:1,topic:'animals'},{id:'dog',en:'dog',he:'כלב',es:'perro',lv:1,topic:'animals'},{id:'fish',en:'fish',he:'דג',es:'pez',lv:1,topic:'animals'},
  {id:'bird',en:'bird',he:'ציפור',es:'pájaro',lv:1,grp:'bird',topic:'animals'},{id:'duck',en:'duck',he:'ברווז',es:'pato',lv:1,grp:'bird',topic:'animals'},
  {id:'rabbit',en:'rabbit',he:'ארנב',es:'conejo',lv:1,topic:'animals'},{id:'horse',en:'horse',he:'סוס',es:'caballo',lv:1,topic:'animals'},{id:'cow',en:'cow',he:'פרה',es:'vaca',lv:1,topic:'animals'},
  {id:'pig',en:'pig',he:'חזיר',es:'cerdo',lv:1,topic:'animals'},{id:'bee',en:'bee',he:'דבורה',es:'abeja',lv:1,topic:'animals'},{id:'mouse',en:'mouse',he:'עכבר',es:'ratón',lv:1,topic:'animals'},
  {id:'frog',en:'frog',he:'צפרדע',es:'rana',lv:1,topic:'animals'},{id:'bear',en:'bear',he:'דוב',es:'oso',lv:1,topic:'animals'},
  {id:'elephant',en:'elephant',he:'פיל',es:'elefante',lv:2,topic:'animals'},{id:'penguin',en:'penguin',he:'פינגווין',es:'pingüino',lv:2,topic:'animals'},
  {id:'giraffe',en:'giraffe',he:"ג'ירפה",es:'jirafa',lv:2,topic:'animals'},{id:'lion',en:'lion',he:'אריה',es:'león',lv:2,topic:'animals'},{id:'turtle',en:'turtle',he:'צב',es:'tortuga',lv:2,topic:'animals'},
  /* food */
  {id:'apple',en:'apple',he:'תפוח',es:'manzana',lv:1,topic:'food'},{id:'banana',en:'banana',he:'בננה',es:'banana',lv:1,topic:'food'},{id:'bread',en:'bread',he:'לחם',es:'pan',lv:1,topic:'food'},
  {id:'milk',en:'milk',he:'חלב',es:'leche',lv:1,topic:'food'},{id:'egg',en:'egg',he:'ביצה',es:'huevo',lv:1,topic:'food'},{id:'orange',en:'orange',he:'תפוז',es:'naranja',lv:1,topic:'food'},
  {id:'cake',en:'cake',he:'עוגה',es:'pastel',lv:1,topic:'food'},{id:'cheese',en:'cheese',he:'גבינה',es:'queso',lv:1,topic:'food'},
  {id:'pizza',en:'pizza',he:'פיצה',es:'pizza',lv:2,topic:'food'},{id:'watermelon',en:'watermelon',he:'אבטיח',es:'sandía',lv:2,topic:'food'},
  {id:'carrot',en:'carrot',he:'גזר',es:'zanahoria',lv:2,topic:'food'},{id:'icecream',en:'ice cream',he:'גלידה',es:'helado',lv:2,topic:'food'},
  {id:'strawberry',en:'strawberry',he:'תות',es:'fresa',lv:3,topic:'food'},
  /* transport */
  {id:'car',en:'car',he:'מכונית',es:'carro',lv:1,topic:'transport'},{id:'bus',en:'bus',he:'אוטובוס',es:'autobús',lv:1,topic:'transport'},{id:'bicycle',en:'bicycle',he:'אופניים',es:'bicicleta',lv:1,topic:'transport'},
  {id:'airplane',en:'airplane',he:'מטוס',es:'avión',lv:1,topic:'transport'},{id:'train',en:'train',he:'רכבת',es:'tren',lv:1,topic:'transport'},{id:'truck',en:'truck',he:'משאית',es:'camión',lv:1,topic:'transport'},
  {id:'ship',en:'ship',he:'ספינה',es:'barco',lv:1,grp:'boat',topic:'transport'},{id:'boat',en:'boat',he:'סירה',es:'bote',lv:2,grp:'boat',topic:'transport'},
  {id:'helicopter',en:'helicopter',he:'מסוק',es:'helicóptero',lv:2,topic:'transport'},{id:'rocket',en:'rocket',he:'רקטה',es:'cohete',lv:3,topic:'transport'},
  /* home */
  {id:'house',en:'house',he:'בית',es:'casa',lv:1,topic:'things'},{id:'bed',en:'bed',he:'מיטה',es:'cama',lv:1,topic:'things'},{id:'chair',en:'chair',he:'כיסא',es:'silla',lv:1,topic:'things'},
  {id:'table',en:'table',he:'שולחן',es:'mesa',lv:1,topic:'things'},{id:'door',en:'door',he:'דלת',es:'puerta',lv:1,topic:'things'},
  {id:'window',en:'window',he:'חלון',es:'ventana',lv:2,topic:'things'},{id:'lamp',en:'lamp',he:'מנורה',es:'lámpara',lv:2,topic:'things'},{id:'clock',en:'clock',he:'שעון',es:'reloj',lv:2,topic:'things'},
  /* colors — one color card on screen at a time (they all look alike in shape) */
  {id:'red',en:'red',he:'אדום',es:'rojo',lv:1,grp:'color',topic:'nature'},{id:'blue',en:'blue',he:'כחול',es:'azul',lv:1,grp:'color',topic:'nature'},
  {id:'green',en:'green',he:'ירוק',es:'verde',lv:1,grp:'color',topic:'nature'},{id:'yellow',en:'yellow',he:'צהוב',es:'amarillo',lv:1,grp:'color',topic:'nature'},
  {id:'black',en:'black',he:'שחור',es:'negro',lv:1,grp:'color',topic:'nature'},{id:'white',en:'white',he:'לבן',es:'blanco',lv:1,grp:'color',topic:'nature'},
  {id:'purple',en:'purple',he:'סגול',es:'morado',lv:2,grp:'color',topic:'nature'},{id:'pink',en:'pink',he:'ורוד',es:'rosado',lv:2,grp:'color',topic:'nature'},
  /* nature */
  {id:'sun',en:'sun',he:'שמש',es:'sol',lv:1,grp:'sky',topic:'nature'},{id:'star',en:'star',he:'כוכב',es:'estrella',lv:1,grp:'sky',topic:'nature'},
  {id:'tree',en:'tree',he:'עץ',es:'árbol',lv:1,topic:'nature'},{id:'flower',en:'flower',he:'פרח',es:'flor',lv:1,topic:'nature'},{id:'rain',en:'rain',he:'גשם',es:'lluvia',lv:1,topic:'nature'},
  {id:'moon',en:'moon',he:'ירח',es:'luna',lv:1,topic:'nature'},{id:'rainbow',en:'rainbow',he:'קשת בענן',es:'arcoíris',lv:2,topic:'nature'},
  /* clothing */
  {id:'hat',en:'hat',he:'כובע',es:'sombrero',lv:1,topic:'things'},{id:'shirt',en:'shirt',he:'חולצה',es:'camisa',lv:1,topic:'things'},{id:'dress',en:'dress',he:'שמלה',es:'vestido',lv:1,topic:'things'},
  {id:'shoes',en:'shoes',he:'נעליים',es:'zapatos',lv:1,grp:'feet',topic:'things'},{id:'socks',en:'socks',he:'גרביים',es:'calcetines',lv:1,grp:'feet',topic:'things'},
  {id:'umbrella',en:'umbrella',he:'מטריה',es:'paraguas',lv:3,topic:'things'},
  /* school */
  {id:'book',en:'book',he:'ספר',es:'libro',lv:1,topic:'things'},{id:'ruler',en:'ruler',he:'סרגל',es:'regla',lv:1,topic:'things'},
  {id:'pen',en:'pen',he:'עט',es:'bolígrafo',lv:1,grp:'pen',topic:'things'},{id:'pencil',en:'pencil',he:'עיפרון',es:'lápiz',lv:2,grp:'pen',topic:'things'},
  /* toys */
  {id:'kite',en:'kite',he:'עפיפון',es:'cometa',lv:1,topic:'things'},{id:'doll',en:'doll',he:'בובה',es:'muñeca',lv:1,topic:'things'},
  {id:'balloon',en:'balloon',he:'בלון',es:'globo',lv:1,grp:'ball',topic:'things'},{id:'robot',en:'robot',he:'רובוט',es:'robot',lv:2,topic:'things'},
  /* everyday */
  {id:'cup',en:'cup',he:'כוס',es:'taza',lv:1,topic:'things'},{id:'key',en:'key',he:'מפתח',es:'llave',lv:1,topic:'things'},{id:'phone',en:'phone',he:'טלפון',es:'teléfono',lv:1,topic:'things'},
  {id:'ball',en:'ball',he:'כדור',es:'pelota',lv:1,grp:'ball',topic:'things'},
];
/* The rest of the site's word list (../word-bank.js, 12-25). The words above are the ones a run starts with when no topic is
   chosen; the others join from level 2 (tier 2 and tier 4), so the first level stays as easy as it was. In a topic run the level
   is the word's own. wide = not in the list above. */
if(window.CDE_TOPICS){
  const own={}; WORDS.forEach(w=>{ own[w.id]=w; });
  CDE_TOPICS.all.forEach(b=>{
    if(b.skip) return;
    if(own[b.id]){ own[b.id].t=b.t; own[b.id].own=b.lv; }
    else WORDS.push({id:b.id,en:b.en,he:b.he,es:b.es,lv:b.lv===1?2:3,own:b.lv,t:b.t,topic:'',wide:true});
  });
}

/* the topic Actions (12-25): 16 verbs with the drawings and recordings of Simon Says. A run of its own: all cards are drawings, so no
   picture stands out; they never come into another run. */
const ACTIONS=window.CDE_TOPICS?CDE_TOPICS.actions:[];
let scoped=false;   // ?words= is on

/* Practice-ladder scoping (2026-10-07): ?words=id,id,... restricts the pool to
   the learner's current set. Guarded: falls back to the full catalog when the
   restricted pool is too small to play well. */
(function(){
  try {
    var q = new URLSearchParams(location.search).get('words');
    if (!q) return;
    var ids = {}; q.split(',').forEach(function(id){ ids[id.trim()] = 1; });
    var filtered = WORDS.filter(function(w){ return ids[w.id]; });
    var cats = {}; filtered.forEach(function(w){ if (w.cat) cats[w.cat] = 1; });
    var catOk = !('cat' in (WORDS[0] || {})) || Object.keys(cats).length >= 2;
    if (filtered.length >= 4 && catOk) {
      WORDS.length = 0; scoped = true;
      filtered.forEach(function(w){ WORDS.push(w); });
    }
  } catch(e) { /* never break the game */ }
})();


/* ---------------- variants (C1, 2026-10-29) ----------------
   topic: all, or a topic of the word list (the table in ../game-topics.js); things = clothes, home, school and toys (old links).
   mode:  pics  = hear/read the word → zap its PHOTO (the original game)
          words = cards show English WORDS; the cue is the meaning in the
                  interface language (he/es) or the spoken word (en) → reading.
   From the menu chips or ?topic=&mode= (deep links). Counted as zv @ <mode>-<topic>. */
const OLD_TOPICS=['all','animals','food','transport','things','nature'];   // the runs that are counted as zv
const TOPICS=OLD_TOPICS.concat(window.CDE_WAY?CDE_WAY.topicsOf('word-zapper'):[]);
const inTopic=(w,t)=>t==='things'||!w.t?w.topic===t:w.t===t;
const V={ topic:'all', mode:'pics' };
(function(){ try{
  const q=new URLSearchParams(location.search);
  if(TOPICS.includes(q.get('topic'))) V.topic=q.get('topic');
  if(q.get('mode')==='words') V.mode='words';
}catch(e){} })();
let POOL=WORDS, LV=w=>w.lv;
const NOW=()=>window.CDE_NOW?CDE_NOW():performance.now();   // stands still while the game is paused (next-game.js)
function applyVariant(){
  if(V.topic==='actions'&&(scoped||!ACTIONS.length)) V.topic='all';
  if(window.CDE_WAY) CDE_WAY.topic(CDE_WAY.topicsOf('word-zapper').includes(V.topic)?V.topic:'');
  if(V.topic==='actions'){ POOL=ACTIONS; LV=w=>w.lv; return; }
  const p=V.topic==='all'?WORDS:WORDS.filter(w=>inTopic(w,V.topic));
  POOL=p.length>=6?p:WORDS;
  /* one picture style on screen (owner 11-07): a lone drawing/emoji among falling photos gives the target away, so a run
     uses the pool's photo words when there are enough (public/games/image-style.js) */
  const D=window.CDE_DRAWN||[], photos=POOL.filter(w=>D.indexOf(w.id)<0);
  if(photos.length>=6&&photos.length>=POOL.length/2) POOL=photos;
  else if(V.topic!=='all'&&POOL.length-photos.length>=6) POOL=POOL.filter(w=>D.indexOf(w.id)>=0);   // colours, numbers, feelings: all drawn
  LV=V.topic==='all'||!window.CDE_TOPICS?w=>w.lv:w=>w.own||w.lv;
}
applyVariant();
const WORDMODE=()=>V.mode==='words';

/* ---------------- image loading (real site photos) ----------------
   Only what play needs (12-22): nothing before the player acts, then the pool's easy words, then each harder level when
   it is reached. (All 82, 3.2 MB, used to load without a tap.) Two at a time in random order, so the first photos are
   ready quickly on a slow line and the set grows from there; pickWord() only ever takes a word whose photo is ready. */
const LOAD_AT_ONCE=2, LOAD_HANG_MS=8000, HEAD_START=4;
let photoQueue=[], photosOpen=0;
for(const w of WORDS.concat(ACTIONS)){ w.img=null; w.ready=false; w.broken=false; }
function loadWord(w){
  if(w.img) return;
  const im=new window.Image();
  let freed=false;
  const free=()=>{ if(freed) return; freed=true; photosOpen--; pumpPhotos(); };
  photosOpen++;
  im.decoding='async';
  im.onload=()=>{ w.ready=im.naturalWidth>0; free(); };
  im.onerror=()=>{ w.broken=true; free(); };
  setTimeout(free,LOAD_HANG_MS);                  // a request that hangs must not hold up the rest
  im.src=w.src||'/images/'+w.id+'.webp';
  w.img=im;
}
function pumpPhotos(){ while(photosOpen<LOAD_AT_ONCE&&photoQueue.length) loadWord(photoQueue.shift()); }
/* a run needs a few dozen pictures, not the whole list: at most 30 more per harder level */
function wantPhotos(maxLv,limit=maxLv>1?30:70){
  if(WORDMODE()) return;                          // word cards show no photo
  let need=POOL.filter(w=>LV(w)<=maxLv);
  if(need.length<6) need=POOL;                    // a small set (?words=) may hold few easy words, or none
  photoQueue=need.filter(w=>!w.img).map(w=>[Math.random(),w]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]).slice(0,limit);
  pumpPhotos();
}
/* head start: the first touch or key on the menu fetches a few photos while the player gets to START */
['pointerdown','keydown'].forEach(ev=>document.addEventListener(ev,()=>{ if(S.screen==='menu') wantPhotos(1,HEAD_START); },{once:true}));

/* ---------------- audio (WebAudio SFX, zero assets) ---------------- */
let AC=null, muted=false;
function ac(){ if(!AC){ try{ AC=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} } return AC; }
function beep(freq,dur=0.12,type='sine',gain=0.15,slideTo=null){
  if(muted) return; const a=ac(); if(!a) return;
  try{
    const o=a.createOscillator(), g=a.createGain();
    o.type=type; o.frequency.value=freq;
    if(slideTo) o.frequency.exponentialRampToValueAtTime(slideTo,a.currentTime+dur);
    g.gain.value=gain; g.gain.exponentialRampToValueAtTime(0.0001,a.currentTime+dur);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime+dur);
  }catch(e){}
}
function chord(base){ [0,4,7,12].forEach((s,i)=>setTimeout(()=>beep(base*Math.pow(2,s/12),0.16,'triangle',0.11), i*45)); }

/* ---------------- speech (guarded — may be silent headless / no voices) ---------------- */
let voice=null;
function pickVoice(){
  try{
    const vs=speechSynthesis.getVoices()||[];
    voice=vs.find(v=>v.lang==='en-US')||vs.find(v=>v.lang&&v.lang.indexOf('en')===0)||null;
  }catch(e){}
}
try{ if('speechSynthesis' in window){ pickVoice(); speechSynthesis.onvoiceschanged=pickVoice; } }catch(e){}
function speak(w,force){
  if(!w||(muted&&!force)) return;
  if(window.cdeSay) window.cdeSay(w.en, () => tts(w.en), w.clip); else tts(w.en);
}
function tts(text){
  try{
    if(!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u=new SpeechSynthesisUtterance(text);
    u.lang='en-US'; u.rate=0.9; u.pitch=1.05;
    if(voice) u.voice=voice;
    speechSynthesis.speak(u);
  }catch(e){}
}

/* ---------------- best-score persistence ---------------- */
const AKEY='cde_arcade', AID='word-zapper';
function readBest(){ try{ return (JSON.parse(localStorage.getItem(AKEY)||'{}')[AID]||{}).best||0; }catch(e){ return 0; } }
function writeBest(b){ try{ const all=JSON.parse(localStorage.getItem(AKEY)||'{}')||{}; all[AID]={best:b}; localStorage.setItem(AKEY,JSON.stringify(all)); }catch(e){} }

/* ---------------- state ---------------- */
const S={
  screen:'menu', playing:false,
  sprites:[], parts:[], shake:0,
  score:0, best:readBest(), runStartBest:0,
  shields:3, tier:1, streak:0, combo:0, fastStreak:0,
  speedMul:1, spawnT:0, spawnInt:2.6,
  target:null,           // current target word object
  targetAt:0,            // when it was announced (for the fast bonus)
  zapped:0,
};
let lastTargetId=null, firstRoundEver=true;

/* ---------------- canvas ---------------- */
const cv=$('cv'), ctx=cv.getContext('2d');
let W=0,H=0,DPR=1;
function resize(){ DPR=Math.min(2,window.devicePixelRatio||1); W=cv.clientWidth; H=cv.clientHeight; cv.width=W*DPR; cv.height=H*DPR; ctx.setTransform(DPR,0,0,DPR,0,0); }
window.addEventListener('resize',resize);
function geo(){
  let topInset=110;
  const tb=$('topbar');
  if(tb&&tb.classList.contains('show')){
    try{ topInset=Math.max(90,tb.getBoundingClientRect().bottom+6); }catch(e){}
  }
  const lineY=H-26;
  return {topInset, lineY, avail:Math.max(160,lineY-topInset)};
}
function cardSize(){ return clamp(Math.min(W,H)*0.22, 74, 128); }  // always ≥64px touch target

/* ---------------- word selection ---------------- */
function levelsForTier(t){ return t>=4?3 : t>=2?2 : 1; }
function onScreenIds(){ return new Set(S.sprites.map(s=>s.word.id)); }
/* two pictures that one word could fit never fall together (list: ../word-bank.js; colours one at a time in a mixed run) */
function alike(w){
  return S.sprites.some(s=>(window.CDE_TOPICS&&CDE_TOPICS.clash(s.word.id,w.id)&&!(numbersByEar()&&CDE_TOPICS.byEar(s.word.id,w.id)))||(w.grp&&w.grp===s.word.grp&&(w.grp!=='color'||V.topic!=='colors')));
}
/* the numbers topic from level 3: 13 falls beside 30 on purpose, because telling them apart is the hard thing about numbers. Only pairs
   that can be heard in our recordings (../topic-words.js, SOUND_ALIKE) */
function numbersByEar(){ return V.topic==='numbers'&&S.tier>=3&&!!window.CDE_TOPICS; }
function twinOf(w){ return numbersByEar()&&w?POOL.find(x=>x.id===CDE_TOPICS.twin(w.id))||null:null; }
function free(w){ return (WORDMODE()||w.ready)&&!w.broken&&!onScreenIds().has(w.id)&&!alike(w); }
function pickWord(opts){
  const {asTarget}=opts||{};
  if(numbersByEar()){
    const t=!asTarget&&twinOf(S.target); if(t&&free(t)) return t;                                      // the word that sounds like the asked one
    if(asTarget&&Math.random()<0.6){ const c=POOL.filter(w=>twinOf(w)&&w.id!==lastTargetId&&free(w)&&!twinOf(w).broken); if(c.length) return c[Math.floor(Math.random()*c.length)]; }
  }
  const maxLv=levelsForTier(S.tier), ids=onScreenIds();
  /* word cards need no photo; a photo card needs its image loaded */
  const ok=w=>(WORDMODE()||w.ready)&&!w.broken;
  /* progressively relax: right level → any level → (tiny ?words= sets only) a look-alike */
  const passes=[
    w=>ok(w)&&LV(w)<=maxLv&&!ids.has(w.id)&&!alike(w)&&(!asTarget||w.id!==lastTargetId),
    w=>ok(w)&&!ids.has(w.id)&&!alike(w)&&(!asTarget||w.id!==lastTargetId),
    w=>ok(w)&&!ids.has(w.id)&&(!asTarget||w.id!==lastTargetId),
  ];
  for(const pass of passes){
    const c=POOL.filter(pass);
    if(pass===passes[2]&&POOL.length>12) break;
    if(c.length) return c[Math.floor(Math.random()*c.length)];
  }
  return null;
}

/* ---------------- spawning ---------------- */
function spawnSprite(word,isTarget){
  if(!word) return null;
  const g=geo(), sz=cardSize();
  let x=rnd(sz/2+10, Math.max(sz/2+11, W-sz/2-10));
  /* try to avoid overlapping an existing card horizontally near the top */
  for(let i=0;i<8;i++){
    const clash=S.sprites.some(s=>s.y<g.topInset+sz*2.2 && Math.abs(s.x-x)<sz*1.05);
    if(!clash) break;
    x=rnd(sz/2+10, Math.max(sz/2+11, W-sz/2-10));
  }
  const slow=(firstRoundEver&&isTarget)?0.42:1;             // first picture falls slowly
  const rmMul=RM?0.72:1;                                    // reduced motion → slower drift
  const sp={ word, isTarget:!!isTarget, x, y:g.topInset+sz/2+6, size:sz,
    v:g.avail*0.052*rnd(0.9,1.15)*slow*rmMul, flashT:0, wob:rnd(0,6.28) };
  S.sprites.push(sp);
  return sp;
}

/* ---------------- how well this device knows a word (12-25) ----------------
   Right on the first try, counted since the last miss: from the site's word memory (/word-mem.js: this device only) and from
   this run. 0-1 = new, 2 = nearly, 3 = known. A word the app's own practice has spaced out to a week or more starts nearly known. */
let KNOWS={};
function readKnows(){
  KNOWS={};
  try{
    const M=window.CDE_WORDMEM; if(!M) return;
    const me=M.owner(), st=me&&JSON.parse(localStorage.getItem('childrendoenglish-player-'+me)||'null'), wp=st&&st.wordProgress||{};
    for(const id in wp) if(wp[id]) KNOWS[id]=wp[id].interval>=14?3:wp[id].interval>=7?2:0;
    M.entries().forEach(e=>{ if(e&&e.w&&!e.k) learned(e.w,!!e.ok); });
  }catch(e){ /* storage blocked: this run only */ }
}
function learned(id,ok){ KNOWS[id]=ok?Math.min(3,(KNOWS[id]||0)+1):0; }
let glossT=null;
function showGloss(text,wait){
  const he=$('targetHe'); if(!he) return; clearTimeout(glossT);
  he.textContent=text||'\u00a0'; he.style.opacity=wait?0:1;
  if(wait>0) glossT=setTimeout(()=>{ he.style.opacity=1; },wait);
}
/* ---------------- rounds ---------------- */
function announce(word){
  S.target=word; S.targetAt=NOW(); lastTargetId=word.id;
  const en=$('targetEn'), he=$('targetHe');
  const lang=window.CDE_LANG||'en', meaning=(window.CDE_GLOSS?CDE_GLOSS(word):'');
  if(WORDMODE()){
    /* reading: never show the English — he/es see the meaning, en hears it */
    if(lang==='en'){ if(en) en.innerHTML=CDE_IC('volume-2')+' ?'; if(he) he.textContent=L10N('findWord','Find the word you hear'); speak(word); }
    else { if(en) en.textContent=meaning; if(he) he.textContent=L10N('findWord','Find the word you hear'); }
    return;
  }
  if(en) en.textContent=word.en;
  /* thirteen or thirty is for the ear: the meaning would say which one. It stays away until the first answer (miss() shows it) */
  if(twinOf(word)&&!muted){ showGloss(L10N('careful','Listen first, then tap')); speak(word); return; }
  const k=KNOWS[word.id]||0;
  showGloss(meaning,k>=3?-1:k===2?2500:0);     // known: no translation; nearly: it comes only when the child needs longer
  speak(word);
}
function newRound(){
  S.wmMiss=false; S.wrongTaps=0;
  /* half the time promote an existing high-up distractor to target (so "newest
     card = answer" is never a reliable trick); otherwise spawn a fresh one */
  let sp=null;
  const cands=S.sprites.filter(s=>!s.isTarget && s.word.id!==lastTargetId && s.y<H*0.42);
  if(!firstRoundEver && cands.length && Math.random()<0.5){
    sp=cands[Math.floor(Math.random()*cands.length)];
    sp.isTarget=true;
  }else{
    sp=spawnSprite(pickWord({asTarget:true}),true);
  }
  if(!sp){ S.spawnT=99; return; }                          // pool not ready yet → retry via update()
  announce(sp.word);
  firstRoundEver=false;
  { const t=twinOf(sp.word); if(t&&S.sprites.length<maxOn()&&free(t)){ spawnSprite(t,false); S.spawnT=0; } }   // both are in the air while the word is heard
}
function targetSprite(){ for(const s of S.sprites) if(s.isTarget) return s; return null; }
function maxOn(){ return S.tier>=5?4 : S.tier>=3?3 : 2; }   // 2-4 pictures on screen

/* ---------------- tap resolution ---------------- */
function hitSprite(x,y){
  const pad=10; let best=null,bd=1e9;
  for(const s of S.sprites){
    const h=s.size/2+pad;
    if(x>=s.x-h&&x<=s.x+h&&y>=s.y-h&&y<=s.y+h){
      const d=Math.hypot(x-s.x,y-s.y);
      if(d<bd){ bd=d; best=s; }
    }
  }
  return best;
}
function zap(sp){
  /* word memory (public/word-mem.js): first-try result per word */ if(window.CDE_WORD&&!sp.word.clip) CDE_WORD(sp.word.id,!S.wmMiss);   // actions are not words of the app
  learned(sp.word.id,!S.wmMiss);
  const react=(NOW()-S.targetAt)/1000, fast=react<4;
  S.streak++; S.combo++;
  const pts=Math.round(10*(1+0.15*S.streak)*(fast?1.5:1));
  S.score+=pts; S.zapped++;
  if(S.score>S.best){ S.best=S.score; writeBest(S.best); }
  S.sprites=S.sprites.filter(s=>s!==sp);
  if(WORDMODE()) speak(sp.word,true);          // reading mode: hear the word you found
  burst(sp.x,sp.y,26,'#3f9bea',5,0.9);
  burst(sp.x,sp.y,12,'#ffd23f',4,0.7);
  S.parts.push({txt:'+'+pts,x:sp.x,y:sp.y-sp.size/2-8,vx:0,vy:-46,life:0.9,max:0.9,color:INK});
  chord(523); shakeIt(Math.min(4+S.combo,12));
  if(S.combo>=5&&S.combo%5===0){ toast('◈ '+L10N('combo')+' <bdi dir="ltr">×'+S.combo+'</bdi> ◈'); }
  if(fast){ S.fastStreak++; if(S.fastStreak>=4){ S.fastStreak=0; tierUp(); } } else S.fastStreak=0;
  updateHUD();
  newRound();
}
function miss(sp){
  S.wmMiss=true; S.wrongTaps++;
  if(S.target){ learned(S.target.id,false); if(!WORDMODE()) showGloss(window.CDE_GLOSS?CDE_GLOSS(S.target):''); }
  S.streak=0; S.combo=0; S.fastStreak=0;
  S.speedMul=Math.max(0.65,S.speedMul*0.94);               // rubber-band down
  sp.flashT=0.7;
  redFlash(); shakeIt(6); beep(150,0.22,'sawtooth',0.14,70);
  S.parts.push({txt:sp.word.en,x:sp.x,y:sp.y-sp.size/2-8,vx:0,vy:-30,life:1.1,max:1.1,color:'#A33A12'});
  if(S.tier>=2&&S.wrongTaps>=3){ loseShield(); return; }
  const t=targetSprite();
  if(t&&S.tier>=2){ const g=geo(); t.y=Math.max(t.y,Math.min(t.y+g.avail*0.1,g.lineY-t.size/2-g.avail*0.12)); }   // slips a step, never onto the ground
  speak(S.target);                           // re-cue the word they need
  updateHUD();
}
function tap(x,y){
  if(S.screen!=='play'||!S.playing) return;
  ac();
  const sp=hitSprite(x,y);
  if(!sp){ beep(220,0.06,'square',0.06); return; }
  if(sp.isTarget) zap(sp); else miss(sp);
}
cv.addEventListener('pointerdown',e=>{
  const r=cv.getBoundingClientRect();
  tap(e.clientX-r.left,e.clientY-r.top);
});


/* play-depth beacon (cde_learn channel) — same guards as land-beacon.js:
   automation (navigator.webdriver) and owner devices (cde_internal) never count */
function learnBeacon(ev,item){
  try{
    if(navigator.webdriver) return;
    if(localStorage.getItem('cde_internal')==='1') return;
    var l = 'en'; try { var sl = localStorage.getItem('cde_lang'); if (['he','es','ar'].indexOf(sl) >= 0) l = sl; } catch(e) {}
    if(navigator.sendBeacon) navigator.sendBeacon('/api/land', JSON.stringify({batch:[{e:ev,i:item||'word-zapper'}], l:l}));
  }catch(e){}
}
learnBeacon('g_open'); /* per-game opens (cde_land only knows the 'games' class) */

/* two-way adaptive: 4-streak of fast correct zaps → up-tier */
function tierUp(){
  S.tier++;
  wantPhotos(levelsForTier(S.tier));
  if(S.tier===3&&V.topic==='numbers'&&window.CDE_TOPICS&&!WORDMODE()){ photoQueue=POOL.filter(w=>!w.img&&CDE_TOPICS.twin(w.id)).concat(photoQueue.filter(w=>!CDE_TOPICS.twin(w.id))); pumpPhotos(); }
  S.speedMul=Math.min(2.6,S.speedMul*1.12);
  S.spawnInt=Math.max(1.3,S.spawnInt*0.92);
  toast(L10N('speedUp',CDE_IC('zap')+' SPEED UP — LV ')+S.tier);
  learnBeacon('g_lvl');
  if(window.CDE_LEVEL) CDE_LEVEL({game:'word-zapper',level:S.tier-1});
  chord(659); shakeIt(5); updateHUD();
}

/* three wrong taps for one word (level 2 and up): a shield, and on to another word */
function loseShield(){
  S.sprites=S.sprites.filter(s=>!s.isTarget);
  S.shields--; toast(CDE_IC('ear')+' '+L10N('careful','Listen first, then tap')); updateHUD();
  if(S.shields<=0){ gameOver(); return; }
  newRound();
}
/* the TARGET picture reached the ground → shield loss */
function leak(sp){
  S.sprites=S.sprites.filter(s=>s!==sp);
  if(!sp.isTarget){ burst(sp.x,geo().lineY-10,8,'#fff',3,0.5); return; }   // distractors drift away free
  if(window.CDE_WORD&&!sp.word.clip) CDE_WORD(sp.word.id,false); learned(sp.word.id,false);   // the target fell: a miss for that word
  burst(sp.x,geo().lineY-10,30,'#ef4444',6,1);
  redFlash(); shakeIt(12); beep(90,0.4,'sawtooth',0.18,50);
  S.shields--; S.streak=0; S.combo=0; S.fastStreak=0;
  S.speedMul=Math.max(0.65,S.speedMul*0.94);
  updateHUD();
  if(S.shields<=0){ gameOver(); return; }
  newRound();
}

/* ---------------- physics ---------------- */
function update(dt){
  const g=geo();
  S.spawnT+=dt;
  if(!targetSprite()&&S.target===null){ newRound(); S.spawnT=0; }
  else if(!targetSprite()&&S.spawnT>=0.8){ newRound(); S.spawnT=0; }          // pool was loading — retry
  else if(S.sprites.length<maxOn()&&S.spawnT>=S.spawnInt){ spawnSprite(pickWord({}),false); S.spawnT=0; }
  for(const s of S.sprites){ s.y+=s.v*S.speedMul*dt; s.wob+=dt*2.2; if(s.flashT>0)s.flashT-=dt; }
  for(const s of [...S.sprites]) if(s.y>=g.lineY-s.size/2+6) leak(s);
  if(!S.playing) return;
  for(const p of S.parts){ p.x+=p.vx*dt; p.y+=p.vy*dt; if(!p.txt)p.vy+=150*dt; p.life-=dt; }
  S.parts=S.parts.filter(p=>p.life>0);
  S.shake*=Math.pow(0.0003,dt); if(S.shake<0.3)S.shake=0;
}
function burst(x,y,n,c,sp=5,lf=1){
  for(let i=0;i<n;i++){ const a=Math.random()*Math.PI*2,s2=rnd(30,60)*sp/4;
    S.parts.push({x,y,vx:Math.cos(a)*s2,vy:Math.sin(a)*s2,life:rnd(0.4,1)*lf,max:lf,color:c,r:rnd(1.5,4)}); }
}
function shakeIt(v){ if(RM) return; S.shake=Math.max(S.shake,v); }
let flashT2=null;
function redFlash(){ const f=$('flash'); if(!f) return; f.style.opacity=RM?0.12:0.22; clearTimeout(flashT2); flashT2=setTimeout(()=>{ f.style.opacity=0; },140); }

/* ---------------- render ---------------- */
function roundRect(x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
}
const INK='#18203a', SKY='#B9DBFF', LAND='#9FE0C6', FONT="Fredoka,'Fredoka F','Trebuchet MS',sans-serif";   // ../sticker.css
function render(dt){
  ctx.fillStyle=SKY; ctx.fillRect(0,0,W,H);
  ctx.save();
  if(S.shake>0.2) ctx.translate(rnd(-S.shake,S.shake),rnd(-S.shake,S.shake));
  if(S.screen==='play'){
    drawGround();
    for(const s of S.sprites) drawSprite(s);
  }
  drawParts();
  ctx.restore();
}
function drawGround(){
  const g=geo(), y=g.lineY;
  ctx.fillStyle=LAND; ctx.fillRect(0,y,W,H-y);
  ctx.strokeStyle=INK; ctx.lineWidth=4; ctx.setLineDash([12,9]);
  ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); ctx.setLineDash([]);
}
function drawSprite(s){
  const sz=s.size, x=s.x-sz/2, y=s.y-sz/2, flash=s.flashT>0;
  const tilt=RM?0:Math.sin(s.wob)*0.045;
  ctx.save();
  ctx.translate(s.x,s.y); ctx.rotate(tilt); ctx.translate(-s.x,-s.y);
  if(flash) ctx.translate(rnd(-2,2),0);
  ctx.shadowColor=flash?'rgba(239,68,68,.55)':'rgba(24,32,58,.2)';
  ctx.shadowBlur=flash?20:0; ctx.shadowOffsetY=5;
  ctx.fillStyle='#fff';
  roundRect(x,y,sz,sz,16); ctx.fill();
  ctx.shadowColor='transparent'; ctx.shadowBlur=0; ctx.shadowOffsetY=0;
  ctx.strokeStyle=flash?'#ef4444':'#fff'; ctx.lineWidth=flash?4:2.5;
  roundRect(x,y,sz,sz,16); ctx.stroke();
  /* word-card mode: the English word, sized to fit the card */
  if(WORDMODE()){
    const txt=s.word.short||s.word.en; let fs=Math.min(sz*0.34, 30);
    ctx.font='600 '+fs+'px '+FONT;
    while(ctx.measureText(txt).width>sz-14 && fs>10){ fs-=1; ctx.font='600 '+fs+'px '+FONT; }
    ctx.fillStyle=flash?'#ef4444':INK; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(txt, s.x, s.y);
    ctx.restore();
    return;
  }
  /* the photo, cover-cropped into the card */
  const im=s.word.img, pad=6;
  if(im&&s.word.ready){
    ctx.save();
    roundRect(x+pad,y+pad,sz-pad*2,sz-pad*2,11); ctx.clip();
    const iw=im.naturalWidth, ih=im.naturalHeight, box=sz-pad*2;
    const sc=Math.max(box/iw,box/ih), dw=iw*sc, dh=ih*sc;
    ctx.drawImage(im, x+pad+(box-dw)/2, y+pad+(box-dh)/2, dw, dh);
    if(flash){ ctx.fillStyle='rgba(239,68,68,.30)'; ctx.fillRect(x,y,sz,sz); }
    ctx.restore();
  }
  ctx.restore();
}
function drawParts(){
  for(const p of S.parts){
    ctx.globalAlpha=clamp(p.life/p.max,0,1);
    if(p.txt){ ctx.fillStyle=p.color; ctx.font='600 22px '+FONT; ctx.textAlign='center'; ctx.fillText(p.txt,p.x,p.y); }
    else{ ctx.fillStyle=p.color; ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,7); ctx.fill(); }
  }
  ctx.globalAlpha=1;
}

/* ---------------- main loop ---------------- */
let lastTS=0;
function loop(ts){
  const dt=Math.min(0.05,(ts-lastTS)/1000)||0.016; lastTS=ts;
  if(S.playing&&S.screen==='play') update(dt);
  render(dt);
  requestAnimationFrame(loop);
}

/* ---------------- HUD / toast ---------------- */
function updateHUD(){
  const sp=$('shieldPill'), sc=$('scorePill'), tp=$('tierPill');
  if(sp){ const k=Math.max(0,S.shields); sp.innerHTML=CDE_IC('shield')+' '+(k>0?'●'.repeat(k):'')+'○'.repeat(Math.max(0,3-k)); }
  if(sc) sc.innerHTML=CDE_IC('star')+' '+S.score+(S.best>0?'<span class="best"> · '+L10N('lbBest','best')+' '+S.best+'</span>':'');
  if(tp) tp.innerHTML=CDE_IC('zap')+' '+L10N('lv','LV ')+S.tier;
}
let toastT=null;
function toast(msg){ const e=$('combo'); if(!e) return; e.innerHTML=msg; e.style.opacity=1; clearTimeout(toastT); toastT=setTimeout(()=>{ e.style.opacity=0; },900); }

/* ---------------- screens / lifecycle ---------------- */
function show(s){
  S.screen=s;
  ['menu','over'].forEach(x=>{ const e=$(x); if(e) e.classList.toggle('show',x===s); });
  const tb=$('topbar'); if(tb) tb.classList.toggle('show',s==='play');
  resize();
}
function start(){
  applyVariant();
  wantPhotos(1);
  learnBeacon('g_start');
  if(OLD_TOPICS.includes(V.topic)) learnBeacon('zv', V.mode+'-'+V.topic);   // no new names: a topic added 12-25 counts as g_start only
  Object.assign(S,{ playing:true, sprites:[], parts:[], shake:0,
    score:0, shields:3, tier:1, streak:0, combo:0, fastStreak:0,
    speedMul:1, spawnT:0, spawnInt:2.6, target:null, targetAt:0, zapped:0, wrongTaps:0 });
  S.runStartBest=S.best; readKnows();
  show('play'); updateHUD();
  const en=$('targetEn'), he=$('targetHe');
  if(he) he.style.opacity=1;
  if(en) en.textContent='…'; if(he) he.innerHTML=L10N('listening',CDE_IC('volume-2')+' Listen…');
  ac();
  try{ if('speechSynthesis' in window) speechSynthesis.resume(); }catch(e){}
}
function gameOver(){
  S.playing=false; S.target=null;
  learnBeacon('g_cmp');
  try{ if('speechSynthesis' in window) speechSynthesis.cancel(); }catch(e){}
  const isBest=S.score>0&&S.score>S.runStartBest;
  const c=$('overCard');
  if(c) c.innerHTML=L10N('lbScore',CDE_IC('star')+' Score')+' <b>'+S.score+'</b>'
    +(isBest?' · <span class="newbest">'+L10N('lbNewBest',CDE_IC('star')+' NEW BEST!')+'</span>':' · '+L10N('lbBest','best')+' <b>'+S.best+'</b>')
    +'<br>'+L10N('lbReached',CDE_IC('zap')+' Reached')+' <b><bdi>'+L10N('lvEnd','LV ')+S.tier+'</bdi></b> · <span style="white-space:nowrap">'+L10N('lbZapped','zapped')+' <b>'+S.zapped+'</b>'+(window.CDE_LANG&&window.CDE_LANG!=='en'?'':' word'+(S.zapped===1?'':'s'))+'</span>';
  show('over');
  // a good run (level 3+ or a new best) → the next game leads; else play again
  if(window.CDE_END) CDE_END({game:'word-zapper',again:$('againBtn'),good:S.tier>=3||isBest,hide:[$('overHome')]});
  beep(120,0.6,'sawtooth',0.16,60);
}

/* ---------------- public contract + test hooks ---------------- */
const WZ={
  start,
  say(){ if(S.target) speak(S.target,true); },
  toggleMute(){ muted=!muted; const m=$('mutePill'); if(m) m.innerHTML=muted?CDE_IC('volume-x'):CDE_IC('volume-2'); if(muted){ try{ speechSynthesis.cancel(); }catch(e){} } },
  dbg:{
    get screen(){ return S.screen; }, get playing(){ return S.playing; },
    get score(){ return S.score; }, get shields(){ return S.shields; },
    get tier(){ return S.tier; }, get spriteCount(){ return S.sprites.length; },
    get streak(){ return S.streak; }, knows(id){ return KNOWS[id]||0; },
    tapForTest(x,y){ tap(x,y); }, spritesForTest(){ return S.sprites.map(s=>({x:s.x,y:s.y,id:s.word.id,right:s.isTarget})); },
    get variant(){ return V.mode+'-'+V.topic; },
    spriteTopics(){ return S.sprites.map(s=>V.topic==='things'||!s.word.t?s.word.topic:s.word.t); },
    spriteIds(){ return S.sprites.map(s=>s.word.id); },
    get pool(){ return POOL.map(w=>w.id); },
    targetWord(){ return S.target?S.target.id:null; },
    hasTargetSprite(){ return !!targetSprite(); },
    targetPos(){ const t=targetSprite(); return t?{x:t.x,y:t.y}:null; },
    wrongPos(){
      let d=S.sprites.find(s=>!s.isTarget);
      if(!d) d=spawnSprite(pickWord({}),false);
      return d?{x:d.x,y:d.y}:null;
    },
    dropTarget(){ const t=targetSprite(); if(t) t.y=1e6; },
    spriteY(){ const t=targetSprite()||S.sprites[0]; return t?t.y:null; },
    solveForTest(){ const t=targetSprite(); if(t) zap(t); },
    wrongForTest(){ const d=S.sprites.find(s=>!s.isTarget)||spawnSprite(pickWord({}),false); if(d) miss(d); },
  },
};
window.WZ=WZ;

/* Hebrew counters read right to left (the page itself stays ltr) */
if(window.CDE_LANG==='he') ['scorePill','tierPill','combo'].forEach(id=>{ const e=$(id); if(e) e.dir='rtl'; });
updateHUD(); resize(); requestAnimationFrame(loop);

/* ---------------- DOM wiring (CSP-safe: no inline handlers) ---------------- */
$('startBtn').addEventListener('click',()=>WZ.start());
$('againBtn').addEventListener('click',()=>WZ.start());
$('mutePill').addEventListener('click',()=>WZ.toggleMute());
$('sayBtn').addEventListener('click',()=>WZ.say());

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

/* ---- variant chips on the menu (topic + picture/word cards) ---- */
(function(){
  var menu=document.getElementById('menu'), btn=document.getElementById('startBtn');
  if(!menu||!btn) return;
  var box=document.createElement('div'); box.className='variants';
  function row(items, key, label){
    var r=document.createElement('div'); r.className='vrow'; r.setAttribute('role','group'); r.setAttribute('aria-label',label);
    items.forEach(function(it){
      var b=document.createElement('button'); b.type='button'; b.className='vchip'+(V[key]===it[0]?' on':'');
      b.dataset[key]=it[0]; b.setAttribute('aria-pressed',V[key]===it[0]?'true':'false'); b.innerHTML=it[1];
      b.addEventListener('click',function(){ V[key]=it[0]; r.querySelectorAll('.vchip').forEach(function(x){ var on=x.dataset[key]===it[0]; x.classList.toggle('on',on); x.setAttribute('aria-pressed',on?'true':'false'); }); });
      r.appendChild(b);
    });
    return r;
  }
  box.appendChild(row([['pics',L10N('modePics',CDE_IC('image')+' Pictures')],['words',L10N('modeWords',CDE_IC('type')+' Word cards')]],'mode',L10N('modeLabel','Cards')));
  const topics=window.CDE_TOPICS?CDE_TOPICS.chips('word-zapper',{after:btn,now:V.topic==='all'?'':V.topic,pick(t){ V.topic=t||'all'; }}):null;
  menu.insertBefore(box, (topics||btn).nextSibling);
})();

"use strict";
/* chrome strings by interface language (../cde-l10n.js + ./l10n.js); d = English fallback */
function L10N(k,d){try{var v=window.CDE_T&&window.CDE_T(k);return v!=null?v:d;}catch(e){return d;}}
/* ============================================================
   SPELLING FORGE — hear it, see it, forge it letter by letter.
   Tap-tile-pad architecture modeled on KidsDoMath column-crunch;
   juice/scoring patterns modeled on even-steven. Zero assets
   beyond the site's existing /images/<id>.webp photos.
   ============================================================ */
const $=id=>document.getElementById(id);
const rnd=(a,b)=>a+Math.random()*(b-a);
const ri=(a,b)=>Math.floor(rnd(a,b+1));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const RM=(()=>{ try{ return matchMedia('(prefers-reduced-motion:reduce)').matches; }catch(e){ return false; } })();

/* ---------- word bank: 90 words inlined from the site's vocabulary ---------- */
const WORDS=[
{id:'ant',en:'ant',he:'נמלה',es:'hormiga'},{id:'bat',en:'bat',he:'מחבט',es:'bate'},{id:'bed',en:'bed',he:'מיטה',es:'cama'},{id:'bus',en:'bus',he:'אוטובוס',es:'autobús'},
{id:'car',en:'car',he:'מכונית',es:'carro'},{id:'cat',en:'cat',he:'חתול',es:'gato'},{id:'cup',en:'cup',he:'כוס',es:'taza'},{id:'dog',en:'dog',he:'כלב',es:'perro'},
{id:'ear',en:'ear',he:'אוזן',es:'oreja'},{id:'eye',en:'eye',he:'עין',es:'ojo'},{id:'fox',en:'fox',he:'שועל',es:'zorro'},{id:'hat',en:'hat',he:'כובע',es:'sombrero'},
{id:'key',en:'key',he:'מפתח',es:'llave'},{id:'net',en:'net',he:'רשת',es:'red'},{id:'one',en:'one',he:'אחת',es:'uno'},{id:'pen',en:'pen',he:'עט',es:'bolígrafo'},
{id:'pig',en:'pig',he:'חזיר',es:'cerdo'},{id:'red',en:'red',he:'אדום',es:'rojo'},{id:'sad',en:'sad',he:'עצוב',es:'triste'},{id:'shy',en:'shy',he:'ביישן',es:'tímido'},
{id:'six',en:'six',he:'שש',es:'seis'},{id:'ten',en:'ten',he:'עשר',es:'diez'},{id:'tie',en:'tie',he:'עניבה',es:'corbata'},{id:'two',en:'two',he:'שתיים',es:'dos'},
{id:'ball',en:'ball',he:'כדור',es:'pelota'},{id:'belt',en:'belt',he:'חגורה',es:'cinturón'},{id:'blue',en:'blue',he:'כחול',es:'azul'},{id:'book',en:'book',he:'ספר',es:'libro'},
{id:'calm',en:'calm',he:'רגוע',es:'tranquilo'},{id:'cook_verb',en:'cook',he:'לבשל',es:'cocinar'},{id:'deer',en:'deer',he:'אייל',es:'venado'},{id:'doll',en:'doll',he:'בובה',es:'muñeca'},
{id:'drum',en:'drum',he:'תוף',es:'tambor'},{id:'fish',en:'fish',he:'דג',es:'pez'},{id:'fork',en:'fork',he:'מזלג',es:'tenedor'},{id:'frog',en:'frog',he:'צפרדע',es:'rana'},
{id:'goat',en:'goat',he:'עז',es:'cabra'},{id:'hand',en:'hand',he:'יד',es:'mano'},{id:'lake',en:'lake',he:'אגם',es:'lago'},{id:'lion',en:'lion',he:'אריה',es:'león'},
{id:'moon',en:'moon',he:'ירח',es:'luna'},{id:'nest',en:'nest',he:'קן',es:'nido'},{id:'pink',en:'pink',he:'ורוד',es:'rosado'},{id:'read_verb',en:'read',he:'לקרוא',es:'leer'},
{id:'ship',en:'ship',he:'ספינה',es:'barco'},{id:'star',en:'star',he:'כוכב',es:'estrella'},{id:'tent',en:'tent',he:'אוהל',es:'carpa'},{id:'vest',en:'vest',he:'אפודה',es:'chaleco'},
{id:'beige',en:'beige',he:'בז\'',es:'beige'},{id:'brave',en:'brave',he:'אמיץ',es:'valiente'},{id:'brown',en:'brown',he:'חום',es:'marrón'},
{id:'cliff',en:'cliff',he:'צוק',es:'acantilado'},{id:'cream',en:'cream',he:'קרם',es:'crema'},{id:'dress',en:'dress',he:'שמלה',es:'vestido'},{id:'fence',en:'fence',he:'גדר',es:'cerca'},
{id:'grapes',en:'grapes',he:'ענבים',es:'uvas'},{id:'happy',en:'happy',he:'שמח',es:'feliz'},{id:'horse',en:'horse',he:'סוס',es:'caballo'},{id:'kayak',en:'kayak',he:'קייאק',es:'kayak'},
{id:'paint_verb',en:'paint',he:'לצבוע',es:'pintar'},{id:'peach',en:'peach',he:'אפרסק',es:'durazno'},{id:'pizza',en:'pizza',he:'פיצה',es:'pizza'},{id:'river',en:'river',he:'נהר',es:'río'},
{id:'scarf',en:'scarf',he:'צעיף',es:'bufanda'},{id:'sheep',en:'sheep',he:'כבשה',es:'oveja'},{id:'sixty',en:'sixty',he:'שישים',es:'sesenta'},{id:'socks',en:'socks',he:'גרביים',es:'calcetines'},
{id:'three',en:'three',he:'שלוש',es:'tres'},{id:'tired',en:'tired',he:'עייף',es:'cansado'},{id:'train',en:'train',he:'רכבת',es:'tren'},{id:'whale',en:'whale',he:'לוויתן',es:'ballena'},
{id:'airplane',en:'airplane',he:'מטוס',es:'avión'},{id:'bathtub',en:'bathtub',he:'אמבטיה',es:'bañera'},{id:'calendar',en:'calendar',he:'לוח שנה',es:'calendario'},
{id:'climbing',en:'climbing',he:'טיפוס',es:'escalada'},{id:'desert',en:'desert',he:'מדבר',es:'desierto'},{id:'feather',en:'feather',he:'נוצה',es:'pluma'},
{id:'forest',en:'forest',he:'יער',es:'bosque'},{id:'guitar',en:'guitar',he:'גיטרה',es:'guitarra'},{id:'jacket',en:'jacket',he:'ז\'קט',es:'chaqueta'},
{id:'meadow',en:'meadow',he:'אחו',es:'pradera'},{id:'monkey',en:'monkey',he:'קוף',es:'mono'},{id:'nervous',en:'nervous',he:'לחוץ',es:'nervioso'},
{id:'parrot',en:'parrot',he:'תוכי',es:'loro'},{id:'pencil',en:'pencil',he:'עיפרון',es:'lápiz'},{id:'puzzle',en:'puzzle',he:'פאזל',es:'rompecabezas'},
{id:'sandwich',en:'sandwich',he:'כריך',es:'sándwich'},{id:'window',en:'window',he:'חלון',es:'ventana'},{id:'swimming',en:'swimming',he:'שחייה',es:'natación'}
];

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
      WORDS.length = 0;
      filtered.forEach(function(w){ WORDS.push(w); });
    }
  } catch(e) { /* never break the game */ }
})();

/* level → word pool: L1-2 three letters, L3-4 four, L5-6 five, L7-8 six+ (listen-only) */
function poolFor(level){
  const len=level<=2?3:level<=4?4:level<=6?5:6;
  const fit=WORDS.filter(w=>len===6?w.en.length>=6:w.en.length===len);
  /* a scoped ?words= set can have no word of this length: the game crashed at the start of the level
     (buildRound TypeError, 6 hits 11-24..12-21). Take the set's words closest in length instead. */
  return fit.length?fit:WORDS.slice().sort((a,b)=>Math.abs(a.en.length-len)-Math.abs(b.en.length-len)).slice(0,4);
}
/* visually/phonetically confusable letters for the trickier decoy tiers */
const CONFUSE={b:'dp',d:'bq',p:'qb',q:'pg',m:'nw',n:'mu',u:'nv',v:'uw',i:'lj',l:'it',a:'eo',e:'ai',o:'au',c:'eo',
  s:'z',z:'s',g:'qj',f:'t',h:'nb',r:'n',w:'vm',t:'fl',k:'x',x:'k',y:'vj',j:'ig'};
const ALPHA='abcdefghijklmnopqrstuvwxyz';
function decoysFor(word,tricky){
  const n=ri(3,4), inWord=new Set(word), out=[];
  const take=c=>{ if(c&&!inWord.has(c)&&out.indexOf(c)<0&&out.length<n) out.push(c); };
  if(tricky){
    const cands=[];
    for(const ch of word) for(const c of (CONFUSE[ch]||'')) cands.push(c);
    cands.sort(()=>Math.random()-0.5).forEach(take);
    'aeiou'.split('').sort(()=>Math.random()-0.5).forEach(take);
  }
  let guard=0;
  while(out.length<n&&guard++<80) take(ALPHA[ri(0,25)]);
  return out;
}
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=ri(0,i); [a[i],a[j]]=[a[j],a[i]]; } return a; }

/* ---------- audio (WebAudio, zero assets — even-steven pattern) ---------- */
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
function chord(base){ [0,4,7,12].forEach((s,i)=>setTimeout(()=>beep(base*Math.pow(2,s/12),0.16,'triangle',0.11), i*50)); }
function clink(){ beep(1150,0.06,'triangle',0.14); setTimeout(()=>beep(1500,0.09,'sine',0.08),40); }
function popSnd(){ beep(420,0.1,'sine',0.12,180); }
function anvil(){ beep(160,0.22,'square',0.16,70); setTimeout(()=>chord(523),90); }
function thud(){ beep(140,0.28,'sawtooth',0.15,60); }

/* ---------- speech (guarded for headless/unsupported browsers) ---------- */
function say(text){
  if(muted) return;
  if(window.cdeSay) window.cdeSay(text, () => tts(text)); else tts(text);
}
function tts(text){
  try{
    if(!('speechSynthesis' in window)||typeof SpeechSynthesisUtterance==='undefined') return;
    speechSynthesis.cancel();
    const u=new SpeechSynthesisUtterance(text);
    u.lang='en-US'; u.rate=0.9;
    speechSynthesis.speak(u);
  }catch(e){}
}

/* ---------- canvas FX: spark particles + screenshake ---------- */
const FX=(()=>{
  const cv=$('fxcv'), ctx=cv.getContext('2d');
  let W=0,H=0,DPR=1,parts=[],shakeV=0;
  function resize(){ DPR=Math.min(2,window.devicePixelRatio||1); W=innerWidth; H=innerHeight; cv.width=W*DPR; cv.height=H*DPR; ctx.setTransform(DPR,0,0,DPR,0,0); }
  window.addEventListener('resize',resize); resize();
  function burst(x,y,n,c,sp=5,lf=1){
    if(RM) n=Math.min(n,8);
    for(let i=0;i<n;i++){ const a=Math.random()*Math.PI*2,s=rnd(40,90)*sp/4;
      parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-40,life:rnd(0.4,1)*lf,max:lf,color:c,r:rnd(1.5,4)}); }
  }
  function textPop(x,y,txt,color){ parts.push({x,y,txt,color,vx:0,vy:-46,life:1,max:1}); }
  function shake(v){ if(RM) return; shakeV=Math.max(shakeV,v); }
  const stage=$('stage');
  let last=0;
  function loop(ts){
    const dt=Math.min(0.05,(ts-last)/1000)||0.016; last=ts;
    ctx.clearRect(0,0,W,H);
    for(const p of parts){ p.x+=p.vx*dt; p.y+=p.vy*dt; if(!p.txt)p.vy+=180*dt; p.life-=dt;
      ctx.globalAlpha=clamp(p.life/p.max,0,1);
      if(p.txt){ ctx.fillStyle=p.color; ctx.font='bold 20px Trebuchet MS,system-ui'; ctx.textAlign='center'; ctx.fillText(p.txt,p.x,p.y); }
      else{ ctx.fillStyle=p.color; ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,7); ctx.fill(); } }
    ctx.globalAlpha=1;
    parts=parts.filter(p=>p.life>0);
    if(shakeV>0.3){ stage.style.transform='translate('+rnd(-shakeV,shakeV)+'px,'+rnd(-shakeV,shakeV)+'px)'; shakeV*=Math.pow(0.001,dt); }
    else if(stage.style.transform){ stage.style.transform=''; shakeV=0; }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  return {burst,textPop,shake};
})();

/* ---------- persistence ---------- */
const BKEY='childrendoenglish-spelling-forge';
function readBest(){ try{ return (JSON.parse(localStorage.getItem(BKEY)||'{}')).best||0; }catch(e){ return 0; } }
function writeBest(b){ try{ localStorage.setItem(BKEY,JSON.stringify({best:b})); }catch(e){} }
function track(name,params){ try{ if(typeof window.gtag==='function') window.gtag('event',name,Object.assign({game:'spelling-forge'},params||{})); }catch(e){} }

/* ---------- game state ---------- */
const MAXLV=8, WORDS_PER_LEVEL=3;
const S={
  screen:'menu', level:1, wordIdx:0, score:0, best:readBest(), runStartBest:0,
  streak:0, forged:0, perfect:0, locked:false, autoFilling:false,
  word:null, letters:[], tiles:[], slots:[], wrongForges:0, hintStage:0, usedHint:false,
  lastWordId:null, usedIds:new Set(),
};

function setStatus(msg,col,key){ S.statusKey=key||''; const e=$('statusLine'); e.innerHTML=msg; e.style.color=col||'var(--dim)'; }
function updateHUD(){
  $('levelPill').innerHTML=CDE_IC('hammer')+' '+L10N('lv','LV ')+S.level;
  $('wordPill').innerHTML=CDE_IC('scroll')+' '+(S.wordIdx+1)+'/'+WORDS_PER_LEVEL;
  $('scorePill').innerHTML=CDE_IC('star')+' '+S.score+(S.best>0?' · '+L10N('lbBest','best')+' '+S.best:'');
  $('streakPill').innerHTML=CDE_IC('flame')+' '+S.streak;
}
/* Hebrew sentences and counters read right to left (the page itself stays ltr) */
if(window.CDE_LANG==='he') ['statusLine','combo','levelPill','scorePill'].forEach(id=>{ $(id).dir='rtl'; });
let toastT=null;
function toast(msg){ const e=$('combo'); e.innerHTML=msg; e.style.opacity=1; clearTimeout(toastT); toastT=setTimeout(()=>{ e.style.opacity=0; },1100); }

/* ---------- round build ---------- */
function pickWord(){
  const pool=poolFor(S.level);
  let cands=pool.filter(w=>w.id!==S.lastWordId&&!S.usedIds.has(w.id));
  if(!cands.length) cands=pool.filter(w=>w.id!==S.lastWordId);
  if(!cands.length) cands=pool;
  return cands[ri(0,cands.length-1)];
}
function buildRound(){
  S.word=pickWord(); S.lastWordId=S.word.id; S.usedIds.add(S.word.id);
  S.letters=S.word.en.split('');
  S.wrongForges=0; S.hintStage=0; S.usedHint=false; S.locked=false; S.autoFilling=false;
  const tricky=S.level>=5;
  const listenOnly=S.level>=7;
  const chars=shuffle(S.letters.concat(decoysFor(S.word.en,tricky)));
  S.tiles=chars.map(ch=>({ch,used:false}));
  S.slots=S.letters.map(()=>({ch:null,tile:-1}));
  /* photo */
  const card=$('photoCard');
  card.classList.toggle('myst',listenOnly);
  const img=$('photo');
  img.src='/images/'+S.word.id+'.webp';
  img.alt=listenOnly?'':('photo of '+S.word.en);
  $('heWord').textContent=(window.CDE_GLOSS?CDE_GLOSS(S.word):'');
  $('heWord').style.display=(listenOnly||!$('heWord').textContent)?'none':'';
  renderSlots(); renderPad(); refreshForge();
  setStatus(listenOnly?CDE_IC('headphones')+' '+L10N('listenForge'):L10N('tapTiles'));
  updateHUD();
  setTimeout(()=>{ if(S.screen==='play') say(S.word.en); },350);
}

/* ---------- render ---------- */
function renderSlots(){
  const box=$('slots'); box.innerHTML='';
  const firstEmpty=S.slots.findIndex(s=>s.ch===null);
  S.slots.forEach((s,i)=>{
    const b=document.createElement('button');
    b.className='slot'+(s.ch?' filled':'')+(i===firstEmpty&&!S.locked?' next':'');
    b.textContent=s.ch||'';
    b.setAttribute('aria-label','slot '+(i+1)+(s.ch?': '+s.ch:' empty'));
    b.dataset.slot=i;
    b.addEventListener('click',()=>tapSlot(i));
    box.appendChild(b);
  });
}
function renderPad(){
  const box=$('pad'); box.innerHTML='';
  S.tiles.forEach((t,i)=>{
    const b=document.createElement('button');
    b.className='tile'+(t.used?' used':'');
    b.textContent=t.ch;
    b.dataset.tile=i; b.dataset.ch=t.ch;
    b.setAttribute('aria-label','letter '+t.ch);
    b.addEventListener('click',()=>tapTile(i));
    box.appendChild(b);
  });
  updateHintGlow();
}
function refreshForge(){
  const full=S.slots.every(s=>s.ch!==null);
  $('forgeBtn').classList.toggle('ready',full&&!S.locked);
  /* §5.52: the scaffold's "letters left" line is re-counted on every change (a child who pulls a tile
     back must not read "one letter left" over two empty slots); a full word forges on its own. */
  if(S.statusKey==='left'&&!full){
    const n=S.slots.filter(s=>s.ch===null).length;
    setStatus(n===1?L10N('oneLeft',CDE_IC('hammer')+' One letter left — you finish it!'):L10N('lettersLeft',CDE_IC('hammer')+' {n} letters left — you finish them!').replace('{n}',n),'var(--gold)','left');
  }
}

/* ---------- interactions ---------- */
function tapTile(i,silent){
  if(S.screen!=='play'||S.locked) return;
  if(S.autoFilling&&!silent) return;
  const t=S.tiles[i]; if(!t||t.used) return;
  const j=S.slots.findIndex(s=>s.ch===null); if(j<0) return;
  t.used=true; S.slots[j]={ch:t.ch,tile:i};
  flyTile(i,j);
  clink();
  renderSlots(); refreshForge(); updateHintGlow();
  const padBtn=document.querySelector('.tile[data-tile="'+i+'"]'); if(padBtn) padBtn.classList.add('used');
  /* the kid's last letter strikes the forge by itself (10-28: 61 opens → 1.4
     level-ups each; FORGE sat below the fold on 360×640 and the play prompt
     never mentions it). The button stays for re-striking. */
  if(!silent&&S.slots.every(s=>s.ch!==null)) setTimeout(()=>{ if(S.slots.every(s=>s.ch!==null)) forge(); },280);
}
function tapSlot(j){
  if(S.screen!=='play'||S.locked||S.autoFilling) return;
  const s=S.slots[j]; if(!s||s.ch===null) return;
  if(s.tile>=0&&S.tiles[s.tile]) S.tiles[s.tile].used=false;
  S.slots[j]={ch:null,tile:-1};
  popSnd();
  renderSlots(); renderPad(); refreshForge();
}
/* tile flies from the pad to its slot (FLIP clone) */
function flyTile(tileIdx,slotIdx){
  if(RM) return;
  try{
    const src=document.querySelector('.tile[data-tile="'+tileIdx+'"]');
    const dstBox=$('slots').children[slotIdx]||$('slots');
    if(!src) return;
    const a=src.getBoundingClientRect(), b=dstBox.getBoundingClientRect();
    const ghost=src.cloneNode(true);
    ghost.className='tile fly';
    ghost.style.left=a.left+'px'; ghost.style.top=a.top+'px';
    ghost.style.width=a.width+'px'; ghost.style.height=a.height+'px';
    document.body.appendChild(ghost);
    requestAnimationFrame(()=>{ ghost.style.transform='translate('+(b.left-a.left+(b.width-a.width)/2)+'px,'+(b.top-a.top+(b.height-a.height)/2)+'px) scale(.85)'; });
    setTimeout(()=>ghost.remove(),320);
  }catch(e){}
}

/* ---------- hints ---------- */
function neededLetter(){
  const j=S.slots.findIndex(s=>s.ch===null);
  return j<0?null:S.letters[j];
}
function updateHintGlow(){
  document.querySelectorAll('.tile.glow').forEach(el=>el.classList.remove('glow'));
  if(S.hintStage<1||S.locked) return;
  const need=neededLetter(); if(!need) return;
  const idx=S.tiles.findIndex(t=>!t.used&&t.ch===need);
  if(idx>=0){ const el=document.querySelector('.tile[data-tile="'+idx+'"]'); if(el) el.classList.add('glow'); }
}
function autoFill(){
  /* stage-2 scaffold: forge fills the word one tile at a time, leaving the LAST slot for the kid */
  if(S.autoFilling||S.locked) return;
  S.autoFilling=true;
  const step=()=>{
    if(S.screen!=='play'||S.locked){ S.autoFilling=false; return; }
    const empties=S.slots.filter(s=>s.ch===null).length;
    if(empties<=1){ S.autoFilling=false; updateHintGlow(); S.statusKey='left'; refreshForge(); return; }
    const j=S.slots.findIndex(s=>s.ch===null);
    const need=S.letters[j];
    const idx=S.tiles.findIndex(t=>!t.used&&t.ch===need);
    if(idx<0){ S.autoFilling=false; return; }
    tapTile(idx,true);
    setTimeout(step,RM?60:520);
  };
  setStatus(L10N('helps',CDE_IC('wand-sparkles')+' The forge helps out — watch the letters!'),'var(--gold)');
  setTimeout(step,RM?60:400);
}

/* ---------- forge (commit) ---------- */
function forge(){
  if(S.screen!=='play'||S.locked||S.autoFilling) return;
  ac();
  const emptyAt=S.slots.findIndex(s=>s.ch===null);
  if(emptyAt>=0){ FX.shake(5); thud(); setStatus(L10N('fillSlots','Fill every slot first!'),'var(--red)'); return; }
  const guess=S.slots.map(s=>s.ch).join('');
  if(guess===S.word.en){ forgeSuccess(); } else { forgeWrong(); }
}
function forgeSuccess(){
  S.locked=true; S.forged++;
  /* word memory (public/word-mem.js): first-try result per word */ if(window.CDE_WORD&&S.word) CDE_WORD(S.word.id,S.wrongForges===0&&!S.usedHint);
  if(S.wrongForges===0&&!S.usedHint) S.perfect++;
  const len=S.letters.length;
  let pts=Math.round((10+2*len)*(1+0.2*S.streak));
  if(S.hintStage>0){ pts=Math.max(5,Math.round(pts/2)); }
  S.streak++;
  S.score+=pts;
  if(S.score>S.best){ S.best=S.score; writeBest(S.best); }
  /* anvil-strike celebration */
  anvil(); FX.shake(Math.min(8+S.streak*1.5,18));
  try{
    const r=$('slots').getBoundingClientRect();
    FX.burst(r.left+r.width/2,r.top+r.height/2,34,'#fbbf24',7,1);
    FX.burst(r.left+r.width/2,r.top+r.height/2,20,'#60a5fa',5,0.8);
    FX.textPop(r.left+r.width/2,r.top-8,'+'+pts,'#fbbf24');
  }catch(e){}
  document.querySelectorAll('.slot').forEach(el=>{ el.classList.add('good'); el.classList.remove('next'); });
  $('forgeBtn').classList.remove('ready');
  /* the reveal: photo appears on listen-only rounds, word is pronounced again */
  $('photoCard').classList.remove('myst');
  $('heWord').style.display=$('heWord').textContent?'':'none';
  say(S.word.en);
  const gloss=$('heWord').textContent;
  setStatus(CDE_IC('hammer')+' '+L10N('clang')+' <bdi dir="ltr" lang="en"><b style="color:var(--grn)">'+S.word.en.toUpperCase()+'</b></bdi> '+L10N('forged','forged!')+(gloss?' · <span dir="rtl">'+gloss+'</span>':'')+' · <bdi dir="ltr">+'+pts+'</bdi>','var(--grn)');
  if(S.streak>=3) toast(CDE_IC('flame')+' '+L10N('combo')+' <bdi dir="ltr">×'+S.streak+'</bdi>');
  updateHUD();
  track('word_forged',{word:S.word.en,level:S.level,streak:S.streak});
  setTimeout(()=>{ if(window.cdeSayDone) window.cdeSayDone(1800,nextWord); else nextWord(); },1600);
}
function forgeWrong(){
  S.wrongForges++; S.streak=0;
  thud(); FX.shake(9);
  /* targeted feedback: only the WRONG letters shake red and pop back */
  const wrong=[];
  S.slots.forEach((s,i)=>{ if(s.ch!==S.letters[i]) wrong.push(i); });
  const slotEls=$('slots').children;
  wrong.forEach(i=>{ if(slotEls[i]) slotEls[i].classList.add('bad'); });
  const missN=wrong.length;
  setStatus(CDE_IC('circle-x')+' '+L10N(missN===1?'wrongOne':'wrongMany').replace('{n}',missN),'var(--red)');
  updateHUD();
  S.locked=true; // freeze taps during the shake
  setTimeout(()=>{
    S.locked=false;
    wrong.forEach(i=>{ const s=S.slots[i]; if(s.tile>=0&&S.tiles[s.tile]) S.tiles[s.tile].used=false; S.slots[i]={ch:null,tile:-1}; });
    popSnd();
    renderSlots(); renderPad(); refreshForge();
    /* two-stage hints */
    if(S.wrongForges>=4){ S.hintStage=2; S.usedHint=true; updateHintGlow(); autoFill(); }
    else if(S.wrongForges>=2){ S.hintStage=1; S.usedHint=true; updateHintGlow();
      setStatus(L10N('hint',CDE_IC('lightbulb')+' Hint: the glowing tile goes in the next slot!'),'var(--gold)'); }
    say(S.word.en);
  }, RM?120:820);
}

/* play-depth beacon (cde_learn channel) — same guards as land-beacon.js:
   automation (navigator.webdriver) and owner devices (cde_internal) never count */
function learnBeacon(ev){
  try{
    if(navigator.webdriver) return;
    if(localStorage.getItem('cde_internal')==='1') return;
    var l = 'en'; try { var sl = localStorage.getItem('cde_lang'); if (['he','es','ar'].indexOf(sl) >= 0) l = sl; } catch(e) {}
    if(navigator.sendBeacon) navigator.sendBeacon('/api/land', JSON.stringify({batch:[{e:ev,i:'spelling-forge'}], l:l}));
  }catch(e){}
}
learnBeacon('g_open'); /* per-game opens (cde_land only knows the 'games' class) */

function nextWord(){
  if(S.screen!=='play') return;
  S.wordIdx++;
  if(S.wordIdx>=WORDS_PER_LEVEL){
    S.wordIdx=0; S.level++;
    if(S.level>MAXLV){ winGame(); return; }
    toast(L10N('level',CDE_IC('arrow-up')+' LEVEL ')+S.level+(S.level>=7?L10N('listenOnly',' — '+CDE_IC('headphones')+' listen-only!'):''));
    learnBeacon('g_lvl');
    chord(659);
  }
  buildRound();
}

/* ---------- screens ---------- */
function show(s){ S.screen=s; ['menu','play','win'].forEach(x=>$(x).classList.toggle('show',x===s)); }
function start(){
  Object.assign(S,{level:1,wordIdx:0,score:0,streak:0,forged:0,perfect:0,locked:false,autoFilling:false,
    wrongForges:0,hintStage:0,usedHint:false,usedIds:new Set()});
  S.runStartBest=S.best;
  ac();
  show('play'); buildRound();
  track('game_start',{});
  learnBeacon('g_start'); /* opens fire on page load; this separates menu exits from play exits */
}
function winGame(){
  const isBest=S.score>0&&S.score>S.runStartBest;
  $('winBody').innerHTML=L10N('lbScore',CDE_IC('star')+' Score')+' <b>'+S.score+'</b>'
    +(isBest?' · <b style="color:var(--gold)">'+L10N('lbNewBest',CDE_IC('star')+' NEW BEST!')+'</b>':' · '+L10N('lbBest','best')+' <b>'+S.best+'</b>')
    +'<br>'+L10N('lbForged',CDE_IC('hammer')+' Forged')+' <b>'+S.forged+'</b> '+L10N('lbWordsAcross','words across all')+' <b>'+MAXLV+'</b> '+L10N('lbLevels','levels')
    +'<br>'+L10N('lbPerfect',CDE_IC('sparkles')+' First-strike words (no misses, no hints):')+' <b>'+S.perfect+'</b>';
  show('win');
  if(window.CDE_END) CDE_END({game:'spelling-forge',again:$('againBtn'),good:true,hide:[document.querySelector('#win a[data-l10n=home]')]});
  chord(659); setTimeout(()=>chord(784),220);
  try{ const r=$('winTitle').getBoundingClientRect(); FX.burst(r.left+r.width/2,r.bottom,40,'#fbbf24',8,1.2); }catch(e){}
  track('game_complete',{score:S.score,perfect:S.perfect});
  learnBeacon('g_cmp');
}

/* ---------- wiring ---------- */
$('startBtn').addEventListener('click',start);
$('againBtn').addEventListener('click',start); // play again without reload
$('forgeBtn').addEventListener('click',forge);
$('sayBtn').addEventListener('click',()=>{ ac(); if(S.word) say(S.word.en); });
$('mute').addEventListener('click',()=>{ muted=!muted; $('mute').innerHTML=muted?CDE_IC('volume-x'):CDE_IC('volume-2');
  if(muted){ try{ if('speechSynthesis' in window) speechSynthesis.cancel(); }catch(e){} } });
$('photo').addEventListener('error',()=>{ $('photoCard').classList.add('myst'); });

/* ---------- test/debug contract (real input paths only) ---------- */
window.SF={
  get state(){ return S; },
  tapTile, tapSlot, forge, start,
  dbg:{
    get word(){ return S.word; },
    get slots(){ return S.slots.map(s=>s.ch); },
    get score(){ return S.score; },
    get best(){ return S.best; },
    get hintStage(){ return S.hintStage; },
    /* fill the word correctly via the same tap path the pad uses */
    solveForTest(){ let g=0;
      while(S.slots.some(s=>s.ch===null)&&g++<24){
        const j=S.slots.findIndex(s=>s.ch===null), need=S.letters[j];
        const i=S.tiles.findIndex(t=>!t.used&&t.ch===need);
        if(i<0) break; tapTile(i,true);
      } },
    /* nudge one letter wrong (guaranteed-wrong guess), then forge → a real miss */
    wrongForTest(){ if(!S.word||S.locked) return;
      while(S.slots.some(s=>s.ch!==null)) tapSlot(S.slots.findIndex(s=>s.ch!==null));
      let g=0,nudged=false;
      while(S.slots.some(s=>s.ch===null)&&g++<24){
        const j=S.slots.findIndex(s=>s.ch===null), need=S.letters[j];
        let i=-1;
        if(!nudged){ i=S.tiles.findIndex(t=>!t.used&&t.ch!==need); if(i>=0) nudged=true; }
        if(i<0) i=S.tiles.findIndex(t=>!t.used&&t.ch===need);
        if(i<0) i=S.tiles.findIndex(t=>!t.used);
        if(i<0) break; tapTile(i,true);
      }
      forge(); },
  },
};

/* ---- leave-guard: during an active run the home pill needs two taps ----
   First tap arms it ("Leave game? Tap again") for 3s; second tap leaves.
   On the menu / win screens a single tap navigates as usual. */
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

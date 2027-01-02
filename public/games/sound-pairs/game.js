/* Sound Pairs — minimal-pair listening game (/games/sound-pairs/).
   One word plays; the child taps which of two near-identical words it was.
   HOW IT TEACHES (01-02; before it, most children left in the first two rounds of level 1, where the answers were two English
   words to read, and a level passed whatever the score):
   - Level 1 is the picture level: the five pairs whose two words both have a photo on the site. Each pair is first MET (two
     photo cards, both words said slowly, tap a card to hear it as often as wanted), then asked at once, then once more mixed.
   - From level 2 on: one sound contrast a level, listening only (no photo), after a teach screen with the two sounds.
   - A miss: the right card lights, both words are said again, and the next round comes by itself. Hearing the word again
     before answering costs nothing, ever.
   - A level is 10 rounds and is PASSED with at most 2 misses (3 in the picture level; a listening level also at once after 6
     right from the start).
     Not passed: the teach step and one more try. Not passed twice: the run ends there, without the trophy, and the site
     offers an easier game (CDE_END good:false). What a coin and a listener get: tools/sound-pairs-sim.mjs.
   Audio = /audio/pairs/<word>.mp3, recorded for this game by scripts/pairs-audio.py. "Slowly" is the same clip at 0.8 speed.
   RULE: the two words of a pair are ONE speaker at one speed and one loudness; otherwise a child can go by the voice and
   never listen to the sound (src/__tests__/soundPairsVoice.test.js).
   No body-part words and no weapons reach a child (review 01-02): pack/back, mouth/mouse, thank/tank, feet/fit,
   heel/hill and cheek/chick are out; cheap/chip came in. thin/tin stay out (12-26: not heard clearly).
   Beacons (cookieless aggregates, same guards as land-beacon.js), no new name: g_open / g_start / g_lvl (a level played to
   its end, passed or not) / g_cmp (every level passed) @ sound-pairs, and mp @ <contrast>_<ok|no>; a picture-level answer
   counts under the contrast of its pair. Kept on the device: cde_sp_best (best stars per level), as before. */
(function(){
'use strict';
var T=function(k){ return window.CDE_T?window.CDE_T(k):k; };
var LANG=window.CDE_LANG||'en';

// [word, he, es]
var W={
  pear:['אגס','pera'],bear:['דוב','oso'],pea:['אפונה','guisante'],bee:['דבורה','abeja'],pig:['חזיר','cerdo'],big:['גדול','grande'],
  pack:['לארוז','empacar'],back:['גב','espalda'],park:['פארק','parque'],bark:['לנבוח','ladrar'],
  cat:['חתול','gato'],cut:['לחתוך','cortar'],cap:['כובע מצחייה','gorra'],cup:['כוס','taza'],bag:['תיק','bolsa'],bug:['חרק','bicho'],
  hat:['כובע','sombrero'],hut:['בקתה','cabaña'],fan:['מאוורר','ventilador'],fun:['כיף','diversión'],ran:['רץ (בעבר)','corrió'],run:['לרוץ','correr'],
  pen:['עט','bolígrafo'],pan:['מחבת','sartén'],bed:['מיטה','cama'],bad:['רע','malo'],ten:['עשר','diez'],tan:['שזוף','bronceado'],
  men:['גברים','hombres'],man:['איש','hombre'],pet:['חיית מחמד','mascota'],pat:['ללטף','acariciar'],
  three:['שלוש','tres'],tree:['עץ','árbol'],thin:['רזה','delgado'],tin:['פח','lata'],think:['לחשוב','pensar'],sink:['כיור','fregadero'],
  mouth:['פה','boca'],mouse:['עכבר','ratón'],thank:['להודות','agradecer'],tank:['טנק','tanque'],path:['שביל','sendero'],pass:['לעבור','pasar'],
  sheep:['כבשה','oveja'],ship:['ספינה','barco'],seat:['מושב','asiento'],sit:['לשבת','sentarse'],feet:['כפות רגליים','pies'],fit:['להתאים','quedar bien'],
  heel:['עקב','talón'],hill:['גבעה','colina'],eat:['לאכול','comer'],it:['זה','eso'],
  vest:['אפוד','chaleco'],west:['מערב','oeste'],vet:['וטרינר','veterinario'],wet:['רטוב','mojado'],vent:['פתח אוורור','rejilla'],went:['הלך (בעבר)','fue'],
  they:['הם','ellos'],day:['יום','día'],then:['אז','entonces'],den:['מאורה','guarida'],though:['למרות','aunque'],dough:['בצק','masa'],
  those:['ההם','esos'],doze:['לנמנם','dormitar'],breathe:['לנשום','respirar'],breed:['גזע','raza'],
  leave:['לעזוב','irse'],live:['לגור','vivir'],sleep:['לישון','dormir'],slip:['להחליק','resbalar'],cheek:['לחי','mejilla'],chick:['אפרוח','pollito'],
  cheap:['זול','barato'],chip:['צ׳יפס','papa frita']   // the same glosses as SP_V2.gloss below: every language plays this pair
};
var LEVELS=[
  {id:'pics', label:{en:'',he:'',es:''}, pics:1, pairs:[['pear','bear'],['pea','bee'],['three','tree'],['cap','cup'],['sheep','ship']]},
  {id:'p-b', label:{en:'P or B?',he:'P או B',es:'¿P o B?'}, pairs:[['pear','bear'],['pea','bee'],['pig','big'],['park','bark']]},
  {id:'a-u', label:{en:'a (cap) or u (cup)?',he:'a (cap) או u (cup)',es:'¿a (cap) o u (cup)?'}, pairs:[['cat','cut'],['cap','cup'],['bag','bug'],['hat','hut'],['fan','fun'],['ran','run']]},
  {id:'e-a', label:{en:'e (pen) or a (pan)?',he:'e (pen) או a (pan)',es:'¿e (pen) o a (pan)?'}, pairs:[['pen','pan'],['bed','bad'],['ten','tan'],['men','man'],['pet','pat']]},
  {id:'th', label:{en:'th (three) or t (tree), s (sink)?',he:'th (three) או t (tree), s (sink)',es:'¿th (three) o t (tree), s (sink)?'}, pairs:[['three','tree'],['think','sink'],['path','pass']]},
  {id:'th-d', label:{en:'th (they) or d (day)?',he:'th (they) או d (day)',es:'¿th (they) o d (day)?'}, pairs:[['they','day'],['then','den'],['those','doze']]},
  {id:'ee-i', label:{en:'ee (sheep) or i (ship)?',he:'ee (sheep) או i (ship)',es:'¿ee (sheep) o i (ship)?'}, pairs:[['sheep','ship'],['seat','sit'],['eat','it'],['leave','live'],['sleep','slip'],['cheap','chip']]},
  {id:'v-w', label:{en:'v (vest) or w (west)?',he:'v (vest) או w (west)',es:'¿v (vest) o w (west)?'}, pairs:[['vest','west'],['vet','wet'],['vent','went']]}
];
// A level: 10 rounds, passed with at most 2 misses; a listening level also at once after 6 right from the start. Two tries.
var ROUNDS=10, MISS_OK=2, PICS_MISS_OK=3, STRAIGHT=6, TRIES=2, SLOW=0.8;   // the picture level mixes three hard sounds: one more miss is allowed there
var AFTER_MISS=700;   // ms the missed round still stands after both words were said again
window.SP_PAUSE=function(ms){ AFTER_MISS=ms; };   // the walk in e2e/lib/child-view.mjs looks at that screen on two phones
// the words with a photo of their own on the site (/images/<word>.webp, each with its record in scripts/IMAGE_SOURCES.json)
var PIC={pear:1,bear:1,pea:1,bee:1,three:1,tree:1,cap:1,cup:1,sheep:1,ship:1};

/* teach = the two sounds of each contrast + one example word each (a pair of the level, so clips that level plays; a pair
           with photos where the level has one);
   es    = contrasts Spanish speakers merge (sh/ch, short e/i): a teaching reason for two more levels in that interface
           only (Hebrew keeps both apart). Same clips folder and same one-voice rule. b/v, j/y and s+consonant: no pair
           with clips for both words. quiet = its answers are not counted until the shape of that item is approved.
   order = ONE order, easiest first for a Hebrew speaker, who is most of the players (share of right answers per contrast
           in the Hebrew interface, four weeks to 01-02: v-w highest, then th, p-b, a-u, e-a, th-d, ee-i; p-b leads the
           listening levels because its words are the ones just met with photos). Until 01-02 Hebrew and English had two
           orders and Spanish the old game.
   Labels and glosses below are MACHINE DRAFT for he/es (not reviewed). */
var SP_V2={
  // '<sound>/<word> <sound>/<word>'
  teach:{'p-b':'p/pear b/bear','a-u':'a/cap u/cup','e-a':'e/pen a/pan','th':'th/three t/tree','th-d':'th/they d/day',
    'ee-i':'ee/sheep i/ship','v-w':'v/vest w/west','sh-ch':'sh/ship ch/chip','e-i':'e/pen i/pin'},
  es:[
    {id:'sh-ch', quiet:1, label:{en:'sh (ship) or ch (chip)?',he:'sh (ship) או ch (chip)',es:'¿sh (ship) o ch (chip)?'},
     pairs:'ship/chip shop/chop sheep/cheap dish/ditch cash/catch'},
    {id:'e-i', quiet:1, label:{en:'e (pen) or i (pin)?',he:'e (pen) או i (pin)',es:'¿e (pen) o i (pin)?'},
     pairs:'pen/pin pet/pit set/sit peg/pig'}
  ],
  // [word, he, es] for the es-set words W lacks (MACHINE DRAFT)
  gloss:{chip:['צ׳יפס','papa frita'],shop:['חנות','tienda'],chop:['לקצוץ','picar'],cheap:['זול','barato'],
    dish:['צלחת','plato'],ditch:['תעלה','zanja'],cash:['מזומן','efectivo'],catch:['לתפוס','atrapar'],
    pin:['סיכה','alfiler'],pit:['בור','hoyo'],set:['ערכה','conjunto'],let:['להרשות','dejar'],lit:['דלוק','encendido'],peg:['אטב','pinza']},
  order:['pics','p-b','v-w','th','th-d','a-u','e-a','ee-i'],
  esAfter:{'p-b':'sh-ch','th-d':'e-i'}   // the Spanish interface: sh-ch after p-b, short e-i before a-u
};
(function(){
  var byId={}, ids=[];
  LEVELS.concat(SP_V2.es.map(function(l){
    return {id:l.id, quiet:l.quiet, label:l.label, pairs:l.pairs.split(' ').map(function(p){ return p.split('/'); })};
  })).forEach(function(l){ byId[l.id]=l; });
  SP_V2.order.forEach(function(id){ ids.push(id); if(LANG==='es'&&SP_V2.esAfter[id]) ids.push(SP_V2.esAfter[id]); });
  LEVELS=ids.map(function(id){ return byId[id]; });
  Object.keys(SP_V2.gloss).forEach(function(k){ if(!W[k]) W[k]=SP_V2.gloss[k]; });
})();
window.SP_LEVELS=LEVELS; // read by the audio-coverage test harness

function beacon(ev,item){
  try{
    if(navigator.webdriver) return;
    if(localStorage.getItem('cde_internal')==='1') return;
    if(!navigator.sendBeacon) return;
    var l=LANG==='he'||LANG==='es'?LANG:'en';
    navigator.sendBeacon('/api/land', JSON.stringify({batch:[{e:ev,i:item}], l:l}));
  }catch(e){}
}
beacon('g_open','sound-pairs');

// ?v: browsers keep a clip for a week whatever the service worker does, so a set that is recorded again needs a new address.
// Without it a child who played before would hear one word of a pair from the old set and its partner from the new one.
var clip=null, CLIPS='?v=2';
function play(word, done, rate){
  try{
    if(clip){ clip.onended=null; clip.pause(); }
    clip=new Audio('/audio/pairs/'+word+'.mp3'+CLIPS);
    if(rate){ clip.defaultPlaybackRate=rate; clip.playbackRate=rate; }   // the same clip, slower (the browser keeps the pitch)
    if(done) clip.onended=done;
    var p=clip.play(); if(p&&p.catch) p.catch(function(){ if(done) done(); });
    if(window.cdeWatch){ var c=clip; cdeWatch(c,function(){ c.onended=null; if(done) done(); }); }
  }catch(e){ if(done) done(); }
}
function hush(){ if(clip){ clip.onended=null; clip.pause(); } }
function shuffle(a){ var b=a.slice(); for(var i=b.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=b[i]; b[i]=b[j]; b[j]=t; } return b; }
function el(tag,cls,text){ var n=document.createElement(tag); if(cls) n.className=cls; if(text!=null) n.textContent=text; return n; }
// own static strings only (they carry drawn-icon markup) — never words, names or scores
function elh(tag,cls,html){ var n=document.createElement(tag); if(cls) n.className=cls; n.innerHTML=html; return n; }
var IC=window.CDE_IC||function(){ return ''; };
function gloss(w){ return LANG==='he'?W[w][0]:LANG==='es'?W[w][1]:''; }
function photo(w){ var i=document.createElement('img'); i.src='/images/'+w+'.webp'; i.alt=''; i.width=200; i.height=200; i.className='opt-pic'; return i; }
// the contrast an answer is counted under: its own level; in the picture level, the listening level that holds the same pair
function contrast(lv,pair){
  if(!lv.pics) return lv.quiet?null:lv.id;
  for(var i=0;i<LEVELS.length;i++) if(!LEVELS[i].pics&&!LEVELS[i].quiet&&LEVELS[i].pairs.some(function(p){ return p.join()===pair.join(); })) return LEVELS[i].id;
  return null;
}

var app=document.getElementById('app');
var S={lvl:0,round:0,score:0,miss:0,res:[],rounds:[],misses:{},started:false};
window.S=S; // game-clicks.js reads S.lvl (0-based): the picture level is level 1
var fails={};    // tries of a level that were not passed, one after the other
var won={};      // levels passed in this visit
var taught={};   // the teach screen was seen for this contrast (a level that was not passed shows it again)

// Every pair once before any comes back; a pair never comes back before two others were played (three-pair levels
// included), so no word is asked twice in a row. Which word of a pair is asked is random, but never the same one three times.
// The picture level: each pair is met and asked at once (rounds 1-5), then asked once more in a new order (rounds 6-10).
var GAP=2;
function plan(level){
  var out=level.pics?level.pairs.slice():[], asked={};   // the picture level meets its pairs in their order: the easy sounds first
  while(out.length<ROUNDS){
    var batch=shuffle(level.pairs), last=out.slice(-Math.min(GAP,level.pairs.length-1));
    // the pairs just played go to the back of the next batch, in the order they were played
    out=out.concat(batch.filter(function(p){ return last.indexOf(p)<0; }), last.filter(function(p){ return batch.indexOf(p)>=0; }));
  }
  return out.slice(0,ROUNDS).map(function(p,n){
    var k=p.join(), was=asked[k]||(asked[k]=[]), t=Math.random()<0.5?0:1;
    if(was.length>1&&was[was.length-1]===t&&was[was.length-2]===t) t=1-t;
    was.push(t);
    return {pair:p, target:p[t], other:p[1-t], order:shuffle(p), meet:!!level.pics&&!taught[level.id]&&n<level.pairs.length};
  });
}

function startLevel(i){
  S.lvl=i; S.round=0; S.score=0; S.miss=0; S.res=[]; S.rounds=plan(LEVELS[i]); S.misses[LEVELS[i].id]=0;   // a level played again counts its last try
  step();
}
// what the child sees next in this level: a pair to meet, the two sounds of the contrast, or a round
function step(){
  var lv=LEVELS[S.lvl], r=S.rounds[S.round];
  if(r.meet&&!r.met) return renderTeach(T('meetTitle'), r.order.map(function(w){ return [null,w]; }), function(){ r.met=true; });
  if(!lv.pics&&!taught[lv.id]) return renderTeach(T('teachTitle'), SP_V2.teach[lv.id].split(' ').map(function(s){ return s.split('/'); }), function(){ taught[lv.id]=true; });
  renderRound();
}

// The teach step. ex = [[sound|null, word], [sound|null, word]]: the two words are said slowly in turn, each card says its
// word again on a tap, as often as the child likes. With photos when both words have one.
function renderTeach(title, ex, seen){
  var my=++roundId;
  var live=function(){ return my===roundId; };
  var pics=ex.every(function(e){ return PIC[e[1]]; });
  app.textContent='';
  app.appendChild(header());
  var h=elh('p','teach-h',IC('ear')+' '); h.appendChild(document.createTextNode(title));
  app.appendChild(h);
  var opts=el('div','opts teach'+(pics?' pics':'')), cards=[];
  var turn=0;   // every tap on a card and every "hear both" takes the turn: what an earlier one still had to say is dropped
  var quiet=function(){ turn++; cards.forEach(function(c){ c.classList.remove('pulse'); }); return turn; };
  ex.forEach(function(e){
    var snd=e[0], w=e[1], at=snd?w.indexOf(snd):-1;
    var b=el('button','opt'); b.type='button'; b.setAttribute('data-word',w); b.setAttribute('aria-label',w);
    if(pics) b.appendChild(photo(w));
    if(snd) b.appendChild(el('span','teach-snd',snd)).setAttribute('dir','ltr');
    var word=el('span','opt-en');
    if(at<0) word.textContent=w;
    else { word.appendChild(document.createTextNode(w.slice(0,at))); word.appendChild(el('b','teach-mark',snd)); word.appendChild(document.createTextNode(w.slice(at+snd.length))); }
    b.appendChild(word);
    var g=gloss(w); if(g) b.appendChild(el('span','opt-gl',g));
    b.addEventListener('click',function(){ var t=quiet(); b.classList.add('pulse'); play(w,function(){ if(t===turn) b.classList.remove('pulse'); },SLOW); });
    opts.appendChild(b); cards.push(b);
  });
  app.appendChild(opts);
  var demo=function(){
    if(!live()) return;
    var t=quiet(), mine=function(){ return live()&&t===turn; };
    cards[0].classList.add('pulse');
    play(ex[0][1],function(){
      if(!mine()) return;
      cards[0].classList.remove('pulse'); cards[1].classList.add('pulse');
      setTimeout(function(){ if(mine()) play(ex[1][1],function(){ if(mine()){ cards[1].classList.remove('pulse'); go.classList.remove('wait'); } },SLOW); },350);
    },SLOW);
  };
  var row=el('div','row'); row.style.marginTop='16px';
  var both=elh('button','ghost',T('listenBoth')); both.type='button'; both.addEventListener('click',demo);
  // "Next" is pale until both words were said once (it works all the same): listen first
  var go=elh('button','next wait',T('next')); go.type='button'; go.id='teachGo';
  go.addEventListener('click',function(){ seen(); roundId++; hush(); renderRound(); });
  row.appendChild(both); row.appendChild(go);
  app.appendChild(row);
  setTimeout(function(){ if(live()&&!turn) demo(); }, 400);
  setTimeout(function(){ if(live()) go.classList.remove('wait'); }, 4500);
}

function header(){
  var lv=LEVELS[S.lvl];
  var h=el('div','hud');
  h.appendChild(el('div','hud-level',T('level')+' '+(S.lvl+1)+' '+T('of')+' '+LEVELS.length));
  var name=lv.label[LANG]||lv.label.en;
  if(name){ var lab=el('div','hud-label',name); lab.setAttribute('dir','ltr'); h.appendChild(lab); }
  var dots=el('div','dots');
  for(var i=0;i<ROUNDS;i++) dots.appendChild(el('span','dot'+(i<S.round?(S.res[i]?' done':' miss'):'')+(i===S.round?' now':'')));
  h.appendChild(dots);
  return h;
}

// Each round gets a token: delayed audio (the both-words replay after a wrong
// tap) checks it, so leaving the round early never plays over the next word.
var roundId=0;
function renderRound(){
  var r=S.rounds[S.round], lv=LEVELS[S.lvl], my=++roundId;
  var live=function(){ return my===roundId; };
  app.textContent='';
  app.appendChild(header());
  var answered=false, bad=null, written=false;
  var say=elh('button','big-say',IC('volume-2')); say.id='sayBtn'; say.type='button'; say.setAttribute('aria-label',T('again'));
  say.addEventListener('click',function(){ if(!answered) play(r.target); });   // again and again, at no cost
  app.appendChild(say);
  app.appendChild(el('p','ask',T('which')));
  var opts=el('div','opts'+(lv.pics?' pics':''));
  r.order.forEach(function(w){
    var b=el('button','opt'); b.type='button'; b.setAttribute('data-word',w);
    if(lv.pics) b.appendChild(photo(w));
    b.appendChild(el('span','opt-en',w));
    var g=gloss(w); if(g) b.appendChild(el('span','opt-gl',g));
    b.addEventListener('click',function(){
      if(answered) return; answered=true;
      var ok=w===r.target, item=contrast(lv,r.pair);
      if(item&&!written) beacon('mp',item+'_'+(ok?'ok':'no'));
      S.res[S.round]=ok;
      if(ok){
        S.score++; b.classList.add('ok');
        fb.innerHTML=T('right');
        setTimeout(function(){ if(live()) nextRound(); }, 900);
      } else {
        S.miss++; S.misses[lv.id]=(S.misses[lv.id]||0)+1;
        b.classList.add('no'); bad=b;
        var right=opts.querySelector('[data-word="'+r.target+'"]'); right.classList.add('ok');
        fb.textContent='';
        if(!written) fb.appendChild(document.createTextNode(T('youHeard')+' '));
        fb.appendChild(el('b','en',r.target));
        fb.appendChild(document.createTextNode(' — '+T('notWord')+' '));
        fb.appendChild(el('b','en',r.other));
        // both words once more, the right one first, then on by itself: a miss costs no tap
        var on=function(){ if(live()) setTimeout(function(){ if(live()) nextRound(); },AFTER_MISS); };
        setTimeout(function(){
          if(!live()) return;
          right.classList.add('pulse');
          play(r.target,function(){
            right.classList.remove('pulse');
            if(!live()) return;
            b.classList.add('pulse');
            setTimeout(function(){ if(live()) play(r.other,function(){ b.classList.remove('pulse'); on(); }); },350);
          });
        },500);
        // a clip that neither ends nor is given up (the phone was locked, the tab left): the child is never left on a dead screen.
        // Long enough for both words on a slow line.
        setTimeout(function(){ if(live()) nextRound(); },12000);
      }
    });
    opts.appendChild(b);
  });
  app.appendChild(opts);
  var fb=el('p','feedback'); fb.setAttribute('role','status'); app.appendChild(fb);
  if(S.round===0) app.appendChild(el('p','tip',T('tip')));
  // the clips cannot be heard on this device (word-audio.js): the word stands under the loudspeaker; a miss before that does not count
  if(window.cdeNoSound) cdeNoSound(function(){
    if(!live()) return;
    if(!answered){ written=true; var w=el('p','opt-en',r.target); w.id='written'; w.lang='en'; w.style.margin='0 0 14px'; app.insertBefore(w,opts); }
    if(bad){ bad.classList.remove('no'); bad=null; S.misses[lv.id]--; S.miss--; S.score++; S.res[S.round]=true; }
  });
  setTimeout(function(){ if(live()) play(r.target); }, 250);
}

function nextRound(){
  roundId++; // cancel anything still scheduled for the round being left
  hush();
  S.round++;
  var lv=LEVELS[S.lvl];
  if(S.round<ROUNDS&&!(!lv.pics&&S.round===STRAIGHT&&S.miss===0)) return step();
  endLevel();
}

function endLevel(){
  var lv=LEVELS[S.lvl], passed=S.miss<=(lv.pics?PICS_MISS_OK:MISS_OK), asked=S.round, nx=null, was=!!won[lv.id];
  beacon('g_lvl','sound-pairs');
  app.textContent='';
  if(passed){ fails[lv.id]=0; taught[lv.id]=true; won[lv.id]=true; }
  else if(!was){   // a level that was passed and is played again for fun can never end the run
    fails[lv.id]=(fails[lv.id]||0)+1; taught[lv.id]=false;   // the teach screen comes back before the second try
    if(fails[lv.id]>=TRIES) return renderEnd(false);
  }
  var stars=S.miss===0?3:2;   // a passed level never has one star: one star tells the site "too hard" (next-game.js)
  if(passed){
    try{ var best=JSON.parse(localStorage.getItem('cde_sp_best')||'{}'); if(!(best[lv.id]>=stars)){ best[lv.id]=stars; localStorage.setItem('cde_sp_best',JSON.stringify(best)); } }catch(e){}
    if(S.lvl===LEVELS.length-1){ beacon('g_cmp','sound-pairs'); return renderEnd(true); }
  }
  var box=el('div','card');
  if(passed){
    var st=elh('div','stars',IC('star').repeat(stars)+'<span style="opacity:.25">'+IC('star').repeat(3-stars)+'</span>'); st.setAttribute('role','img'); st.setAttribute('aria-label',stars+' / 3'); box.appendChild(st);
    box.appendChild(el('h2',null,CDE_LVL(S.lvl+1,LEVELS.length)));
  } else box.appendChild(el('h2',null,T('notYet')));
  var sc=box.appendChild(el('p','score',S.score+' / '+asked)); sc.setAttribute('dir','ltr');   // in Hebrew "7 / 10" was drawn as "10 / 7"
  CDE_SCORE(sc);
  var again=elh('button',passed||was?'ghost':'primary',T('retry')); again.type='button'; again.id='tryAgain';
  again.addEventListener('click',function(){ startLevel(S.lvl); });
  if(passed||was){
    nx=elh('button','primary',T('nextLevel')); nx.type='button'; nx.addEventListener('click',function(){ startLevel(S.lvl+1); });
    box.appendChild(nx);
  }
  box.appendChild(again);
  app.appendChild(box); (nx||again).focus();
  if(window.CDE_LEVEL) CDE_LEVEL(passed?{game:'sound-pairs',level:S.lvl,stars:stars,at:box}:{game:'sound-pairs',level:S.lvl,fail:true,at:box});
}

// all = every level was passed. Otherwise the run ended at a level that was not passed in two tries: no trophy, and the site
// offers an easier game next.
function renderEnd(all){
  var box=el('div','card');
  box.appendChild(elh('h2',null,T(all?'allDone':'endTry')));
  var worst=null; LEVELS.forEach(function(l){ if(!l.pics&&(S.misses[l.id]||0)>(worst?S.misses[worst.id]:0)) worst=l; });   // the picture level has no sound of its own to name
  var name=worst&&(worst.label[LANG]||worst.label.en);
  if(name){ box.appendChild(el('p',null,T('hardest'))); var w=el('p','hard',name); w.setAttribute('dir','ltr'); box.appendChild(w); }
  else if(all) box.appendChild(el('p',null,T('allRight')));
  var again=elh('button','primary',T('playAgain')); again.type='button';
  // after a run that ended at a level: that level again, with its teach step, not the whole game from the start
  again.addEventListener('click',function(){ fails={}; if(all){ S.misses={}; won={}; startLevel(0); } else { taught[LEVELS[S.lvl].id]=false; startLevel(S.lvl); } });
  box.appendChild(again);
  app.appendChild(box);
  if(window.CDE_END) CDE_END({game:'sound-pairs',again:again,good:all});
  (box.querySelector('[data-kdm-primary]')||again).focus();
}

document.getElementById('startBtn').addEventListener('click',function(){
  if(!S.started){ S.started=true; beacon('g_start','sound-pairs'); }
  document.getElementById('menu').hidden=true;
  try{ Object.keys(PIC).forEach(function(w){ var i=new Image(); i.src='/images/'+w+'.webp'; }); }catch(e){}   // level 1 shows them at once
  startLevel(0);
});
})();

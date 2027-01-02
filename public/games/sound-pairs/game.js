/* Sound Pairs — minimal-pair listening game (/games/sound-pairs/).
   One word plays; the child taps which of two near-identical words it was.
   Each level is one sound contrast Hebrew speakers merge (p/b, a/u, e/a, th,
   ee/i). A wrong tap replays the heard word and its partner so the difference
   is audible. Audio = /audio/pairs/<word>.mp3, recorded for this game by
   scripts/pairs-audio.py. RULE: the two words of a pair are ONE speaker at one
   speed and one loudness; otherwise a child can go by the voice and never listen
   to the sound (src/__tests__/soundPairsVoice.test.js).
   No body-part words and no weapons reach a child (review 01-02): pack/back, mouth/mouse, thank/tank, feet/fit,
   heel/hill and cheek/chick are out; cheap/chip (recorded for the Spanish set, one voice, heard right) came in. Every
   level still plays 8 rounds; fewer pairs go round in p-b (4), th (3) and ee-i (6). thin/tin stay out (12-26: not heard
   clearly), so th has no other pair with clips.
   Beacons (cookieless aggregates, same guards as land-beacon.js): g_open /
   g_start / g_lvl / g_cmp @ sound-pairs, and mp @ <contrast>_<ok|no>. */
(function(){
'use strict';
var T=function(k){ return window.CDE_T?window.CDE_T(k):k; };
var LANG=window.CDE_LANG||'en';
// SP v2 (idea run 8, CDE #1), on for en and he (owner 12-22), es as before until its
// copy freeze ends: a teach step before each contrast's first round, a Spanish-speaker
// level set, and the level order per interface language. Must come after LANG.
var SP_V2_ON=LANG!=='es';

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
  {id:'p-b', label:{en:'P or B?',he:'P או B',es:'¿P o B?'}, pairs:[['pear','bear'],['pea','bee'],['pig','big'],['park','bark']]},
  {id:'a-u', label:{en:'a (cat) or u (cut)?',he:'a (cat) או u (cut)',es:'¿a (cat) o u (cut)?'}, pairs:[['cat','cut'],['cap','cup'],['bag','bug'],['hat','hut'],['fan','fun'],['ran','run']]},
  {id:'e-a', label:{en:'e (pen) or a (pan)?',he:'e (pen) או a (pan)',es:'¿e (pen) o a (pan)?'}, pairs:[['pen','pan'],['bed','bad'],['ten','tan'],['men','man'],['pet','pat']]},
  {id:'th', label:{en:'th (three) or t/s (tree)?',he:'th (three) או t/s (tree)',es:'¿th (three) o t/s (tree)?'}, pairs:[['three','tree'],['think','sink'],['path','pass']]},
  {id:'th-d', label:{en:'th (they) or d (day)?',he:'th (they) או d (day)',es:'¿th (they) o d (day)?'}, pairs:[['they','day'],['then','den'],['those','doze']]},
  {id:'ee-i', label:{en:'ee (sheep) or i (ship)?',he:'ee (sheep) או i (ship)',es:'¿ee (sheep) o i (ship)?'}, pairs:[['sheep','ship'],['seat','sit'],['eat','it'],['leave','live'],['sleep','slip'],['cheap','chip']]},
  {id:'v-w', label:{en:'v (vest) or w (west)?',he:'v (vest) או w (west)',es:'¿v (vest) o w (west)?'}, pairs:[['vest','west'],['vet','wet'],['vent','went']]}
];
var ROUNDS=8;

/* SP v2 data, one table (used only when SP_V2_ON):
   teach = the two sounds of each contrast + one example word each (the first
           pair of the level, so it is a clip that level already plays);
   es    = contrasts Spanish speakers merge (sh/ch, short e/i). Same clips folder
           and same rule as above (until 12-26 they borrowed Read It!'s /audio/cvc/
           clips, where the two words of a pair could be two different speakers).
           b/v, j/y and s+consonant were dropped: no pair with clips for both words.
           quiet = its answers are not counted until the shape of that item is approved.
   order = levels easiest first per interface language. Evidence for he and en: right
           answers per contrast, 6 weeks to 12-22 (he: v-w 80, p-b 65, th-d 63, th 61,
           a-u 60, e-a 59, ee-i 45; en: v-w 90, th 78, a-u 75, p-b 74, e-a 67, th-d 63,
           ee-i 61). p-b stays first: familiar letters, and the same start as before,
           so its score can be compared. es is a priori.
   Labels and glosses below are MACHINE DRAFT for he/es (not reviewed). */
var SP_V2={
  // '<sound>/<word> <sound>/<word>'
  teach:{'p-b':'p/pear b/bear','a-u':'a/cat u/cut','e-a':'e/pen a/pan','th':'th/three t/tree','th-d':'th/they d/day',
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
  order:{
    he:['p-b','v-w','th-d','th','a-u','e-a','ee-i'],
    en:['p-b','v-w','th','a-u','e-a','th-d','ee-i'],
    es:['p-b','sh-ch','th','v-w','th-d','e-i','e-a','a-u','ee-i']
  }
};
if(SP_V2_ON){
  var byId={};
  LEVELS.concat(SP_V2.es.map(function(l){
    return {id:l.id, quiet:l.quiet, label:l.label, pairs:l.pairs.split(' ').map(function(p){ return p.split('/'); })};
  })).forEach(function(l){ byId[l.id]=l; });
  LEVELS=(SP_V2.order[LANG]||SP_V2.order.en).map(function(id){ return byId[id]; });
  Object.keys(SP_V2.gloss).forEach(function(k){ if(!W[k]) W[k]=SP_V2.gloss[k]; });
  // draft interface strings live apart in l10n.js and join only here
  var X=window.CDE_STRINGS_SP_V2, D=window.CDE_STRINGS;
  if(X&&D) Object.keys(X).forEach(function(l){ if(D[l]) Object.keys(X[l]).forEach(function(k){ if(D[l][k]==null) D[l][k]=X[l][k]; }); });
}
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
function play(word, done){
  try{
    if(clip){ clip.onended=null; clip.pause(); }
    clip=new Audio('/audio/pairs/'+word+'.mp3'+CLIPS);
    if(done) clip.onended=done;
    var p=clip.play(); if(p&&p.catch) p.catch(function(){ if(done) done(); });
    if(window.cdeWatch){ var c=clip; cdeWatch(c,function(){ c.onended=null; if(done) done(); }); }
  }catch(e){ if(done) done(); }
}
function shuffle(a){ var b=a.slice(); for(var i=b.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=b[i]; b[i]=b[j]; b[j]=t; } return b; }
function el(tag,cls,text){ var n=document.createElement(tag); if(cls) n.className=cls; if(text!=null) n.textContent=text; return n; }
// own static strings only (they carry drawn-icon markup) — never words, names or scores
function elh(tag,cls,html){ var n=document.createElement(tag); if(cls) n.className=cls; n.innerHTML=html; return n; }
var IC=window.CDE_IC||function(){ return ''; };
function gloss(w){ return LANG==='he'?W[w][0]:LANG==='es'?W[w][1]:''; }

var app=document.getElementById('app');
var S={lvl:0,round:0,score:0,rounds:[],misses:{},started:false};

// Every pair once before any comes back; a pair never comes back before two others were played (three-pair levels
// included), so no word is asked twice in a row. Which word of a pair is asked is random, but never the same one three times.
var GAP=2;
function plan(level){
  var out=[], asked={};
  while(out.length<ROUNDS){
    var batch=shuffle(level.pairs), last=out.slice(-Math.min(GAP,level.pairs.length-1));
    // the pairs just played go to the back of the next batch, in the order they were played
    out=out.concat(batch.filter(function(p){ return last.indexOf(p)<0; }), last.filter(function(p){ return batch.indexOf(p)>=0; }));
  }
  return out.slice(0,ROUNDS).map(function(p){
    var k=p.join(), was=asked[k]||(asked[k]=[]), t=Math.random()<0.5?0:1;
    if(was.length>1&&was[was.length-1]===t&&was[was.length-2]===t) t=1-t;
    was.push(t);
    return {target:p[t], other:p[1-t], order:shuffle(p)};
  });
}

function startLevel(i){
  S.lvl=i; S.round=0; S.score=0; S.rounds=plan(LEVELS[i]); S.misses[LEVELS[i].id]=0;   // a level played again counts its last try
  if(SP_V2_ON&&!taught[LEVELS[i].id]) return renderTeach();
  renderRound();
}

// v2 teach step: once per contrast per visit (a retry goes straight to play).
// The two sounds, one example word each, played in turn; tap a card to hear it again.
var taught={};
function renderTeach(){
  var lv=LEVELS[S.lvl], my=++roundId;
  var live=function(){ return my===roundId; };
  var ex=SP_V2.teach[lv.id].split(' ').map(function(s){ return s.split('/'); });
  app.textContent='';
  app.appendChild(header());
  var h=elh('p','teach-h',IC('ear')+' '); h.appendChild(document.createTextNode(T('teachTitle')));
  app.appendChild(h);
  var opts=el('div','opts teach'), cards=[];
  ex.forEach(function(e){
    var snd=e[0], w=e[1], at=w.indexOf(snd);
    var b=el('button','opt'); b.type='button'; b.setAttribute('data-word',w); b.setAttribute('aria-label',w);
    b.appendChild(el('span','teach-snd',snd)).setAttribute('dir','ltr');
    var word=el('span','opt-en');
    if(at<0) word.textContent=w;
    else { word.appendChild(document.createTextNode(w.slice(0,at))); word.appendChild(el('b','teach-mark',snd)); word.appendChild(document.createTextNode(w.slice(at+snd.length))); }
    b.appendChild(word);
    var g=gloss(w); if(g) b.appendChild(el('span','opt-gl',g));
    b.addEventListener('click',function(){ play(w); });
    opts.appendChild(b); cards.push(b);
  });
  app.appendChild(opts);
  var demo=function(){
    if(!live()) return;
    cards[0].classList.add('pulse');
    play(ex[0][1],function(){
      cards[0].classList.remove('pulse');
      if(!live()) return;
      cards[1].classList.add('pulse');
      setTimeout(function(){ if(live()) play(ex[1][1],function(){ cards[1].classList.remove('pulse'); }); },350);
    });
  };
  var row=el('div','row'); row.style.marginTop='16px';
  var both=elh('button','ghost',T('listenBoth')); both.type='button'; both.addEventListener('click',demo);
  var go=elh('button','next',T('next')); go.type='button'; go.id='teachGo';
  go.addEventListener('click',function(){
    taught[lv.id]=true; roundId++;
    if(clip){ clip.onended=null; clip.pause(); }
    renderRound();
  });
  row.appendChild(both); row.appendChild(go);
  app.appendChild(row);
  setTimeout(demo, 400);
}

function header(){
  var lv=LEVELS[S.lvl];
  var h=el('div','hud');
  h.appendChild(el('div','hud-level',T('level')+' '+(S.lvl+1)+' '+T('of')+' '+LEVELS.length));
  var lab=el('div','hud-label',lv.label[LANG]||lv.label.en); lab.setAttribute('dir','ltr');
  h.appendChild(lab);
  var dots=el('div','dots');
  for(var i=0;i<ROUNDS;i++) dots.appendChild(el('span','dot'+(i<S.round?' done':'')+(i===S.round?' now':'')));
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
  var say=elh('button','big-say',IC('volume-2')); say.id='sayBtn'; say.type='button'; say.setAttribute('aria-label',T('again'));
  say.addEventListener('click',function(){ play(r.target); });
  app.appendChild(say);
  var opts=el('div','opts');
  var answered=false, bad=null, written=false;
  r.order.forEach(function(w){
    var b=el('button','opt'); b.type='button'; b.setAttribute('data-word',w);
    b.appendChild(el('span','opt-en',w));
    var g=gloss(w); if(g) b.appendChild(el('span','opt-gl',g));
    b.addEventListener('click',function(){
      if(answered) return; answered=true;
      var ok=w===r.target;
      if(!lv.quiet&&!written) beacon('mp',lv.id+'_'+(ok?'ok':'no'));
      if(ok){
        S.score++; b.classList.add('ok');
        fb.innerHTML=T('right');
        setTimeout(function(){ if(live()) nextRound(); }, 900);
      } else {
        S.misses[lv.id]=(S.misses[lv.id]||0)+1;
        b.classList.add('no'); bad=b;
        var right=opts.querySelector('[data-word="'+r.target+'"]'); right.classList.add('ok');
        fb.textContent='';
        if(!written) fb.appendChild(document.createTextNode(T('youHeard')+' '));
        fb.appendChild(el('b','en',r.target));
        fb.appendChild(document.createTextNode(' — '+T('notWord')+' '));
        fb.appendChild(el('b','en',r.other));
        var both=elh('button','ghost',T('listenBoth')); both.type='button';
        var hearBoth=function(){
          if(!live()) return;
          right.classList.add('pulse');
          play(r.target,function(){
            right.classList.remove('pulse');
            if(!live()) return;
            b.classList.add('pulse');
            setTimeout(function(){ if(live()) play(r.other,function(){ b.classList.remove('pulse'); }); },350);
          });
        };
        both.addEventListener('click',hearBoth);
        var nx=elh('button','next',T('next')); nx.type='button';
        nx.addEventListener('click',nextRound);
        row.appendChild(both); row.appendChild(nx);
        setTimeout(hearBoth, 500);
      }
    });
    opts.appendChild(b);
  });
  app.appendChild(opts);
  var fb=el('p','feedback'); fb.setAttribute('role','status'); app.appendChild(fb);
  var row=el('div','row'); app.appendChild(row);
  if(S.round===0) app.appendChild(el('p','tip',T('tip')));
  // the clips cannot be heard on this device (word-audio.js): the word stands under the loudspeaker; a miss before that does not count
  if(window.cdeNoSound) cdeNoSound(function(){
    if(!live()) return;
    if(!answered){ written=true; var w=el('p','opt-en',r.target); w.id='written'; w.lang='en'; w.style.margin='0 0 14px'; app.insertBefore(w,opts); }
    if(bad){ bad.classList.remove('no'); bad=null; S.misses[lv.id]--; S.score++; }
  });
  setTimeout(function(){ if(live()) play(r.target); }, 250);
}

function nextRound(){
  roundId++; // cancel anything still scheduled for the round being left
  if(clip){ clip.onended=null; clip.pause(); }
  S.round++;
  if(S.round<ROUNDS) return renderRound();
  beacon('g_lvl','sound-pairs');
  var stars=S.score===ROUNDS?3:S.score>=6?2:1;
  try{ var best=JSON.parse(localStorage.getItem('cde_sp_best')||'{}'); var k=LEVELS[S.lvl].id; if(!(best[k]>=stars)){ best[k]=stars; localStorage.setItem('cde_sp_best',JSON.stringify(best)); } }catch(e){}
  app.textContent='';
  var last=S.lvl===LEVELS.length-1;
  if(last){ beacon('g_cmp','sound-pairs'); return renderEnd(); }
  var box=el('div','card');
  var st=elh('div','stars',IC('star').repeat(stars)+'<span style="opacity:.25">'+IC('star').repeat(3-stars)+'</span>'); st.setAttribute('role','img'); st.setAttribute('aria-label',stars+' / 3'); box.appendChild(st);
  box.appendChild(el('h2',null,CDE_LVL(S.lvl+1,LEVELS.length)));
  CDE_SCORE(box.appendChild(el('p','score',S.score+' / '+ROUNDS)));
  var nx=elh('button','primary',T('nextLevel')); nx.type='button'; nx.addEventListener('click',function(){ startLevel(S.lvl+1); });
  var again=elh('button','ghost',T('retry')); again.type='button'; again.addEventListener('click',function(){ startLevel(S.lvl); });
  box.appendChild(nx); box.appendChild(again);
  app.appendChild(box); nx.focus();
  if(window.CDE_LEVEL) CDE_LEVEL({game:'sound-pairs',level:S.lvl,stars:stars,at:box});
}

function renderEnd(){
  var box=el('div','card');
  box.appendChild(elh('h2',null,T('allDone')));
  var worst=null; LEVELS.forEach(function(l){ if((S.misses[l.id]||0)>(worst?S.misses[worst.id]:0)) worst=l; });
  if(worst){ box.appendChild(el('p',null,T('hardest'))); var w=el('p','hard',worst.label[LANG]||worst.label.en); w.setAttribute('dir','ltr'); box.appendChild(w); }
  else box.appendChild(el('p',null,T('allRight')));
  var again=elh('button','primary',T('playAgain')); again.type='button';
  again.addEventListener('click',function(){ S.misses={}; startLevel(0); });
  box.appendChild(again);
  app.appendChild(box);
  // the real result, as the sibling games send it (beginning-sounds: misses<=6 of 24 rounds, a quarter): a child who guessed
  // through is offered an easier next game instead of always this one's "next game leads"
  var missed=LEVELS.reduce(function(a,l){ return a+(S.misses[l.id]||0); },0);
  if(window.CDE_END) CDE_END({game:'sound-pairs',again:again,good:missed<=Math.round(LEVELS.length*ROUNDS/4)});
  (box.querySelector('[data-kdm-primary]')||again).focus();
}

document.getElementById('startBtn').addEventListener('click',function(){
  if(!S.started){ S.started=true; beacon('g_start','sound-pairs'); }
  document.getElementById('menu').hidden=true;
  startLevel(0);
});
})();

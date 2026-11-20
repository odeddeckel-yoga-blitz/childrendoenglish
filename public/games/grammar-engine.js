/* Grammar game engine — the sentence-token tapper shared by the grammar pilot games (/games/where-is-it/,
   pronoun-swap, yesterday-i, is-are-can, what-are-they-doing; plan briefs/grammar-learners-pilot-2026-11-17.md).
   A game page loads ../cde-l10n.js, ../word-audio.js, ../end-card.js, ./l10n.js, ./items.js (window.GR_BANK, the
   item bank) and this file, then calls CDE_GRAMMAR({game, code, scene}). One engine, four round types:
     gap  — a sentence with one gap: tap the word that fills it ("The cat is ___ the box." in / next to).
     swap — one part of the sentence is marked: tap the pronoun that replaces it ("Tom is tall." He / She / They).
     pick — a whole sentence: tap the picture it describes (three scenes; Where Is It? level 1).
     find — a sentence of [chunks] and a pronoun: tap the chunk the pronoun can stand for ("it" → the ball).
   Rules the e2e spec (e2e/grammar-games.spec.js) holds every game to:
     · nothing marks the answer before the tap (kit PATTERNS §2): options look alike, no alt text, no data-ok, and a
       gap round says nothing until it is answered (the spoken sentence would BE the answer). pick / swap / find rounds
       read the sentence first: hearing it does not give the answer away;
     · a round is never dealt answered, and a level never deals only one answer (at least two different answers);
     · the full sentence is said after every answer and the next round waits for it (kit §8g speech sync);
     · a miss shows the right sentence and never auto-advances.
   Clips: /games/<game>/audio/<slug of the sentence>.mp3 (Piper, whisper-checked: scripts/grammar-audio.py); the device
   voice only if a clip can't load. Beacons (cookieless aggregates, same guards as land-beacon.js): g_open / g_start /
   g_lvl / g_cmp @ <game> and gr @ <code>_l<level>_<ok|no>. */
(function(){
'use strict';
var T=function(k){ return window.CDE_T?window.CDE_T(k):k; };
var IC=window.CDE_IC||function(){ return ''; };

function shuffle(a){ var b=a.slice(); for(var i=b.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=b[i]; b[i]=b[j]; b[j]=t; } return b; }
function el(tag,cls,text){ var n=document.createElement(tag); if(cls) n.className=cls; if(text!=null) n.textContent=text; return n; }
// own static strings only (they carry drawn-icon markup) — never sentences, options or scores
function elh(tag,cls,html){ var n=document.createElement(tag); if(cls) n.className=cls; n.innerHTML=html; return n; }
function slug(s){ return String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''); }
function cap(s){ return s.charAt(0).toUpperCase()+s.slice(1); }
function chunks(s){ var out=[], re=/\[([^\]]+)\]/g, m; while((m=re.exec(s))) out.push(m[1]); return out; }
function plain(s){ return s.replace(/\[|\]/g,''); }
// the whole sentence once answered (same rule as fullSentence() in scripts/grammar-gate.mjs)
function full(it,mode){
  if(mode==='gap') return it.s.replace('___',it.a);
  if(mode==='swap') return it.s.replace(it.t,it.a);
  if(mode==='find'){ var c=chunks(it.s), at=c.indexOf(it.a), tail=(it.s.match(/\]([.!?])\s*$/)||[0,'.'])[1];
    return c.map(function(x,i){ return i===at?(i===0?cap(it.p):it.p):x; }).join(' ')+tail; }
  return it.s;
}
// what is read at the start of a round (null = nothing: a gap round's sentence is its answer)
function intro(it,mode){ return mode==='gap'?null:plain(it.s); }

window.CDE_GRAMMAR=function(cfg){
  var GAME=cfg.game, CODE=cfg.code, B=window.GR_BANK, LEVELS=B.levels, ROUNDS=cfg.rounds||6;
  var clip=function(text){ return '/games/'+GAME+'/audio/'+slug(text)+'.mp3'; };

  function beacon(ev,item){
    try{
      if(navigator.webdriver) return;
      if(localStorage.getItem('cde_internal')==='1') return;
      if(!navigator.sendBeacon) return;
      var L=window.CDE_LANG||'en', l=L==='he'||L==='es'?L:'en';
      navigator.sendBeacon('/api/land', JSON.stringify({batch:[{e:ev,i:item}], l:l}));
    }catch(e){}
  }
  beacon('g_open',GAME);

  function tts(s){ try{ if(!window.speechSynthesis) return; var u=new SpeechSynthesisUtterance(s); u.lang='en-US'; u.rate=0.9; speechSynthesis.cancel(); speechSynthesis.speak(u); }catch(e){} }
  function say(s){ if(window.cdeSay) window.cdeSay(s, function(){ tts(s); }, clip(s)); else tts(s); }
  function sayDone(cb){ if(window.cdeSayDone) window.cdeSayDone(4000,cb); else cb(); }

  // A level's rounds: ROUNDS items, no sentence twice, and never one answer for the whole level (kit §2).
  function plan(lv){
    var L=LEVELS[lv], items=L.items, n=Math.min(ROUNDS,items.length), pick;
    for(var k=0;k<50;k++){
      pick=shuffle(items).slice(0,n);
      var answers={}; pick.forEach(function(it){ answers[String(it.a).toLowerCase()]=1; });
      if(Object.keys(answers).length>1) break;
    }
    return pick.map(function(it){
      var opts=L.mode==='find'?chunks(it.s):shuffle(it.o);
      return {it:it, mode:L.mode, opts:opts, full:full(it,L.mode), intro:intro(it,L.mode)};
    });
  }

  var app=document.getElementById('app');
  var S={lvl:0,round:0,score:0,rounds:[],misses:0,started:false,answered:false,picked:null};
  var roundId=0;

  function header(){
    var h=el('div','hud');
    h.appendChild(el('div','hud-level',T('level')+' '+(S.lvl+1)+' '+T('of')+' '+LEVELS.length));
    h.appendChild(elh('div','hud-label',T('ask_'+LEVELS[S.lvl].id)));   // own string: may carry <bdi> for English words in Hebrew
    var dots=el('div','dots');
    for(var i=0;i<ROUNDS;i++) dots.appendChild(el('span','dot'+(i<S.round?' done':'')+(i===S.round?' now':'')));
    h.appendChild(dots);
    return h;
  }

  function picture(it,mode){
    if(mode==='pick') return null;
    if(it.scene&&cfg.scene){ var p=el('div','pic scene-pic'); p.innerHTML=cfg.scene(it.scene); return p; }
    if(it.n&&it.pic){
      var c=el('div','pic count c'+it.n);
      for(var i=0;i<it.n;i++){ var im=el('img'); im.src='/images/'+it.pic+'.webp'; im.alt=''; im.width=96; im.height=96; im.decoding='async'; c.appendChild(im); }
      return c;
    }
    var src=it.img||(it.pic?'/images/'+it.pic+'.webp':null);
    if(!src) return null;
    var w=el('div','pic'), img=el('img'); img.src=src; img.alt=''; img.width=240; img.height=180; img.decoding='async'; w.appendChild(img);
    return w;
  }

  function startLevel(i){ S.lvl=i; S.round=0; S.score=0; S.rounds=plan(i); renderRound(); }

  function renderRound(){
    var r=S.rounds[S.round], it=r.it, my=++roundId;
    var live=function(){ return my===roundId; };
    S.answered=false; S.picked=null;
    app.textContent='';
    app.appendChild(header());
    var pic=picture(it,r.mode);
    if(pic) app.appendChild(pic);
    // the say button: on the picture, else beside the sentence; hidden in a gap round until it is answered
    var sp=elh('button','say',IC('volume-2')); sp.type='button'; sp.id='sayBtn'; sp.setAttribute('aria-label',T('hear'));
    sp.hidden=!r.intro;
    sp.addEventListener('click',function(){ say(S.answered?r.full:r.intro); });
    // find: which pronoun the child is looking for
    if(r.mode==='find'){
      var ask=el('p','find-ask'); ask.appendChild(elh('span',null,T('findWho'))); ask.appendChild(document.createTextNode(' '));
      var chip=el('bdi','chip',it.p); chip.setAttribute('lang','en'); chip.setAttribute('dir','ltr'); ask.appendChild(chip);
      app.appendChild(ask);
    }
    var line=el('div','sent'); line.setAttribute('dir','ltr'); line.setAttribute('lang','en');
    var gapEl=null, target=null;
    if(r.mode==='gap'){
      var parts=it.s.split('___');
      if(it.pre) line.appendChild(el('span','pre',it.pre+' '));
      line.appendChild(document.createTextNode(parts[0]));
      gapEl=el('span','gap',' '); gapEl.setAttribute('aria-label','blank'); line.appendChild(gapEl);
      line.appendChild(document.createTextNode(parts[1]));
    } else if(r.mode==='swap'){
      var at=it.s.indexOf(it.t);
      line.appendChild(document.createTextNode(it.s.slice(0,at)));
      target=el('mark','target',it.t); line.appendChild(target);
      line.appendChild(document.createTextNode(it.s.slice(at+it.t.length)));
    } else if(r.mode==='pick'){
      line.textContent=it.s;
    }
    if(r.mode!=='find'){
      var row0=el('div','sent-row'); row0.appendChild(line); if(!pic) row0.appendChild(sp); app.appendChild(row0);
      if(pic) pic.appendChild(sp);
    }
    // options
    var opts=el('div','opts '+(r.mode==='pick'?'scenes':r.mode==='find'?'chunks':'toks'));
    opts.setAttribute('dir','ltr'); opts.setAttribute('lang','en');
    var btns=r.opts.map(function(o){
      var b=el('button','opt'); b.type='button'; b.setAttribute('data-opt',o);
      if(r.mode==='pick'){ b.innerHTML=cfg.scene({obj:it.scene.obj,ref:it.scene.ref,rel:o,ref2:it.scene.ref2}); b.setAttribute('aria-label',T('picture')); }
      else b.textContent=o;
      b.addEventListener('click',function(){ tap(o,b); });
      opts.appendChild(b); return b;
    });
    if(r.mode==='find'){
      // the sentence IS the options: chunks in order, then its end mark
      var row1=el('div','sent-row'); row1.appendChild(opts); opts.appendChild(el('span','tail',(it.s.match(/\]([.!?])\s*$/)||[0,'.'])[1]));
      row1.appendChild(sp); app.appendChild(row1);
    } else app.appendChild(opts);
    var fb=el('p','feedback'); fb.setAttribute('role','status'); app.appendChild(fb);
    var row=el('div','row'); app.appendChild(row);
    if(S.round===0&&S.lvl===0&&T('tip')) app.appendChild(elh('p','tip',T('tip')));
    if(r.intro) say(r.intro);

    function tap(o,b){
      if(S.answered||!live()) return;
      S.answered=true; S.picked=o;
      var ok=o===it.a;
      beacon('gr',CODE+'_l'+(S.lvl+1)+'_'+(ok?'ok':'no'));
      btns.forEach(function(x){ x.disabled=true; if(x.getAttribute('data-opt')===it.a) x.classList.add('right'); });
      b.classList.add(ok?'ok':'no');
      if(gapEl){ gapEl.textContent=it.a; gapEl.classList.add('filled'); }
      if(target){ target.textContent=it.a; target.classList.add('filled'); }
      fb.textContent='';
      fb.appendChild(elh('span','lead',T(ok?'right':'notQuite')));
      fb.appendChild(document.createTextNode(' '));
      var rev=el('bdi','reveal',r.full); rev.setAttribute('lang','en'); rev.setAttribute('dir','ltr'); fb.appendChild(rev);
      sp.hidden=false;
      say(r.full);
      if(ok){
        S.score++;
        setTimeout(function(){ if(live()) sayDone(function(){ if(live()) next(); }); }, 1400);
      } else {
        S.misses++;
        var nx=elh('button','next',T('next')); nx.type='button'; nx.id='nextBtn';
        nx.addEventListener('click',function(){ nx.disabled=true; sayDone(function(){ if(live()) next(); }); });
        row.appendChild(nx);
      }
    }
  }

  function stars(n){
    var s=el('div','stars'); s.setAttribute('aria-label',n+' / 3');
    for(var i=0;i<3;i++) s.appendChild(elh('span',i<n?'st on':'st',IC('star')));
    return s;
  }

  function next(){
    roundId++;
    S.round++;
    if(S.round<S.rounds.length) return renderRound();
    beacon('g_lvl',GAME);
    var st=S.score===S.rounds.length?3:S.score>=S.rounds.length-2?2:1;
    try{ var key='cde_'+CODE+'_best', best=JSON.parse(localStorage.getItem(key)||'{}'), k=LEVELS[S.lvl].id; if(!(best[k]>=st)){ best[k]=st; localStorage.setItem(key,JSON.stringify(best)); } }catch(e){}
    app.textContent='';
    if(S.lvl===LEVELS.length-1){ beacon('g_cmp',GAME); return renderEnd(); }
    var box=el('div','card');
    box.appendChild(stars(st));
    box.appendChild(el('h2',null,T('levelDone')));
    var sc=el('p','score',S.score+' / '+S.rounds.length); sc.setAttribute('dir','ltr'); box.appendChild(sc);
    var nx=elh('button','primary',T('nextLevel')); nx.type='button'; nx.id='nextLevelBtn'; nx.addEventListener('click',function(){ startLevel(S.lvl+1); });
    var again=elh('button','ghost',T('retry')); again.type='button'; again.addEventListener('click',function(){ startLevel(S.lvl); });
    box.appendChild(nx); box.appendChild(again);
    app.appendChild(box); nx.focus();
  }

  function renderEnd(){
    var box=el('div','card');
    box.appendChild(elh('h2',null,T('allDone')));
    box.appendChild(el('p',null,T(S.misses?'endSome':'allRight')));
    var again=elh('button','primary',T('playAgain')); again.type='button'; again.id='againBtn';
    again.addEventListener('click',function(){ S.misses=0; startLevel(0); });
    box.appendChild(again);
    app.appendChild(box);
    if(window.CDE_END) window.CDE_END({game:GAME,again:again,good:S.misses<=4});
    (box.querySelector('[data-kdm-primary]')||again).focus();
  }

  document.getElementById('startBtn').addEventListener('click',function(){
    if(!S.started){ S.started=true; beacon('g_start',GAME); }
    document.getElementById('menu').hidden=true;
    startLevel(0);
  });

  // test/debug contract (e2e/grammar-games.spec.js; no gameplay shortcuts — the helpers tap the real buttons)
  function btnFor(o){ var b=app.querySelectorAll('.opts .opt'); for(var i=0;i<b.length;i++) if(b[i].getAttribute('data-opt')===o) return b[i]; return null; }
  window.GR={
    S:S, LEVELS:LEVELS, ROUNDS:ROUNDS, GAME:GAME, B:B,
    dbg:{
      get state(){ return S; },
      get round(){ return S.rounds[S.round]||null; },
      get roundKey(){ var r=S.rounds[S.round]; return (r&&document.getElementById('menu').hidden)?S.lvl+':'+S.round:''; },
      plan:plan, full:full, intro:intro, clip:clip, slug:slug,
      startLevel:function(lvl){ roundId++; startLevel(lvl); },
      redraw:function(){ roundId++; renderRound(); },
      solveForTest:function(){ var r=S.rounds[S.round]; if(!r||S.answered) return false; btnFor(r.it.a).click(); return true; },
      missForTest:function(){ var r=S.rounds[S.round]; if(!r||S.answered) return false;
        var o=r.opts.filter(function(x){ return x!==r.it.a; })[0]; btnFor(o).click(); return true; }
    }
  };
};
})();

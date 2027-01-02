/* The engine of the three grammar games: /games/where-is-it/, /games/pronoun-swap/ and /games/yesterday-i/.
   A page loads cde-l10n.js, next-game.js, word-audio.js, end-card.js, its own l10n.js and items.js (window.GR_BANK, which deals
   the rounds), then this file, and calls CDE_GRAMMAR({game, key, scene}). Five kinds of round:
     pick — a sentence: tap the picture it describes.      gap  — a sentence with a gap: tap the word that is missing.
     say  — a question and a picture: tap the sentence that is true.
     swap — some words are marked: tap the pronoun for them.   find — a pronoun: tap the words it can stand for.
   How a level goes: six dots. A dot is filled when the first tap of a round is right. A wrong tap shows and says a sentence in
   which the tapped word is right, and the child tries again; after a second wrong tap the right one is shown. The level is done
   with six dots, at most L.most (12) rounds long; with fewer it is offered once more. So tapping without reading does not
   finish a level (src/__tests__/grammarCheats.test.js), and nothing is lost: no timer, no lives, no streak. After level 3 the
   rounds of all levels go on without end.
   Kept by src/__tests__/grammarPlay.test.js and e2e/grammar-games.spec.js:
     · nothing marks the answer before the tap, and a gap round says nothing until then (the spoken sentence would be the answer);
     · one voice: the recorded clip of the whole sentence, /games/<game>/audio/<slug>.mp3, never the voice of the device; a
       sentence is said once, the next round waits for its end, and a clip that cannot be loaded leaves the words on the screen.
   Counts (daily totals, the names every game has): g_open / g_start / g_lvl / g_cmp @ <game>. Saved on the device: the stars of
   each level (key: cde_wi_best, cde_ps_best, cde_yi_best); where Start goes on: go-on.js. */
(function(){
'use strict';
// THE ONE SWITCH for the Spanish grammar pages (/es/gramatica/...): on since January 2027 (it was false until then). scripts/build-grammar-pages.mjs reads
// it from here, so the pages, every link to them and the line under the Spanish start screen come and go together.
var ES_PAGES=true;
var T=function(k){ return window.CDE_T?window.CDE_T(k):k; };
var IC=window.CDE_IC||function(){ return ''; };
var GOAL=6, MOST=12;

function el(tag,cls,text){ var n=document.createElement(tag); if(cls) n.className=cls; if(text!=null) n.textContent=text; return n; }
// our own static strings only (they carry drawn icons), never a sentence, an answer or a score
function elh(tag,cls,html){ var n=document.createElement(tag); if(cls) n.className=cls; n.innerHTML=html; return n; }
// a Hebrew prefix with its hyphen, the English box after it and the mark that closes it stay on one line ("ה-Past Simple!"):
// the box is inline-block in Hebrew (grammar.css), so a line could break between the hyphen and the box
function keep(html){ return String(html).replace(/([\u05D0-\u05EA]+-)(<bdi\b[^>]*>[^<]*<\/bdi>)([!?.,:]*)/g,'<span class="nb">$1$2$3</span>'); }
function btn(cls,html,id,fn){ var b=elh('button',cls,html); b.type='button'; if(id) b.id=id; b.addEventListener('click',fn); return b; }
function english(n){ n.setAttribute('lang','en'); n.setAttribute('dir','ltr'); return n; }
function slug(s){ return String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''); }
function endMark(s){ return (s.match(/([.!?])\s*$/)||['','.'])[1]; }
// a sentence with one word in bold: the first time the word stands in it on its own
function marked(n,s,w){
  var at=w?s.toLowerCase().search(new RegExp('(^|[^a-z])'+w.toLowerCase()+'([^a-z]|$)')):-1;
  if(at<0){ n.textContent=s; return n; }
  if(s.charAt(at).toLowerCase()!==w.charAt(0).toLowerCase()) at++;
  n.appendChild(document.createTextNode(s.slice(0,at))); n.appendChild(el('b','',s.slice(at,at+w.length))); n.appendChild(document.createTextNode(s.slice(at+w.length))); return n;
}

window.CDE_GRAMMAR=function(cfg){
  var GAME=cfg.game, B=window.GR_BANK, LEVELS=B.levels, app=document.getElementById('app'), menu=document.getElementById('menu');
  var clip=function(s){ return '/games/'+GAME+'/audio/'+slug(s)+'.mp3'; };
  function beacon(ev){
    try{
      if(navigator.webdriver||localStorage.getItem('cde_internal')==='1'||!navigator.sendBeacon) return;
      var L=window.CDE_LANG; navigator.sendBeacon('/api/land',JSON.stringify({batch:[{e:ev,i:GAME}],l:L==='he'||L==='es'?L:'en'}));
    }catch(e){}
  }
  beacon('g_open');
  function say(s){ if(window.cdeSay) window.cdeSay(s,null,clip(s)); }
  function sayDone(cb){ if(window.cdeSayDone) window.cdeSayDone(6000,cb); else cb(); }

  // ---- stars on the device: which levels are done ----
  function best(){ try{ var b=JSON.parse(localStorage.getItem(cfg.key)||'{}'); return b&&typeof b==='object'&&!Array.isArray(b)?b:{}; }catch(e){ return {}; } }
  function keepStars(i,n){ var b=best(), k=LEVELS[i].id; if(b[k]>=n) return; b[k]=n; try{ localStorage.setItem(cfg.key,JSON.stringify(b)); }catch(e){} }
  // where Start starts; go-on.js keeps nothing in Spanish and Arabic: there it is the first level without stars
  function firstOpen(){ if(window.CDE_GO&&window.CDE_GO.on) return window.CDE_GO.at(); var b=best(); for(var i=0;i<LEVELS.length;i++) if(!b[LEVELS[i].id]) return i; return 0; }

  var S={lvl:0,from:0,asked:0,good:0,free:false,wrong:0,answered:false,started:false,weak:0,r:null}, seen=[], roundId=0, rnd=Math.random;
  function most(){ return LEVELS[S.lvl].most||MOST; }
  // a round that was not dealt a moment ago, and in free play a level that was not
  function deal(){
    if(S.free) S.from=(S.from+1+Math.floor(rnd()*(LEVELS.length-1)))%LEVELS.length;
    var r; for(var k=0;k<40;k++){ r=LEVELS[S.from].deal(rnd); if(seen.indexOf(r.key)<0) break; }
    seen.push(r.key); if(seen.length>8) seen.shift();
    return r;
  }

  function header(){
    var h=el('div','hud');
    h.appendChild(el('div','hud-level',S.free?T('free'):T('level')+' '+(S.lvl+1)+' '+T('of')+' '+LEVELS.length));
    h.appendChild(elh('div','hud-label',T('ask_'+LEVELS[S.from].id)));   // our own string: may carry <bdi> around English in Hebrew
    if(!S.free){ var d=el('div','dots'); d.setAttribute('role','img'); for(var i=0;i<GOAL;i++) d.appendChild(el('span','dot')); h.appendChild(d); dots(d); }
    return h;
  }
  function dots(d){ d=d||app.querySelector('.dots'); if(!d) return; [].forEach.call(d.children,function(x,i){ x.className='dot'+(i<S.good?' done':'')+(i===S.good?' now':''); }); d.setAttribute('aria-label',S.good+' / '+GOAL); }
  function image(names,cls){ var w=el('div',cls); names.forEach(function(name){ var im=el('img'); im.alt=''; im.width=200; im.height=200; im.decoding='async'; im.src='/games/'+GAME+'/img/'+name+'.webp'; w.appendChild(im); }); return w; }
  function drawn(x,cls){ if(x.scene&&cfg.scene) return elh('div',cls+' room',cfg.scene(x.scene)); return x.pics?image(x.pics,cls+' both'):x.pic?image([x.pic],cls):null; }

  function startLevel(i,free){ S.lvl=S.from=i; S.free=!!free; S.asked=S.good=0; seen=[]; round(); }
  function round(){ S.r=deal(); S.asked++; S.wrong=0; S.answered=false; draw(); }

  function draw(){
    var r=S.r, my=++roundId, live=function(){ return my===roundId; }, kept=app.contains(document.activeElement);
    S.answered=false; S.wrong=0; app.textContent=''; app.appendChild(header());
    var sp=btn('say',IC('volume-2'),'sayBtn',function(){ say(S.answered?r.full:r.intro); }); sp.setAttribute('aria-label',T('hear')); sp.hidden=!r.intro;
    if(r.mode!=='pick'){ var pic=drawn(r,'pic'); if(pic) app.appendChild(pic); }
    if(r.mode==='find'){ var ask=el('p','find-ask'); ask.appendChild(el('span','',T('findWho')+' ')); ask.appendChild(english(el('bdi','chip',r.p))); app.appendChild(ask); }

    // the sentence: with its gap, its marked words, or (find) with its parts as the buttons
    var line=english(el('div','sent')), gap=null, target=null, btns=[], row=el('div','sent-row');
    function opt(o,cls){ var b=btn('opt'+(cls||''),'','',function(){ tap(o,b); }); b.setAttribute('data-opt',o); btns.push(b); return b; }
    if(r.mode==='gap'){
      var two=r.s.split('___'); gap=el('span','gap',' '); gap.setAttribute('role','img'); gap.setAttribute('aria-label',T('gap'));
      line.appendChild(document.createTextNode(two[0])); line.appendChild(gap); line.appendChild(document.createTextNode(two[1]));
    } else if(r.mode==='swap'){
      var at=r.s.indexOf(r.t); target=el('mark','target',r.t);
      line.appendChild(document.createTextNode(r.s.slice(0,at))); line.appendChild(target); line.appendChild(document.createTextNode(r.s.slice(at+r.t.length)));
    } else if(r.mode==='find'){
      line.className='sent opts chunks';
      r.s.split(/(\[[^\]]+\])/).forEach(function(p){ if(!p) return; if(p.charAt(0)==='['){ var o=p.slice(1,-1), b=opt(o); b.textContent=o; line.appendChild(b); } else {
          // the full stop never leaves the last part
          var end=el('span','tail',p.trim()), last=line.lastChild;
          if(/^[.!?]$/.test(end.textContent)&&last){ var keep=el('span','end'); line.replaceChild(keep,last); keep.appendChild(last); keep.appendChild(end); } else line.appendChild(end);
        }
      });
    } else line.textContent=r.s;
    row.appendChild(line); row.appendChild(sp); app.appendChild(row);
    if(r.mode!=='find'){
      var box=english(el('div','opts '+(r.mode==='pick'?'scenes':r.mode==='say'?'lines':'toks')));
      r.opts.forEach(function(o,i){
        var b=opt(o); if(r.mode==='pick'){ b.innerHTML=cfg.scene(r.scenes[o]); b.setAttribute('aria-label',T('picture')+' '+(i+1)); } else b.textContent=o;
        box.appendChild(b);
      });
      app.appendChild(box);
    }
    var fb=el('div','feedback'); fb.setAttribute('role','status'); app.appendChild(fb);
    if(S.asked===1&&S.lvl===0&&!S.free&&T('tip')) app.appendChild(elh('p','tip',T('tip')));
    if(kept) btns[0].focus({preventScroll:true});   // a child who plays with the keyboard goes on from here
    if(r.intro) say(r.intro);

    function go(b){ if(b) b.disabled=true; sayDone(function(){ if(live()) next(); }); }
    function open(){   // the right one is known: it stands in the sentence, and the sentence is said (in level 1 it was said already)
      S.answered=true;
      btns.forEach(function(x){ x.setAttribute('aria-disabled','true'); if(x.getAttribute('data-opt')===r.a) x.classList.add('right'); });
      var put=r.mode==='swap'&&r.s.indexOf(r.t)===0?r.a.charAt(0).toUpperCase()+r.a.slice(1):r.a;
      if(gap){ gap.textContent=put; gap.classList.add('filled'); gap.removeAttribute('role'); gap.removeAttribute('aria-label'); }
      if(target){ target.textContent=put; target.classList.add('filled'); }
      sp.hidden=false; if(r.full!==r.intro) say(r.full);
    }
    function tell(ok){ fb.textContent=''; fb.className='feedback '+(ok?'yes':'not known'); var p=el('p','lead'); p.innerHTML=T(ok?'right':'notQuite'); if(r.mode!=='pick'||!ok){ p.appendChild(document.createTextNode(' ')); p.appendChild(english(el('bdi','reveal',r.full))); } fb.appendChild(p); }
    function tap(o,b){
      if(S.answered||!live()||b.getAttribute('aria-disabled')==='true') return;
      var tip=app.querySelector('.tip'); if(tip) app.removeChild(tip);
      if(o===r.a){
        if(!S.wrong&&!S.free){ S.good++; dots(); }
        b.classList.add('ok'); open(); tell(true);
        setTimeout(function(){ if(live()) go(); },S.wrong?1900:1300); return;
      }
      S.wrong++; b.classList.add('no'); b.setAttribute('aria-disabled','true');
      if(S.wrong>=2){ open(); tell(false); var nx=btn('next',T('next'),'nextBtn',function(){ go(nx); }); fb.appendChild(nx); if(app.contains(document.activeElement)) nx.focus({preventScroll:true}); return; }
      // the first wrong tap: where the tapped word would be right
      var w=r.why[o], v=el('div','why'), d=r.mode==='pick'?null:drawn(w,'mini'), p2=el('p');
      fb.textContent=''; fb.className='feedback not'; p2.appendChild(el('span','lead',T(r.mode==='pick'?'thisOne':'look')+' ')); p2.appendChild(marked(english(el('bdi','reveal')),w.say,w.hl));
      if(d) v.appendChild(d); v.appendChild(p2); fb.appendChild(v); say(w.say);
    }
  }

  function next(){
    if(S.free) return round();
    if(S.good>=GOAL) return won();
    if(S.asked>=most()) return notYet();
    round();
  }
  function stars(n){ var s=el('div','stars'); s.setAttribute('role','img'); s.setAttribute('aria-label',n+' / 3'); for(var i=0;i<3;i++) s.appendChild(elh('span',i<n?'st on':'st',IC('star'))); return s; }
  function card(){ roundId++; S.r=null; app.textContent=''; var c=el('div','card'); app.appendChild(c); return c; }
  function won(){
    var n=S.asked<=GOAL?3:S.asked<=GOAL+2?2:1, last=S.lvl===LEVELS.length-1, c=card();
    keepStars(S.lvl,n); beacon('g_lvl'); if(window.CDE_GO) window.CDE_GO.done(S.lvl,n); if(n===1) S.weak++;
    c.appendChild(stars(n)); c.appendChild(elh('h2','',keep(T(last?'allDone':'levelDone'))));
    if(last) return end(c);
    // the next level is THE button here; another game is offered as in every game: small, below, now and then (next-game.js)
    var nx=btn('primary nxt',T('nextLevel'),'nextLevelBtn',function(){ startLevel(S.lvl+1); });
    c.appendChild(nx); c.appendChild(btn('ghost',T('retry'),'retryBtn',function(){ startLevel(S.lvl); })); nx.focus();
    if(window.CDE_LEVEL) window.CDE_LEVEL({game:GAME,level:S.lvl,stars:n,at:c});
  }
  // fewer than six dots: nothing is taken away, the same level is offered once more; the second time in a row the shared small offer
  // comes, with an easier game (next-game.js)
  function notYet(){
    var c=card(); S.weak++; if(window.CDE_GO) window.CDE_GO.done(S.lvl,0); c.appendChild(el('h2','',T('almost'))); c.appendChild(el('p','',T('onceMore')));
    var a=btn('primary nxt',T('retry'),'retryBtn',function(){ startLevel(S.lvl); }); c.appendChild(a); a.focus();
    if(window.CDE_LEVEL) window.CDE_LEVEL({game:GAME,level:S.lvl,fail:true,at:c});
  }
  function end(c){
    beacon('g_cmp'); var good=!S.weak; c.appendChild(el('p','',T(good?'allRight':'endSome'))); S.weak=0;
    var again=btn('ghost',T('playAgain'),'againBtn',function(){ startLevel(window.CDE_GO?window.CDE_GO.from():0); }), more=btn('primary nxt',IC('play')+' '+T('keep'),'keepBtn',function(){ startLevel(0,true); });
    c.appendChild(again); c.appendChild(more);
    if(window.CDE_END) window.CDE_END({game:GAME,again:again,more:more,good:good});
    (c.querySelector('[data-kdm-primary]')||again).focus();
  }

  // ---- the start screen: Play goes on at the first level without stars; a level can also be picked ----
  function begin(i){ if(!S.started){ S.started=true; beacon('g_start'); } menu.hidden=true; if(window.scrollY) window.scrollTo(0,0); if(i<LEVELS.length) startLevel(i); else startLevel(0,true); }
  var rule=menu.querySelector('.sheet'); if(rule&&window.CDE_LANG==='es'&&!ES_PAGES) rule.hidden=true;   // the rule and the worksheet: no Spanish page yet
  document.getElementById('startBtn').addEventListener('click',function(){ begin(firstOpen()); });
  var pickRow=document.getElementById('levels'), have=best();
  if(pickRow) LEVELS.forEach(function(L,i){ var n=have[L.id]||0, b=btn('ghost lv',(n?IC('star')+' ':'')+T('level')+' '+(i+1),'',function(){ begin(i); }); b.setAttribute('data-lv',i); pickRow.appendChild(b); });

  // test / debug contract: no shortcuts, the helpers tap the real buttons
  function press(o){ var b=[].filter.call(app.querySelectorAll('.opt'),function(x){ return x.getAttribute('data-opt')===o; })[0]; if(b) b.click(); return !!b; }
  window.GR={ S:S, LEVELS:LEVELS, GAME:GAME, GOAL:GOAL, clip:clip, slug:slug, setRandom:function(f){ rnd=f; }, get r(){ return S.r; }, most:most,
    get roundKey(){ return S.r&&menu.hidden?(S.free?'free':S.lvl)+':'+S.asked:''; },
    dbg:{ startLevel:startLevel, redraw:draw, show:function(r){ S.r=r; draw(); },
      solveForTest:function(){ return !!S.r&&!S.answered&&press(S.r.a); },
      missForTest:function(){ if(!S.r||S.answered) return false; var o=S.r.opts.filter(function(x){ return x!==S.r.a&&![].some.call(app.querySelectorAll('.opt.no'),function(b){ return b.getAttribute('data-opt')===x; }); })[0]; return press(o); } } };
};
})();

/* Shared arcade end card (persona standard P1, UX audit CUX5). Each game keeps its
   own "play again" button (its listeners stay) and calls CDE_END when its end
   screen opens. The card then shows ONE primary action, picked by the result:
     good run → the next game: the SAME topic in another game, with its picture and one true line about what you do
     there (next-game.js picks it: topic, difficulty, skill, nothing twice in a visit); otherwise → "play again" first.
   Two poor runs in a row: the next game offered is an easier one. Under it: more of this topic, all games, and "My menu"
   for a child with a player. Game names stay English everywhere (one name per game). */
(function(){
  // One word memory (owner OK 11-18): /word-mem.js gives the games CDE_WORD (each game posts its first-try result per
  // word) and the "words to review today (N)" link below. Loaded from here so no game page needs another tag; it is
  // in place long before a first answer (same pattern as land-beacon.js → game-clicks.js).
  try{
    if(!window.CDE_WORDMEM&&!document.querySelector('script[src="/word-mem.js"]')){
      var wm=document.createElement('script'); wm.src='/word-mem.js'; wm.async=true; document.head.appendChild(wm);
    }
  }catch(e){}
  // Plain labels; the drawn icons (CDE_IC from cde-l10n.js) are added as markup next to them.
  var STR={
    en:{menu:'My menu',home:'Children Do English',ladder:'Back to my words'},
    he:{menu:'לתפריט שלי',home:'Children Do English',ladder:'חזרה למילים שלי'},
    es:{menu:'Mi menú',home:'Children Do English',ladder:'Volver a mis palabras'}
  };
  function ic(n){ return window.CDE_IC?window.CDE_IC(n)+' ':''; }
  // label (our own static text) → innerHTML with a leading icon
  function labelled(a,icon,text){ a.innerHTML=ic(icon); a.appendChild(document.createTextNode(text)); }
  // What a child does at the end card: <game>_<view-good|view-low|next|again|menu|ladder|more|easier-view|easier-tap>, daily totals on
  // the `ge` event, sent by next-game.js (CDE_WAY.ge).
  // Opened as a step of the app's learning ladder (?words=…&from=ladder)? Then the ladder's next step is back in the
  // app: 11-07 read, conv 45 launched → lf1 8 done, and every conveyor exit since 11-04 went to ANOTHER game.
  function fromLadder(){ try{ return new URLSearchParams(location.search).get('from')==='ladder'; }catch(e){ return false; } }
  function hasPlayer(){ try{ var r=JSON.parse(localStorage.getItem('childrendoenglish-players')||'null'); return !!(r&&r.players&&r.players.length); }catch(e){ return false; } }
  function primary(b){ b.setAttribute('data-kdm-primary',''); b.style.cssText=b.getAttribute('data-cde-css')||''; }
  function secondary(b){
    b.removeAttribute('data-kdm-primary'); b.className='cde-btn'; b.style.cssText='';   // white with an ink line (sticker.css)
  }
  // o = { game, again: <button>, good: bool, hide: [elements], more: <button> }   more = the game goes on (endless mode): it leads
  window.CDE_END=function(o){
    var lang=window.CDE_LANG||'en', L=STR[lang]||STR.en, again=o.again;
    if(!again||!again.parentNode) return;
    // a second ending on the same page (the arcade games keep their end screen): the button stands inside the old card → take it out first
    var old=again.closest('.cde-end'); if(old) old.parentNode.insertBefore(again,old.nextSibling);
    if(lang==='he') again.parentNode.setAttribute('dir','rtl'); // score lines, punctuation
    (o.hide||[]).forEach(function(e){ if(e) e.style.display='none'; });
    var W=window.CDE_WAY; if(!W) return;   // an old page without next-game.js keeps its own button
    function ge(item){ W.ge(item,o.game); }
    // first call: remember the button's own look, so a later run can restore it
    if(!again.hasAttribute('data-cde-css')){ again.setAttribute('data-cde-css',again.style.cssText||''); again.setAttribute('data-cde-cls',again.className); }
    again.className=again.getAttribute('data-cde-cls');
    var wrap=again.parentNode.querySelector('.cde-end');
    if(!wrap){ wrap=document.createElement('div'); wrap.className='cde-end'; again.parentNode.insertBefore(wrap,again); }
    wrap.textContent='';
    var player=hasPlayer(), low=W.ended(!!o.good,o.game), p=W.next(o.game,{easier:low}), card=W.gameCard(p,'next'), next=card.go;
    W.calm(next);
    var home=null;
    if(player){
      home=document.createElement('a'); home.href='/app'; labelled(home,'house',L.menu);
      home.style.cssText='font-weight:700;text-decoration:underline;font-size:15px;color:inherit;display:inline-flex;align-items:center;gap:6px;min-height:44px';
      home.addEventListener('click',function(){ ge('menu'); });
    }
    ge(o.good?'view-good':'view-low');
    next.addEventListener('click',function(){ ge('next'); });
    if(!again.hasAttribute('data-cde-ge')){ again.setAttribute('data-cde-ge','1'); again.addEventListener('click',function(){ ge('again'); }); }
    if(player&&fromLadder()){
      // Ladder child: the primary action continues the ladder; play-again stays as the secondary, no "next game".
      var back=document.createElement('a');
      back.className=again.className; back.href='/app';
      labelled(back,lang==='he'?'arrow-left':'arrow-right',L.ladder);
      back.setAttribute('data-cde-css','text-decoration:none;display:inline-block');
      back.setAttribute('data-cde-ladder','');
      back.addEventListener('click',function(){ ge('ladder'); });
      if(o.more) o.more.style.display='none';
      primary(back); wrap.appendChild(back); wrap.appendChild(again); secondary(again);
      return;
    }
    if(p.easier){ ge('easier-view'); next.addEventListener('click',function(){ ge('easier-tap'); }); }
    if(o.more){
      if(!o.more.hasAttribute('data-cde-ge')){ o.more.setAttribute('data-cde-ge','1'); o.more.addEventListener('click',function(){ ge('more'); }); }
      again.parentNode.insertBefore(o.more,again); if(!o.more.hasAttribute('data-cde-css')) o.more.setAttribute('data-cde-css','');
      primary(o.more); next.classList.remove('go'); wrap.appendChild(o.more); wrap.appendChild(card.box); wrap.appendChild(again); secondary(again);
    }
    else if(o.good||low){ next.setAttribute('data-kdm-primary',''); wrap.appendChild(card.box); wrap.appendChild(again); secondary(again); }
    else { primary(again); next.classList.remove('go'); wrap.appendChild(again); wrap.appendChild(card.box); }
    var row=document.createElement('div'); row.className='cde-row'; W.wayOut(p.topic||W.topicNow(o.game)).forEach(function(a){ row.appendChild(a); }); wrap.appendChild(row);
    // words due or just missed (this run's misses included) → the app's short review; nothing when there are none
    try{ if(window.CDE_WORDMEM) window.CDE_WORDMEM.card(wrap,'game',lang); }catch(e){}
    if(home) wrap.appendChild(home);
    var gc=W.classroom(); if(gc) wrap.appendChild(gc);
  };
  // The top-left pill: "My menu" with a house icon back into the app for a child with a player
  // (one name for home), else the site name — never a bare domain with an arrow.
  // Runs before game.js, whose leave-guard remembers this label.
  var pill=document.getElementById('homePill');
  if(pill){
    var L0=STR[window.CDE_LANG||'en']||STR.en;
    if(hasPlayer()&&fromLadder()){ pill.href='/app'; labelled(pill,'house',L0.ladder); pill.setAttribute('aria-label',L0.ladder); }
    else if(hasPlayer()){ pill.href='/app'; labelled(pill,'house',L0.menu); pill.setAttribute('aria-label',L0.menu); }
    else { labelled(pill,'house',L0.home); pill.setAttribute('aria-label',L0.home); }
  }
})();

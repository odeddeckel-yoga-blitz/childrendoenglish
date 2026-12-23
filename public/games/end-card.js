/* Shared arcade end card (persona standard P1, UX audit CUX5). Each game keeps its
   own "play again" button (its listeners stay) and calls CDE_END when its end
   screen opens. The card then shows ONE primary action, picked by the result:
     good run → "Next game: <name>" (play icon); otherwise → the game's "play again".
   The other one is a smaller secondary, and a "My menu" link (house icon) (the app for a
   child with a player, else create-player in the page language) replaces the old
   domain-name link. Game names stay English everywhere (one name per game). */
(function(){
  // One word memory (owner OK 11-18): /word-mem.js gives the games CDE_WORD (each game posts its first-try result per
  // word) and the "words to review today (N)" link below. Loaded from here so no game page needs another tag; it is
  // in place long before a first answer (same pattern as land-beacon.js → game-clicks.js).
  try{
    if(!window.CDE_WORDMEM&&!document.querySelector('script[src="/word-mem.js"]')){
      var wm=document.createElement('script'); wm.src='/word-mem.js'; wm.async=true; document.head.appendChild(wm);
    }
  }catch(e){}
  // Two loops, each game's next is the one after it in its own loop. Wave 2 (live 11-08) has its own loop until the
  // wave1-judge read (11-28): that read and ladder-return (11-14) measure the older games' next-game flow, so no older
  // game may lead into a new one yet. After 11-28, merge the loops. Wave 3 (11-12) is a third loop for the same reason:
  // wave 2's own next-game flow is judged at that read too (src/__tests__/wave3Hold.test.js).
  // The grammar pilot (held, noindex until it ships) is a fourth loop: its games lead only to each other, and no live
  // game leads into them (src/__tests__/grammarItems.test.js).
  var LOOPS=[['sound-pairs','read-it','letter-twins','spelling-forge','word-zapper','category-conveyor','picture-bingo','word-memory','rhyme-time','odd-one-out','missing-letter'],
    ['beginning-sounds','simon-says','opposites','feelings','true-or-false','sentence-builder'],
    ['letter-drop','shopping-list'],
    ['where-is-it','pronoun-swap','yesterday-i','is-are-can']];
  var NAMES={'sound-pairs':'Sound Pairs','read-it':'Read It!','letter-twins':'Letter Twins','spelling-forge':'Spelling Forge','word-zapper':'Word Zapper','category-conveyor':'Category Conveyor','picture-bingo':'Picture Bingo','word-memory':'Word Memory','rhyme-time':'Rhyme Time','odd-one-out':'Odd One Out','missing-letter':'Missing Letter','opposites':'Opposites','true-or-false':'True or False','feelings':'Feelings','sentence-builder':'Sentence Builder','beginning-sounds':'Beginning Sounds','simon-says':'Simon Says','letter-drop':'Letter Drop','shopping-list':'Shopping List','where-is-it':'Where Is It?','pronoun-swap':'Pronoun Swap','yesterday-i':'Yesterday I…','is-are-can':'Is, Are, Can'};
  // Plain labels; the drawn icons (CDE_IC from cde-l10n.js) are added as markup next to them.
  var STR={
    en:{next:'Next game: ',menu:'My menu',start:'More English practice',home:'Children Do English',ladder:'Back to my words'},
    he:{next:'המשחק הבא: ',menu:'לתפריט שלי',start:'עוד תרגול באנגלית',home:'Children Do English',ladder:'חזרה למילים שלי'},
    es:{next:'Siguiente juego: ',menu:'Mi menú',start:'Más práctica de inglés',home:'Children Do English',ladder:'Volver a mis palabras'}
  };
  function ic(n){ return window.CDE_IC?window.CDE_IC(n)+' ':''; }
  // label (our own static text) → innerHTML with a leading icon
  function labelled(a,icon,text){ a.innerHTML=ic(icon); a.appendChild(document.createTextNode(text)); }
  // ge beacon (same cookieless tally as the games' own beacons): what a child does
  // at the end card — <game>_<view-good|view-low|next|again|menu>.
  function ge(item){
    try{
      if(navigator.webdriver||localStorage.getItem('cde_internal')==='1'||!navigator.sendBeacon) return;
      var l=window.CDE_LANG==='he'||window.CDE_LANG==='es'?window.CDE_LANG:'en';
      navigator.sendBeacon('/api/land', JSON.stringify({batch:[{e:'ge',i:item}], l:l}));
    }catch(e){}
  }
  // Opened as a step of the app's learning ladder (?words=…&from=ladder)? Then the ladder's next step is back in the
  // app: 11-07 read, conv 45 launched → lf1 8 done, and every conveyor exit since 11-04 went to ANOTHER game.
  function fromLadder(){ try{ return new URLSearchParams(location.search).get('from')==='ladder'; }catch(e){ return false; } }
  function hasPlayer(){ try{ var r=JSON.parse(localStorage.getItem('childrendoenglish-players')||'null'); return !!(r&&r.players&&r.players.length); }catch(e){ return false; } }
  function primary(b){ b.setAttribute('data-kdm-primary',''); b.style.cssText=b.getAttribute('data-cde-css')||''; }
  function secondary(b){
    b.removeAttribute('data-kdm-primary'); b.classList.remove('primary');
    b.style.cssText=(b.getAttribute('data-cde-css')||'')+';background:transparent;box-shadow:none;border:2px solid currentColor;color:inherit;font-size:0.85em;padding:8px 18px;height:auto;min-height:0;width:auto;line-height:1.3;text-decoration:none';
  }
  // o = { game, again: <button>, good: bool, hide: [elements] }
  window.CDE_END=function(o){
    var lang=window.CDE_LANG||'en', L=STR[lang]||STR.en, again=o.again;
    if(!again||!again.parentNode) return;
    if(lang==='he') again.parentNode.setAttribute('dir','rtl'); // score lines, punctuation
    (o.hide||[]).forEach(function(e){ if(e) e.style.display='none'; });
    // first call: remember the button's own look, so a later run can restore it
    if(!again.hasAttribute('data-cde-css')){ again.setAttribute('data-cde-css',again.style.cssText||''); again.setAttribute('data-cde-cls',again.className); }
    again.className=again.getAttribute('data-cde-cls');
    var wrap=again.parentNode.querySelector('.cde-end');
    if(!wrap){ wrap=document.createElement('div'); wrap.className='cde-end'; again.parentNode.insertBefore(wrap,again); }
    wrap.style.cssText='display:flex;flex-direction:column;align-items:center;gap:12px;margin-top:6px;';
    wrap.textContent='';
    var loop=LOOPS.filter(function(l){ return l.indexOf(o.game)>=0; })[0]||LOOPS[0];
    var nid=loop[(loop.indexOf(o.game)+1)%loop.length];
    var next=document.createElement('a');
    next.className=again.className;
    next.href='/games/'+nid+'/'+(lang!=='en'?'?lang='+lang:'');
    labelled(next,'play',L.next); var nm=document.createElement('bdi'); nm.textContent=NAMES[nid]; next.appendChild(nm);
    next.setAttribute('data-cde-css','text-decoration:none;display:inline-block');
    var home=document.createElement('a');
    var player=hasPlayer();
    home.href=player?'/app':(lang==='en'?'/new-player':'/new-player?lang='+lang);
    labelled(home,'house',player?L.menu:L.start);
    home.style.cssText='font-weight:700;text-decoration:underline;font-size:15px;color:inherit';
    ge(o.game+(o.good?'_view-good':'_view-low'));
    next.addEventListener('click',function(){ ge(o.game+'_next'); });
    home.addEventListener('click',function(){ ge(o.game+'_menu'); });
    if(!again.hasAttribute('data-cde-ge')){ again.setAttribute('data-cde-ge','1'); again.addEventListener('click',function(){ ge(o.game+'_again'); }); }
    if(player&&fromLadder()){
      // Ladder child: the primary action continues the ladder; play-again stays as the secondary, no "next game".
      var back=document.createElement('a');
      back.className=again.className; back.href='/app';
      labelled(back,lang==='he'?'arrow-left':'arrow-right',L.ladder);
      back.setAttribute('data-cde-css','text-decoration:none;display:inline-block');
      back.setAttribute('data-cde-ladder','');
      back.addEventListener('click',function(){ ge(o.game+'_ladder'); });
      primary(back); wrap.appendChild(back); wrap.appendChild(again); secondary(again);
      return;
    }
    if(o.good){ primary(next); wrap.appendChild(next); wrap.appendChild(again); secondary(again); }
    else { primary(again); wrap.appendChild(again); wrap.appendChild(next); secondary(next); }
    // words due or just missed (this run's misses included) → the app's short review; nothing when there are none
    try{ if(window.CDE_WORDMEM) window.CDE_WORDMEM.card(wrap,'game',lang); }catch(e){}
    wrap.appendChild(home);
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

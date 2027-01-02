/* DOM-chrome localization for the arcade games (CSP-safe external script;
   loaded before each game's l10n.js + game.js). The interface language is the
   app's `cde_lang` (or ?lang= for deep links). GAME CONTENT stays English —
   spoken words, canvas, letter tiles — only menus / HUD labels / overlays and
   the gloss line switch (he → Hebrew gloss, es → Spanish gloss, en → none). Elements opt
   in with data-l10n="key"; a key whose string is '' hides the element. */
(function(){
  var lang='en';
  try{ var l=localStorage.getItem('cde_lang'); if(l==='he'||l==='es') lang=l; }catch(e){}
  try{ var q=new URLSearchParams(location.search).get('lang'); if(q==='he'||q==='es'||q==='en') lang=q; }catch(e){}
  window.CDE_LANG=lang;
  window.CDE_T=function(k){ var D=window.CDE_STRINGS||{}; var S=D[lang]||{}; return S[k]!=null?S[k]:(D.en||{})[k]; };
  // An English-interface player gets no translation (owner 11-04, as on the SPA flashcards).
  // Drawn interface icon (owner 11-04: no emoji icons) — markup for innerHTML sinks only; names = scripts/build-icon-sprite.mjs.
  window.CDE_IC=function(name){ return '<svg class="ic" aria-hidden="true" focusable="false" style="width:1.15em;height:1.15em;vertical-align:-.2em;flex:none"><use href="/icons.svg#i-'+name+'"/></svg>'; };
  // The card after a level. During play the child reads "Level 1 of 7"; a bare "6 / 8" on this card looked like that count
  // (owner 12-26). So the title says which level, and the figure says what it counts: every game counts first tries only.
  var END={en:['Level {n} of {m} done!','Right on the first try:'],he:['שלב {n} מתוך {m} הושלם!','נכון כבר בניסיון הראשון:'],es:['¡Nivel {n} de {m} completado!','Bien al primer intento:']}[lang];
  window.CDE_LVL=function(n,m){ return END?END[0].replace('{n}',n).replace('{m}',m):window.CDE_T('levelDone'); };
  window.CDE_SCORE=function(score){ if(END){ var p=document.createElement('p'); p.className='score-l'; p.textContent=END[1]; score.parentNode.insertBefore(p,score); } };
  window.CDE_GLOSS=function(w){ if(!w||lang==='en') return ''; return (lang==='es'&&w.es)?w.es:(w.he||''); };
  // A picture that does not load (a weak connection) used to leave an empty frame, and in most games the picture IS the question
  // (owner 12-27: "vest" in Letter Drop). Every word has a picture file (levelCard.test.js), so it is asked for again three
  // times; after that a small drawing says "picture missing, tap to load", and it comes by itself when the connection is back.
  var WAIT=[600,2000,5000], NOPIC='/games/no-picture.svg';
  function again(im){ im.removeAttribute('data-gone'); im.src=im.getAttribute('data-src')+'?r='+Date.now(); }
  document.addEventListener('error',function(e){
    var im=e.target; if(!im||im.tagName!=='IMG'||!im.closest('#app')) return;
    var src=im.getAttribute('src')||'', n=+(im.getAttribute('data-try')||0);
    if(!/\.webp(\?|$)/.test(src)) return;
    if(!im.hasAttribute('data-src')) im.setAttribute('data-src',src.split('?')[0]);
    if(n<WAIT.length){ im.setAttribute('data-try',n+1); setTimeout(function(){ if(im.isConnected) again(im); },WAIT[n]); }
    else { im.setAttribute('data-gone',''); im.src=NOPIC; }
  },true);
  document.addEventListener('click',function(e){ var im=e.target; if(im&&im.hasAttribute&&im.hasAttribute('data-gone')&&!im.closest('button')) again(im); });
  window.addEventListener('online',function(){ [].forEach.call(document.querySelectorAll('#app img[data-gone]'),again); });
  function apply(){
    if(lang==='en') return;
    var S=(window.CDE_STRINGS||{})[lang]; if(!S) return;
    document.documentElement.setAttribute('data-cde-lang',lang);
    document.documentElement.lang=lang;
    if(S.title) document.title=S.title;   // the page's name in the tab and in a saved link
    // The English "about / questions parents ask" block is for English readers and
    // search; a child playing in Hebrew or Spanish doesn't get it under the game.
    var about=document.querySelectorAll('section.about');
    for(var j=0;j<about.length;j++) about[j].hidden=true;
    var els=document.querySelectorAll('[data-l10n]');
    for(var i=0;i<els.length;i++){
      var k=els[i].getAttribute('data-l10n'); if(S[k]==null) continue;
      if(S[k]===''){ els[i].style.display='none'; continue; }
      els[i].innerHTML=S[k]; if(lang==='he') els[i].setAttribute('dir','rtl');
    }
  }
  // Deferred scripts run while readyState is 'interactive', BEFORE the game's
  // l10n.js (the next deferred script) has defined CDE_STRINGS — so wait for
  // DOMContentLoaded unless the document is already complete.
  if(document.readyState==='complete') apply(); else document.addEventListener('DOMContentLoaded',apply);
})();

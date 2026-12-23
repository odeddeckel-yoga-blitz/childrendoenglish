/* "My menu" strip for static pages (vocabulary, language, unit, hub pages): a child who already has a player on this
   device sees one slim link back to the app. It shows no name, score or word, so the next child on a shared
   device learns nothing about the last one. It reads the one key the app and the game end cards already read
   (childrendoenglish-players) and stores nothing. A tap is counted as cta @ menu-strip by land-beacon.js: the name only,
   and never as the page's own play tap.
   ON from January 2027 (owner 12-22, A2631; dark since 12-16). Read after 28 days: 8+ taps stay, under 3 go. Not on pages
   whose play taps are being read: unit pages (to 01-16) and grades 3-6 (to about 02-10).
   Strings are the ones public/games/end-card.js already carries in en/he/es. */
(function(){
  var BACKSTRIP_ON=true;
  var NOT_YET=/^\/(units\/|he\/grade-[3-6]\/)/;
  if(!BACKSTRIP_ON) return;
  try{
    var p=location.pathname;
    // the app itself and the game pages have their own menu pill and end card
    if(p==='/app'||p.indexOf('/app/')===0||p.indexOf('/games/')===0||p.indexOf('/he/games/')===0||p.indexOf('/es/games/')===0) return;
    if(NOT_YET.test(p)) return;
    if(localStorage.getItem('cde_internal')==='1'||document.getElementById('cde-back-strip')) return;
    var r=JSON.parse(localStorage.getItem('childrendoenglish-players')||'null');
    if(!(r&&r.players&&r.players.length)) return;
    var lang=(document.documentElement.getAttribute('lang')||'en').slice(0,2);
    var STR={en:'My menu',he:'לתפריט שלי',es:'Mi menú'};
    var a=document.createElement('a');
    a.id='cde-back-strip'; a.href='/app'; a.textContent=STR[lang]||STR.en;
    a.style.cssText='display:block;text-align:center;padding:10px 12px;font:600 15px/1.3 system-ui,sans-serif;color:inherit;text-decoration:underline';
    var head=document.querySelector('.site-head');
    if(head&&head.parentNode) head.parentNode.insertBefore(a,head.nextSibling); else document.body.insertBefore(a,document.body.firstChild);
  }catch(e){}
})();

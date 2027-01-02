/* A returning child goes on where the game was left. ONE file: the games with a start screen (their Start button and a row of level
 * buttons under it), the hub (the place on the "Continue" card, hub-first.js) and "Not you? Start fresh" (hub.js) use it.
 * WHERE A GAME OPENS
 *   a level done well (two stars or more, or a level passed in a game without stars)  the next level not done well yet
 *   a poor last try (one star, a lost level, a run that ended there)                  the same level again
 *   every level done well                                                             free play where the game has it, else the last level
 *   not played for 30 days                                                            one level lower: easy to come back to, not level 1 again
 *   a link with ?level=                                                               that level
 *   a link with ?words=, ?class= or from the app's word path                          level 1, and nothing is kept: other words
 *   Every topic (and every letter set of Letter Twins) has its own place.
 *   NO PLACE YET, and grade 3, 4 or 5-6 chosen on the home page     the level grade-start.js names for that grade (from src/data/gameHub.js);
 *     the row of levels stands there at once, so an easier level is one tap away; when that first try goes badly (one star, a lost level),
 *     the game opens one level lower next time. No grade, grades 1-2, a link that names a topic: level 1, as before.
 * THE PAGE   this script in the head WITHOUT defer, and <button id="startBtn" data-levels="3" data-topics="" data-free>. It waits for the
 *   button while the page is read (an observer runs before the next paint), so the button says "Level 3" and the row stands there from
 *   the first paint and nothing moves. (In the body, after the button, it stopped the reading there: half a page was painted, and moved.)
 *   data-topics: the game has topics, and the one it opens with; data-free: it has free play after the last level; data-own-row: the page
 *   draws its own level buttons.
 * THE GAME   at() where Start starts (= number of levels: free play) · done(level, stars) every ended level · topic(t) another topic was
 *   chosen · from() where "play again" starts · fair(misses, most) a good run, also when it did not start at level 1.
 * KEPT in this browser only, never sent: cde_go = { <player id, '' without one>: { <game>: { <topic, '' = all>: { l: level, d: levels done
 *   well, t: last time, f: 1 = free play } } } }. With players in the app the place belongs to the one chosen there last. Six newer games
 *   keep level and round in a note of their own (OWN), one for the device. Start fresh clears it all; Delete All too.
 *   Not kept in Arabic: that privacy page does not name it (the Spanish one does since January 2027). Tests: src/__tests__/goOn.test.js, e2e/go-on.spec.js */
(function(){
  'use strict';
  var W=window, D=document, KEY='cde_go', DAYS=30;
  var OWN={'three-blue-cats':'cde_tbc','robot-chef':'cde_rc','treasure-map':'cde_tm','who-is-it':'cde_wi','word-in-the-wall':'cde_witw','letter-trail':'cde_letter_trail'};
  function box(o){ return !!o&&typeof o==='object'&&!Array.isArray(o); }
  function own(o,k){ return box(o)&&Object.prototype.hasOwnProperty.call(o,k)?o[k]:undefined; }
  function json(k){ try{ return JSON.parse(localStorage.getItem(k)||'null'); }catch(e){ return null; } }
  function put(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
  function whole(x){ return typeof x==='number'&&x>=0&&x<100&&x%1===0; }
  var Q; try{ Q=new URLSearchParams(location.search); }catch(e){ Q={get:function(){ return null; }}; }
  var LANG=Q.get('lang'); if(!/^(en|he|es|ar)$/.test(LANG||'')) try{ LANG=localStorage.getItem('cde_lang'); }catch(e){}
  var OFF=LANG==='ar';

  /* ---------- the note ---------- */
  // whose places: [the player chosen last in the app, and what was played before there was one, as long as there is only one]
  function who(){
    var r=json('childrendoenglish-players'), ps=r&&r.players&&r.players.length?r.players:[], id=r&&r.activePlayerId;
    if(!ps.some(function(p){ return p&&p.id===id; })) return [''];
    return ps.length===1?[id,'']:[id];
  }
  function good(r){ return box(r)&&whole(r.l)&&r.t>0; }
  // {topic: record} of a game for this child
  function places(game){
    var all=json(KEY), out={}; if(OFF) return out;
    who().reverse().forEach(function(w){ var g=own(own(all,w),game); if(box(g)) Object.keys(g).forEach(function(t){ if(good(g[t])) out[t]=g[t]; }); });
    return out;
  }
  function old(r){ return Date.now()-r.t>DAYS*864e5; }
  function spot(r){ return old(r)?Math.max(0,r.l-1):r.l; }

  /* ---------- the hub ---------- */
  // where this child was last in a game: {c: topic, l: level, 0 = nothing to say (level 1, free play)}, or null. topic, t = the last visit
  // by its address: when no level was ended since then, it is that topic
  function place(game,topic,t){
    if(OFF) return null;
    if(own(OWN,game)){ var v=json(OWN[game]); return v&&whole(v.lvl)?{c:'',l:v.free||v.run||!v.lvl?0:v.lvl+1}:null; }
    var p=places(game), c=Object.keys(p).sort(function(a,b){ return p[b].t-p[a].t; })[0]; if(c===undefined) return null;
    if(topic&&p[c].t<t) c=topic;
    var r=own(p,c); if(!r) return {c:c,l:0};
    var l=spot(r); return {c:c,l:l&&(old(r)||!r.f)?l+1:0};
  }
  // another child: every place goes. What was collected in the five games (dishes, treasures, words) stays: it is no place
  function forget(){
    try{ localStorage.removeItem(KEY); }catch(e){}
    Object.keys(OWN).forEach(function(g){
      var k=OWN[g], v=json(k); if(!box(v)) return;
      ['lvl','round','wish','rd'].forEach(function(f){ if(f in v) v[f]=0; });
      if('done' in v) v.done=[]; if('free' in v) v.free=false; if('run' in v) v.run=false;
      put(k,v);
    });
  }

  /* ---------- a game page ---------- */
  var ID=(location.pathname.match(/^\/games\/([a-z0-9-]+)/)||[])[1]||'', btn=null, n=0, topics=false, free=false, T='', plain='', key=null;
  // the Start button is there, and read to its end (something stands after it)
  function ready(){
    if(btn) return true;
    var b=D.getElementById('startBtn'); if(!b||(!b.nextSibling&&D.readyState==='loading')) return false;
    btn=b; n=+b.getAttribute('data-levels')||0; topics=b.hasAttribute('data-topics'); free=b.hasAttribute('data-free'); plain=b.innerHTML; key=b.getAttribute('data-l10n');
    if(topics) T=Q.get('track')||Q.get('topic')||b.getAttribute('data-topics'); if(T==='mixed'||!/^[a-z]{0,12}$/.test(T)) T='';
    paint(); return true;
  }
  var other=!!(Q.get('words')||Q.get('class')||Q.get('from')==='ladder'), asked=+Q.get('level');
  var picked=null, first=0, ended=0, row=null;

  // a new child with a grade chosen on the home page (grade-start.js): the level for that grade; 0 = the first, as for everybody else
  function byGrade(){ var G=W.CDE_GRADE_START, g=!OFF&&!other&&G?G.at(ID):0; return whole(g)&&g<n?g:0; }
  function start(){
    if(picked!=null) return picked;
    if(whole(asked)&&asked>=1&&asked<=n) return asked-1;
    var r=other?null:own(places(ID),T);
    return r?Math.min(spot(r),free?n:n-1):byGrade();
  }
  function done(i,stars){
    ended++;
    if(OFF||other||!n||!ID||!whole(i)) return;
    var was=own(places(ID),T), r=was||{}, d=(Array.isArray(r.d)?r.d:[]).filter(function(x){ return whole(x)&&x<n; }), k, w=who()[0], all=json(KEY);
    if(i<n&&stars>=2&&d.indexOf(i)<0) d.push(i);
    // the level the grade chose was too much at the first try: one lower, also for "play again"
    if(i<n&&!(stars>=2)&&!was&&i>0&&i===byGrade()){ k=i-1; first=k; }
    else if(i<n&&!(stars>=2)) k=i;
    else { k=i+1; while(k<n&&d.indexOf(k)>=0) k++; if(k>=n&&i<n){ k=0; while(k<n&&d.indexOf(k)>=0) k++; } k=Math.min(k,free?n:n-1); }
    var rec={l:k,d:d,t:Date.now()}; if(k===n) rec.f=1;
    if(!box(all)) all={};
    [w,ID].reduce(function(o,x){ if(!box(own(o,x))) o[x]={}; return o[x]; },all)[T]=rec;
    put(KEY,all); paint();
  }
  // the Start button says where it starts; the row of levels stands there when this game has a place above level 1 in any topic, so
  // that another topic never moves the topic buttons under the finger
  var WORDS=LANG==='he'?['שלב','ממשיכים לשחק']:LANG==='es'?['Nivel','Seguir jugando']:['Level','Keep playing'];
  function paint(){
    if(!n) return;
    var i=start(), svg=btn.querySelector('svg'), he=LANG==='he';
    if(i>0){
      btn.removeAttribute('data-l10n'); if(he) btn.setAttribute('dir','rtl');
      btn.innerHTML=(svg?svg.outerHTML:'')+' '+(i>=n?WORDS[1]:WORDS[0]+' '+(i+1));
    } else if(btn.getAttribute('data-l10n')!==key){ btn.setAttribute('data-l10n',key); btn.innerHTML=W.CDE_T&&W.CDE_T(key)||plain; }
    var p=places(ID);
    if(row||other||btn.hasAttribute('data-own-row')||!(byGrade()>0||Object.keys(p).some(function(t){ return spot(p[t])>0; }))) return;
    row=D.createElement('div'); row.className='cde-levels'; row.setAttribute('role','group'); row.setAttribute('aria-label',WORDS[0]); row.setAttribute('data-cde-quiet',''); if(he) row.setAttribute('dir','rtl');
    var s=D.createElement('span'); s.textContent=WORDS[0]; row.appendChild(s);
    for(var k=0;k<n;k++) (function(k){
      var b=D.createElement('button'); b.type='button'; b.textContent=String(k+1); b.setAttribute('aria-label',WORDS[0]+' '+(k+1));
      b.addEventListener('click',function(){ picked=k; try{ btn.click(); }finally{ picked=null; } }); row.appendChild(b);
    })(k);
    btn.parentNode.insertBefore(row,btn.nextSibling);
  }

  W.CDE_GO={on:!OFF,place:place,forget:forget,done:done,paint:paint,
    at:function(){ first=start(); ended=0; return first; },
    from:function(){ ended=0; return first<n?first:0; },          // after free play: the levels again, from the first
    fair:function(misses,most){ return misses<=most*Math.min(1,ended/n); },
    topic:function(t){ t=t==='mixed'?'':t||''; if(topics&&t!==T){ T=t; paint(); } }};
  if(ID&&!ready()&&D.readyState==='loading'&&W.MutationObserver){
    var eye=new MutationObserver(function(){ if(ready()) eye.disconnect(); }); eye.observe(D.documentElement,{childList:true,subtree:true});
    D.addEventListener('DOMContentLoaded',function(){ ready(); eye.disconnect(); });
  }
})();

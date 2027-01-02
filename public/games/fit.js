/* Which game fits this child: ONE set of rules for the hub (hub-first.js, and scripts/hub/rank.mjs at build time) and for the
 * games (next-game.js). Plain functions; tests: src/__tests__/fit.test.js.
 *
 * START, on the same scale as a game's difficulty (GAME_HUB `hard`, 1 easiest .. 5):
 *   interface      no grade   grades 1-2   grade 3   grade 4   grades 5-6
 *   English            2          2           3         4          4        (never the hardest first: many children here learn English)
 *   any other          1          1           2         3          3        (English is not the first language: one lower)
 * It is only a guess. AFTER THAT every ended level moves it a little:
 *   good  (all stars; or level 3 and up in a game without stars)   +0.25 (+0.5 in a game two or more above the child)
 *   fine  (two stars of three, a first level without stars)         stays
 *   poor  (one star, a failed level, an arcade run that ends early) -0.5
 *   A game says nothing about levels far from its own: a good level never lifts above difficulty + 1, a poor one never lowers
 *   below difficulty - 1. Leaving a game is not a result (next-game.js), so it changes nothing.
 * Each skill keeps a small sum (-2 .. 2: poor -1, good +1); at -2 it gets practice: a game of that skill the child can manage, and
 * two games of other skills in between.
 * KEPT in this browser only: cde_fit = { l: level, s: { <skill>: sum }, t: last time }. Never sent. Not read after 30 days; "Not
 * you? Start fresh", another grade on the hub and Delete All in the app remove it. Not kept in Arabic: that privacy page does
 * not name it (the Spanish one does since January 2027). A child never sees any of it. */
(function(){
  'use strict';
  var W=typeof window==='undefined'?globalThis:window;
  var START={g12:2,g3:3,g4:4,g56:4}, NO_GRADE=2, MIN=1, MAX=5, UP=0.25, DOWN=0.5, WEAK=-2, DAYS=30;
  function own(o,k){ return Object.prototype.hasOwnProperty.call(o,k); }
  function num(x){ return typeof x==='number'&&isFinite(x); }
  function clamp(x,a,b){ return Math.max(a,Math.min(b,x)); }

  function start(grade,lang){ return {l:Math.max(MIN,(own(START,grade)?START[grade]:NO_GRADE)-(lang==='en'?0:1)),s:{}}; }

  // an ended level → 1 good, 0 fine, -1 poor. o = CDE_LEVEL's {stars|fail,level}; top = the most stars this game gives
  function result(o,top){
    if(o.fail||o.stars===1) return -1;
    if(o.stars==null) return o.level>=2?1:0;
    return o.stars>=(top||3)?1:0;
  }
  // n = {l,s}, g = {s: skill, e: difficulty}, r = result → a new {l,s}
  function adjust(n,g,r){
    var l=n.l, s={}, k; for(k in n.s) if(own(n.s,k)) s[k]=n.s[k];
    if(r>0){ l=Math.max(l,Math.min(l+(g.e>=l+2?2*UP:UP),g.e+1,MAX)); s[g.s]=clamp((s[g.s]||0)+1,WEAK,2); }
    if(r<0&&g.e<=l+1){ l=Math.min(l,Math.max(l-DOWN,g.e-1,MIN)); s[g.s]=clamp((s[g.s]||0)-1,WEAK,2); }
    return {l:l,s:s};
  }
  function weak(n,skill){ return own(n.s,skill)&&n.s[skill]<=WEAK; }

  // the best of `list` ([{s,e,…}], in order of preference) for n. o: cur = the game just played, last = the one before it,
  // topic = a topic is on (the list is already limited to it)
  function pick(list,n,o){
    var cur=o&&o.cur||null, last=o&&o.last||{}, best=null, low=0;
    list.forEach(function(g){
      var same=!!cur&&g.s===cur.s, c=Math.abs(g.e-n.l)*2+(g.e>n.l+1?2:0);
      if(cur&&(o.topic||weak(n,cur.s))) c+=same?3:0;               // the same words in another way; or a rest from what went badly
      else if(cur) c+=same===(last.s!==cur.s)?0:1;                 // no topic: one more of the same skill, then something else; the level counts more
      if(weak(n,g.s)&&!same&&last.s!==g.s&&g.e<=n.l+0.5) c-=3;     // practice for a skill that needs it
      if(!best||c<low){ best=g; low=c; }
    });
    return best;
  }

  /* ---------- the note in this browser ---------- */
  function get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function load(now){
    try{
      var v=JSON.parse(get('cde_fit')||'null'), age=(now||Date.now())-v.t, s={};
      if(!num(v.l)||!(age<DAYS*864e5)||age<-864e5) return null;
      Object.keys(v.s||{}).forEach(function(k){ if(num(v.s[k])) s[k]=clamp(v.s[k],WEAK,2); });
      return {l:clamp(v.l,MIN,MAX),s:s};
    }catch(e){ return null; }
  }
  function save(n,now){ try{ localStorage.setItem('cde_fit',JSON.stringify({l:n.l,s:n.s,t:now||Date.now()})); return true; }catch(e){ return false; } }
  function keeps(lang){ return lang!=='ar'; }
  // the child as we know them now: the note, or the start for the grade chosen on the hub and this interface language
  function now(lang){ return keeps(lang)&&load()||start(get('cde_grade')||'',lang); }

  W.CDE_FIT={start:start,result:result,adjust:adjust,weak:weak,pick:pick,load:load,save:save,keeps:keeps,now:now};
})();

/* Where Is It? — the rounds (prepositions of place: in, on, under, next to, behind, between).
   Every round is dealt, not listed: first the set of answers on the screen is chosen, then the right one, each equally often.
   So no word, no picture and no set of buttons says anything about the answer; only the sentence does (or, in level 2, the
   picture together with the words). src/__tests__/grammarCheats.test.js plays every way of not reading against it.
     level 1 (pick): a sentence, four pictures: two things x two places, or two pieces of furniture x two places.
     level 2 (gap):  a picture and a sentence with a gap: four words.
     level 3 (say):  a picture with two pieces of furniture, "Where is the cat?", three whole sentences.
   says() lists every sentence the game can speak (scripts/grammar-sentences.mjs → the clips). paper = the worksheet's items.
   What may be asked about which piece: only what our drawing shows ONE way. Never "in" beside a bed, a chair or a sofa ("in bed",
   "in the chair" are fine English); never "next to" in level 3 (it is also true of "between"). */
(function(){
'use strict';
var REL={box:['in','next to'],table:['on','under','next to'],chair:['on','under','next to'],bed:['on','under','next to'],sofa:['on','behind','next to']};
var THINGS=['cat','ball','book'], PAIRS=[['chair','table'],['table','chair'],['bed','chair'],['table','bed']];
// level 2: the words on the buttons, and for each word the furniture it is asked with, so that a box or a sofa in the picture
// does not say which word it is either
var WORDS=[{o:['in','on','under','next to'],at:{'in':['box'],on:['table'],under:['table'],'next to':['box']}},
  {o:['behind','on','under','next to'],at:{behind:['sofa'],on:['sofa','sofa','bed','chair'],under:['bed','chair'],'next to':['sofa','sofa','bed','chair']}}];
function ok(obj,ref,rel){ return REL[ref].indexOf(rel)>=0&&!(obj==='book'&&rel==='behind'); }   // a book is too low to look over the sofa
function line(obj,rel,ref){ return 'The '+obj+' is '+rel+' the '+ref+'.'; }
function one(rnd,l){ return l[Math.floor(rnd()*l.length)]; }
function mix(rnd,l){ var b=l.slice(); for(var i=b.length-1;i>0;i--){ var j=Math.floor(rnd()*(i+1)), t=b[i]; b[i]=b[j]; b[j]=t; } return b; }
function two(rnd,l){ return mix(rnd,l).slice(0,2); }

function pick(rnd){
  var cells=[], objs, refs, rels;
  if(rnd()<.6){ refs=[one(rnd,['box','box','table','chair','bed','sofa','sofa'])]; rels=two(rnd,REL[refs[0]]); objs=two(rnd,rels.indexOf('behind')>=0?['cat','ball']:THINGS); }
  else { refs=two(rnd,['table','chair','bed']); rels=two(rnd,REL.table); objs=[one(rnd,THINGS)]; }
  objs.forEach(function(o){ refs.forEach(function(f){ rels.forEach(function(r){ cells.push({obj:o,ref:f,rel:r}); }); }); });
  cells=mix(rnd,cells);
  var sc=one(rnd,cells), r={kind:'prep',mode:'pick',opts:[],scenes:{},why:{}};
  cells.forEach(function(c){ var s=line(c.obj,c.rel,c.ref); r.opts.push(s); r.scenes[s]=c; r.why[s]={say:s,hl:c.rel}; });
  r.scene=sc; r.a=r.s=r.full=r.intro=line(sc.obj,sc.rel,sc.ref); r.key=r.a;
  return r;
}
function gap(rnd){
  var W=one(rnd,WORDS), rel=one(rnd,W.o), ref=one(rnd,W.at[rel]), obj=one(rnd,rel==='behind'?['cat','ball']:THINGS), why={};
  W.o.forEach(function(o){   // a wrong word: the same thing where that word is true
    if(o===rel) return; var f=ok(obj,ref,o)?ref:one(rnd,W.at[o]), t=ok(obj,f,o)?obj:'cat';
    why[o]={say:line(t,o,f),hl:o,scene:{obj:t,ref:f,rel:o}};
  });
  return {kind:'prep',mode:'gap',s:'The '+obj+' is ___ the '+ref+'.',a:rel,opts:mix(rnd,W.o),full:line(obj,rel,ref),intro:null,scene:{obj:obj,ref:ref,rel:rel},why:why,key:line(obj,rel,ref)};
}
// the five places of a room with two pieces
function places(p){ return [{rel:'between'},{rel:'on',at:'ref'},{rel:'under',at:'ref'},{rel:'on',at:'ref2'},{rel:'under',at:'ref2'}].map(function(x){
  return {rel:x.rel,at:x.at,t:x.rel==='between'?'It is between the '+p[0]+' and the '+p[1]+'.':'It is '+x.rel+' the '+(x.at==='ref'?p[0]:p[1])+'.'}; }); }
function say(rnd){
  var p=one(rnd,PAIRS), obj=one(rnd,THINGS), three=mix(rnd,places(p)).slice(0,3), a=one(rnd,three), why={};
  var scene=function(x){ return {obj:obj,ref:p[0],ref2:p[1],rel:x.rel,at:x.at}; }, q='Where is the '+obj+'?';
  three.forEach(function(x){ if(x!==a) why[x.t]={say:x.t,hl:x.rel,scene:scene(x)}; });
  return {kind:'place',mode:'say',s:q,a:a.t,opts:three.map(function(x){ return x.t; }),full:a.t,intro:q,scene:scene(a),why:why,key:obj+'|'+p.join()+'|'+a.t};
}
function says(){
  var out=[];
  THINGS.forEach(function(o){ Object.keys(REL).forEach(function(f){ REL[f].forEach(function(r){ if(ok(o,f,r)) out.push(line(o,r,f)); }); }); out.push('Where is the '+o+'?'); });
  PAIRS.forEach(function(p){ places(p).forEach(function(x){ if(out.indexOf(x.t)<0) out.push(x.t); }); });
  return out;
}

// ---- the worksheet: the answer and two words that are wrong, in a fixed order per item ----
function item(obj,ref,rel,a,b){ return {s:'The '+obj+' is ___ the '+ref+'.',a:rel,o:[rel,a,b],scene:{obj:obj,ref:ref,rel:rel}}; }
function mid(obj,ref,ref2,a,b){ return {s:'The '+obj+' is ___ the '+ref+' and the '+ref2+'.',a:'between',o:['between',a,b],scene:{obj:obj,ref:ref,rel:'between',ref2:ref2}}; }
var paper=[
  {id:'gap',mode:'gap',kind:'prep',items:[item('cat','sofa','behind','on','under'),item('cat','sofa','on','behind','between'),item('ball','sofa','next to','on','under'),item('book','table','under','in','behind'),
    item('ball','bed','on','under','between'),item('cat','chair','under','on','behind'),item('book','box','next to','in','under'),item('cat','box','next to','between','in'),item('ball','table','next to','on','between'),
    item('book','chair','on','under','behind'),item('cat','table','on','next to','in'),item('ball','chair','next to','between','under'),item('book','bed','next to','on','under'),item('cat','bed','under','between','next to'),
    item('ball','box','in','on','next to'),item('book','sofa','on','between','next to')]},
  {id:'mix',mode:'gap',kind:'prep',items:[mid('ball','chair','table','on','under'),mid('cat','table','chair','in','behind'),mid('book','chair','table','under','in'),mid('cat','bed','chair','behind','on'),mid('ball','table','bed','under','on'),
    item('cat','sofa','behind','between','on'),item('cat','sofa','next to','between','on'),item('ball','bed','under','between','on'),item('book','box','in','between','under'),item('ball','sofa','on','between','behind'),
    item('cat','chair','next to','between','on'),item('book','table','on','between','in'),item('cat','box','in','between','next to')]}
];

window.GR_BANK={game:'where-is-it',levels:[{id:'pick',mode:'pick',deal:pick},{id:'gap',mode:'gap',deal:gap},{id:'say',mode:'say',most:10,deal:say}],says:says,paper:paper};
})();

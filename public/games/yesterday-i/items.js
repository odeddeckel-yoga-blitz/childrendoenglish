/* Yesterday I… — the rounds (past simple: regular -ed, was / were, -ed with a change of spelling). Original sentences.
   Every round is dealt: first the words on the buttons, then the right one, each equally often. So "always the -ed word" or
   "always the longest" is right no more often than a blind tap (src/__tests__/grammarCheats.test.js); before, it won every round
   of level 3.
     level 1 (gap): play / plays / played: when, and who?   level 2 (gap): is / are / was / were, always all four.
     level 3 (gap): two verbs, each now and then (carries, carried, cries, cried): which verb, and when?
   A present sentence always says "now": "Every day I walked to school" is right English too (a habit in the past).
   v = the verb (its forms come from the table in scripts/grammar-gate.mjs); pic = /games/yesterday-i/img/<pic>.webp, what is
   done, never when. */
(function(){
'use strict';
// verb, picture, then the sentence with "played", with "play", with "plays"
var ED=[['play','Yesterday I ___ football.','We ___ football every day now.','Now Dan ___ football every Sunday.'],
  ['watch','Last night we ___ a film.','Now we ___ a film every Sunday.','Now my grandpa ___ a film every evening.'],
  ['walk','Yesterday Tom ___ to school.','Now I ___ to school every day.','Now Lily ___ to school every morning.'],
  ['cook','Last Sunday my mom ___ pasta.','Now I ___ pasta every week.','Now my mom ___ pasta every Sunday.'],
  ['paint','Yesterday Anna ___ a picture.','Now the kids ___ a picture every week.','Now my sister ___ a picture every day.'],
  ['visit','Last week we ___ my grandma.','Now we ___ my grandma every Sunday.','Now Tom ___ my grandma every week.'],
  ['help','Yesterday I ___ my dad in the garden.','Now I ___ my dad in the garden every Sunday.','Now Anna ___ my dad in the garden every week.'],
  ['listen','Last night they ___ to music.','Now they ___ to music every day.','Now Anna ___ to music every evening.'],
  ['clean','Two days ago Dan ___ his room.','Now I ___ my room every week.','Now Dan ___ his room every Sunday.'],
  ['climb','Last summer we ___ a big hill.','Now we ___ the hill every week.','Now my dad ___ the hill every Sunday.'],
  ['open','Yesterday Lily ___ the window.','Now I ___ the window every morning.','Now Tom ___ the window every morning.'],
  ['plant','Last weekend my dad ___ a tree.','Now we ___ a tree every year.','Now my grandma ___ a tree every year.']];
var BE={
  is:[['Tom ___ happy now.','happy'],['My mom ___ at work now.','work'],['Now it ___ very hot.','hot'],['The cat ___ hungry now.','cat'],['My sister ___ at home now.','home']],
  are:[['Now we ___ at the beach.','beach'],['The cats ___ hungry now.','cats'],['The books ___ on the table now.','books'],['Now they ___ at school.','school'],['My parents ___ at the zoo now.','zoo']],
  was:[['Tom ___ happy yesterday.','happy'],['My mom ___ at work yesterday.','work'],['Last Sunday it ___ very hot.','hot'],['The cat ___ hungry last night.','cat'],['Yesterday I ___ at home.','home']],
  were:[['Last week we ___ at the beach.','beach'],['The cats ___ hungry last night.','cats'],['The books ___ on the table yesterday.','books'],['Yesterday they ___ at school.','school'],['My parents ___ at the zoo last weekend.','zoo']]};
// verbs with a change of spelling: the forms (then, now) and the sentences (then, now)
var SPELL={
  carry:['carried','carries','Yesterday Dan ___ a heavy box.','Now Dan ___ a heavy box every day.'],
  cry:['cried','cries','Last night my little sister ___.','Now my little sister ___ every night.'],
  stop:['stopped','stops','The bus ___ at the park yesterday.','Now the bus ___ at the park every day.'],
  hop:['hopped','hops','Yesterday the frog ___ into the water.','Now the frog ___ into the water every day.'],
  study:['studied','studies','Last week Tom ___ for the test.','Now Tom ___ for a test every week.'],
  drop:['dropped','drops','Yesterday Dan ___ his pencil.','Now Dan ___ his pencil every day.'],
  tidy:['tidied','tidy','Yesterday I ___ my room.','Now I ___ my room every Sunday.'],
  dance:['danced','dance','Last night we ___ to the music.','Now we ___ to the music every evening.'],
  bake:['baked','bakes','Yesterday Anna ___ a cake.','Now Anna ___ a cake every Sunday.'],
  close:['closed','closes','Yesterday Tom ___ the door.','Now Tom ___ the door every night.'],
  smile:['smiled','smiles','Last night my dad ___ at my joke.','Now my dad ___ at my jokes every day.'],
  like:['liked','likes','Two days ago Lily ___ the new song.','Now Lily ___ a new song every week.'],
  hurry:['hurried','hurry','Last week we ___ to the bus stop.','Now we ___ to the bus stop every morning.'],
  try:['tried','try','Last Sunday I ___ a new game.','Now I ___ a new game every week.']};
// Level 3: two verbs that take the same form now, and neither makes a sentence of the other one ("The bus baked at the park"). Stop never
// stands beside hop, drop beside study, or tidy beside dance: a bus can hop, a pencil can be studied, and we can tidy to the music.
// Study and like go with nothing here, so they are on the worksheet only.
var TWO=[['carry','cry'],['stop','bake'],['hop','close'],['drop','smile'],['tidy','hurry'],['dance','try']];

function one(rnd,l){ return l[Math.floor(rnd()*l.length)]; }
function mix(rnd,l){ var b=l.slice(); for(var i=b.length-1;i>0;i--){ var j=Math.floor(rnd()*(i+1)), t=b[i]; b[i]=b[j]; b[j]=t; } return b; }
function fill(s,w){ return s.replace('___',w); }
function forms(v){ return [v+'ed',v,v+(/(ch|sh|s|x)$/.test(v)?'es':'s')]; }
// cells: [word, sentence, picture, verb]; the right one is any of them, the others say where they are right
function round(rnd,kind,cells,ask){
  var a=one(rnd,ask||cells), why={};
  cells.forEach(function(c){ if(c[0]!==a[0]) why[c[0]]={say:fill(c[1],c[0]),hl:c[0],pic:c[2]}; });
  return {kind:kind,mode:'gap',s:a[1],a:a[0],opts:mix(rnd,cells.map(function(c){ return c[0]; })),full:fill(a[1],a[0]),intro:null,v:a[3],pic:a[2],why:why,key:a[1]};
}
function ed(rnd){ var x=one(rnd,ED), f=forms(x[0]); return round(rnd,'tense',[0,1,2].map(function(i){ return [f[i],x[i+1],x[0],x[0]]; })); }
function was(rnd){ var w=one(rnd,Object.keys(BE)), x=one(rnd,BE[w]);
  return round(rnd,'was-were',Object.keys(BE).map(function(k){ if(k===w) return [k,x[0],x[1]]; var same=BE[k].filter(function(y){ return y[1]===x[1]; }), y=same[0]||one(rnd,BE[k]); return [k,y[0],y[1]]; }),[[w,x[0],x[1]]]); }
function spell(rnd){ var cells=[]; one(rnd,TWO).forEach(function(k){ var v=SPELL[k]; cells.push([v[0],v[2],k,k],[v[1],v[3],k,k]); }); return round(rnd,'two-verbs',cells); }
function says(){
  var out=[];
  ED.forEach(function(x){ var f=forms(x[0]); [0,1,2].forEach(function(i){ out.push(fill(x[i+1],f[i])); }); });
  Object.keys(BE).forEach(function(k){ BE[k].forEach(function(x){ out.push(fill(x[0],k)); }); });
  Object.keys(SPELL).forEach(function(k){ var v=SPELL[k]; out.push(fill(v[2],v[0]),fill(v[3],v[1])); });
  return out;
}
var paper=[
  {id:'ed',mode:'gap',kind:'tense',items:[].concat.apply([],ED.map(function(x){ var f=forms(x[0]); return [0,1,2].map(function(i){ return {s:x[i+1],a:f[i],o:f,v:x[0]}; }); }))},
  {id:'was',mode:'gap',kind:'was-were',items:[].concat.apply([],Object.keys(BE).map(function(k){ return BE[k].map(function(x){ return {s:x[0],a:k,o:['is','are','was','were']}; }); }))},
  {id:'spell',mode:'gap',kind:'past-spell',items:Object.keys(SPELL).map(function(k){ var v=SPELL[k]; return {s:v[2],a:v[0],o:[v[0],v[1]],v:k}; })}
];
window.GR_BANK={game:'yesterday-i',levels:[{id:'ed',mode:'gap',most:10,deal:ed},{id:'was',mode:'gap',deal:was},{id:'spell',mode:'gap',deal:spell}],says:says,paper:paper};
})();

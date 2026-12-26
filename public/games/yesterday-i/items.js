/* Yesterday I… — item bank (past simple: regular -ed, was / were, -ed spelling changes). Original sentences.
   Shared by ../grammar-engine.js, the worksheet builder, the clip renderer and the ambiguity gate
   (scripts/grammar-gate.mjs: every verb's forms come from its own table; a past item must carry a past-time word —
   yesterday, last…, …ago — or the present would be right too).
   Level 1 mixes in "every day" sentences, so the child reads the time word instead of always tapping the -ed form.
   Each one also says "now": "Every day I walked to school" is right English too (a habit in the past), so "every day"
   alone does not make the present the only answer (the gate fails a present item without "now"). */
(function(){
var G=function(s,a,o,v){ var it={s:s,a:a,o:o}; if(v) it.v=v; return it; };
window.GR_BANK={
  game:'yesterday-i',
  levels:[
    {id:'ed', mode:'gap', kind:'tense', items:[
      G('Yesterday I ___ football.','played',['played','play','plays'],'play'),
      G('Last night we ___ a film.','watched',['watched','watch','watches'],'watch'),
      G('Yesterday Tom ___ to school.','walked',['walked','walk','walks'],'walk'),
      G('Last Sunday my mom ___ pasta.','cooked',['cooked','cook','cooks'],'cook'),
      G('Yesterday Anna ___ a picture.','painted',['painted','paint','paints'],'paint'),
      G('Last week we ___ my grandma.','visited',['visited','visit','visits'],'visit'),
      G('Yesterday I ___ my dad in the garden.','helped',['helped','help','helps'],'help'),
      G('Last night they ___ to music.','listened',['listened','listen','listens'],'listen'),
      G('Two days ago Dan ___ his room.','cleaned',['cleaned','clean','cleans'],'clean'),
      G('Last summer we ___ a big hill.','climbed',['climbed','climb','climbs'],'climb'),
      G('Yesterday Lily ___ the window.','opened',['opened','open','opens'],'open'),
      G('Last weekend my dad ___ a tree.','planted',['planted','plant','plants'],'plant'),
      G('Now I ___ to school every day.','walk',['walked','walk','walks'],'walk'),
      G('Now my mom ___ pasta every Sunday.','cooks',['cooked','cook','cooks'],'cook'),
      G('Now Anna ___ to music every evening.','listens',['listened','listen','listens'],'listen'),
      G('We ___ football every day now.','play',['played','play','plays'],'play'),
      G('Now Tom ___ the window every morning.','opens',['opened','open','opens'],'open'),
      G('Now the kids ___ to the teacher every day.','talk',['talked','talk','talks'],'talk')
    ]},
    {id:'was', mode:'gap', kind:'was-were', items:[
      G('Yesterday I ___ at home.','was',['was','were','am']),
      G('Last week we ___ at the beach.','were',['were','was','are']),
      G('Tom ___ happy yesterday.','was',['was','were','is']),
      G('The cats ___ hungry last night.','were',['were','was','are']),
      G('You ___ late yesterday.','were',['were','was','are']),
      G('My mom ___ at work yesterday.','was',['was','were','is']),
      G('Last Sunday it ___ very hot.','was',['was','were','is']),
      G('The books ___ on the table yesterday.','were',['were','was','are']),
      G('Anna and Lily ___ at the park yesterday.','were',['were','was','are']),
      G('Last night I ___ very tired.','was',['was','were','am']),
      G('Yesterday they ___ at school.','were',['were','was','are']),
      G('The film ___ funny last night.','was',['was','were','is']),
      G('Two days ago my friends ___ sick.','were',['were','was','are']),
      G('Last year my sister ___ in grade 3.','was',['was','were','is']),
      G('Yesterday the sky ___ blue.','was',['was','were','is']),
      G('My parents ___ at the zoo last weekend.','were',['were','was','are'])
    ]},
    {id:'spell', mode:'gap', kind:'past-spell', items:[
      G('Yesterday I ___ a heavy box.','carried',['carried','carry','carries'],'carry'),
      G('Last night my little sister ___.','cried',['cried','cry','cries'],'cry'),
      G('The bus ___ at the park yesterday.','stopped',['stopped','stop','stops'],'stop'),
      G('Last week Tom ___ for the test.','studied',['studied','study','studies'],'study'),
      G('Yesterday I ___ my room.','tidied',['tidied','tidy','tidies'],'tidy'),
      G('Last night we ___ to the music.','danced',['danced','dance','dances'],'dance'),
      G('Yesterday the frog ___ into the water.','hopped',['hopped','hop','hops'],'hop'),
      G('Yesterday the kids ___ their hands.','clapped',['clapped','clap','claps'],'clap'),
      G('Last Sunday I ___ a new game.','tried',['tried','try','tries'],'try'),
      G('Yesterday Anna ___ a cake.','baked',['baked','bake','bakes'],'bake'),
      G('Last week we ___ to the bus stop.','hurried',['hurried','hurry','hurries'],'hurry'),
      G('Yesterday I ___ my pencil.','dropped',['dropped','drop','drops'],'drop'),
      G('Yesterday Tom ___ the door.','closed',['closed','close','closes'],'close'),
      G('Last night my dad ___ at my joke.','smiled',['smiled','smile','smiles'],'smile'),
      G('Two days ago Lily ___ the new song.','liked',['liked','like','likes'],'like')
    ]}
  ]
};
})();

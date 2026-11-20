/* What Are They Doing? — item bank (grade-4 structures: instructions / imperatives, then the present progressive:
   am / is / are + the -ing form). Original sentences. Shared by ../grammar-engine.js, the worksheet builder, the clip
   renderer and the ambiguity gate (scripts/grammar-gate.mjs: every verb's forms from its own table; an instruction
   has no subject before the verb). Pictures: the Simon Says actions (/games/simon-says/img/<id>.webp, Microsoft
   Fluent Emoji 3D, MIT). Level 2 has no picture: one person in a picture would hint "is" for "The kids ___ dancing". */
(function(){
var G=function(s,a,o,v,img){ var it={s:s,a:a,o:o,v:v}; if(img) it.img='/games/simon-says/img/'+img+'.webp'; return it; };
var BE=function(s,a){ return {s:s,a:a,o:['am','is','are']}; };
window.GR_BANK={
  game:'what-are-they-doing',
  levels:[
    {id:'do', mode:'gap', kind:'imper', items:[
      G('___ your hands!','Clap',['Clap','Claps','Clapping'],'clap','clap'),
      G('___ to the music!','Dance',['Dance','Dances','Dancing'],'dance','dance'),
      G('___ to your friend!','Wave',['Wave','Waves','Waving'],'wave','wave'),
      G('___ your name here!','Write',['Write','Writes','Writing'],'write','write'),
      G("Don't ___ in the classroom!",'run',['run','runs','running'],'run','run'),
      G('___ slowly, please!','Walk',['Walk','Walks','Walking'],'walk','walk'),
      G('___ up the wall!','Climb',['Climb','Climbs','Climbing'],'climb','climb'),
      G('Please ___ your little brother!','hug',['hug','hugs','hugging'],'hug','hug'),
      G("Don't ___ in class!",'sleep',['sleep','sleeps','sleeping'],'sleep','sleep'),
      G('___ to the end of the pool!','Swim',['Swim','Swims','Swimming'],'swim','swim'),
      G('___ your bike to school!','Ride',['Ride','Rides','Riding'],'ride','ride'),
      G("Don't ___ on the wall!",'write',['write','writes','writing'],'write','write'),
      G("Don't ___ at your friend!",'laugh',['laugh','laughs','laughing'],'laugh','laugh'),
      G('___ to the bus stop!','Run',['Run','Runs','Running'],'run','run')
    ]},
    {id:'be', mode:'gap', kind:'prog-be', items:[
      BE('Look! Tom ___ swimming.','is'), BE('The kids ___ dancing.','are'), BE('I ___ writing a letter.','am'),
      BE('We ___ walking to school.','are'), BE('Shh! Anna ___ sleeping.','is'), BE('They ___ laughing.','are'),
      BE('My dad ___ riding a bike.','is'), BE('You ___ running very fast!','are'), BE('The girls ___ climbing a tree.','are'),
      BE('Dan ___ waving to us.','is'), BE('I ___ clapping my hands.','am'), BE('Look! Anna ___ hugging her mom.','is'),
      BE('My parents ___ cooking dinner.','are'), BE('I ___ reading a book.','am'), BE('The cat ___ sleeping on the sofa.','is')
    ]},
    {id:'ing', mode:'gap', kind:'ing', items:[
      G('Look! Anna is ___.','dancing',['dancing','dance','dances'],'dance','dance'),
      G('Shh! Tom is ___.','sleeping',['sleeping','sleep','sleeps'],'sleep','sleep'),
      G('We are ___ to school.','walking',['walking','walk','walks'],'walk','walk'),
      G('The kids are ___ their hands.','clapping',['clapping','clap','claps'],'clap','clap'),
      G('My dad is ___ a bike.','riding',['riding','ride','rides'],'ride','ride'),
      G('I am ___ a story.','writing',['writing','write','writes'],'write','write'),
      G('Lily is ___ up the wall.','climbing',['climbing','climb','climbs'],'climb','climb'),
      G('Look! Dan is ___ very fast.','running',['running','run','runs'],'run','run'),
      G('Tom is ___. He is tired.','yawning',['yawning','yawn','yawns'],'yawn','yawn'),
      G('The friends are ___.','hugging',['hugging','hug','hugs'],'hug','hug'),
      G('Anna is ___ in the pool.','swimming',['swimming','swim','swims'],'swim','swim'),
      G('Lily is ___ at the funny film.','laughing',['laughing','laugh','laughs'],'laugh','laugh'),
      G('Dan is ___ to his friend.','waving',['waving','wave','waves'],'wave','wave'),
      G('Oh no! Tom is ___.','crying',['crying','cry','cries'],'cry','cry')
    ]}
  ]
};
})();

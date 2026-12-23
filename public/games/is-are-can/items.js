/* Is, Are, Can — item bank (grade-4 structures: am / is / are, there is / there are, can / can't). Original sentences.
   Shared by ../grammar-engine.js, the worksheet builder, the clip renderer and the ambiguity gate
   (scripts/grammar-gate.mjs: the be-form from its subject lexicon, is / are from the counted noun — the picture shows
   exactly that many — and can / can't from its fact table, which leaves out anything argued about: no "a dog can swim",
   no "a bird can fly" when a penguin is a bird).
   Level 2's picture = n copies of /images/<pic>.webp. Level 3's picture = the animal. */
(function(){
var G=function(s,a,o,x){ var it={s:s,a:a,o:o}; for(var k in x) it[k]=x[k]; return it; };
var BE=['am','is','are'], TH=['is','are'], CAN=['can',"can't"];
var T=function(n,word,pic,plural){ var a=n>1?'are':'is', NUM=['','one','two','three','four'];
  var np=n===1?(plural||(/^[aeiou]/.test(word)?'an':'a'))+' '+word:NUM[n]+' '+word;
  return G('There ___ '+np+'.',a,TH.slice(),{n:n,pic:pic}); };
var C=function(s,fact,ok,pic){ return G(s,ok?'can':"can't",CAN.slice(),{fact:fact,pic:pic}); };
window.GR_BANK={
  game:'is-are-can',
  levels:[
    {id:'be', mode:'gap', kind:'be', items:[
      G('I ___ ten years old.','am',BE.slice()), G('She ___ my sister.','is',BE.slice()), G('We ___ good friends.','are',BE.slice()),
      G('The dog ___ very big.','is',BE.slice(),{pic:'dog'}), G('The apples ___ red.','are',BE.slice()),
      G('You ___ my best friend.','are',BE.slice()), G('Tom ___ in the garden.','is',BE.slice()),
      G('My mom and dad ___ at home.','are',BE.slice()), G('It ___ cold today.','is',BE.slice()),
      G('They ___ happy.','are',BE.slice()), G('I ___ hungry.','am',BE.slice()), G('The bananas ___ yellow.','are',BE.slice()),
      G('My brother ___ tall.','is',BE.slice()), G('I ___ in grade 4.','am',BE.slice()),
      G('Anna and Lily ___ sisters.','are',BE.slice()), G('The cat ___ black.','is',BE.slice())
    ]},
    {id:'there', mode:'gap', kind:'there', items:[
      T(3,'apples','apple'), T(1,'cat','cat'), T(2,'dogs','dog'), T(1,'banana','banana','one'), T(4,'ducks','duck'),
      T(1,'ball','ball'), T(2,'cars','car'), T(1,'egg','egg'), T(3,'birds','bird'), T(1,'kite','kite'),
      T(2,'bananas','banana'), T(1,'frog','frog','one'), T(4,'books','book'), T(1,'fish','fish')
    ]},
    {id:'can', mode:'gap', kind:'can', items:[
      C('A fish ___ swim.','fish:swim',true,'fish'), C('A fish ___ walk.','fish:walk',false,'fish'),
      C('An eagle ___ fly.','eagle:fly',true,'eagle'), C('A cat ___ fly.','cat:fly',false,'cat'),
      C('A horse ___ run fast.','horse:run',true,'horse'), C('A snake ___ walk.','snake:walk',false,'snake'),
      C('A dog ___ read.','dog:read',false,'dog'), C('A frog ___ jump.','frog:jump',true,'frog'),
      C('A penguin ___ fly.','penguin:fly',false,'penguin'), C('A penguin ___ swim.','penguin:swim',true,'penguin'),
      C('An elephant ___ fly.','elephant:fly',false,'elephant'), C('A monkey ___ climb trees.','monkey:climb',true,'monkey'),
      C('A duck ___ swim.','duck:swim',true,'duck'), C('A cow ___ talk.','cow:talk',false,'cow'),
      C('A kangaroo ___ jump.','kangaroo:jump',true,'kangaroo'), C('A turtle ___ fly.','turtle:fly',false,'turtle')
    ]}
  ]
};
})();

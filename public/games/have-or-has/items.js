/* Have or Has? — the rounds. Original sentences. Always four buttons: have / has / is / are.
   Half of the sentences need have or has, half need is or are: for a learner whose own language has no verb "have" and no "is"
   the hard part is which of the two families, not only "have or has" ("she have", "I am have a dog", "Tom is a kite").
   Every round is dealt: first the right button, each equally often, then how long the sentence is, then a sentence; the buttons
   are shuffled. For every button a level has sentences of the same lengths, so neither a place, a word, the set of buttons nor
   the length of the sentence points at the answer (src/__tests__/grammarCheats.test.js, grammarBeHave.test.js: in the first
   draft a have-sentence was always four words long, and a child who had learned the lengths won 43% to 51% of the rounds).
     level 1: I, you, he, she, it, we, they.     level 2: names and nouns (Tom, my dad, the boys, my parents).
     level 3: "Tom and I", "my little sister", "my friends at school" (the word beside the gap does not tell), and ages.
   "is" / "are" must be wrong beside every have-sentence by more than its meaning, so (scripts/grammar-gate.mjs, kind "have"):
   the subject is I (no "am" on the buttons), or one has many / many have one ("She ___ two cats"), or a person has a thing or
   a pet ("Tom ___ a dog"). Never "She ___ a dog" (she can be the dog) or "They ___ two kites" (they can be the kites).
   No part of the body and no person is ever had: things, toys, pets, school things. No robot: "He is a robot" is true of one.
   Level 2 also has "The kite is a toy." and "The cats are my pets.": "a" after the gap must not come to mean have or has, and
   "The cake has three candles.": a thing can have something too.
   Pictures (/games/have-or-has/img/, scripts/art/grammar.mjs HAVE_ART): every round shows two, the one the sentence is about
   and one of another kind (one thing, many things, a place), in any order. So a picture of a place does not say "is or are",
   and one of two cats does not say "has". */
(function(){
'use strict';
var KIND={kite:1,ball:1,book:1,cake:1,balloon:1,car:1,dog:1,cats:2,books:2,balls:2,beach:3,school:3,home:3,zoo:3};
var O=['have','has','is','are'];
function one(rnd,l){ return l[Math.floor(rnd()*l.length)]; }
function mix(rnd,l){ var b=l.slice(); for(var i=b.length-1;i>0;i--){ var j=Math.floor(rnd()*(i+1)), t=b[i]; b[i]=b[j]; b[j]=t; } return b; }
// 'has','Tom|a kite|kite' → Tom ___ a kite. (the picture: kite)
function rows(a,lines){ return lines.map(function(l){ var p=l.split('|'), s=p[0]+' ___ '+p[1]+'.'; return {kind:'have',s:s,a:a,o:O,full:s.replace('___',a),hl:a,pic:p[2]}; }); }

var L1=[].concat(
  rows('have',['I|a kite|kite','I|two cats|cats','I|a dog|dog','You|a ball|ball','You|a balloon|balloon','We|a cake|cake','We|a car|car','They|a kite|kite','They|a dog|dog',
    'I|a red ball|ball','I|two big balls|balls','We|a big cake|cake','They|a blue balloon|balloon','You|three new books|books']),
  rows('has',['It|three candles|cake','He|a ball|ball','He|a car|car','He|a balloon|balloon','She|a kite|kite','She|a cake|cake','She|two cats|cats','She|a book|book',
    'He|a red car|car','She|a big cake|cake','He|three new books|books','She|two hungry cats|cats']),
  rows('is',['It|very high|kite','It|very big|cake','It|very fast|car','He|at school|school','She|at home|home',
    'It|red and white|ball','It|new and blue|book','He|at the zoo|zoo','She|at the beach|beach']),
  rows('are',['They|very hungry|cats','They|very big|balls','We|at school|school','You|at home|home',
    'They|on the table|books','We|at the beach|beach','They|at the zoo|zoo']));
var L2=[].concat(
  rows('has',['The cake|three candles|cake','My mom|a car|car','My dad|a cake|cake','My grandma|two cats|cats','My grandpa|three books|books','Tom|a red kite|kite','Anna|a red ball|ball','Dan|a blue balloon|balloon','Lily|a new book|book',
    'My mom|a red car|car','My grandma|two hungry cats|cats','My dad|three new books|books','My grandpa|a big dog|dog']),
  rows('have',['The boys|a ball|ball','The boys|a kite|kite','The girls|a cake|cake','The girls|two cats|cats','My parents|a car|car','My parents|a dog|dog',
    'Tom and Anna|a balloon|balloon','Tom and Anna|a kite|kite','The boys|two big balls|balls','The girls|a new book|book','My parents|three new books|books']),
  rows('is',['The kite|a toy|kite','The dog|a pet|dog','The ball|a red toy|ball','The kite|my new toy|kite','The kite|very high|kite','The car|very fast|car','The cake|very big|cake','My dad|at home|home','Tom|at the zoo|zoo','Anna|at the beach|beach',
    'The ball|red and white|ball','The book|new and blue|book','My dad|at the zoo|zoo','My mom|at the beach|beach']),
  rows('are',['The cats|my pets|cats','The balls|my toys|balls','The cats|my two pets|cats','The balls|my new toys|balls','The cats|very hungry|cats','The girls|at school|school','The boys|at school|school','My parents|at home|home',
    'The books|on the table|books','The girls|at the zoo|zoo','Tom and Anna|at home|home','My parents|at the beach|beach']));
var L3=[].concat(
  rows('have',['Tom and I|a balloon|balloon','Tom and I|two cats|cats','Anna and I|a kite|kite','Anna and I|three books|books','Lily and I|a cake|cake','Lily and I|a dog|dog',
    'My brother and I|a ball|ball','My brother and I|two balls|balls','My mom and I|a car|car','Tom and I|a red kite|kite','Anna and I|two big balls|balls','My friends at school|a balloon|balloon','My friends at school|a kite|kite']),
  rows('has',['My friend Tom|a balloon|balloon','My friend Tom|two balls|balls','My little sister|two cats|cats','My little sister|a kite|kite','My friend Anna|a cake|cake','My friend Anna|a dog|dog',
    'My little sister|a red ball|ball','My friend Tom|a blue balloon|balloon','My friend Anna|three new books|books','My brother|a new red car|car']),
  rows('is',['My little sister|at home|home','My friend Tom|at school|school','My friend Anna|at home|home','My brother|ten years old|cake',
    'My little sister|six years old|cake','My friend Anna|nine years old|cake','My friend Tom|ten years old|cake','My friend Tom|at the zoo|zoo','My little sister|at the beach|beach']),
  rows('are',['Lily and I|at school|school','Tom and I|at home|home','Anna and I|at school|school',
    'Tom and I|ten years old|cake','Anna and I|at the beach|beach','Lily and I|nine years old|cake','My brother and I|at home|home','Tom and I|at the zoo|zoo','My friends at school|very hungry|school']));

function words(x){ return x.s.split(' ').length; }
// the lengths a level has for every one of the four buttons
function lengths(list){ var by={}; list.forEach(function(x){ (by[words(x)]=by[words(x)]||{})[x.a]=1; }); return Object.keys(by).filter(function(n){ return Object.keys(by[n]).length===O.length; }).map(Number); }
// A round: the right button, a length, a sentence. Two pictures: its own and one of another kind. After a wrong tap: a sentence
// of the level in which the tapped word is right, about a picture on the screen when there is one ("Anna ___ a red ball." → is
// → "The ball is red and white.").
function deal(rnd,list,len){
  var a=one(rnd,O), n=one(rnd,len), x=one(rnd,list.filter(function(y){ return y.a===a&&words(y)===n; })), why={};
  var pics=mix(rnd,[x.pic,one(rnd,Object.keys(KIND).filter(function(t){ return KIND[t]!==KIND[x.pic]; }))]);
  O.forEach(function(w){
    if(w===a) return;
    var can=list.filter(function(y){ return y.a===w; }), same=can.filter(function(y){ return pics.indexOf(y.pic)>=0; }), y=one(rnd,same.length?same:can);
    why[w]={say:y.full,hl:y.hl,pic:y.pic};
  });
  return {kind:'have',mode:'gap',s:x.s,a:a,opts:mix(rnd,O),full:x.full,intro:null,why:why,key:x.s,pics:pics};
}
var LISTS={pron:L1,noun:L2,andi:L3};
var LEVELS=Object.keys(LISTS).map(function(k){ var len=lengths(LISTS[k]); return {id:k,mode:'gap',most:10,lengths:len,deal:function(rnd){ return deal(rnd,LISTS[k],len); }}; });
function says(){ var out=[]; Object.keys(LISTS).forEach(function(k){ LISTS[k].forEach(function(x){ if(out.indexOf(x.full)<0) out.push(x.full); }); }); return out; }
// every sentence of the game, level by level: the worksheet takes its lines from here, and the tests go through all of them
var paper=Object.keys(LISTS).map(function(k){ return {id:k,mode:'gap',kind:'have',items:LISTS[k].map(function(x){ return {s:x.s,a:x.a,o:x.o}; })}; });
window.GR_BANK={game:'have-or-has',levels:LEVELS,says:says,paper:paper};
})();

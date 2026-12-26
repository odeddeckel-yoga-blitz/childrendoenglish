/* Pronoun Swap — the rounds (subject pronouns, object pronouns, then the words a pronoun stands for). Original sentences.
   Every round is dealt: first the set of answers on the screen, then the right one, each equally often, then a sentence that has
   it. So neither a word nor the set of buttons points at the answer (src/__tests__/grammarCheats.test.js).
     level 1 (swap): the marked words start the sentence; He, She, It, We, They are always all there.
     level 2 (swap): the marked words stand before or after the verb; "he, him, she, her" or "him, her, it, them": who AND where.
     level 3 (find): three marked parts, one pronoun: which part can it stand for? Each part is asked equally often.
   No animals: a dog is "it", "he" or "she", so it would have three right answers.
   pics = two pictures (/games/pronoun-swap/img/, scripts/art/grammar.mjs): who or what the marked words are, and somebody or
   something else, in any order: the pictures help, the sentence says which one it is about. Beside a child with a name there is
   never a child of the other kind: "Tom" does not say boy or girl to everybody. */
(function(){
'use strict';
// [the words, what comes after, the pronoun, the picture]
var SUBJ=[['Tom','is tall.','he','tom'],['My dad','cooks dinner.','he','dad'],['My grandpa','sings every day.','he','grandpa'],['Dan','has a red bike.','he','dan'],
  ['Anna','likes apples.','she','anna'],['My mom','reads a lot.','she','mom'],['My grandma','has a garden.','she','grandma'],['Lily','is my best friend.','she','lily'],
  ['The ball','is red.','it','ball'],['The book','is new.','it','book'],['The kite','is very high.','it','kite'],['The cake','is big.','it','cake'],
  ['Tom and Anna','are friends.','they','tom-anna'],['The girls','play football.','they','girls'],['The boys','run fast.','they','boys'],['My parents','are at home.','they','parents'],
  ['Anna and I','are in the park.','we','anna-me'],['My brother and I','play chess.','we','brother-me'],['Tom and I','like pizza.','we','tom-me'],['Lily and I','sing every day.','we','lily-me']];
// [what comes before, the words, the pronoun, the picture]
var OBJ=[['I see','Tom','him','tom'],['I play with','Dan','him','dan'],['We visit','my grandpa','him','grandpa'],['I hug','my dad','him','dad'],
  ['I like','Anna','her','anna'],['I love','my grandma','her','grandma'],['The kids like','Lily','her','lily'],['We help','my mom','her','mom'],
  ['Dan kicks','the ball','it','ball'],['Tom reads','the book','it','book'],['We eat','the cake','it','cake'],['Anna flies','the kite','it','kite'],
  ['We help','Tom and Anna','them','tom-anna'],['The teacher helps','the boys','them','boys'],['Tom calls','the girls','them','girls'],['I love','my parents','them','parents'],
  ['Mom calls','Anna and me','us','anna-me'],['Dad helps','Tom and me','us','tom-me'],['The teacher sees','Lily and me','us','lily-me'],['Grandma visits','my brother and me','us','brother-me']];
// three parts, each with its pronoun
var FIND=[['[Tom] gives [the ball] to [Anna].','he','it','her'],['[Lily] reads [the book] to [the boys].','she','it','them'],['[My dad] makes [the cake] for [my grandma].','he','it','her'],
  ['[The girls] show [the kite] to [Dan].','they','it','him'],['[Anna and I] visit [my grandpa] with [my parents].','we','him','them'],['[My mom] helps [Tom and me] with [the cake].','she','us','it'],
  ['[The boys] see [Lily] with [the kite].','they','her','it'],['[My grandpa] throws [the ball] to [Tom and me].','he','it','us'],['[My parents] read [the book] to [Lily and me].','they','it','us'],
  ['[Anna] sees [my dad] with [the cake].','she','him','it'],['[Tom and I] eat [the cake] with [Anna].','we','it','her'],['[My grandma] gives [the book] to [Tom and Anna].','she','it','them']];
var PIC={}; SUBJ.forEach(function(x){ PIC[x[0].toLowerCase()]=x[3]; }); OBJ.forEach(function(x){ PIC[x[1].toLowerCase()]=x[3]; });

function cap(s){ return s.charAt(0).toUpperCase()+s.slice(1); }
function one(rnd,l){ return l[Math.floor(rnd()*l.length)]; }
function mix(rnd,l){ var b=l.slice(); for(var i=b.length-1;i>0;i--){ var j=Math.floor(rnd()*(i+1)), t=b[i]; b[i]=b[j]; b[j]=t; } return b; }
function subj(x){ return {s:x[0]+' '+x[1],t:x[0],full:cap(x[2])+' '+x[1],p:x[2],pic:x[3]}; }
function obj(x){ return {s:x[0]+' '+x[1]+'.',t:x[1],full:x[0]+' '+x[2]+'.',p:x[2],pic:x[3]}; }
var ALL=SUBJ.map(subj).concat(OBJ.map(obj));
function by(p,from){ return (from||ALL).filter(function(x){ return x.p===p; }); }
// a wrong pronoun: a sentence where it is right, with who it is
function why(rnd,set,a,from){ var w={}; set.forEach(function(p){ if(p!==a){ var x=one(rnd,by(p.toLowerCase(),from)); w[p]={say:x.full,hl:p,pic:x.pic}; } }); return w; }

var NAMED=['tom','dan','anna','lily'];
function pics(rnd,x){
  var other=one(rnd,ALL.filter(function(y){ return y.p!==x.p&&ONE[y.p]!==ONE[x.p]&&!(NAMED.indexOf(x.pic)>=0&&/^(he|him|she|her)$/.test(y.p))&&!(NAMED.indexOf(y.pic)>=0&&/^(he|him|she|her)$/.test(x.p)); }));
  return mix(rnd,[x.pic,other.pic]);
}
var ONE={he:1,him:1,she:2,her:2,it:3,we:4,us:4,they:5,them:5};
var FIVE=['He','She','It','We','They'], SUBJECTS=SUBJ.map(subj);
function subject(rnd){
  var a=one(rnd,FIVE), x=one(rnd,by(a.toLowerCase(),SUBJECTS));
  return {kind:'pron-subj',mode:'swap',s:x.s,t:x.t,a:a,opts:mix(rnd,FIVE),full:x.full,intro:x.s,pics:pics(rnd,x),why:why(rnd,FIVE,a,SUBJECTS),key:x.s};
}
var PEOPLE=[['he','him'],['she','her'],['we','us'],['they','them']], THINGSET=[['him','her','it','them'],['him','it','us','them'],['her','it','us','them']];
function object(rnd){
  var two=mix(rnd,PEOPLE), set=rnd()<.65?two[0].concat(two[1]):one(rnd,THINGSET), a=one(rnd,set), x=one(rnd,by(a)), up=x.s.indexOf(x.t)===0;
  // the words are shown small on every button, so a capital never says "at the start"
  return {kind:up?'pron-subj':'pron-obj',mode:'swap',s:x.s,t:x.t,a:a,opts:mix(rnd,set),full:x.full,intro:x.s,pics:pics(rnd,x),why:why(rnd,set,a),key:x.s};
}
function parts(s){ var out=[], re=/\[([^\]]+)\]/g, m; while((m=re.exec(s))) out.push(m[1]); return out; }
function put(s,i,p){ var k=-1; return s.replace(/\[([^\]]+)\]/g,function(m,w){ k++; return k===i?(i===0?cap(p):p):w; }); }
function find(rnd){
  var f=one(rnd,FIND), i=Math.floor(rnd()*3), ps=parts(f[0]), w={};
  ps.forEach(function(c,k){ if(k!==i) w[c]={say:put(f[0],k,f[k+1]),hl:k===0?cap(f[k+1]):f[k+1],pic:PIC[c.toLowerCase()]}; });
  return {kind:'pron-find',mode:'find',s:f[0],p:f[i+1],a:ps[i],opts:ps,full:put(f[0],i,f[i+1]),intro:put(f[0],-1),why:w,key:f[0]};
}
function says(){
  var out=[], add=function(s){ if(out.indexOf(s)<0) out.push(s); };
  ALL.forEach(function(x){ add(x.s); add(x.full); });
  FIND.forEach(function(f){ add(put(f[0],-1)); [0,1,2].forEach(function(i){ add(put(f[0],i,f[i+1])); }); });
  return out;
}
var paper=[
  {id:'subject',mode:'swap',kind:'pron-subj',items:SUBJECTS.map(function(x){ return {s:x.s,t:x.t,a:cap(x.p),o:FIVE}; })},
  {id:'object',mode:'swap',kind:'pron-obj',items:OBJ.map(obj).map(function(x){ return {s:x.s,t:x.t,a:x.p,o:['him','her','it','us','them']}; })}
];
window.GR_BANK={game:'pronoun-swap',levels:[{id:'subject',mode:'swap',deal:subject},{id:'object',mode:'swap',deal:object},{id:'find',mode:'find',most:10,deal:find}],says:says,paper:paper};
})();

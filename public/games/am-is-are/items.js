/* Am, Is or Are? — the rounds (the verb "be" in the present). Original sentences.
   Every round is dealt: first the right button, each equally often, then a sentence that has it; the buttons are shuffled. So
   neither a place, a word nor the set of buttons points at the answer (src/__tests__/grammarCheats.test.js, grammarBeHave.test.js).
     level 1 (gap): I, you, he, she, it, we, they: am / is / are.
     level 2 (gap): names, nouns and "... and I". The word beside the gap does not tell any more ("Tom and I ___", "I ___ at the
                    beach with my parents", "Tom ___ at school with me"): who is the sentence about?
     level 3 (gap): the short forms, as they are written: They___ at the zoo. → 'm / 's / 're.
     level 4 (gap): a question (Am / Is / Are), "not", and the short answer: Is Anna at home? No, she ___.
   The picture shows WHERE or WHAT, never who: the same picture stands beside am, is and are. "The cat" and "the cats" have two
   pictures (one cat, two cats) in any order: the sentence says which. No animal is "he" or "she".
   pic / pics = /games/am-is-are/img/<name>.webp (scripts/art/grammar.mjs BE_ART: drawings the other grammar games have too). */
(function(){
'use strict';
// [what is said of somebody, the picture]
var PLACE=[['at the beach','beach'],['at school','school'],['at home','home'],['at the zoo','zoo']];
var BE={I:'am',You:'are',He:'is',She:'is',It:'is',We:'are',They:'are'}, SHORT={am:"'m",is:"'s",are:"'re"}, NOT={am:'am not',is:"isn't",are:"aren't"};

function cap(s){ return s.charAt(0).toUpperCase()+s.slice(1); }
function one(rnd,l){ return l[Math.floor(rnd()*l.length)]; }
function mix(rnd,l){ var b=l.slice(); for(var i=b.length-1;i>0;i--){ var j=Math.floor(rnd()*(i+1)), t=b[i]; b[i]=b[j]; b[j]=t; } return b; }
function fill(s,w){ return s.replace('___',w); }
// a sentence of the game: s with its gap, a the word for it, o the buttons, p the picture(s), hl what is marked when it explains a wrong tap
function row(kind,s,a,o,p,hl){ var x={kind:kind,s:s,a:a,o:o,full:fill(s,a),hl:hl||a}; if(typeof p==='string') x.pic=p; else x.pics=p; return x; }
var ABA=['am','is','are'];

// ---- level 1: the pronouns ----
var L1=[];
['I','You','He','She','It','We','They'].forEach(function(p){ PLACE.forEach(function(f){ L1.push(row('be',p+' ___ '+f[0]+'.',BE[p],ABA,f[1])); }); });

// ---- level 2: names, nouns, "... and I". For each answer there are sentences of five, six, seven and eight words, and a round
// is dealt by answer and then by length: how long a sentence is tells nothing ("with my parents" stood only after "I am": a child
// could win by the length alone, grammarBeHave.test.js) ----
var L2=[], WORDS=[5,6,7,8];
function add(a,lines){ lines.forEach(function(l){ var p=l.split('|'); L2.push(row('be',p[0],a,ABA,p[1].indexOf('+')>0?p[1].split('+'):p[1])); }); }
add('am',['I ___ at home now.|home','I ___ at school today.|school','I ___ at the zoo today.|zoo','I ___ at the beach now.|beach','I ___ at home with my mom.|home','I ___ at school with the girls.|school',
  'I ___ at the beach with my parents.|beach','I ___ at the zoo with the boys.|zoo','I ___ at home with Tom and Anna.|home']);
add('is',['Tom ___ at the zoo.|zoo','Anna ___ at the beach.|beach','My dad ___ at home.|home','The cat ___ hungry now.|cat+cats','My grandma ___ at the beach.|beach','My mom ___ at the zoo.|zoo','Tom ___ at school with me.|school',
  'Anna ___ at school with the girls.|school','Tom ___ at home with my mom.|home','Tom ___ at the beach with my parents.|beach','My dad ___ at home with the girls.|home','Anna ___ at the zoo with the boys.|zoo']);
add('are',['The girls ___ at home.|home','My parents ___ at school.|school','The cats ___ hungry now.|cat+cats','Tom and Anna ___ at home.|home','Tom and I ___ at school.|school','The boys ___ at the zoo.|zoo','The girls ___ at the beach.|beach',
  'Anna and I ___ at the beach.|beach','My mom and I ___ at home.|home','Tom and Anna ___ at the zoo.|zoo','My mom and I ___ at the zoo.|zoo','The girls ___ at home with my mom.|home','My parents ___ at school with the boys.|school']);

// ---- level 3: the short forms ----
var SH=["'m","'s","'re"], L3=[];
['I','You','He','She','It','We','They'].forEach(function(p){ PLACE.forEach(function(f){ L3.push(row('be-short',p+'___ '+f[0]+'.',SHORT[BE[p]],SH,f[1],p+SHORT[BE[p]])); }); });

// ---- level 4: questions, "not", short answers ----
var ASK=['Am','Is','Are'], Q=[], NO=[], ANS=[], YOU=[];
// [who is asked about, what is asked, the picture, the pronoun of the answer]
var ABOUT=[['he','at school','school','he'],['she','at the zoo','zoo','she'],['Tom','at home','home','he'],['Anna','at the beach','beach','she'],['the cat','hungry',['cat','cats'],'it'],['the book','new',['book','books'],'it'],
  ['you','at home','home'],['we','at the beach','beach'],['they','at school','school','they'],['they','at home','home','they'],['they','at the zoo','zoo','they'],['they','at the beach','beach','they'],['the boys','at home','home','they'],['the girls','at school','school','they'],
  ['my parents','at home','home','they'],['the cats','hungry',['cat','cats'],'they'],['the books','new',['book','books'],'they'],
  ['I','late today','school'],['I','near home','home'],['I','late for school','school'],['I','near the zoo','zoo'],['I','near the beach','beach'],['I','early for school','school']];
function beOf(who){ var k=who.toLowerCase(); return BE[cap(k)]||(/^(the (cat|book)|tom|anna)$/.test(k)?'is':'are'); }
// (the cat and the book are asked about only in the short answers: their two pictures never go with "am")
ABOUT.forEach(function(x){ var be=beOf(x[0]); if(typeof x[2]==='string') Q.push(row('be-q','___ '+x[0]+' '+x[1]+'?',cap(be),ASK,x[2])); });
[['I','at school','school'],['I','at the zoo','zoo'],['I','at home','home'],['I','at the beach','beach'],['He','at home','home'],['She','at school','school'],['Tom','at the beach','beach'],['Anna','at the zoo','zoo'],
  ['We','at home','home'],['They','at school','school'],['We','at the zoo','zoo'],['They','at the beach','beach'],['The girls','at school','school'],['My parents','at home','home']].forEach(function(x){
  NO.push(row('be-not',x[0]+' ___ not '+x[1]+'.',beOf(x[0]),ABA,x[2]));
});
// the short answer to a question about somebody else: is / isn't / are / aren't
ABOUT.filter(function(x){ return x[3]; }).forEach(function(x){
  var be=beOf(x[0]), q=cap(be)+' '+x[0]+' '+x[1]+'? ', o=['is',"isn't",'are',"aren't"];
  ANS.push(row('be-ans',q+'Yes, '+x[3]+' ___.',be,o,x[2]),row('be-ans',q+'No, '+x[3]+' ___.',NOT[be],o,x[2]));
});
// you and I change places in the answer: am / am not / are / aren't
[['Are you at home?','I','home'],['Are you at school?','I','school'],['Are you at the zoo?','I','zoo'],['Are you at the beach?','I','beach'],['Am I late for school?','you','school'],['Am I near the zoo?','you','zoo'],['Am I near the beach?','you','beach'],
  ['Are you and Tom at the beach?','we','beach'],['Are you and Anna at the zoo?','we','zoo'],['Are you and Tom at home?','we','home']].forEach(function(x){
  var be=BE[cap(x[1])], o=['am','am not','are',"aren't"];
  YOU.push(row('be-ans',x[0]+' Yes, '+x[1]+' ___.',be,o,x[2]),row('be-ans',x[0]+' No, '+x[1]+' ___.',NOT[be],o,x[2]));
});

// A round from a list: the right button first, then a sentence with it that is not on the screen twice in a row. After a wrong
// tap: a sentence of the same list in which the tapped word is right, with the same picture when there is one.
function deal(rnd,list,words){
  var o=list[0].o, a=one(rnd,o), n=words&&one(rnd,words), x=one(rnd,list.filter(function(y){ return y.a===a&&(!n||y.s.split(' ').length===n); })), why={};
  o.forEach(function(w){
    if(w===a) return;
    var can=list.filter(function(y){ return y.a===w; }), same=can.filter(function(y){ return (y.pic||y.pics.join())===(x.pic||x.pics.join()); }), y=one(rnd,same.length?same:can);
    why[w]={say:y.full,hl:y.hl}; if(y.pic) why[w].pic=y.pic; else why[w].pics=y.pics;
  });
  var r={kind:x.kind,mode:'gap',s:x.s,a:a,opts:mix(rnd,o),full:x.full,intro:null,why:why,key:x.s};
  if(x.pic) r.pic=x.pic; else r.pics=mix(rnd,x.pics);
  return r;
}
// level 4, in every ten rounds: three questions, two "not", two answers about others (there the verb of the question can be
// copied) and three answers with you and I (there it cannot)
// For every answer there are sentences of the same lengths (a question of four or five words, and so on), and a round is dealt by
// answer and then by length, as in level 2.
var FOUR=[[Q,[4,5]],[Q,[4,5]],[Q,[4,5]],[NO,[5,6]],[NO,[5,6]],[ANS,[7,8]],[ANS,[7,8]],[YOU],[YOU],[YOU]];
var LEVELS=[
  {id:'pron',mode:'gap',most:10,deal:function(rnd){ return deal(rnd,L1); }},
  {id:'noun',mode:'gap',most:10,deal:function(rnd){ return deal(rnd,L2,WORDS); }},
  {id:'short',mode:'gap',most:10,deal:function(rnd){ return deal(rnd,L3); }},
  {id:'ask',mode:'gap',most:10,deal:function(rnd){ var k=one(rnd,FOUR); return deal(rnd,k[0],k[1]); }}
];
var LISTS={pron:L1,noun:L2,short:L3,ask:Q,not:NO,ans:ANS,you:YOU};
function says(){ var out=[]; Object.keys(LISTS).forEach(function(k){ LISTS[k].forEach(function(x){ if(out.indexOf(x.full)<0) out.push(x.full); }); }); return out; }
// every sentence of the game, list by list: the worksheet takes its lines from here, and the tests go through all of them
var paper=Object.keys(LISTS).map(function(k){ return {id:k,mode:'gap',kind:LISTS[k][0].kind,items:LISTS[k].map(function(x){ return {s:x.s,a:x.a,o:x.o}; })}; });
window.GR_BANK={game:'am-is-are',levels:LEVELS,says:says,paper:paper};
})();

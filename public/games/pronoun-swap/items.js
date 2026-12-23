/* Pronoun Swap — item bank (subject pronouns, object pronouns, then finding the words a pronoun stands for).
   Original sentences. Shared by ../grammar-engine.js, the worksheet builder, the clip renderer and the ambiguity gate
   (scripts/grammar-gate.mjs re-derives each pronoun from its own noun-phrase lexicon). No animals as targets: a dog is
   "it", "he" or "she" depending on who is talking, so it would have two right answers.
   swap: t = the words to replace (highlighted), a = the pronoun, o = the options; pic = /images/<id>.webp of who it is.
   find (level 3): the sentence's chunks are [bracketed]; the child taps the chunk that p can replace. */
(function(){
var W=function(s,t,a,o,pic){ var it={s:s,t:t,a:a,o:o}; if(pic) it.pic=pic; return it; };
var F=function(s,p,a){ return {s:s,p:p,a:a}; };
window.GR_BANK={
  game:'pronoun-swap',
  levels:[
    {id:'subject', mode:'swap', kind:'pron-subj', items:[
      W('Tom is tall.','Tom','He',['He','She','They'],'boy'),
      W('Anna likes apples.','Anna','She',['She','He','It'],'girl'),
      W('The ball is red.','The ball','It',['It','He','They'],'ball'),
      W('Tom and Anna are friends.','Tom and Anna','They',['They','He','She']),
      W('My mom reads a lot.','My mom','She',['She','He','We'],'mom'),
      W('My dad cooks dinner.','My dad','He',['He','She','They'],'dad'),
      W('The book is new.','The book','It',['It','She','They']),
      W('The girls play football.','The girls','They',['They','She','It']),
      W('Anna and I are in the park.','Anna and I','We',['We','They','She']),
      W('My grandma has a garden.','My grandma','She',['She','He','It'],'grandma'),
      W('My grandpa sings every day.','My grandpa','He',['He','She','We'],'grandpa'),
      W('The kite is very high.','The kite','It',['It','He','They'],'kite'),
      W('The boys run fast.','The boys','They',['They','He','We']),
      W('Lily is my best friend.','Lily','She',['She','He','They'],'girl'),
      W('Dan has a red bike.','Dan','He',['He','She','It'],'boy'),
      W('The cake is big.','The cake','It',['It','She','They'],'cake'),
      W('My brother and I play chess.','My brother and I','We',['We','They','He'])
    ]},
    {id:'object', mode:'swap', kind:'pron-obj', items:[
      W('I see Tom.','Tom','him',['him','he','her'],'boy'),
      W('I like Anna.','Anna','her',['her','she','him'],'girl'),
      W('Dan kicks the ball.','the ball','it',['it','him','them'],'ball'),
      W('We help Tom and Anna.','Tom and Anna','them',['them','they','him']),
      W('Mom calls Anna and me.','Anna and me','us',['us','we','them']),
      W('I love my grandma.','my grandma','her',['her','she','him'],'grandma'),
      W('Tom reads the book.','the book','it',['it','them','him']),
      W('The teacher helps the boys.','the boys','them',['them','they','him']),
      W('I play with Dan.','Dan','him',['him','he','it'],'boy'),
      W('We eat the cake.','the cake','it',['it','them','her'],'cake'),
      W('Tom calls the girls.','the girls','them',['them','her','they']),
      W('We visit my grandpa.','my grandpa','him',['him','he','her'],'grandpa'),
      W('The kids like Lily.','Lily','her',['her','she','them'],'girl'),
      W('Anna flies the kite.','the kite','it',['it','him','them'],'kite'),
      W('I hug my dad.','my dad','him',['him','he','her'],'dad'),
      W('Dad helps Tom and me.','Tom and me','us',['us','we','him'])
    ]},
    {id:'find', mode:'find', kind:'pron-find', items:[
      F('[Tom] [kicks] [the ball].','it','the ball'),
      F('[My dad] [reads] [the book].','he','My dad'),
      F('[Anna] [helps] [the boys].','them','the boys'),
      F('[Lily] [likes] [the kite].','she','Lily'),
      F('[The girls] [see] [Tom].','him','Tom'),
      F('[Tom and Anna] [eat] [the cake].','they','Tom and Anna'),
      F('[My grandma] [calls] [Tom].','him','Tom'),
      F('[The boys] [love] [my grandpa].','they','The boys'),
      F('[Anna and I] [like] [the film].','we','Anna and I'),
      F('[Dan] [hugs] [my mom].','her','my mom'),
      F('[My sister] [opens] [the window].','it','the window'),
      F('[The kids] [visit] [Anna and me].','us','Anna and me'),
      F('[Tom] [sees] [the girls].','them','the girls'),
      F('[My brother] [plays] [the game].','he','My brother')
    ]}
  ]
};
})();

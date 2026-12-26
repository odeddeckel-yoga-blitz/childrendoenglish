/* Where Is It? — item bank (prepositions of place: in, on, under, next to, behind, between). Original sentences.
   Shared by game.js (via ../grammar-engine.js), the printable worksheet (scripts/build-worksheets.mjs), the clip
   renderer (scripts/grammar-audio.py) and the ambiguity gate (src/__tests__/grammarItems.test.js →
   scripts/grammar-gate.mjs, which re-derives every answer from the scene and the per-furniture rules there).
   scene = {obj, ref, rel, ref2}: drawn by ./scene.js. Level 1 = hear/read the sentence, tap the matching scene.
   Levels 2–3 = one scene, tap the word for the gap. */
(function(){
var S=function(obj,ref,rel,ref2){ return {obj:obj,ref:ref,rel:rel,ref2:ref2}; };
// relations each piece shows one way only (keep in step with REF_OK in scripts/grammar-gate.mjs)
var OPTS={box:['in','next to'],table:['on','under','next to'],chair:['on','under','next to'],bed:['on','under','next to'],sofa:['on','behind','next to']};
function pick(obj,ref,rel){ return {s:'The '+obj+' is '+rel+' the '+ref+'.', a:rel, o:OPTS[ref].slice(), scene:S(obj,ref,rel)}; }
function gap(obj,ref,rel,lead){ var s=lead?lead+' It is ___ the '+ref+'.':'The '+obj+' is ___ the '+ref+'.';
  return {s:s, a:rel, o:OPTS[ref].slice(), scene:S(obj,ref,rel)}; }
function between(obj,ref,ref2){ return {s:'The '+obj+' is ___ the '+ref+' and the '+ref2+'.', a:'between', o:['between','on','under'], scene:S(obj,ref,'between',ref2)}; }
window.GR_BANK={
  game:'where-is-it',
  levels:[
    {id:'pick', mode:'pick', kind:'prep', items:[
      pick('ball','table','on'), pick('ball','table','under'), pick('ball','chair','under'), pick('ball','bed','under'),
      pick('ball','box','in'), pick('ball','box','next to'), pick('ball','chair','on'),
      pick('cat','bed','on'), pick('cat','box','in'), pick('cat','table','under'), pick('cat','chair','on'),
      pick('cat','bed','next to'), pick('cat','table','next to'),
      pick('book','table','on'), pick('book','bed','under'), pick('book','box','in'), pick('book','chair','next to')
    ]},
    {id:'gap', mode:'gap', kind:'prep', items:[
      gap('cat','sofa','behind'), gap('cat','sofa','on'), gap('ball','sofa','next to'), gap('book','table','under'),
      gap('ball','bed','on'), gap('cat','chair','under'), gap('book','box','next to'), gap('cat','box','next to'),
      gap('ball','table','next to'), gap('book','chair','on'), gap('cat','table','on'), gap('ball','chair','next to'),
      gap('book','bed','next to'), gap('cat','bed','under'), gap('ball','box','in'), gap('book','sofa','on')
    ]},
    {id:'mix', mode:'gap', kind:'prep', items:[
      between('ball','chair','table'), between('cat','table','chair'), between('book','chair','table'),
      between('cat','chair','table'), between('ball','table','chair'),
      gap('cat','sofa','behind','Where is the cat?'), gap('cat','sofa','next to','Where is the cat?'),
      gap('ball','bed','under','Where is the ball?'), gap('book','box','in','Where is the book?'),
      gap('ball','sofa','on','Where is the ball?'), gap('cat','chair','next to','Where is the cat?'),
      gap('book','table','on','Where is the book?'), gap('cat','box','in','Where is the cat?')
    ]}
  ]
};
})();

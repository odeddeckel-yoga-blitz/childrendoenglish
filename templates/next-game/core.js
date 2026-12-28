/* Starter Game: the rules, no page code. REPLACE: the inside of all four functions; keep their names and what they return.
   game.js plays through them and tools/next-game/check.mjs plays through them too, so what is checked is what is played.
     deal(level, round, rnd)  a new round R; every choice by rnd(), so that a round can be dealt again the same way
     look(R)                  the choice in front of the child now: { by: 'ear' | 'eye', ask: the word that decides it,
                              options: [{ id, is: every English word that is TRUE for it, label: what is written on it }] }
                              any: true when several right answers are meant ("something to eat")
     tap(R, id)               'right' · 'wrong' · 'done' (the round is solved) · 'new' (too many tries: it is dealt anew)
     shortcuts                { name: function(look, R) → id }: the cheapest ways to win WITHOUT the English you can think of
   The placeholder: two or three words are said, and their pictures are tapped in that order. */
window.CDE_RULES = (function(){
  'use strict';
  var D = window.CDE_DATA, MISSES = 2;   // the second wrong try deals the round anew, so tapping everything does not win
  function mixed(list, rnd){ var a = list.slice(), i, j, t; for(i = a.length - 1; i > 0; i--){ j = Math.floor(rnd() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function deal(level, round, rnd){
    var L = D.LEVELS[level], show = mixed(L.from || Object.keys(D.WORDS), rnd).slice(0, L.show);
    return { show: show, ask: mixed(show, rnd).slice(0, L.hear), at: 0, miss: 0 };
  }
  function look(R){
    var got = R.ask.slice(0, R.at);
    return { by: 'ear', ask: R.ask[R.at], options: R.show.filter(function(w){ return got.indexOf(w) < 0; }).map(function(w){ return { id: w, is: [w] }; }) };
  }
  function tap(R, id){
    if(id === R.ask[R.at]) return ++R.at === R.ask.length ? 'done' : 'right';
    return ++R.miss < MISSES ? 'wrong' : 'new';
  }
  var shortcuts = {   // "the one beside the last one"
    neighbour: function(look, R){ var i = R.at ? R.show.indexOf(R.ask[R.at - 1]) + 1 : 0; return R.show[i % R.show.length]; }
  };
  return { deal: deal, look: look, tap: tap, shortcuts: shortcuts };
})();

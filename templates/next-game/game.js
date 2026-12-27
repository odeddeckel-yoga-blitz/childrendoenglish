/* Starter Game (/games/starter-game/). REPLACE: one paragraph on what the child does and which English steers it.
   Everything all games share is ../game-shell.js; the rules are core.js, the words data.js. Here: only this game's picture. */
(function(){
'use strict';
var KEY = 'cde_starter_game';   // on this device: level, round, finished levels, sound; no text a child typed
var D = window.CDE_DATA, C = window.CDE_RULES, LANG = window.CDE_LANG, $ = function(id){ return document.getElementById(id); };
var R = null, G = window.CDE_SHELL({
  id: 'starter-game', levels: D.LEVELS,
  load: function(){ return localStorage.getItem(KEY); }, save: function(text){ localStorage.setItem(KEY, text); },
  deal: deal,
  right: function(){ return tile(C.look(R).ask); },
  wrong: function(){ var v = C.look(R), o = v.options.filter(function(x){ return x.is.indexOf(v.ask) < 0; })[0]; return o && tile(o.id); },
  help: function(){ G.voice(clip(C.look(R).ask)); }   // the sound of the next word, not its picture
});
function clip(w){ return D.WORDS[w][2]; }
function tile(w){ return document.querySelector('#tray [data-w="' + w + '"]'); }
function pic(w){ return '<img src="/images/' + w + '.webp" alt="" width="96" height="96">'; }

function deal(){
  R = C.deal(G.S.lvl, G.S.round, Math.random);
  draw();
  G.ask({ say: R.ask.map(clip), text: R.ask.join(', '), tr: LANG === 'en' ? '' : R.ask.map(function(w){ return D.WORDS[w][LANG === 'he' ? 0 : 1]; }).join(', ') });
}
function draw(){
  $('boxes').innerHTML = R.ask.map(function(w, i){ return '<span class="box">' + (i < R.at ? pic(w) : '<b>' + (i + 1) + '</b>') + '</span>'; }).join('');
  $('tray').innerHTML = '';
  R.show.forEach(function(w){
    var b = G.btn('t', pic(w) + '<span class="w" lang="en">' + w + '</span>', '', function(){ tap(w); });
    b.setAttribute('data-w', w); b.setAttribute('aria-label', w); b.disabled = R.ask.slice(0, R.at).indexOf(w) >= 0;
    $('tray').appendChild(b);
  });
}
function tap(w){
  if(!G.ready()) return;
  var what = C.tap(R, w);
  if(what === 'right' || what === 'done'){ G.note(''); draw(); if(what === 'done') G.done(clip(w)); else G.voice(clip(w)); return; }
  // a wrong try names what was tapped; from now on the words of the task can be read
  tile(w).classList.add('no'); G.show(); G.note(G.T('notThat'), 2500);
  if(what === 'new'){ G.voice(clip(w)); G.again(1800); } else G.voice([clip(w)].concat(R.ask.map(clip)));
}
G.open();
})();

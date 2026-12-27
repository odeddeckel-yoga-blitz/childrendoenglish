/* Word in the Wall: the rules, no page code (src/__tests__/wordInTheWall.test.js runs thousands of walls through it).
   The child IS a word of three blocks: c-a-t, or sh-i-p, ch-ea-p. A wall says the next word; exactly one block is different.
   units(w) the three blocks · next(st, L, rnd) the next wall: { from, to, p, offers: [[…],[…],[…]] }, p = the block that changes,
   offers = the letters the child may choose from under each block · answer(st, wall, made, ms) what a choice does.
   Every string a choice can make is a word of the list or stands in D.PLAIN, a list of harmless letter strings that was read
   through: nothing else can ever stand on the screen. */
window.WITW_CORE = (function(){
  'use strict';
  var D = window.WITW_DATA, WORDS = Object.keys(D.WORDS), cache = {}, plain = {}, everyday = {}, close = {}, look = {};
  D.PLAIN.split(' ').forEach(function(w){ plain[w] = 1; });
  D.REAL.split(' ').forEach(function(w){ everyday[w] = 1; });
  D.CLOSE.split(' ').forEach(function(p){ var q = p.split('/'); close[q[0] + '/' + q[1]] = close[q[1] + '/' + q[0]] = 1; });
  D.LOOK.split(' ').forEach(function(p){ var q = p.split('/'); look[q[0]] = q[1]; look[q[1]] = q[0]; });
  function units(w){ return cache[w] || (cache[w] = w.match(/sh|ch|th|ee|ea|[a-z]/g)); }
  function swap(w, p, u){ var x = units(w).slice(); x[p] = u; return x.join(''); }
  function diff(a, b){ var x = units(a), y = units(b), n = [0, 1, 2].filter(function(i){ return x[i] !== y[i]; }); return n.length === 1 ? n[0] : -1; }
  function known(w){ return !!D.WORDS[w]; }
  var linked = {};
  function links(w){ return linked[w] || (linked[w] = WORDS.map(function(x){ return { w: x, p: x === w || close[w + '/' + x] ? -1 : diff(w, x) }; }).filter(function(m){ return m.p >= 0; })); }
  function near(w){ return links(w).map(function(m){ return m.w; }); }
  // sounds that are easily taken for each other: a letter that makes no word we know is never offered beside its near twin
  var KIN = ['pb', 'td', 'kgc', 'vfwb', 'mn', 'szx', 'jg'];
  function kin(a, b){ return a === b || KIN.some(function(k){ return k.indexOf(a) >= 0 && k.indexOf(b) >= 0; }) || (/^(sh|ch|s|j|z|th|f|t|v)$/.test(a) && /^(sh|ch|s|j|z|th|f|t|v)$/.test(b)); }
  function inLevel(L, w){ var u = units(w); return (!L.v || L.v.indexOf(u[1]) >= 0) && !(L.small && w.length > 3); }
  function pick(list, rnd){ return list[Math.floor(rnd() * list.length)]; }
  function mix(list, rnd){ var a = list.slice(); for(var i = a.length - 1; i > 0; i--){ var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // ---- which letters stand under a block. Words we know come first, so "take the only real word" does not work. ----
  // The middle block is what the game is about: a child who hears h_t and knows our words must still have to HEAR the vowel. So on a
  // wall that changes the vowel every vowel on offer makes a real word, at least two of them (hat, hot, hut), three where there are
  // three; where a word has only one such neighbour (cat, cut) the vowel is never asked for. real: a word of the list, or one of
  // D.REAL, everyday words that have no recording here.
  function real(w){ return known(w) || !!everyday[w]; }
  function isE(v){ return v === 'ee' || v === 'ea'; }
  function spell(w, v){ return !isE(v) ? v : [v, v === 'ee' ? 'ea' : 'ee'].filter(function(x){ return real(swap(w, 1, x)); })[0] || v; }   // sh-ee-p, ch-ea-p: one sound
  function inPair(L, v){ return L.pair.indexOf(isE(v) ? 'ee' : v) >= 0; }
  function offer(from, to, p, i, n, L, rnd, seen){   // seen = only a picture says what the word is
    var have = units(from)[i], want = i === p ? units(to)[i] : null, out = want ? [want] : [];
    function fits(u){
      if(u === have || out.indexOf(u) >= 0 || L.small && u.length > 1 || L.v && i === 1 && L.v.indexOf(u) < 0) return false;
      if(isE(u) && (isE(have) || out.some(isE))) return false;
      var w = swap(from, i, u);
      if(want && close[w + '/' + to] || seen && w === look[to]) return false;
      return real(w) || !!plain[w] && !(want && (i === 1 || kin(u, want)));
    }
    function fill(list, m){ mix(list, rnd).forEach(function(u){ if(out.length < m && fits(u)) out.push(u); }); }
    function makes(u){ return real(swap(from, i, u)); }
    var letters = i === 1 ? D.VOWELS : D.CONS[i];
    if(i === 1 && L.pair) fill(L.pair.map(function(v){ return spell(from, v); }).filter(makes), n);
    fill(letters.filter(makes), n);
    if(!(i === 1 && out.length > 1)) fill(letters, i === 1 ? 2 : n);
    return mix(out, rnd);   // the place of a letter says nothing (by the alphabet the first one was right too often)
  }
  // ---- the next wall ----
  function state(w){ return { w: w, last: [], n: 0, vow: 0, again: [], miss: '', pace: 9, wrong: 0, late: 0 }; }
  // moves(w) the words one block away that this level and this child may meet: { w, p }
  function moves(st, L, w){ return links(w).filter(function(m){ return L.slots[m.p] > 0 && inLevel(L, m.w) && (!st.can || st.can(m.w)); }); }
  // the vowel walls that can follow the word w in this level: at least two letters on offer, and (vowel pair) into the pair or out of it
  var vowelWalls = {};
  function doors(L, w){
    var k = L.id + w, here = L.pair && inPair(L, units(w)[1]);
    return vowelWalls[k] || (vowelWalls[k] = links(w).filter(function(q){ return q.p === 1 && inLevel(L, q.w) && (!L.pair || here || inPair(L, units(q.w)[1])) && offer(w, q.w, 1, 1, L.slots[1], L, Math.random).length > 1; }));
  }
  function some(list, test){ var a = list.filter(test); return a.length ? a : list; }   // a wish, not a rule
  function next(st, L, rnd){
    rnd = rnd || Math.random;
    if(st.can){   // only words with a picture (no sound, English page): they hang together loosely, so the runner now and then starts as another word
      var rested = function(w){ return st.last.indexOf(w) < 0 && w !== st.miss; }, goes = function(w){ return moves(st, L, w).some(function(m){ return rested(m.w); }); };
      if(!goes(st.w)){ var other = WORDS.filter(function(w){ return st.can(w) && inLevel(L, w) && rested(w) && goes(w); }); if(other.length) st.w = pick(other, rnd); }
    }
    var here = L.pair && inPair(L, units(st.w)[1]), all = moves(st, L, st.w).filter(function(m){ return m.w !== st.miss; });
    if(st.can) all = some(all, function(m){ return st.last.indexOf(m.w) < 0; });
    function vowelOk(m){ return m.p !== 1 || !L.pair || here || inPair(L, units(m.w)[1]); }   // a and u: from "hit" to hat or hut
    all = all.filter(function(m){ return m.p !== 1 || offer(st.w, m.w, 1, 1, L.slots[1], L, rnd, !!st.can).length > 1; });   // one real word on offer would need no ear
    all = some(all, vowelOk);
    all = some(all, function(m){ return st.last[st.last.length - 1] !== m.w; });
    var due = st.again.filter(function(a){ return a.due <= st.n; }).map(function(a){ return all.filter(function(m){ return m.w === a.w; })[0]; }).filter(Boolean)[0], to = due;
    if(due) st.again = st.again.filter(function(a){ return a.w !== due.w; });
    else {
      var big = L.like && rnd() < L.often, vowel = !!L.half && (st.vow < st.n / 2 || (st.vow === st.n / 2 && rnd() < .5));
      if(big) all = some(all, function(m){ return L.like.test(m.w); });
      if(L.half) all = some(all, function(m){ return (m.p === 1) === vowel; });                 // about every second wall changes the vowel
      all = some(all, function(m){ return moves(st, L, m.w).length > 2; });                      // no dead ends
      if(L.half && !vowel) all = some(all, function(m){ return doors(L, m.w).some(function(q){ return st.last.indexOf(q.w) < 0 && q.w !== st.w; }); });   // a step that leads to a vowel wall
      all = some(all, function(m){ return st.last.slice(-(L.mem || 7)).indexOf(m.w) < 0; });
      if(L.pair && vowel && here && rnd() < .6) all = some(all, function(m){ return inPair(L, units(m.w)[1]); });   // and often straight from hat to hut
      to = pick(all, rnd);
    }
    if(!to) return null;
    var p = to.p; to = to.w;
    return { from: st.w, to: to, p: p, offers: [0, 1, 2].map(function(i){ return L.slots[i] && (!st.help || i === p) ? offer(st.w, to, p, i, L.slots[i], L, rnd, !!st.can) : []; }) };
  }
  // ---- what a choice does. made = the new word (null: the wall came first), quick = 0..1 how much of the time was used. ----
  var PACE = { min: 3.2, max: 15, start: 9 };
  function clamp(x){ return Math.max(PACE.min, Math.min(PACE.max, x)); }
  function answer(st, wall, made, used){
    var ok = made === wall.to;
    if(ok){
      st.n++; if(wall.p === 1) st.vow++;
      st.last.push(wall.from); if(st.last.length > 7) st.last.shift();
      st.w = wall.to; st.miss = ''; st.wrong = st.late = 0; st.help = false; st.pace = clamp(st.pace * (used < .5 ? .9 : .96));
    } else {
      st.miss = wall.to;   // it has just been written on the screen: another word first
      st.wrong++; if(made == null) st.late++; else st.late = 0;
      st.pace = clamp(st.pace * (made == null ? 1.4 : 1.25)); st.help = st.wrong >= 2;   // twice in a row: only the block that changes is open
      st.again = st.again.filter(function(a){ return a.w !== wall.to; }).concat({ w: wall.to, due: st.n + 2 }).slice(-4);
    }
    return ok;
  }
  // after a mistake two words are said: the wall's word, and the one it was taken for (or, if that is no word we have, the old one)
  function pair(wall, made){ return [wall.to, made && made !== wall.to && known(made) && diff(made, wall.to) >= 0 ? made : wall.from]; }
  return { D: D, WORDS: WORDS, PACE: PACE, units: units, swap: swap, diff: diff, near: near, known: known, real: real, plain: function(w){ return !!plain[w]; }, close: function(a, b){ return !!close[a + '/' + b]; }, inLevel: inLevel, state: state, next: next, answer: answer, pair: pair };
})();

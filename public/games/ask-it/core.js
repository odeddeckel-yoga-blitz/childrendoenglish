/* Ask It! (/games/ask-it/): the words, the rooms, the rounds and what is right. Plain logic, no page code: game.js draws it,
   art.js makes the pictures, scripts/ask-it-audio.py records says(), src/__tests__/askIt.test.js goes through all of it.
   A round shows a room and an ANSWER; the child makes the QUESTION (levels 1-4) or hears a question and picks the answer (5).
   Five question words, each asks for one kind of answer:
     Who → a person ("Lily is.")   What → a thing ("A red hat.")   Where → a place ("Under the table." "At home.")
     When → a time ("On Monday." "At four o'clock.")   How many → a number ("Three apples." "There are three.")
   One right answer, by construction and by test: an answer text belongs to one kind only, and people are named children, things
   are lifeless (never an animal: "who" or "what" for a cat can be argued).
   Frames are shared where English allows it, so the answer has to be read: "___ is next to the table?" (Who / What) and
   "___ is the party?" (When / Where). The first word of an answer does not decide either: At home / At four o'clock.
   A room S = { furn, prep, thing, color, n, kid, feel, note: { ev, day | hour, spot } | null }: the child always stands next to
   the furniture; the note on the wall says when and where the party, the game or the picnic is.
   The answer word is dealt first, each equally often, then a room for it: the kind of picture says nothing. */
window.AI_CORE = (function(){
'use strict';
var WORDS = ['Who', 'What', 'Where', 'When', 'How many'];
var KIND = { Who: 'person', What: 'thing', Where: 'place', When: 'time', 'How many': 'number' };
var THINGS = ['pizza', 'book', 'apple', 'hat', 'cake', 'car', 'banana', 'flower'];
// the things that are drawn and named with a colour ("A red hat."); food keeps its own colours: no blue pizza
var COLORED = { book: ['red', 'blue', 'green'], hat: ['red', 'blue', 'green'], car: ['red', 'blue', 'green'], flower: ['red', 'blue'], apple: ['red', 'green'] };
var FURN = { table: ['on', 'under', 'next to'], bed: ['on', 'next to'], box: ['in', 'next to'] };
var KIDS = ['Lily', 'Ben', 'Jane', 'Adam'], FEELS = ['happy', 'sad', 'tired', 'angry', 'surprised'];
var EVENTS = ['party', 'game', 'picnic'], DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
var HOURS = ['two', 'three', 'four', 'five', 'six'], SPOTS = { park: 'In the park.', beach: 'At the beach.', home: 'At home.' };
var NUM = ['', 'one', 'two', 'three', 'four', 'five'];
var GOAL = 6;
// how a level is played (words = what is asked, each equally often; tiles = the words to choose from when there are more):
// gap = move the question word into the gap; build = all the words; pick = hear the question, tap the answer
var LEVELS = [
  { id: 'three', mode: 'gap', words: ['Who', 'What', 'Where'], teach: ['Who', 'What', 'Where'], most: 9 },
  { id: 'five', mode: 'gap', words: ['When', 'How many', 'Where'], tiles: WORDS, teach: ['When', 'How many'], most: 9 },
  { id: 'build', mode: 'build', words: ['Who', 'What', 'Where', 'When'], most: 10 },
  { id: 'many', mode: 'build', words: ['How many', 'Where', 'When', 'Who'], most: 8 },
  { id: 'listen', mode: 'pick', words: WORDS, most: 8 }
];

function cap(s){ return s.charAt(0).toUpperCase() + s.slice(1); }
function a(w){ return (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w; }
function one(r, l){ return l[Math.floor(r() * l.length)]; }
function mix(r, l){ var b = l.slice(); for(var i = b.length - 1; i > 0; i--){ var j = Math.floor(r() * (i + 1)), t = b[i]; b[i] = b[j]; b[j] = t; } return b; }
function slug(s){ return String(s).toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
function placeOf(prep, furn){ return cap(prep) + ' the ' + furn + '.'; }
function timeOf(n){ return n.day ? 'On ' + n.day + '.' : 'At ' + n.hour + " o'clock."; }

// ---- every answer a kind can have; v = which wording ----
function person(name, v){ return v ? 'It is ' + name + '.' : name + ' is.'; }
function thing(t, color, v){ return v === 2 ? 'It is ' + a(t) + '.' : cap(a(v && color ? color + ' ' + t : t)) + '.'; }
// the voice does not say "Three …" clearly at the start of a sentence, so with three the long wording is used
function number(n, t, v){ return v ? 'There are ' + NUM[n] + '.' : n === 3 ? 'There are three ' + t + 's.' : cap(NUM[n]) + ' ' + t + 's.'; }

// ---- the questions a room can be asked. Each: { id, word, q, ans, alt(r) → an answer of the same kind that is false here } ----
var FACTS = {
  who1: function(S, v){ return { word: 'Who', q: 'Who is next to the ' + S.furn + '?', ans: person(KIDS[S.kid], v % 2) }; },
  who2: function(S, v){ return { word: 'Who', q: 'Who is ' + S.feel + '?', ans: person(KIDS[S.kid], v % 2) }; },
  what: function(S, v){ return S.n === 1 && { word: 'What', q: 'What is ' + S.prep + ' the ' + S.furn + '?', ans: thing(S.thing, S.color, v % 3) }; },
  whereT: function(S){ return { word: 'Where', q: S.n === 1 ? 'Where is the ' + S.thing + '?' : 'Where are the ' + S.thing + 's?', ans: placeOf(S.prep, S.furn), many: S.n > 1 }; },
  whereK: function(S){ return { word: 'Where', q: 'Where is ' + KIDS[S.kid] + '?', ans: placeOf('next to', S.furn) }; },
  whereE: function(S){ return S.note && { word: 'Where', q: 'Where is the ' + S.note.ev + '?', ans: SPOTS[S.note.spot] }; },
  when: function(S){ return S.note && { word: 'When', q: 'When is the ' + S.note.ev + '?', ans: timeOf(S.note) }; },
  many1: function(S, v){ return S.n > 1 && { word: 'How many', q: 'How many ' + S.thing + 's are there?', ans: number(S.n, S.thing, v % 2), many: true }; },
  many2: function(S, v){ return S.n > 1 && { word: 'How many', q: 'How many ' + S.thing + 's are ' + S.prep + ' the ' + S.furn + '?', ans: number(S.n, S.thing, v % 2), many: true }; }
};
function fact(id, S, v){ var f = FACTS[id](S, v || 0); if(!f) return null; f.id = id; f.kind = KIND[f.word]; return f; }
// which questions a level asks for a word (a name twice = twice as often)
var ASK = {
  three: { Who: ['who1', 'who1', 'who2'], What: ['what'], Where: ['whereT'] },
  five: { Where: ['whereE', 'whereE', 'whereE', 'whereT'], When: ['when'], 'How many': ['many1', 'many2'] },
  build: { Who: ['who1', 'who2'], What: ['what'], Where: ['whereT', 'whereK', 'whereE'], When: ['when'] },
  many: { 'How many': ['many1', 'many2', 'many1', 'many2'], Where: ['whereT', 'whereT'], When: ['when'], Who: ['who2'] },
  listen: { Who: ['who1', 'who2'], What: ['what'], Where: ['whereE', 'whereT', 'whereK'], When: ['when'], 'How many': ['many1', 'many2'] }
};

// ---- a room ----
function room(r, need){
  var furn = one(r, Object.keys(FURN)), S = { furn: furn, prep: one(r, FURN[furn].filter(function(p){ return !need.noNext || p !== 'next to'; })), thing: one(r, need.col ? Object.keys(COLORED) : THINGS), kid: Math.floor(r() * KIDS.length), feel: one(r, FEELS), note: null };
  S.color = COLORED[S.thing] ? one(r, COLORED[S.thing]) : '';
  S.n = need.n === 1 ? 1 : need.n === 2 ? 2 + Math.floor(r() * 4) : r() < .4 ? 1 : 2 + Math.floor(r() * 4);
  if(need.note){ S.note = { ev: one(r, EVENTS), spot: one(r, need.home ? ['park', 'beach', 'home', 'home'] : Object.keys(SPOTS)) }; if(r() < .5) S.note.day = one(r, DAYS); else S.note.hour = one(r, HOURS); }
  return S;
}
// an answer of the same kind that is not true of this room (level 5)
function other(r, f, S){
  function not(l, x){ return one(r, l.filter(function(y){ return y !== x; })); }
  var v = Math.floor(r() * 6);
  if(f.kind === 'person') return person(not(KIDS, KIDS[S.kid]), /^It is/.test(f.ans) ? 1 : 0);
  if(f.kind === 'thing') return thing(not(S.color ? Object.keys(COLORED).filter(function(t){ return COLORED[t].indexOf(S.color) >= 0; }) : THINGS, S.thing), S.color, /^It is/.test(f.ans) ? 2 : / \w+ \w+\.$/.test(f.ans) ? 1 : 0);
  if(f.kind === 'number') return number(S.n === 5 || (S.n > 2 && r() < .5) ? S.n - 1 : S.n + 1, S.thing, /^There are \w+\.$/.test(f.ans) ? 1 : 0);
  if(f.kind === 'time') return S.note.day ? 'On ' + not(DAYS, S.note.day) + '.' : 'At ' + not(HOURS, S.note.hour) + " o'clock.";
  // a place: another place for the same thing, or (true of the picture, but of something else) where another thing of the room is
  var mine = [placeOf(S.prep, S.furn), placeOf('next to', S.furn)].concat(S.note ? [SPOTS[S.note.spot]] : []), l = [];
  if(f.id === 'whereE') l = Object.keys(SPOTS).map(function(k){ return SPOTS[k]; }).filter(function(x){ return x !== f.ans; }).concat(mine.filter(function(x){ return x !== f.ans; }).slice(0, 1));
  else { FURN[S.furn].forEach(function(p){ if(placeOf(p, S.furn) !== f.ans) l.push(placeOf(p, S.furn)); }); if(f.id === 'whereK' && l.indexOf(placeOf(S.prep, S.furn)) < 0) l.push(placeOf(S.prep, S.furn)); }
  l = l.filter(function(x){ return x !== f.ans; });
  return l[v % l.length];
}

// ---- dealing a round of a level ----
function tokens(q){ return q.replace(/\?$/, '').split(' ').map(function(w){ return KIDS.indexOf(w) >= 0 || DAYS.indexOf(w) >= 0 ? w : w.toLowerCase(); }); }
function deal(li, r){
  var L = LEVELS[li], word = one(r, L.words), id = one(r, ASK[L.id][word]), v = Math.floor(r() * 6);
  // level 2 always shows several things and level 1 and 3 one, so the number of things in the picture says nothing there
  var need = { note: li > 0, n: /^many/.test(id) || li === 1 ? 2 : id === 'what' || li === 0 || li === 2 || (li === 3 && id !== 'whereT') ? 1 : 0 };   // level 4 asks "Where is …" and "Where are …": the question word does not say is or are
  // In the two gap levels the LENGTH of the answer must not say the word either. Level 1: every answer has three words ("It is
  // Lily." / "A red hat." / "On the table."), so its things are the ones with a colour. Level 2: two or three words for each of its three question words.
  need.col = li === 0; need.noNext = li === 0 || (id === 'whereT' && li === 1);   // in level 1 nothing lies next to the furniture, or the picture would say "not Where"
  need.home = li === 1;
  var S = room(r, need);
  if(li === 0 || (li === 1 && S.n === 3)) v = 1;
  var f = fact(id, S, v), R = { level: L.id, mode: L.mode, scene: S, word: f.word, kind: f.kind, id: id, q: f.q, ans: f.ans, many: !!f.many, key: f.q + ' ' + f.ans };
  if(L.mode === 'gap'){ R.s = f.q.replace(/^(How many|\w+)/, '___'); R.a = f.word; R.opts = mix(r, L.tiles || L.words); }
  if(L.mode === 'build'){
    R.target = tokens(f.q);
    // one tile too many: another question word (level 3), the other verb (level 4)
    R.extra = li === 2 ? one(r, ['who', 'what', 'where', 'when'].filter(function(w){ return w !== R.target[0]; })) : f.many ? 'is' : 'are';
    for(var k = 0; k < 50; k++){
      R.tiles = mix(r, R.target.concat([R.extra]));
      var shown = R.tiles.slice(0, R.target.length).join(' '), without = R.tiles.filter(function(w){ return w !== R.extra; }).join(' ');
      if(shown !== R.target.join(' ') && without !== R.target.join(' ')) break;
    }
  }
  if(L.mode === 'pick'){
    // two pairs: the true answer and a false one of its kind; a true answer to ANOTHER question and a false one of that kind.
    // The picture takes one of each pair away; between the two that are left only the question decides.
    var g = mix(r, ['who1', 'what', 'whereE', 'when', 'many1']).map(function(x){ return fact(x, S, v); }).filter(function(x){ return x && x.kind !== f.kind; })[0];
    R.a = f.ans; R.false = other(r, f, S); R.others = [g.ans, other(r, g, S)]; R.kinds = {};
    R.kinds[R.a] = f.kind; R.kinds[R.false] = f.kind; R.kinds[R.others[0]] = g.kind; R.kinds[R.others[1]] = g.kind;
    R.opts = mix(r, [R.a, R.false].concat(R.others));
  }
  return R;
}

// ---- judging what the child built: { ok, why }. why: 'word' = another question word leads; 'be' = is for are or are for is;
// 'extra' = the tile that is too many stands somewhere else; 'order' = the right words in another order ----
function built(R, seq){
  if(seq.join(' ') === R.target.join(' ')) return { ok: true };
  var used = seq.indexOf(R.extra) >= 0, be = /^(is|are)$/.test(R.extra);
  if(!used) return { ok: false, why: 'order' };
  if(be) return { ok: false, why: seq.indexOf(R.extra === 'is' ? 'are' : 'is') < 0 ? 'be' : 'extra' };
  return { ok: false, why: seq[0] === R.extra ? 'word' : 'extra' };
}
// the tiles that stand where they belong (they stay after a wrong try)
function inPlace(R, seq){ return seq.map(function(w, i){ return w === R.target[i]; }); }
function shown(seq){ return seq.map(function(w, i){ return i ? w : cap(w); }).join(' '); }   // the first word gets its capital once it is placed

// ---- every question and answer the game can show, each with its word: [{ word, kind, id, q, ans, many }] ----
function pairs(){
  var out = [], seen = {};
  function add(id, S){ for(var v = 0; v < 6; v++){ var f = fact(id, S, v); if(f && !seen[f.q + '|' + f.ans]){ seen[f.q + '|' + f.ans] = 1; out.push({ word: f.word, kind: f.kind, id: id, q: f.q, ans: f.ans, many: !!f.many }); } } }
  Object.keys(FURN).forEach(function(furn){ FURN[furn].forEach(function(prep){ THINGS.forEach(function(t){ (COLORED[t] || ['']).forEach(function(c){ [1, 2, 3, 4, 5].forEach(function(n){
    var S = { furn: furn, prep: prep, thing: t, color: c, n: n, kid: 0, feel: 'happy', note: null }; ['what', 'whereT', 'many1', 'many2'].forEach(function(id){ add(id, S); });
  }); }); }); }); });
  Object.keys(FURN).forEach(function(furn){ KIDS.forEach(function(k, ki){ FEELS.forEach(function(feel){ var S = { furn: furn, prep: 'next to', thing: 'book', color: 'red', n: 1, kid: ki, feel: feel, note: null }; ['who1', 'who2', 'whereK'].forEach(function(id){ add(id, S); }); }); }); });
  EVENTS.forEach(function(ev){ Object.keys(SPOTS).forEach(function(spot){ DAYS.forEach(function(d){ add('whereE', { note: { ev: ev, spot: spot, day: d } }); add('when', { note: { ev: ev, spot: spot, day: d } }); }); HOURS.forEach(function(h){ add('when', { note: { ev: ev, spot: spot, hour: h } }); }); }); });
  return out;
}
// every clip: the questions, the answers, and each question word alone (the teach cards)
function says(){ var s = {}; pairs().forEach(function(p){ s[p.q] = 1; s[p.ans] = 1; }); WORDS.forEach(function(w){ s[w + '?'] = 1; }); return Object.keys(s); }
// the teach cards: one fixed room and question for each word
var TEACH = {
  Who: { S: { furn: 'table', prep: 'on', thing: 'book', color: 'blue', n: 1, kid: 0, feel: 'happy', note: null }, id: 'who2' },
  What: { S: { furn: 'table', prep: 'on', thing: 'book', color: 'blue', n: 1, kid: 0, feel: 'happy', note: null }, id: 'what' },
  Where: { S: { furn: 'table', prep: 'under', thing: 'hat', color: 'red', n: 1, kid: 1, feel: 'happy', note: null }, id: 'whereT' },
  When: { S: { furn: 'box', prep: 'in', thing: 'hat', color: 'green', n: 1, kid: 2, feel: 'happy', note: { ev: 'party', spot: 'park', day: 'Monday' } }, id: 'when' },
  'How many': { S: { furn: 'table', prep: 'on', thing: 'apple', color: 'red', n: 3, kid: 3, feel: 'happy', note: { ev: 'game', spot: 'home', hour: 'four' } }, id: 'many1' }
};
function teach(word){ var t = TEACH[word], f = fact(t.id, t.S, 1); return { word: word, scene: t.S, q: f.q, ans: f.ans }; }

// the worksheet (scripts/build-worksheets.mjs): a question with a gap and its answer; o = the words to choose from. Each question
// word has the same number of items in a list, so a sheet gets them mixed.
function paper(){
  function list(id, words, ids){
    var by = {}, least = 1e9, items = [];
    pairs().forEach(function(p){ if(ids.indexOf(p.id) >= 0) (by[p.word] = by[p.word] || []).push(p); });
    words.forEach(function(w){ least = Math.min(least, by[w].length); });
    words.forEach(function(w){ var step = by[w].length / least; for(var i = 0; i < least; i++){ var p = by[w][Math.floor(i * step)]; items.push({ s: p.q.replace(/^(How many|\w+)/, '___') + '  ' + p.ans, a: p.word, o: words }); } });
    return { id: id, mode: 'gap', items: items };
  }
  return [list('three', ['Who', 'What', 'Where'], ['who1', 'who2', 'what', 'whereK']), list('five', ['Where', 'When', 'How many'], ['whereE', 'when', 'many1'])];
}

return { WORDS: WORDS, KIND: KIND, THINGS: THINGS, COLORED: COLORED, FURN: FURN, KIDS: KIDS, FEELS: FEELS, EVENTS: EVENTS, DAYS: DAYS, HOURS: HOURS, SPOTS: SPOTS, NUM: NUM, GOAL: GOAL, LEVELS: LEVELS, ASK: ASK,
  deal: deal, fact: fact, built: built, inPlace: inPlace, shown: shown, tokens: tokens, pairs: pairs, says: says, teach: teach, paper: paper, slug: slug, cap: cap };
})();
// the worksheet and the rule page read the game's sentences the way they read the other grammar games
window.GR_BANK = { paper: window.AI_CORE.paper(), says: window.AI_CORE.says };

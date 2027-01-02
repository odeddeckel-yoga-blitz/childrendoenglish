/* Who Is It?: the words, the levels and the rules, no page code (src/__tests__/whoIsIt.test.js runs every combination).
   A child K = { g:'he'|'she', skin, hc, hl, hs, gl, hat, hatk, top, tc, thing, feel, aid, chair, low }: art.js draws from it and the
   answers are read from it. Skin, hearing aid and wheelchair vary and are never part of any sentence.
   A sentence in the making P = { aux, sub, k, noun, a, b, col, item, len, hc }; k = its kind:
     pos "Is his shirt red?" · have "Does she have a ball?" · feel "Is he sad?" · wear "Is she wearing a red hat?" · hair (telling only)
   tap(P, kind, word, ctx)  what a tapped tile does, or why it does not fit · parts(P, ctx)  the line with its gaps · text(P, ctx)
   outcome(P, K)  yes / no, or a / b / no for an "or" question · answer(P, K) · fact(K, P)  the true sentence about one child */
window.WI_CORE = (function(){
  'use strict';
  var COLS = ['red', 'blue', 'green', 'yellow', 'white'], THINGS = ['ball', 'book', 'cat', 'flower', 'balloon', 'apple'];
  var FEELS = ['happy', 'sad', 'angry', 'tired', 'surprised'], HAIR = ['black', 'brown', 'red', 'blond'], LENS = ['long', 'short'], ITEMS = ['shirt', 'dress', 'hat'];
  var a = function(t){ return (/^[aeiou]/.test(t) ? 'an ' : 'a ') + t; };
  var OR = { col: COLS.slice(0, 4), have: THINGS.slice(0, 4).map(a), feel: FEELS.slice(0, 4) };
  // n = children on the screen · auto = so many rounds in which the ones who do not fit sit down by themselves; after them the player does it · aux = Is / Does are tiles
  var LEVELS = [
    { id: 'clothes', n: 6, auto: 2, kinds: ['pos'], mode: 'ask' },
    { id: 'things', n: 6, kinds: ['have'], have: ['things', 'glasses'], mode: 'ask' },
    { id: 'hair', n: 9, kinds: ['have'], have: ['hair', 'glasses'], mode: 'ask' },
    { id: 'feelings', n: 9, aux: true, kinds: ['feel', 'have'], have: ['things'], mode: 'ask' },
    { id: 'wearing', n: 9, aux: true, kinds: ['wear', 'have'], have: ['glasses'], mode: 'ask' },
    { id: 'or', n: 12, aux: true, or: true, kinds: ['pos', 'have', 'feel'], have: ['things'], mode: 'ask' },
    { id: 'listen', n: 12, mode: 'listen' },
    { id: 'tell', n: 12, aux: true, mode: 'tell' }
  ];
  var ROUNDS = 6;

  // ---- small helpers; r() is a random number 0..1, so a test can hand in its own ----
  function pick(l, r){ return l[Math.floor(r() * l.length)]; }
  function shuffle(l, r){ l = l.slice(); for(var i = l.length - 1; i > 0; i--){ var j = Math.floor(r() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
  function copy(o){ var n = {}; for(var k in o) n[k] = o[k]; return n; }
  function cap(s){ return s.charAt(0).toUpperCase() + s.slice(1); }
  function has(l, x){ return l.indexOf(x) >= 0; }

  // ---- the tiles of a round: rows of [kind, words] ----
  function tray(L, r, g){
    var things = shuffle(THINGS, r).slice(0, L.id === 'things' ? 6 : 4), feels = shuffle(FEELS, r).slice(0, 4), order = function(l, all){ return all.filter(function(x){ return has(l, x); }); };
    var items = g === 'he' ? ['shirt', 'hat'] : ITEMS;   // no boy here wears a dress, so the tile would only be a trick
    things = order(things, THINGS).map(a); feels = order(feels, FEELS);
    var AUX = ['aux', L.mode === 'tell' ? ['is', 'has'] : ['Is', 'Does']], SUB = ['sub', ['he', 'she']];
    if(L.id === 'clothes') return [[['sub', ['his', 'her']], ['noun', ['shirt', 'hat']]], [['col', COLS]]];
    if(L.id === 'things') return [[SUB, ['have', ['glasses']]], [['have', things]]];
    if(L.id === 'hair') return [[SUB, ['have', ['glasses']]], [['have', LENS.map(hairW)]], [['have', HAIR.map(hairW)]]];
    if(L.id === 'feelings') return [[AUX, SUB], [['feel', feels]], [['have', things]]];
    if(L.id === 'wearing') return [[AUX, SUB], [['col', COLS]], [['item', items], ['have', ['glasses']]]];
    if(L.id === 'or') return [[AUX, ['sub', ['he', 'she', 'his', 'her']]], [['col', OR.col]], [['have', OR.have]], [['feel', OR.feel]]];
    var rows = [[SUB, AUX]];   // telling: two kinds a round, never two rows with the word "red"
    L.tell.forEach(function(k){
      if(k === 'hair'){ rows.push([['len', LENS]]); rows.push([['hc', HAIR]]); }
      if(k === 'wear'){ rows.push([['col', COLS]]); rows.push([['item', items]]); }
      if(k === 'have') rows.push([['have', things]]);
      if(k === 'feel') rows.push([['feel', feels]]);
    });
    if(L.tell[0] === 'hair') rows[1].push(['have', ['glasses']]);
    return rows;
  }
  function hairW(h){ return h + ' hair'; }
  function words(rows, kind){ var o = []; rows.forEach(function(row){ row.forEach(function(g){ if(g[0] === kind) o = o.concat(g[1]); }); }); return o; }

  // ---- building a sentence ----
  function auxOf(k, tell){ return tell ? (k === 'have' || k === 'hair' ? 'has' : 'is') : k === 'have' ? 'Does' : 'Is'; }
  function kindOf(tile, L){ return { col: L.mode === 'ask' && has(L.kinds, 'pos') ? 'pos' : 'wear', item: 'wear', noun: 'pos', have: 'have', feel: 'feel', len: 'hair', hc: 'hair' }[tile]; }
  function start(L){   // what is written already: the kind when the level has only one, "Is" / "Does" until they are tiles
    var P = {}; if(L.mode === 'ask' && L.kinds.length === 1) P.k = L.kinds[0]; return P;
  }
  function poss(sub){ return sub === 'his' || sub === 'her'; }
  function wrongForm(sub, k){ return poss(sub) !== (k === 'pos'); }
  // → { P, err }: err = 'gender' (it is a girl: she), 'form' (his shirt / he has), 'aux' (Is / Does). The wrong tile never enters the line.
  function tap(P, tile, w, ctx){
    var L = ctx.L, n = copy(P), err = '', tell = L.mode === 'tell';
    if(tile === 'aux'){
      if(n.aux === w) delete n.aux; else if((n.k && auxOf(n.k, tell) !== w) || (w === 'Does' && poss(n.sub))) err = 'aux'; else n.aux = w;
      return { P: n, err: err };
    }
    if(tile === 'sub'){
      if((w === 'he' || w === 'his' ? 'he' : 'she') !== ctx.g) return { P: n, err: 'gender' };
      if(n.sub === w) delete n.sub; else if((n.k && wrongForm(w, n.k)) || (n.aux === 'Does' && poss(w))) err = 'form'; else n.sub = w;
      return { P: n, err: err };
    }
    var k = kindOf(tile, L), f = { col: k === 'pos' ? 'a' : 'col', item: 'item', noun: 'noun', have: 'a', feel: 'a', len: 'len', hc: 'hc' }[tile];
    if(n.k !== k){ ['a', 'b', 'noun', 'col', 'item', 'len', 'hc'].forEach(function(x){ delete n[x]; }); n.k = k; }
    if(L.or){
      if(n.a === w){ if(n.b) n.a = n.b; else delete n.a; delete n.b; }
      else if(n.b === w) delete n.b;
      else if(n.a) n.b = w; else n.a = w;
      if(k === 'pos') n.noun = 'shirt';
    } else if(n[f] === w) delete n[f]; else n[f] = w;
    if(L.kinds && L.kinds.length === 1) n.k = L.kinds[0]; else if(!n.a && !n.col && !n.item && !n.len && !n.hc) delete n.k;
    if(n.k && n.aux && n.aux !== auxOf(n.k, tell)){ delete n.aux; err = 'aux'; }
    if(n.k && n.sub && wrongForm(n.sub, n.k)){ delete n.sub; err = 'form'; }
    return { P: n, err: err };
  }
  function parts(P, L){   // strings and gaps ({ gap: tile kind })
    var tell = L.mode === 'tell', g = function(v, kind){ return v || { gap: kind }; }, aux = L.aux ? g(P.aux, 'aux') : auxOf(P.k), sub = g(P.sub, 'sub'), o = tell ? [sub, aux] : [aux, sub], q = P;
    if(L.or && P.a && P.b){ var all = P.k === 'pos' ? OR.col : OR[P.k]; if(all.indexOf(P.a) > all.indexOf(P.b)){ q = copy(P); q.a = P.b; q.b = P.a; } }
    var pair = function(kind){ return L.or ? [g(q.a, kind), 'or', g(q.b, kind)] : [g(q.a, kind)]; };
    if(P.k === 'pos') o = o.concat([g(P.noun, 'noun')], pair('col'));
    else if(P.k === 'have') o = o.concat(tell ? [] : ['have'], pair('have'));
    else if(P.k === 'feel') o = o.concat(pair('feel'));
    else if(P.k === 'wear') o = o.concat(['wearing', 'a', g(P.col, 'col'), g(P.item, 'item')]);
    else if(P.k === 'hair') o = o.concat([g(P.len, 'len'), g(P.hc, 'hc'), 'hair']);
    else o.push({ gap: 'any' });
    if(typeof o[0] === 'string') o[0] = cap(o[0]);
    o[o.length - 1] = typeof o[o.length - 1] === 'string' ? o[o.length - 1] + (tell ? '.' : '?') : o[o.length - 1];
    return o;
  }
  function done(P, L){ return parts(P, L).every(function(x){ return typeof x === 'string'; }); }
  function text(P, L){ return done(P, L) ? parts(P, L).join(' ') : ''; }

  // every complete sentence the tiles of a round allow, about a boy or a girl
  function all(L, rows, g){
    var o = [], aux = function(k){ return L.aux ? auxOf(k, L.mode === 'tell') : undefined; }, sub = function(k){ return k === 'pos' ? (g === 'he' ? 'his' : 'her') : g; };
    var add = function(P){ P.sub = sub(P.k); if(aux(P.k)) P.aux = aux(P.k); o.push(P); };
    var two = function(l, f){ if(!L.or) l.forEach(function(x){ f(x); }); else l.forEach(function(x, i){ l.slice(i + 1).forEach(function(y){ f(x, y); }); }); };
    var mk = function(k, x, y, noun){ var P = { k: k, a: x }; if(y) P.b = y; if(noun) P.noun = noun; return P; };
    if(L.kinds && has(L.kinds, 'pos')) (L.or ? ['shirt'] : words(rows, 'noun')).forEach(function(n){ two(words(rows, 'col'), function(x, y){ add(mk('pos', x, y, n)); }); });
    two(words(rows, 'have'), function(x, y){ add(mk('have', x, y)); });
    two(words(rows, 'feel'), function(x, y){ add(mk('feel', x, y)); });
    words(rows, 'item').forEach(function(i){ if(i !== 'dress' || g === 'she') words(rows, 'col').forEach(function(c){ add({ k: 'wear', col: c, item: i }); }); });
    words(rows, 'len').forEach(function(l){ words(rows, 'hc').forEach(function(h){ add({ k: 'hair', len: l, hc: h }); }); });
    return o;
  }

  // ---- what is true ----
  function is(P, v, K){
    if(P.k === 'pos') return P.noun === 'hat' ? K.hat === v : K.top === 'shirt' && K.tc === v;
    if(P.k === 'feel') return K.feel === v;
    if(P.k === 'wear') return P.item === 'hat' ? K.hat === P.col : K.top === P.item && K.tc === P.col;
    if(P.k === 'hair') return K.hl === P.len && K.hc === P.hc;
    if(v === 'glasses') return !!K.gl;
    if(/ hair$/.test(v)) return K.hl + ' hair' === v || K.hc + ' hair' === v;
    return !!K.thing && a(K.thing) === v;
  }
  function outcome(P, K){ if(!P.b) return is(P, P.a, K) ? 'yes' : 'no'; return is(P, P.a, K) ? P.a : is(P, P.b, K) ? P.b : 'no'; }
  function holds(P, K){ return K.g === (P.sub === 'he' || P.sub === 'his' ? 'he' : 'she') && is(P, P.a, K); }   // a told sentence against one child
  function S(K){ return cap(K.g); }
  function answer(P, K){
    var o = outcome(P, K), s = K.g;
    if(o === 'yes') return P.k === 'pos' ? 'Yes, it is.' : 'Yes, ' + s + (P.k === 'have' ? ' does.' : ' is.');
    if(o === 'no') return P.k === 'pos' ? "No, it isn't." : 'No, ' + s + (P.k === 'have' ? " doesn't." : " isn't.");
    return P.k === 'pos' ? 'It is ' + o + '.' : S(K) + (P.k === 'have' ? ' has ' : ' is ') + o + '.';
  }
  function say(K, what){   // one true sentence about a child
    if(what === 'hat') return S(K) + (K.hat ? ' is wearing a ' + K.hat + ' hat.' : " isn't wearing a hat.");
    if(what === 'top') return S(K) + ' is wearing a ' + K.tc + ' ' + K.top + '.';
    if(what === 'hair') return S(K) + ' has ' + K.hl + ' ' + K.hc + ' hair.';
    if(what === 'glasses') return S(K) + (K.gl ? ' has glasses.' : " doesn't have glasses.");
    if(what === 'thing') return S(K) + ' has ' + a(K.thing) + '.';
    if(what === 'feel') return S(K) + ' is ' + K.feel + '.';
    return S(K) + ' is a ' + (K.g === 'he' ? 'boy' : 'girl') + '.';
  }
  function topic(P){ return P.k === 'pos' || P.k === 'wear' ? ((P.noun || P.item) === 'hat' ? 'hat' : 'top') : P.k === 'feel' ? 'feel' : P.k === 'hair' || / hair$/.test(P.a) ? 'hair' : P.a === 'glasses' ? 'glasses' : 'thing'; }
  function fact(K, P){ return say(K, topic(P)); }
  function tag(K, P){   // the word over a child who sits down by itself
    if(!P) return K.g === 'he' ? 'boy' : 'girl';
    var t = topic(P), w = P.k === 'wear'; if(w && (t === 'top' || K.hat)) return t === 'top' ? K.tc + ' ' + K.top : K.hat + ' hat';
    return t === 'hat' ? K.hat || 'no hat' : t === 'top' ? K.tc : t === 'feel' ? K.feel : t === 'hair' ? K.hl + ' ' + K.hc : t === 'glasses' ? (K.gl ? 'glasses' : 'no glasses') : a(K.thing);
  }
  function intro(g){ return g === 'he' ? 'It is a boy. Who is he?' : 'It is a girl. Who is she?'; }

  // ---- the children: new ones every round ----
  function child(g, use, r){
    var K = { g: g, hl: pick(LENS, r), hc: pick(HAIR, r), hs: Math.floor(r() * 3), low: Math.floor(r() * 3), hatk: Math.floor(r() * 2), top: 'shirt', tc: pick(use.cols || COLS, r) };
    dress(K, r); if(g === 'he' && !(use.longBoys && r() < .12)) K.hl = 'short';   // he or she is never a guess: a boy with long hair is rare
    if(use.dress && g === 'she' && r() < .5) K.top = 'dress';
    K.hat = use.hat === 'all' || (use.hat && r() < .55) ? pick(COLS, r) : null;
    K.gl = use.gl ? r() < .45 : false;
    K.thing = use.things ? pick(use.things, r) : null;
    K.feel = use.feels ? pick(use.feels, r) : null;
    K.aid = r() < .1; K.chair = r() < .09;
    return K;
  }
  // a skin the hair can be seen on. By the hair, not by anything a question asks.
  function dress(K, r){ K.skin = pick({ black: [0, 1, 2, 3, 3], brown: [0, 1, 2], red: [0, 0, 1], blond: [0, 1] }[K.hc], r); }
  function wordThings(l){ return l.map(function(x){ return x.replace(/^an? /, ''); }).filter(function(x){ return has(THINGS, x); }); }
  function useOf(L, rows){
    var th = wordThings(words(rows, 'have')), fe = words(rows, 'feel');
    return { longBoys: L.id !== 'clothes' && L.id !== 'things', cols: L.or ? COLS : null, dress: has(words(rows, 'item'), 'hat'), hat: L.id === 'clothes' ? 'all' : has(words(rows, 'item'), 'hat'), gl: has(words(rows, 'have'), 'glasses'), things: th.length ? th : L.or ? THINGS : null, feels: fe.length ? fe : null };
  }
  function count(l, f){ return l.filter(f).length; }
  // the questions that still split the ones who stand: [question, how many of them it sends away]
  function useful(qs, on, who){ return qs.map(function(q){ var o = outcome(q, who); return [q, count(on, function(K){ return outcome(q, K) !== o; })]; }).filter(function(x){ return x[1] > 0; }); }
  function best(qs, on, who){   // the best question by what the player can see: the most even split, not the luckiest
    var b = null, bs = -1;
    useful(qs, on, who).forEach(function(x){ var m = {}, big = 0; on.forEach(function(K){ var o = outcome(x[0], K); m[o] = (m[o] || 0) + 1; big = Math.max(big, m[o]); }); if(on.length - big > bs){ bs = on.length - big; b = x[0]; } });
    return b;
  }
  function askRound(L, n, r){
    for(var t = 0; t < 4000; t++){
      var g = r() < .5 ? 'he' : 'she', rows = tray(L, r, g), use = useOf(L, rows), m = Math.round(n * 2 / 3), i, kids = [];
      if(L.or){ use.things = shuffle(THINGS, r).slice(0, 5); if(!has(use.things, 'ball')) use.things[0] = 'ball'; use.feels = FEELS; }
      for(i = 0; i < n; i++) kids.push(child(i < m ? g : g === 'he' ? 'she' : 'he', use, r));
      var who = kids[0], on = kids.slice(0, m), qs = all(L, rows, g), ok = on.slice(1).every(function(K){ return qs.some(function(q){ return outcome(q, K) !== outcome(q, who); }); });
      if(!ok || !clear(kids)) continue;
      // one lucky question must not end it, and the first good question must really split the group
      if(count(useful(qs, on, who), function(x){ return x[1] === m - 1; }) > (n > 6 ? 0 : 1)) continue;
      var b = best(qs, on, who), o = {}, big = 0; on.forEach(function(K){ var x = outcome(b, K); o[x] = (o[x] || 0) + 1; big = Math.max(big, o[x]); });
      if(m - big < Math.floor(m * .34)) continue;
      return finish({ L: L, rows: rows, kids: kids, g: g }, who, r);
    }
    throw new Error('no round for ' + L.id);
  }
  function clear(kids){ return kids.filter(function(K){ return K.g === 'he' && K.hl === 'long'; }).length < 2; }
  function finish(R, who, r){ R.kids = shuffle(R.kids, r); R.who = R.kids.indexOf(who); return R; }

  // listening: k facts about one child; for every fact somebody fits all the others, and a child of the other kind fits them all
  var KEYS = { hair: ['hl', 'hc'], top: ['top', 'tc'], hat: ['hat'], thing: ['thing'], feel: ['feel'], glasses: ['gl'] };
  function same(K, W, f){ return KEYS[f].every(function(x){ return K[x] === W[x]; }); }
  function fits(K, W, facts){ return K.g === W.g && facts.every(function(f){ return same(K, W, f); }); }
  // a dress, or a girl's long hair: there is no boy who could be meant as well
  function alone(W, facts){ return W.g === 'she' && ((W.top === 'dress' && has(facts, 'top')) || (W.hl === 'long' && has(facts, 'hair'))); }
  function listenRound(pool, k, n, r){
    var use = { longBoys: has(pool, 'hair'), dress: has(pool, 'top'), hat: has(pool, 'hat') ? true : false, gl: has(pool, 'glasses'), things: has(pool, 'thing') ? THINGS : null, feels: has(pool, 'feel') ? FEELS : null };
    for(var t = 0; t < 4000; t++){
      var W = child(r() < .5 ? 'he' : 'she', use, r), facts = shuffle(pool.filter(function(f){ return !(f === 'hat' && !W.hat) && !(f === 'glasses' && !W.gl); }), r).slice(0, k), kids = [W], i;
      if(facts.length < k || (has(facts, 'hat') && (has(facts, 'top') || has(facts, 'hair'))) || W.top === 'dress' && has(facts, 'top') && r() < .5 || W.g === 'he' && W.hl === 'long') continue;
      facts = ['hair', 'glasses', 'top', 'hat', 'thing', 'feel'].filter(function(f){ return has(facts, f); });
      var now = use; if(has(facts, 'hair')){ now = copy(use); now.hat = false; W.hat = null; }   // the color of hair cannot be told under a hat: nobody wears one
      var like = function(g, not){ for(var j = 0; j < 300; j++){ var K = child(g, now, r); facts.forEach(function(f){ if(f !== not){ KEYS[f].forEach(function(x){ K[x] = W[x]; }); if(f === 'hair') dress(K, r); } }); if(!not || !same(K, W, not)) return K; } return null; };
      for(i = 0; i < facts.length; i++) kids.push(like(W.g, facts[i]));
      if(!alone(W, facts)) kids.push(like(W.g === 'he' ? 'she' : 'he', null));
      while(kids.length < n){ var K = child(r() < .5 ? 'he' : 'she', now, r); if(!fits(K, W, facts)) kids.push(K); }
      if(!kids.every(Boolean) || !clear(kids)) continue;
      if(kids.some(function(K){ return !K || (K.g === 'he' && K.top === 'dress'); }) || count(kids, function(K){ return fits(K, W, facts); }) !== 1) continue;
      return finish({ L: LEVELS[6], rows: [], kids: kids, g: W.g, facts: facts, lines: facts.map(function(f){ return say(W, f); }) }, W, r);
    }
    throw new Error('no listening round');
  }
  // the first thing in a wrongly tapped child that is not what was said
  function against(K, R){ var W = R.kids[R.who]; if(K.g !== W.g) return say(K, 'who'); return say(K, R.facts.filter(function(f){ return !same(K, W, f); })[0]); }

  // telling: the player's child cannot be found with one sentence
  var TELL = [['have', 'feel'], ['hair', 'have'], ['wear', 'feel'], ['hair', 'feel'], ['wear', 'have'], ['hair', 'have']];
  function tellRound(i, n, r){
    var L = copy(LEVELS[7]); L.tell = TELL[i % TELL.length]; L.kinds = L.tell;
    for(var t = 0; t < 4000; t++){
      var g = r() < .5 ? 'he' : 'she', rows = tray(L, r, g), use = useOf(L, rows), kids = [], W = child(g, use, r); kids.push(W);
      while(kids.length < n){ var K = child(r() < .55 ? g : g === 'he' ? 'she' : 'he', use, r); if(r() < .4){ var c = pick(L.tell, r); (c === 'have' ? ['thing'] : c === 'feel' ? ['feel'] : c === 'hair' ? ['hl', 'hc'] : ['tc']).forEach(function(x){ if(x !== 'hl' || K.g === W.g) K[x] = W[x]; }); if(c === 'hair') dress(K, r); } kids.push(K); }
      var qs = all(L, rows, g).filter(function(q){ return holds(q, W); }), left = kids.filter(function(K){ return qs.every(function(q){ return holds(q, K); }); });
      if(!clear(kids) || left.length !== 1 || qs.some(function(q){ return count(kids, function(K){ return holds(q, K); }) === 1; })) continue;
      return finish({ L: L, rows: rows, kids: kids, g: g }, W, r);
    }
    throw new Error('no telling round');
  }

  /** One round. at = level 0..7, i = round in it, big = the screen has room for twelve. */
  function round(at, i, big, r, pool){
    var L = LEVELS[at], n = big || L.n < 12 ? L.n : 9;
    if(L.mode === 'listen') return pool ? listenRound(pool, i % 3 === 2 && pool.length > 3 ? 3 : 2, Math.min(n, i < 2 ? 6 : 12), r) : listenRound(['hair', 'glasses', 'top', 'hat', 'thing', 'feel'], i < 3 ? 2 : 3, i < 3 ? 9 : n, r);
    if(L.mode === 'tell') return tellRound(i, i < 2 ? 9 : n, r);
    return askRound(L, n, r);
  }

  // help: the next word of a good question that goes on with what is on the line already
  function missing(P, R, on){
    var L = R.L, tell = L.mode === 'tell', W = R.kids[R.who], qs = all(L, R.rows, R.g), F = ['noun', 'a', 'b', 'col', 'item', 'len', 'hc'];
    var fit = function(q){ return !P.k || (q.k === P.k && F.every(function(f){ return !P[f] || P[f] === q[f] || (f === 'a' && P.a === q.b); })); };
    var good = tell ? qs.filter(function(q){ return holds(q, W) && on.some(function(K){ return !holds(q, K); }); }) : useful(qs, on, W).map(function(x){ return x[0]; });
    var l = good.filter(fit); if(!l.length) l = good; if(!l.length) return null;
    var q = tell ? l.sort(function(x, y){ return count(on, function(K){ return holds(x, K); }) - count(on, function(K){ return holds(y, K); }); })[0] : best(l, on, W), KIND = { noun: 'noun', a: q.k === 'pos' ? 'col' : q.k, b: q.k === 'pos' ? 'col' : q.k, col: 'col', item: 'item', len: 'len', hc: 'hc' };
    for(var i = 0; i < F.length; i++) if(q[F[i]] && P[F[i]] !== q[F[i]]){ if(F[i] === 'noun' && L.or) continue; if(L.or && (F[i] === 'a' || F[i] === 'b') && (P.a === q[F[i]] || P.b === q[F[i]])) continue; return { k: KIND[F[i]], w: q[F[i]] }; }
    if(!P.sub) return { k: 'sub', w: q.sub };
    return L.aux && !P.aux ? { k: 'aux', w: q.aux } : null;
  }

  // ---- everything that is ever said: the recording script and the test read this list ----
  function slug(s){ return s.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function clips(){
    var o = {}, r = function(){ return .5; }, add = function(s){ o[s] = 1; };
    var full = function(L){ return L.id === 'feelings' ? [[], [['feel', FEELS]], [['have', THINGS.map(a)]]] : tray(L, r, 'she'); };
    ['he', 'she'].forEach(function(g){
      add(intro(g)); add('Yes, ' + g + ' is.'); add('No, ' + g + " isn't."); add('Yes, ' + g + ' does.'); add('No, ' + g + " doesn't."); add(cap(g) + ' stays.');
      LEVELS.slice(0, 6).forEach(function(L){ all(L, full(L), g).forEach(function(P){ add(text(P, L)); }); });
      var K = { g: g, hat: null, gl: false }; add(say(K, 'who')); add(say(K, 'hat')); add(say(K, 'glasses')); add(say({ g: g, gl: true }, 'glasses'));
      COLS.forEach(function(c){ add(say({ g: g, hat: c }, 'hat')); add(say({ g: g, top: 'shirt', tc: c }, 'top')); if(g === 'she') add(say({ g: g, top: 'dress', tc: c }, 'top')); });
      LENS.forEach(function(l){ HAIR.forEach(function(h){ add(say({ g: g, hl: l, hc: h }, 'hair')); }); });
      THINGS.forEach(function(t){ add(say({ g: g, thing: t }, 'thing')); }); FEELS.forEach(function(f){ add(say({ g: g, feel: f }, 'feel')); });
    });
    add('Yes, it is.'); add("No, it isn't."); OR.col.forEach(function(c){ add('It is ' + c + '.'); }); add("That's me!");
    return Object.keys(o);
  }
  var TILES = ['is', 'does', 'has', 'he', 'she', 'his', 'her'].concat(COLS, ITEMS, THINGS.map(a), ['glasses'], FEELS, LENS, HAIR.filter(function(h){ return !has(COLS, h); }), LENS.concat(HAIR).map(hairW));

  return { LEVELS: LEVELS, ROUNDS: ROUNDS, COLS: COLS, THINGS: THINGS, FEELS: FEELS, HAIR: HAIR, LENS: LENS, ITEMS: ITEMS, OR: OR, TELL: TELL, TILES: TILES,
    tray: tray, words: words, start: start, tap: tap, parts: parts, done: done, text: text, all: all, outcome: outcome, holds: holds, answer: answer, say: say, topic: topic, fact: fact, tag: tag, intro: intro,
    round: round, alone: alone, against: against, fits: fits, useful: useful, best: best, missing: missing, clips: clips, slug: slug };
})();

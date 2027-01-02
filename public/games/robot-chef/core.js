/* Robot Chef: the rules and the English, no page code (src/__tests__/robotChef.test.js runs every order through it).
   An order P = { seq, act, det, food, prep, at }. A kitchen K = { items: [{ id, f, n, at, cut, cook, dirty, wet, poured, parts }], open }.
   at = a place ('plate', 'bowl', 'counter' …) or the id of the food it lies on; in = 1 inside that food ("in the cake").
   f 'mix' = a mixture; parts = what is in it (a cake made from a mixture keeps its parts).
   sentence(P,K) the English · need(P) the words still missing · tap(P,k,w,L) what a tapped word does
   run(K,P) what the robot does: { K after, frames: [{ K, tool, id }], line: what it says, no: 1 when it cannot }
   layout(K) where everything stands, in units (the kitchen is 200 × 104) · name(K) the English name of a dish. */
window.RC_CORE = (function(){
  'use strict';
  var D = window.RC_DATA, F = D.FOODS;
  var ORDER = ['seq', 'act', 'det', 'food', 'prep', 'at'];
  var PLACED = { put: 1, pour: 1 }, BARE = { mix: 1, eat: 1 };   // mix and eat: always "the"
  function cap(s){ return s.charAt(0).toUpperCase() + s.slice(1); }
  function plural(f){ return F[f].pl || f + 's'; }
  function fits(prep, at){ return D.PLACES[at].indexOf(prep) >= 0; }

  // ---- English ----
  function np(f, det, many){
    var x = F[f], n = D.NUMS[det];
    if(n) return det + ' ' + (x.u ? x.u[1] + ' of ' + f : plural(f));
    if(det === 'a' && !x.u) return (x.an ? 'an ' : 'a ') + f;
    if(det === 'a' || det === 'some') return 'some ' + (x.u ? f : plural(f));
    return 'the ' + (many && !x.u ? plural(f) : f);
  }
  function uses(act, k){   // which words an action takes
    if(k === 'seq' || k === 'act') return true;
    if(!act) return true;
    if(act === 'open') return k === 'at';
    if(k === 'food') return true;
    if(k === 'det') return !BARE[act];
    return !!PLACED[act];
  }
  // L = the level: it can ask for "first / then" and for a / some / two / three. Where "the" is on the tray too, it is the silent choice.
  function must(L){ return !!(L && L.det) && L.det.indexOf('the') < 0; }
  function need(P, L){
    return ORDER.filter(function(k){
      if(P[k]) return false;
      if(k === 'seq') return !!(L && L.seq);
      if(k === 'det') return must(L) && uses(P.act, 'det');
      return !P.act ? (k === 'act' || k === 'food') : uses(P.act, k);
    });
  }
  // the sentence in pieces: { t: text, gap: 1 where a word is missing }
  function pieces(P, L, K){
    var miss = need(P, L), out = [], gap = { t: '…', gap: 1 };
    function m(k){ return miss.indexOf(k) >= 0; }
    if(P.seq) out.push({ t: P.seq }); else if(m('seq')) out.push(gap);
    out.push(P.act ? { t: P.act } : gap);
    if(P.act === 'open'){ out.push({ t: 'the' }); out.push(P.at ? { t: P.at } : gap); }
    else {
      var it = K && P.food && det(P) === 'the' && pick(K, P), many = it && it.n > 1;
      if(P.food && !m('det')) out.push({ t: np(P.food, det(P), many) });
      else { out.push(m('det') ? gap : { t: P.det || 'the' }); out.push(P.food ? { t: P.food } : gap); }
      if(P.act ? uses(P.act, 'at') : (P.prep || P.at)){ out.push(P.prep ? { t: P.prep } : gap); out.push({ t: 'the' }); out.push(P.at ? { t: P.at } : gap); }
    }
    if(!out[0].gap) out[0] = { t: cap(out[0].t) };
    return out;
  }
  function det(P){ return uses(P.act, 'det') && P.det || 'the'; }
  function sentence(P, K, L){
    if(!ORDER.some(function(k){ return P[k]; })) return '';
    return pieces(P, L, K).map(function(x){ return x.t; }).join(' ') + (need(P, L).length ? '' : '.');
  }
  // the same sentence as recorded clips: "First" + "put two eggs" + "in the bowl"
  function said(P, K){
    var out = P.seq ? [P.seq] : [], it = P.food && det(P) === 'the' && pick(K, P);
    out.push(P.act === 'open' ? 'open the ' + P.at : P.act + ' ' + np(P.food, det(P), it && it.n > 1));
    if(uses(P.act, 'prep') && P.act !== 'open') out.push(P.prep + ' the ' + P.at);
    return out;
  }

  // a tapped word: goes to its place in the sentence, a second tap takes it out. Two words that do not go together
  // ("in the bread") are never fixed for the child: the older one leaves and its place is open again.
  function tap(P, k, w, L){
    var n = {}, i, fixed = L && L.fixed || {}; for(i in P) n[i] = P[i];
    if(P[k] === w){ delete n[k]; return n; }
    n[k] = w;
    if(k === 'act'){ ['food', 'det', 'prep', 'at'].forEach(function(x){ if(!uses(w, x)) delete n[x]; else if(fixed[x] && !n[x]) n[x] = fixed[x]; }); }
    if(n.prep && n.at && n.act !== 'open' && !fits(n.prep, n.at)) delete n[k === 'at' ? 'prep' : 'at'];
    if(n.food && F[n.food].u && n.det === 'a') n.det = 'some';   // no "a milk"
    return n;
  }

  // ---- the kitchen ----
  function copy(K){ return JSON.parse(JSON.stringify(K)); }
  function empty(){ return { items: [], open: '', id: 0 }; }
  function has(it, f){ return it.f === f || (it.f === 'mix' && it.parts.indexOf(f) >= 0); }
  function amount(P){ return D.NUMS[P.det] || (P.det === 'some' && !F[P.food].u ? 4 : 1); }
  var STATE = { cut: 'cut', cook: 'cook', bake: 'cook' };
  // the food an order means: "the tomato" = the one that is here; "two tomatoes" = two that still wait for this, or new ones
  function pick(K, P){
    var solid = P.act === 'cut' || P.act === 'wash', i, it;
    for(i = K.items.length - 1; i >= 0; i--){
      it = K.items[i];
      if(!has(it, P.food) || (it.f === 'mix' && solid)) continue;
      if(PLACED[P.act] && P.food === P.at && !K.items.some(function(x){ return x !== it && x.f === P.at; })) continue;   // bread on the bread: two of them
      if(PLACED[P.act] && typeof it.at === 'number' && P.food !== P.at && above(K, it, P.at)) continue;
      if(det(P) === 'the') return it;
      if(it.f !== 'mix' && it.n === amount(P) && (P.act === 'put' || P.act === 'pour' ? it.at === 'counter' : P.act === 'wash' ? it.dirty : !it[STATE[P.act]])) return it;
    }
    return null;
  }
  // does `it` already lie on the food called f, or carry it?
  function above(K, it, f){
    var b = byId(K, it.at); return !!b && b.f === f;
  }
  function byId(K, id){ return K.items.filter(function(x){ return x.id === id; })[0]; }
  function on(K, id){ return K.items.filter(function(x){ return x.at === id; }); }
  function carries(K, it, id){ return it.id === id || on(K, it.id).some(function(x){ return carries(K, x, id); }); }
  function family(K, it){ return on(K, it.id).reduce(function(a, x){ return a.concat(family(K, x)); }, [it]); }
  function drop(K, it){ var gone = family(K, it).map(function(x){ return x.id; }); K.items = K.items.filter(function(x){ return gone.indexOf(x.id) < 0; }); }
  function add(K, f, n, at){ var it = { id: ++K.id, f: f, n: n || 1, at: at }; K.items.push(it); return it; }
  var ROOM = { counter: 3, plate: 4, bowl: 4, pan: 3, oven: 2, onoven: 2, fridge: 4, onfridge: 2, robot: 1 };
  function room(K, at){ var l = on(K, at), max = ROOM[at] || 5; while(l.length > max) drop(K, l.shift()); }
  function move(K, it, at){ it.at = at; delete it.in; K.items = K.items.filter(function(x){ return x !== it; }).concat(it); room(K, at); }
  function mixed(it){ return it.f === 'mix'; }
  function wetMix(it){ return it.parts.some(function(f){ return F[f].wet; }) && it.parts.every(function(f){ return f !== 'egg' && f !== 'flour'; }); }
  function kind(it){   // a mixture is a soup, a pancake or a salad
    if(!mixed(it)) return '';
    if(wetMix(it)) return 'soup';
    return it.parts.some(function(f){ return F[f].wet || f === 'egg' || f === 'flour'; }) ? 'batter' : 'salad';
  }
  function no(act, f){ return 'You cannot ' + act + ' ' + (F[f].u ? f : plural(f)) + '.'; }

  function run(K0, P){
    var K = copy(K0), was = copy(K0), it = P.food ? pick(K, P) : null, fr = [], line = '', id, base, one, f = P.food, x = F[f];
    K.open = '';
    function snap(tool, who){ fr.push({ K: copy(K), tool: tool || '', id: who || (it && it.id) }); }
    function refuse(text){ K.open = was.open; fr = []; if(!it){ it = add(K, f, amount(P), 'counter'); room(K, 'counter'); } snap('no'); return { K: K, frames: fr, line: text, no: 1, id: it.id }; }
    function fresh(at){ if(!it){ it = add(K, f, amount(P), at); room(K, at); } return it; }
    function near(){ if(!it) return fresh('counter'); if(['oven', 'onoven', 'fridge', 'onfridge', 'robot'].indexOf(it.at) >= 0) move(K, it, 'counter'); return it; }

    if(P.act === 'open'){
      if(D.OPENS.indexOf(P.at) < 0) return { K: was, frames: [{ K: was, tool: 'no', id: 0 }], line: 'You cannot open the ' + P.at + '.', no: 1, id: 0 };
      K.open = P.at; snap('', 0);
      return { K: K, frames: fr, line: P.at === 'fridge' ? 'Hello, penguin!' : 'It is dark in here!', id: 0 };
    }
    if(P.act === 'cut'){
      if(x.nocut) return refuse(no('cut', f));
      near(); snap('cut'); it.cut = 1; snap();
    } else if(P.act === 'wash'){
      if(x.wash === 'no') return refuse(no('wash', f));
      near(); snap('wash'); delete it.dirty; if(x.wash){ it.wet = 1; line = 'Oh no! Now it is wet.'; } else it.clean = 1; snap();
    } else if(P.act === 'mix'){
      fresh('bowl'); if(it.at !== 'bowl') move(K, it, 'bowl');
      snap('mix');
      one = on(K, 'bowl').filter(function(y){ return y.at === 'bowl'; });
      var all = one.reduce(function(a, y){ return a.concat(family(K, y)); }, []);
      if(all.length === 1 && !mixed(it) && !it.cut && !x.pour && f !== 'egg'){ it.dizzy = 1; line = 'Round and round and round!'; }
      else if(all.length > 1 || !mixed(it)){
        var parts = [], hot = all.every(function(y){ return y.cook; });
        all.forEach(function(y){ (y.parts || []).concat(mixed(y) ? [] : [y.f]).forEach(function(p){ if(parts.indexOf(p) < 0) parts.push(p); }); });
        id = it.id; one.forEach(function(y){ drop(K, y); });
        it = { id: id, f: 'mix', n: 1, at: 'bowl', parts: parts }; if(hot) it.cook = 1; K.items.push(it);
      }
      snap();
    } else if(P.act === 'cook'){
      fresh('pan'); if(it.at !== 'pan') move(K, it, 'pan');
      snap('cook'); hotAll(); snap();
      if(f === 'ice cream') line = 'Oh no! Too hot for ice cream.';
    } else if(P.act === 'bake'){
      // a cake that is not here yet is baked from the flour in the bowl
      if(!mixed(it || {}) && x.nobake) return refuse(no('bake', f));
      if(f === 'cake' && !it) it = K.items.filter(function(y){ return mixed(y) && y.parts.indexOf('flour') >= 0; }).pop() || null;
      fresh('oven');
      if(mixed(it) && it.parts.indexOf('flour') >= 0) it.f = 'cake';
      move(K, it, 'oven'); snap('bake'); hotAll(); snap('bake'); move(K, it, 'plate'); snap();
      if(f === 'ice cream') line = 'Oh no! Too hot for ice cream.';
    } else if(P.act === 'put' || P.act === 'pour'){
      if(P.act === 'pour' && !x.pour && !(it && mixed(it) && !it.cook)) return refuse(no('pour', f));
      var spot = P.at === 'fridge' ? (P.prep === 'on' ? 'onfridge' : 'fridge') : P.at === 'oven' ? (P.prep === 'on' ? 'onoven' : 'oven') : P.at;
      if(F[P.at]){   // on the bread, on the pizza, on / in the cake: the food itself is the place
        base = K.items.filter(function(y){ return y.f === P.at && y !== it && !(it && carries(K, it, y.id)); }).pop();
        if(!base){ if(it && K.items.some(function(y){ return y.f === P.at && carries(K, it, y.id); })) it = null; base = add(K, P.at, 1, 'plate'); room(K, 'plate'); if(P.at === 'bread') base.cut = 1; }
        spot = base.id;
      }
      if(it) move(K, it, spot); else fresh(spot);
      if(P.prep === 'in' && F[P.at] && P.act === 'put') it.in = 1;   // what is poured runs over it
      if(P.act === 'pour') it.poured = 1; else if(mixed(it) || P.at !== 'bowl') delete it.poured;
      if(spot === 'fridge'){ K.open = 'fridge'; line = 'Oh! It is cold in there.'; }
      if(spot === 'robot'){ if(P.act === 'pour'){ line = 'Oh no! Now I am wet.'; } else line = 'Hey! I am not a table!'; }
      if((spot === 'oven' || spot === 'onoven' || spot === 'onfridge') && P.act === 'pour') line = 'Oh no! What a mess!';
      snap(P.act);
      if(spot === 'oven' && P.act === 'put' && !(x.nobake && !mixed(it))){ fr[0].tool = 'bake'; hotAll(); snap('bake'); }
    } else if(P.act === 'eat'){
      if(it) move(K, it, 'mouth'); else fresh('mouth');
      line = taste(K, it); snap('eat'); drop(K, it); snap('yum', 0);
    }
    function hotAll(){ family(K, it).forEach(function(y){ y.cook = 1; delete y.wet; delete y.dizzy; }); }
    return { K: K, frames: fr, line: line, id: it.id };
  }

  function partsOf(K, it){ return family(K, it).reduce(function(a, y){ return a.concat(mixed(y) ? [] : [y.f], y.parts || []); }, []); }
  function taste(K, it){
    var all = {}, words; partsOf(K, it).forEach(function(f){ F[f].taste.forEach(function(t){ all[t] = 1; }); });
    if(family(K, it).some(function(y){ return y.wet; })) all.wet = 1;
    if(it.cook){ all.hot = 1; delete all.cold; }
    words = D.TASTES.filter(function(t){ return all[t]; }).slice(0, 2);
    return tasteLine(words);
  }
  function tasteLine(w){ return (w.length > 1 ? 'Hmm! It is ' + w[0] + ' and ' + w[1] : 'Yum! It is ' + w[0]) + '.'; }

  // ---- the orders of a level: "put two egg in bowl", "bake|cook the pizza", "put the banana on|in plate|bowl" ----
  // "a / b" = two ways to do one step ("put the water on plate" or "pour the water in bowl"): the first is the step itself,
  // or = the other ways
  function parse(s){
    var ways = s.split(' / ');
    if(ways.length > 1){ var first = parse(ways[0]); first.or = ways.slice(1).map(parse); return first; }
    var m = s.match(/^(\S+) (the|a|some|two|three) (.+?)(?: ((?:on|in)(?:\|(?:on|in))?|\*) (\S+))?$/), o = { act: m[1].split('|') };
    if(m[1] === 'open'){ o.at = [m[3]]; return o; }
    o.det = m[2]; o.food = m[3].split('|');
    if(m[4]){ o.prep = m[4] === '*' ? null : m[4].split('|'); o.at = m[5] === '*' ? null : m[5].split('|'); o.any = m[4] === '*'; }
    return o;
  }
  function start(R){   // what stands in the kitchen when a round begins
    var K = empty();
    (R.dirty || []).forEach(function(f){ add(K, f, 1, 'counter').dirty = 1; });
    (R.start || []).forEach(function(s){ var m = s.match(/^(.*?)(?: (cut|cook))?$/), it = add(K, m[1], 1, F[m[1]].base ? 'plate' : 'counter'); if(m[2]) it[m[2]] = 1; });
    return K;
  }
  function rank(R, i){ return R.any ? 0 : R.rank ? R.rank[i] : i; }
  // the first word of step S the order does not have yet: { k, w }, or null when the order is that step
  // (of a step with two ways: the way the order has got furthest along)
  function missing(P, S, i, L, K){
    var m = missing1(P, S, i, L, K);
    (S.or || []).forEach(function(A){ var x = m && missing1(P, A, i, L, K); if(m && (!x || ORDER.indexOf(x.k) > ORDER.indexOf(m.k))) m = x; });
    return m;
  }
  function missing1(P, S, i, L, K){
    var k, j, want;
    for(j = 0; j < ORDER.length; j++){
      k = ORDER[j]; want = S[k];
      if(k === 'seq'){ if(L.seq){ want = [i ? 'then' : 'first']; if(P.seq !== want[0]) return { k: k, w: want[0] }; } continue; }
      if(k === 'det'){
        if(!L.det || !S.det || S.det === 'the') continue;
        if(!P.det && must(L)) return { k: k, w: S.det };
        if(count(P, K) !== amount({ det: S.det, food: S.food[0] })) return { k: k, w: S.det };
        continue;
      }
      if(k === 'prep' || k === 'at'){
        if(!S.any && !want) continue;
        if(S.any){ if(!P[k]) return { k: k, w: k === 'prep' ? (P.at ? D.PLACES[P.at][0] : 'on') : (P.prep === 'in' ? 'bowl' : 'plate') }; continue; }
      }
      if(!want) continue;
      if(want.indexOf(P[k]) < 0) return { k: k, w: k === 'at' && P.prep ? want.filter(function(a){ return fits(P.prep, a); })[0] || want[0] : want[0] };   // "in" chosen: the bowl
    }
    return null;
  }
  function count(P, K){ if(P.det && P.det !== 'the') return P.food ? amount(P) : D.NUMS[P.det] || 1; var it = K && P.food && pick(K, P); return it ? it.n : 1; }
  // which open step an order does. left = the steps still to do. → { i: step, with: [steps it does along the way] } · { later: 1 } · null
  function judge(P, R, left, L, K){
    var S = R.steps.map(parse), low = Math.min.apply(null, left.map(function(i){ return rank(R, i); })), later = null, j, i;
    for(j = 0; j < left.length; j++){
      i = left[j];
      // in its place in the row, "first" / "then" is part of the order; anywhere else the order itself is what counts
      if(missing(P, S[i], i, L, K)) { if(L.seq && !missing(P, S[i], i, { det: L.det }, K) && rank(R, i) !== low) later = { later: 1 }; continue; }
      if(rank(R, i) === low) return { i: i, also: [] };
      // "Mix the egg" also puts the egg in the bowl
      var skip = left.filter(function(q){ return rank(R, q) < rank(R, i); });
      if(P.act === 'mix' && skip.every(function(q){ return S[q].at && S[q].at[0] === 'bowl' && S[q].food.indexOf(P.food) >= 0 && (!S[q].det || amount({ det: S[q].det, food: P.food }) === 1); })) return { i: i, also: skip };
      later = { later: 1 };
    }
    return later;
  }

  // ---- where everything stands: x = middle, y = ground, w = width of the 100-wide drawing ----
  var SPOT = {
    plate: { x: 62, y: 87, w: 25, z: 12 }, counter: { x: 101, y: 87, w: 25, z: 12 }, bowl: { x: 140, y: 80, w: 20, z: 7 }, pan: { x: 183, y: 54.4, w: 20, z: 7 },
    oven: { x: 180, y: 91.5, w: 17, z: 5 }, onoven: { x: 166, y: 58, w: 11, z: 7 }, fridge: { x: 20, y: 62, w: 13, z: 5 }, onfridge: { x: 20, y: 31, w: 17, z: 10 }, robot: { x: 101, y: 17, w: 17, z: 10 }, mouth: { x: 101, y: 50, w: 12, z: 13 }
  };
  var ROW = { 1: [[0, 0]], 2: [[-.36, 0], [.36, 0]], 3: [[-.52, 0], [.52, 0], [0, .06]], 4: [[-.5, .16], [.5, .16], [-.26, -.04], [.3, -.04]], 5: [[-.55, .16], [0, .2], [.55, .16], [-.28, -.04], [.28, -.04]] };
  var SHRINK = { 1: 1, 2: .8, 3: .68, 4: .6, 5: .55 };
  function surface(it){   // how high the top of a food is, of its own width
    if(it.f === 'pizza') return .15; if(it.f === 'cake') return it.cut ? .5 : it.cook ? .64 : .42; if(it.f === 'bread') return it.cut ? .17 : .5; return .6;
  }
  function flat(it){ return it.poured || mixed(it); }   // a puddle, a pancake, a soup: lies there instead of standing
  // The scene in the space there is (w × h pixels, the button row on top is not part of it). The kitchen is 200 wide; what a tall
  // screen has to spare goes to the robot (k times its size, standing behind the same counter), a little to the cupboards
  // below (low), and the wall above (up) gets a window and shelves where nothing else stands. Robot: middle 101, feet 84.
  var HAT = 90, EAR = 23, BAR = 54;
  function scene(w, h){
    var u = Math.min(w, (h - BAR) * 200 / 104) / 200, spare = Math.max(0, (h - BAR) / u - 104), low = Math.min(34, spare * .3), up = spare - low;
    var k = Math.max(.9, Math.min(1.75, (84 + up - 2) / HAT)), side = Math.max(0, (w / u - 200) / 2), sx = Math.max(124, 101 + EAR * k + 3), sy = 23 - Math.min(30, up * .35);
    return { u: u, k: k, low: low, up: up, side: side,
      shelf: { x: sx, y: sy, w: 198 - sx, jars: up + sy > 44 ? sy - 27 : null },
      windows: (up >= 46 ? [{ x: 3, y: -up / 2 - 15 }] : []).concat(side >= 56 ? [{ x: -side / 2 - 23, y: 3 }, { x: 177 + side / 2, y: 3 }] : []) };
  }
  function layout(K, only, k){
    var out = [];
    function place(it, x, y, w, z){
      var up = on(K, it.id), ctx = it.at === 'bowl' && flat(it) ? 'bowl' : it.at === 'pan' && flat(it) ? 'pan' : typeof it.at === 'number' && it.poured ? 'top' : flat(it) ? 'flat' : '';
      out.push({ id: it.id, it: it, x: x, y: y, w: w, z: z, ctx: ctx, open: up.filter(function(q){ return !q.in; }).length > 0 });
      var top = up.filter(function(q){ return !q.in && !q.poured; }), s = surface(it) * w * (it.n > 1 ? .62 : 1), hi = 0;
      up.filter(function(q){ return q.in; }).forEach(function(q, i, a){ place(q, x + ROW[Math.min(5, a.length)][i % 5][0] * w * .5, y - s + w * .2, Math.max(3, w * .44), z - 1); });
      up.filter(function(q){ return q.poured; }).forEach(function(q){ place(q, x, y - s + w * .05, w * .8, z + 1); });
      top.forEach(function(q, i, a){
        var r = ROW[Math.min(5, a.length)][i % 5], sc = Math.max(3, w * .56 * SHRINK[Math.min(5, a.length)] * (it.f === 'pizza' ? 1.05 : 1.15));
        place(q, x + r[0] * w * .62, y - s - r[1] * w * .3 + (it.f === 'pizza' ? w * .05 : 0), sc, z + 2 + i); hi = Math.max(hi, sc);
      });
      if(it.f === 'bread' && it.cut && top.length) out.push({ id: it.id + 'lid', lid: 1, it: it, x: x, y: y - s - hi * .52, w: w, z: z + 9 });
    }
    Object.keys(SPOT).forEach(function(at){
      var S = SPOT[at], l = on(K, at), n = Math.min(4, l.length);
      if(only && only !== at) return;
      if(k && (at === 'robot' || at === 'mouth')) S = { x: S.x, y: 84 - (84 - S.y) * k, w: S.w * Math.min(k, 1.3), z: S.z };   // on its head, in its mouth
      l.forEach(function(it, i){
        var r = ROW[n][i % 4], w = S.w * SHRINK[n], x = S.x + r[0] * S.w * (at === 'bowl' || at === 'pan' ? .8 : 1), y = S.y - r[1] * S.w;
        if(at === 'fridge'){ x = S.x + (n > 1 ? (i % 2 ? 7 : -7) : 0); y = S.y + (i > 1 ? 17 : 0); w = S.w; }
        if(flat(it)){ if(at === 'bowl'){ x = S.x; y = 80; w = 31; } if(at === 'pan'){ x = S.x; y = 52.4; w = 29; } if(at === 'plate' || at === 'counter'){ w = S.w * (n > 1 ? .8 : 1.1); } }
        place(it, x, y, w, S.z + (r[1] > .1 ? 0 : 1) + (flat(it) && at !== 'bowl' ? 0 : i ? 1 : 0));
      });
    });
    return out;
  }

  // ---- a dish: what was made last, with everything that belongs to it ----
  function root(K, it){ while(it && typeof it.at === 'number') it = byId(K, it.at); return it; }
  function dish(K, id){
    var it = root(K, byId(K, id)) || K.items.filter(function(y){ return typeof y.at !== 'number'; }).pop(), where, tops;
    if(!it) return null;
    where = it.at === 'bowl' ? 'bowl' : 'plate';
    tops = it.at === 'bowl' || it.at === 'plate' ? on(K, it.at) : [it];
    var N = { items: [], open: '', id: 0 };
    tops.forEach(function(t){ family(K, t).forEach(function(y){ var c = copy(y); delete c.dizzy; if(y === t) c.at = where; N.items.push(c); N.id = Math.max(N.id, c.id); }); });
    if(where === 'plate' && N.items.length && kind(N.items[0]) === 'soup'){ N.items.forEach(function(y){ if(y.at === 'plate') y.at = 'bowl'; }); }
    return N;
  }
  // "Fish and banana cake", "Tomato sandwich", "Water and carrot soup" → the words, first letter big in the text
  function name(N){
    var tops = N.items.filter(function(y){ return typeof y.at !== 'number'; }), base = tops.filter(function(y){ return F[y.f] && F[y.f].base; })[0], m = tops.filter(mixed)[0], end = '', skip = [];
    if(base && base.f !== 'bread'){ end = base.f; skip = [base.f]; }
    else if(base && N.items.some(function(y){ return y.at === base.id; })){ end = 'sandwich'; skip = ['bread']; }
    else if(m && partsOf(N, m).length > 1){ end = { soup: 'soup', batter: m.cook ? 'pancake' : '', salad: 'salad' }[kind(m)]; skip = end === 'soup' ? ['soup'] : []; }
    var foods = []; N.items.forEach(function(y){ (mixed(y) ? [] : [y.f]).concat(y.parts || []).forEach(function(f){ if(foods.indexOf(f) < 0 && skip.indexOf(f) < 0) foods.push(f); }); });
    if(end){ var short = foods.filter(function(f){ return f !== 'water' && f !== 'flour'; }); if(short.length) foods = short; }
    foods = foods.slice(-2);
    var words = foods.length > 1 ? [foods[0], 'and', foods[1]] : foods; if(end) words = words.concat(end);
    return { words: words, text: cap(words.join(' ')) };
  }

  // ---- every clip of the game: [text, file, how it is said for the recording] ----
  function slug(s){ return s.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function short(s){ var h = 5381, i; for(i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0; s = slug(s); return s.length > 56 ? s.slice(0, 48).replace(/-$/, '') + '-' + h.toString(36) : s; }
  function lines(){
    var out = ['Hello, penguin!', 'It is dark in here!', 'Oh no! Now it is wet.', 'Round and round and round!', 'Oh no! Too hot for ice cream.', 'Oh! It is cold in there.', 'Oh no! Now I am wet.', 'Hey! I am not a table!', 'Oh no! What a mess!'].concat(D.THANKS);
    Object.keys(F).forEach(function(f){ var x = F[f]; if(x.nocut) out.push(no('cut', f)); if(x.wash === 'no') out.push(no('wash', f)); if(x.nobake) out.push(no('bake', f)); if(!x.pour) out.push(no('pour', f)); });
    Object.keys(D.PLACES).forEach(function(a){ if(D.OPENS.indexOf(a) < 0) out.push('You cannot open the ' + a + '.'); });
    D.TASTES.forEach(function(a, i){ out.push(tasteLine([a])); D.TASTES.slice(i + 1).forEach(function(b){ out.push(tasteLine([a, b])); }); });
    return out;
  }
  function orders(){   // the verb with every way to say every food it can meet, then the places
    var out = D.OPENS.concat(Object.keys(D.PLACES).filter(function(a){ return D.OPENS.indexOf(a) < 0; })).map(function(a){ return 'open the ' + a; });
    D.ACTS.forEach(function(v){
      if(v === 'open') return;
      Object.keys(F).forEach(function(f){
        var forms = [np(f, 'the')]; if(!F[f].u) forms.push(np(f, 'the', true));
        if(!BARE[v]) ['a', 'some', 'two', 'three'].forEach(function(d){ forms.push(np(f, d)); });
        forms.forEach(function(n){ n = v + ' ' + n; if(out.indexOf(n) < 0) out.push(n); });
      });
    });
    return out;
  }
  function wheres(){ var out = []; Object.keys(D.PLACES).forEach(function(a){ D.PLACES[a].forEach(function(p){ out.push(p + ' the ' + a); }); }); return out; }
  var AUDIO = '/games/robot-chef/audio/';
  // shared clips recorded again: a new address, or a browser keeps the old one (src/data/clipVersions.js; robotChef.test.js compares)
  var CLIP_V = { pizza: 2, bake: 2 };
  function clip(kind, s){
    if(kind === 'word') return D.OWN.indexOf(s) >= 0 || /^the /.test(s) ? AUDIO + 'w-' + slug(s) + '.mp3' : '/audio/' + slug(s) + '.mp3' + (CLIP_V[slug(s)] ? '?v=' + CLIP_V[slug(s)] : '');
    return AUDIO + { say: 'r-', line: 'l-', order: 'o-', where: 'p-' }[kind] + short(s) + '.mp3';
  }
  // the clips an order is spoken with
  function voiceOf(P, K){ return said(P, K).map(function(s){ return D.SEQ.indexOf(s) >= 0 ? clip('word', s) : /^(on|in) the /.test(s) ? clip('where', s) : clip('order', s); }); }
  function jobs(){
    var out = [];
    D.LEVELS.forEach(function(l){ l.rounds.forEach(function(r){ out.push(['say', r.say]); }); });
    lines().forEach(function(s){ out.push(['line', s]); });
    orders().forEach(function(s){ out.push(['order', s]); }); wheres().forEach(function(s){ out.push(['where', s]); });
    D.OWN.concat(Object.keys(D.PLACES).map(function(a){ return 'the ' + a; })).forEach(function(s){ out.push(['word', s]); });
    return out.map(function(j){ return { kind: j[0], text: j[1], file: clip(j[0], j[1]).split('/').pop() }; });
  }

  return { ORDER: ORDER, SPOT: SPOT, scene: scene, np: np, plural: plural, uses: uses, fits: fits, need: need, pieces: pieces, sentence: sentence, tap: tap, empty: empty, copy: copy, pick: pick, run: run, parse: parse, start: start,
    rank: rank, missing: missing, judge: judge, layout: layout, dish: dish, name: name, root: root, byId: byId, family: family, kind: kind, lines: lines, orders: orders, wheres: wheres, clip: clip, voiceOf: voiceOf, jobs: jobs, slug: slug };
})();

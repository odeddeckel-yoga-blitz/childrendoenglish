/* Three Blue Cats: the rules, no page code (src/__tests__/threeBlueCats.test.js runs every order through it).
   An order P = { thing, color, num, size, act, prep, at, auto }. auto = the word the world chose by itself ("under" alone
   needs a place), so tapping that word keeps it instead of switching it off.
   sentence(P)  the English for it · tap(P,k,w,ctx)  what a tapped word does · match / missing  a wish against the order
   compose(P,W,H,top)  where everything stands, in units (game.js: the world is at least 100 × 62 units; top = kept free). */
window.TBC_CORE = (function(){
  'use strict';
  var D = window.TBC_DATA;
  var ORDER = ['thing', 'color', 'num', 'size', 'act', 'prep', 'at'];
  function count(P){ return D.NUMS[P.num] || 1; }
  function inOk(at){ return !!D.PLACES[at].in; }
  function fits(prep, at){ return prep !== 'in' || inOk(at); }

  function sentence(P){
    if(!ORDER.some(function(k){ return P[k]; })) return '';
    var many = count(P) > 1, T = D.THINGS[P.thing] || {}, words = [];   // no thing yet: "A big blue …"
    var an = P.size ? false : P.color ? D.COLORS[P.color].an : T.an;
    words.push(P.num || (an ? 'an' : 'a'));
    if(P.size) words.push(P.size);
    if(P.color) words.push(P.color);
    words.push(!P.thing ? '…' : many ? (T.pl || P.thing + 's') : P.thing);
    if(P.act) words.push(many ? P.act : D.ACTS[P.act]);
    if(P.prep && P.at) words.push(P.prep, 'the', P.at);
    var s = words.join(' ');
    return s.charAt(0).toUpperCase() + s.slice(1) + (P.act ? '.' : '');
  }

  // ctx = { prep: [words on the tray], at: [words on the tray], scene, goal }. The word the world adds by itself is never
  // the one the wish still needs: that would give the answer away.
  function tap(P, k, w, ctx){
    var n = {}, i, goal = ctx.goal || {}; for(i in P) n[i] = P[i];
    var auto = n.auto; delete n.auto;
    var preps = ctx.prep || D.PREPS, places = ctx.at || Object.keys(D.PLACES);
    function choose(list, ok, avoid, like){
      var good = list.filter(ok), other = good.filter(function(x){ return x !== avoid; });
      if(other.length) good = other;
      return good.filter(function(x){ return like && like(x); })[0] || good[0];
    }
    function here(x){ return D.PLACES[x].scene === ctx.scene; }
    if(k === 'thing'){ n.thing = w; if(auto) n.auto = auto; return n; }
    if(P[k] === w && auto !== k){
      delete n[k];
      if(k === 'prep') delete n.at;
      if(k === 'at') delete n.prep;
      return n;
    }
    n[k] = w;
    if(k === 'prep' && (!n.at || !fits(w, n.at))){ n.at = choose(places, function(x){ return fits(w, x); }, goal.at, here); n.auto = 'at'; }
    else if(k === 'at' && (!n.prep || !fits(n.prep, w))){ n.prep = choose(preps, function(x){ return fits(x, w); }, goal.prep); n.auto = 'prep'; }
    else if(auto && auto !== k) n.auto = auto;
    return n;
  }

  // does this word belong to the wish? A wish may take any of several words ("something to eat"): then g holds a list.
  function wants(g, k, w){ return !!g[k] && (g[k] instanceof Array ? g[k].indexOf(w) >= 0 : g[k] === w); }
  // the first word of the wish the world does not show yet: { k, w } or null. "a frog" = one frog, both ways: an order with
  // no number shows one, so it meets a wish for "one" ("Only one egg" after "five" is tapped off again).
  function missing(P, g){
    for(var i = 0; i < ORDER.length; i++){
      var k = ORDER[i], v = k === 'num' && !P.num ? 'one' : P[k];
      if(g[k] ? !wants(g, k, v) : (k === 'num' && count(P) > 1)) return { k: k, w: g[k] instanceof Array ? g[k][0] : g[k] || 'one' };
    }
    return null;
  }
  function match(P, g){ return !missing(P, g); }

  // the words of the order as they can stand in a sentence: cat → cat, cats; fly → fly, flies
  function forms(k, w){ return k === 'thing' ? [w, D.THINGS[w].pl || w + 's'] : k === 'act' ? [w, D.ACTS[w]] : [w]; }
  // the wish cut into pieces, [text, 1 = one of the words that made it come true]
  function pieces(w, P){
    var list = w.k ? [w.k] : [], out = [], at = 0, m, re;
    ORDER.forEach(function(k){ if(P[k] && (w.g[k] || k === 'num')) list = list.concat(forms(k, P[k])); });
    if(P.thing && !P.num && wants(w.g, 'num', 'one')) list.push('one');   // one egg shown without the tile "one"
    if(!list.length) return [[w.en, 0]];
    re = new RegExp('\\b(' + list.sort(function(a, b){ return b.length - a.length; }).join('|') + ')\\b', 'gi');
    while((m = re.exec(w.en))){ if(m.index > at) out.push([w.en.slice(at, m.index), 0]); out.push([m[0], 1]); at = m.index + m[0].length; }
    if(at < w.en.length) out.push([w.en.slice(at), 0]);
    return out;
  }

  // ---- where everything stands. Local units: x from the middle of the place, y up from its ground line. ----
  // w,h = the drawing; top = height of the surface for "on"; tw = its width; gap = free height below it; in* = the inside; rim = the edge
  // the things inside look over.
  var PL = {
    house: { w: 44, h: 40, top: 40, tw: 20, gap: 0, inw: 28, iny: 2, inh: 18 },
    tree: { w: 38, h: 46, top: 43, tw: 20, gap: 12, inw: 30, iny: 16, inh: 22 },
    table: { w: 40, h: 22, top: 22, tw: 38, gap: 17 },
    bed: { w: 54, h: 28, top: 17, tw: 42, gap: 9, inw: 42, rim: 15.5 },
    box: { w: 28, h: 20, top: 20, tw: 26, gap: 0, inw: 23, rim: 13 },
    boat: { w: 52, h: 31, top: 24, tw: 32, gap: 0, inw: 36, rim: 11, deep: 7 },
    island: { w: 62, h: 36, top: 11, tw: 34, gap: 0, deep: 7 }
  };
  var BASE = 19, NUMF = { 1: 1, 2: .95, 3: .85, 4: .76, 5: .7, 10: .56 }, SIZEF = { big: 1.5, small: .62 };
  var LIFT = { fly: .75, jump: .5, dance: .16 };   // how far an action goes up, in its own height

  function rowsOf(n, pile){
    if(pile) return { 1: [1], 2: [2], 3: [3], 4: [3, 1], 5: [3, 2], 10: [5, 3, 2] }[n];
    return n > 5 ? [5, 5] : [n];
  }
  // n things in rows, bottom row first; dx = space between, dy = how much higher the next row is
  function grid(rows, dx, dy, cx, y0){
    var out = [];
    rows.forEach(function(m, r){ for(var i = 0; i < m; i++) out.push({ x: cx + (i - (m - 1) / 2) * dx, y: y0 + r * dy, r: r }); });
    return out;
  }
  function compose(P, W, H, top){
    top = top == null ? 12 : top;
    var n = count(P), s = BASE * NUMF[n] * (SIZEF[P.size] || 1), at = P.prep && P.at ? P.at : null, L = at ? PL[at] : null;
    var sea = at && D.PLACES[at].scene === 'sea', lift = 0, items, z = 7, amp = LIFT[P.act] || 0;
    if(!at){
      var gap = Math.min(s * .98, n > 1 ? (Math.min(W, 130) * .9 - s) / ((n > 5 ? 5 : n) - 1) : s);
      items = grid(rowsOf(n), gap, s * .5, 0, 0).map(function(p){ p.x += p.r * gap * .3; p.z = 8 - p.r; return p; });
    } else if(P.prep === 'on'){
      var rows = rowsOf(n, true), d = Math.min(s * .86, Math.max(L.tw * 1.15 / rows[0], s * .5));
      items = grid(rows, d, s * .72, 0, L.top); items.forEach(function(p){ p.z = 7 - p.r; });
      amp *= .6;
    } else if(P.prep === 'in'){
      var rr = L.inh ? { 1: [1], 2: [2], 3: [3], 4: [2, 2], 5: [3, 2], 10: [5, 5] }[n] : rowsOf(n), room = L.inw / rr[0];
      if(L.inh){ s = Math.min(BASE * 1.15, L.inh * .98 * (rr.length > 1 ? .7 : 1), room * 1.4) * ({ big: 1, small: .5 }[P.size] || .74); }
      else s = Math.min(s, Math.max(room * 1.5, s * .45));
      items = grid(rr, Math.min(s * .95, room), L.inh ? s * .8 : s * .5, 0, L.inh ? L.iny : L.rim - s * .36); items.forEach(function(p){ p.z = 5 - p.r; });
      amp *= L.inh ? .3 : .6;
    } else if(P.prep === 'under'){
      amp *= .35;
      var ur = rowsOf(n), us = s * .95, tall = s * (1 + amp) + (ur.length - 1) * s * .7;
      if(sea) items = grid(ur, us, -s * .8, 0, -L.deep - s * (1.06 + amp));
      else { lift = Math.max(0, tall - L.gap + .5); items = grid(ur, Math.min(us, Math.max(L.w * 1.05 / ur[0], s * .55)), s * .7, 0, 0); }
      items.forEach(function(p){ p.z = 7 - p.r; });
    } else {
      items = [];
      var step = Math.min(s * .8, P.prep === 'behind' ? 9 : s * .8), i, side, j;
      if(P.prep === 'behind'){
        // peeking out on both sides, so every one of them can be seen and counted
        for(i = 0; i < n; i++){
          side = i % 2 ? -1 : 1; j = Math.floor(i / 2);
          items.push({ x: side * ((at === 'tree' ? 6 + s * .4 : L.w * .5 + s * .04) + j * step), y: (sea ? 0 : 4) + (j % 2) * s * .28, z: 2 });
        }
      } else {
        var r2 = n > 3 ? [Math.ceil(n / 2), Math.floor(n / 2)] : [n], x0 = L.w / 2 + s * .55 - (sea ? L.w * .02 : 0);
        r2.forEach(function(m, r){ for(i = 0; i < m; i++) items.push({ x: x0 + (i + r * .4) * step * 1.1, y: r * s * .5, z: 8 - r }); });
      }
      if(sea) items.forEach(function(p){ p.y -= s * .3; });   // half in the water
    }
    items.forEach(function(p){ p.w = s; });

    // fit the whole picture (place and things together) into the free part of the world
    var ground = at ? (sea ? H * .61 : H * .86) : H * .93, x1 = L ? -L.w / 2 : 0, x2 = L ? L.w / 2 : 0, y2 = L ? L.h + lift : 0, y1 = 0;
    items.forEach(function(p){ x1 = Math.min(x1, p.x - s * .56); x2 = Math.max(x2, p.x + s * .56); y2 = Math.max(y2, p.y + s * (1.04 + amp)); y1 = Math.min(y1, p.y); });
    var f = Math.min(at ? 1.3 : 1, (W - 4) / (x2 - x1), (ground - top) / y2, y1 < 0 ? (H - ground - 1) / -y1 : 9);
    var cx = W / 2 - (x1 + x2) / 2 * f;
    return {
      f: f, lift: lift * f, s: s * f, amp: amp,
      place: L ? { at: at, x: cx, y: ground - lift * f + (L.deep || 0) * f, w: L.w * f, h: (L.h + (L.deep || 0)) * f, open: P.prep === 'in' } : null,
      items: items.map(function(p){ return { x: cx + p.x * f, y: ground - p.y * f, w: s * f, z: p.z || z }; }),
      span: L ? [cx - Math.max(-x1, L.w / 2) * f, cx + Math.max(x2, L.w / 2) * f] : null
    };
  }
  // where the places of a scene stand when no order uses them
  var HOME = { garden: [['house', .2, .78, .8], ['tree', .83, .8, .78]], home: [['bed', .22, .8, .72], ['box', .54, .8, .7], ['table', .84, .8, .7]], sea: [['boat', .22, .61, .62], ['island', .76, .61, .66]] };
  function placeAt(at, W, H, top){
    var list = HOME[D.PLACES[at].scene], r = list.filter(function(x){ return x[0] === at; })[0], L = PL[at];
    var f = Math.min(r[3] * Math.min(1.25, W / 100), (H * r[2] - (top == null ? 12 : top)) / L.h);   // whole, below the buttons
    return { at: at, x: W * r[1], y: H * r[2] + (L.deep || 0) * f, w: L.w * f, h: (L.h + (L.deep || 0)) * f };
  }
  return { ORDER: ORDER, PL: PL, count: count, fits: fits, sentence: sentence, tap: tap, wants: wants, missing: missing, match: match, forms: forms, pieces: pieces, compose: compose, placeAt: placeAt,
    placesOf: function(scene){ return HOME[scene].map(function(x){ return x[0]; }); } };
})();

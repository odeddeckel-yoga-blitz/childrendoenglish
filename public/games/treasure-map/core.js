/* Treasure Map: the rules, no page code (src/__tests__/treasureMap.test.js proves them on thousands of maps).
   A map m = { cols, rows, edges, places, pond, start, face, river, hill }: crossings are numbered row by row from the top left,
   edges['3-6'] = 'street' | 'bridge' | 'hill'; every place stands at ONE crossing (up and to the right of it, with a doorstep).
   Directions: 0 up, 1 right, 2 down, 3 left, always as on the page; the map is never mirrored.
   A way is a list of parts: start, go, turn (side at a place), bridge, hill, goto, then, stopat, stopnext, where.
   follow(m, parts)  every walk the words allow. A map is only used when there is exactly one.
   round(spec, seed) a whole round: map, parts, the one path, and the close-up when the treasure is behind / next to … something. */
window.TM_CORE = (function(){
  'use strict';
  var D = window.TM_DATA, DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  var SOLID = Object.keys(D.PLACES).filter(function(p){ return D.PLACES[p].solid; });

  function rng(seed){ var a = seed >>> 0; return function(){ a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function int(r, a, b){ return a + Math.floor(r() * (b - a + 1)); }
  function pick(r, l){ return l[Math.floor(r() * l.length)]; }
  function shuffle(r, l){ l = l.slice(); for(var i = l.length - 1; i > 0; i--){ var j = Math.floor(r() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
  function hash(s){ var h = 2166136261, i; for(i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }

  // ---- the English (and, after a tap, its translation) ----
  function the(p){ return 'the ' + p; }
  function where(w){ return w.prep === 'between' ? 'between the ' + w.p[0] + ' and the ' + w.p[1] : w.prep + ' the ' + w.p[0]; }
  function say(p){
    switch(p.t){
      case 'start': return 'Start at the ' + p.p + '.';
      case 'go': return 'Go straight.';
      case 'turn': return 'Turn ' + p.side + ' at the ' + p.p + '.';
      case 'bridge': return 'Cross the bridge.';
      case 'hill': return 'Go up the hill.';
      case 'goto': return 'Go to the ' + p.p + '.';
      case 'then': return 'Then go to the ' + p.p + '.';
      case 'stopat': return 'Stop at the ' + p.p + '.';
      case 'stopnext': return 'Stop next to the ' + p.p + '.';
      case 'where': return 'The treasure is ' + where(p.w) + '.';
      case 'here': return 'This is ' + where(p.w) + '.';
      case 'is': return 'This is the ' + p.p + '.';
    }
  }
  function es(s){ return s.replace(/\ba el /g, 'al ').replace(/\bde el /g, 'del '); }
  function tr(p, lang){
    var q = p.w ? p.w.p : [p.p], k = lang === 'he' ? 'h' : 's', a = D.PLACES[q[0]] && D.PLACES[q[0]][k], b = D.PLACES[q[1]] && D.PLACES[q[1]][k];
    if(lang === 'he') return {
      start: 'התחילו ליד ' + a + '.', go: 'לכו ישר.', turn: 'פנו ' + (p.side === 'left' ? 'שמאלה' : 'ימינה') + ' ליד ' + a + '.', bridge: 'חצו את הגשר.', hill: 'עלו על הגבעה.',
      goto: 'לכו אל ' + a + '.', then: 'אחר כך לכו אל ' + a + '.', stopat: 'עצרו ליד ' + a + '.', stopnext: 'עצרו ליד ' + a + '.',
      where: 'האוצר ' + (p.w && { 'next to': 'ליד ' + a, behind: 'מאחורי ' + a, 'in front of': 'לפני ' + a, between: 'בין ' + a + ' לבין ' + b }[p.w.prep]) + '.'
    }[p.t];
    return es({
      start: 'Empieza en ' + a + '.', go: 'Sigue recto.', turn: 'Gira a la ' + (p.side === 'left' ? 'izquierda' : 'derecha') + ' en ' + a + '.', bridge: 'Cruza el puente.', hill: 'Sube la colina.',
      goto: 'Ve a ' + a + '.', then: 'Después ve a ' + a + '.', stopat: 'Para en ' + a + '.', stopnext: 'Para junto a ' + a + '.',
      where: 'El tesoro está ' + (p.w && { 'next to': 'junto a ' + a, behind: 'detrás de ' + a, 'in front of': 'delante de ' + a, between: 'entre ' + a + ' y ' + b }[p.w.prep]) + '.'
    }[p.t]);
  }
  function an(w){ return (/^[aeiou]/.test(w) && !/^uni/.test(w) ? 'an ' : 'a ') + w; }
  function found(t){ return 'You found ' + an(t) + '!'; }
  // every sentence the game can show or say (the recordings are made from this list, and the test reads it)
  function sentences(){
    var out = ['Go straight.', 'Cross the bridge.', 'Go up the hill.'];
    Object.keys(D.PLACES).forEach(function(p){
      ['start', 'goto', 'then', 'stopat', 'stopnext', 'is'].forEach(function(t){ out.push(say({ t: t, p: p })); });
      ['left', 'right'].forEach(function(s){ out.push(say({ t: 'turn', side: s, p: p })); });
      if(D.PLACES[p].solid) ['next to', 'behind', 'in front of'].forEach(function(prep){ ['where', 'here'].forEach(function(t){ out.push(say({ t: t, w: { prep: prep, p: [p] } })); }); });
    });
    D.PAIRS.forEach(function(q){ ['where', 'here'].forEach(function(t){ out.push(say({ t: t, w: { prep: 'between', p: q } })); }); });
    D.TREASURES.forEach(function(t){ out.push(found(t)); });
    Object.keys(D.SAY).forEach(function(k){ out.push(D.SAY[k]); });
    return out;
  }
  function words(){ return D.TILES.concat(D.PREPS, SOLID.map(the), D.HANDS); }

  // ---- the map ----
  function key(a, b){ return a < b ? a + '-' + b : b + '-' + a; }
  function ahead(m, n, d){   // the crossing one block on, or -1 where the map ends
    var c = n % m.cols + DX[d], r = Math.floor(n / m.cols) + DY[d];
    return c < 0 || r < 0 || c >= m.cols || r >= m.rows ? -1 : r * m.cols + c;
  }
  function step(m, n, d){ var x = ahead(m, n, d); return x >= 0 && m.edges[key(n, x)] ? x : -1; }   // … and there is a street
  function kindOf(m, a, b){ return m.edges[key(a, b)]; }
  function dirOf(m, a, b){ for(var d = 0; d < 4; d++) if(step(m, a, d) === b) return d; return -1; }
  function rel(face, d){ return ['straight', 'right', 'back', 'left'][(d - face + 4) % 4]; }
  function sideDir(face, side){ return (face + (side === 'left' ? 3 : 1)) % 4; }

  function follow(m, parts){
    var out = [];
    function ray(n, d){ var l = [n], x = n; while((x = step(m, x, d)) >= 0 && x !== m.pond) l.push(x); return l; }
    function go(i, path, d, done){
      var p = parts[i], n = path[path.length - 1];
      function on(more, dir, at){ go(i + 1, path.concat(more), dir, done.concat(at)); }
      if(!p || p.t === 'where'){ out.push({ path: path, done: p ? done.concat(path.length - 1) : done }); return; }
      if(p.t === 'start'){ if(m.places[n] === p.p) on([], d, 0); return; }
      if(p.t === 'go'){ on([], d, path.length); return; }
      ray(n, d).forEach(function(x, k, l){
        var walked = l.slice(1, k + 1), e, y;
        if(p.t === 'turn' && m.places[x] === p.p){ e = sideDir(d, p.side); y = step(m, x, e); if(y >= 0 && y !== m.pond) on(walked.concat(y), e, path.length + k); }
        if((p.t === 'bridge' || p.t === 'hill')) for(e = 0; e < 4; e++){
          y = step(m, x, e); if(y < 0 || kindOf(m, x, y) !== p.t || (e + 2) % 4 === d || (p.t === 'hill' && e !== 0)) continue;
          on(walked.concat(y), e, path.length + k);
        }
        if((p.t === 'stopat' || p.t === 'stopnext') && m.places[x] === p.p && path.length + k > 1) on(walked, d, path.length + k - 1);
      });
    }
    go(0, [m.start], m.face, []);
    return out;
  }
  function shortest(m, a, b){   // for "Go to the …": the pirate finds the way himself
    var from = {}, q = [a], n, d, x; from[a] = -1;
    while(q.length){
      n = q.shift(); if(n === b) break;
      for(d = 0; d < 4; d++){ x = step(m, n, d); if(x >= 0 && x !== m.pond && from[x] === undefined){ from[x] = n; q.push(x); } }
    }
    if(from[b] === undefined) return null;
    for(var l = [b]; from[l[0]] !== -1;) l.unshift(from[l[0]]);
    return l;
  }
  function connected(m){
    var seen = {}, q = [m.start], n = 1, d, x, c; seen[m.start] = 1;
    while(q.length){ c = q.shift(); for(d = 0; d < 4; d++){ x = step(m, c, d); if(x >= 0 && !seen[x]){ seen[x] = 1; n++; if(x !== m.pond) q.push(x); } } }
    return n === m.cols * m.rows;
  }

  // ---- making a map: the way first, then a town around it ----
  // ops of each kind: numbers = so many blocks on; L / R = turn; BL / BR / BF = the bridge is here, to the left, to the right or straight on; H = the hill is here, up
  function plan(kind, side, r){
    var s = side || pick(r, ['left', 'right']), o = s === 'left' ? 'right' : 'left', S = s === 'left' ? 'L' : 'R', O = o === 'left' ? 'L' : 'R', left = s === 'left';
    var mid = 1, c3 = 3, c4 = 4;
    switch(kind){
      case 'straight': return { cols: c3, start: [int(r, 0, 2), 3], face: 0, ops: [2] };
      case 'bridge': return { cols: c3, start: [mid, 3], face: 0, ops: [int(r, 1, 2), left ? 'BL' : 'BR'] };
      case 'hill': return { cols: c3, start: [int(r, 0, 2), 3], face: 0, ops: [int(r, 1, 2), 'H'] };
      case 'bridgehill': return { cols: c3, start: [mid, 3], face: 0, ops: [int(r, 1, 2), left ? 'BL' : 'BR', 'H'] };
      case 'turn': return { cols: c3, start: [mid, 3], face: 0, ops: [int(r, 1, 3), S, 1] };
      case 'side': return { cols: c4, start: [left ? 0 : 3, int(r, 1, 2)], face: left ? 1 : 3, ops: [int(r, 1, 2), S, 1] };
      case 'turn2': return { cols: c4, start: [int(r, 1, 2), 3], face: 0, ops: [int(r, 1, 2), S, 1, O, 1] };
      case 'down': return { cols: c3, start: [mid, 0], face: 2, ops: [int(r, 1, 3), S, 1] };
      case 'down2': return r() < .5 ? { cols: c4, start: [int(r, 1, 2), 3], face: 0, ops: [int(r, 1, 2), S, 1, S, 1] } : { cols: c4, start: [int(r, 1, 2), 0], face: 2, ops: [int(r, 1, 2), S, 1, r() < .5 ? 'L' : 'R', 1] };
      case 'turnbridge': return { cols: c4, start: [left ? int(r, 2, 3) : int(r, 0, 1), 3], face: 0, ops: [int(r, 1, 3), S, 1, 'BF'] };
    }
  }
  function build(spec, r){
    var pl = plan(spec.k, spec.side, r), m = { cols: pl.cols, rows: 4, edges: {}, places: {}, pond: -1, face: pl.face, river: null, hill: null }, n, d, i, x, k;
    var N = m.cols * m.rows; m.start = pl.start[1] * m.cols + pl.start[0];
    for(n = 0; n < N; n++) [1, 2].forEach(function(e){ var y = ahead(m, n, e); if(y >= 0) m.edges[key(n, y)] = 'street'; });
    var path = [m.start], face = m.face, parts = [], turns = [], keep = {}, needs = {}, last = null;
    function here(){ return path[path.length - 1]; }
    function move(t){ var y = ahead(m, here(), face); if(y < 0) return false; if(t) m.edges[key(here(), y)] = t; keep[key(here(), y)] = 1; path.push(y); return true; }
    for(i = 0; i < pl.ops.length; i++){
      var o = pl.ops[i];
      if(typeof o === 'number'){ if(i === 0) parts.push({ t: 'go' }); for(k = 0; k < o - (last ? 1 : 0); k++) if(!move()) return null; last = null; }
      else if(o === 'L' || o === 'R'){ var side = o === 'L' ? 'left' : 'right'; last = { n: here(), from: face, side: side }; turns.push(last); needs[here()] = 1; parts.push({ t: 'turn', side: side, at: here() }); face = sideDir(face, side); if(!move()) return null; }
      else if(o === 'H'){ m.hill = { from: here() }; face = 0; if(!move('hill')) return null; m.hill.to = here(); parts.push({ t: 'hill' }); last = null; }
      else {
        if(o !== 'BF') face = sideDir(face, o === 'BL' ? 'left' : 'right');
        if(!move('bridge')) return null;
        var b = here(), a = path[path.length - 2]; m.river = { from: Math.min(a, b), to: Math.max(a, b), upright: Math.abs(a - b) === 1 }; parts.push({ t: 'bridge' }); last = null;
      }
    }
    var end = here(), used = {}; path.forEach(function(x){ used[x] = (used[x] || 0) + 1; });
    if(Object.keys(used).length !== path.length) return null;
    // the river runs through the whole island: only the bridge crosses it. The top of the hill is reached by the hill only.
    if(m.river) for(k in m.edges){ var ab = k.split('-').map(Number); if(m.edges[k] !== 'bridge' && (ab[1] - ab[0] === 1) === m.river.upright && (m.river.upright ? ab[0] % m.cols === m.river.from % m.cols : Math.floor(ab[0] / m.cols) === Math.floor(m.river.from / m.cols))) delete m.edges[k]; }
    if(m.hill) for(d = 0; d < 4; d++){ x = step(m, m.hill.to, d); if(x >= 0 && x !== m.hill.from) delete m.edges[key(m.hill.to, x)]; }
    for(i = 1; i < path.length; i++) if(!kindOf(m, path[i - 1], path[i])) return null;
    // at the last turn the other side has the same place too: only left or right tells them apart
    var lt = turns[turns.length - 1], twin = -1, tw = [];
    if(lt && !m.river){ x = lt.n; d = (sideDir(lt.from, lt.side) + 2) % 4; while((x = step(m, x, d)) >= 0 && !used[x]){ tw.push(x); keep[key(tw.length > 1 ? tw[tw.length - 2] : lt.n, x)] = 1; } if(tw.length) twin = pick(r, tw); }
    if(spec.m === 'a' && lt && !m.river && twin < 0) return null;
    // a pond at the end of a street, best where a child who does not turn (or does not stop) walks into it
    var traps = turns.map(function(t){ return step(m, t.n, t.from); }).concat(step(m, end, face)).filter(function(x){ return x >= 0; });
    var free = []; for(n = 0; n < N; n++) if(!used[n] && n !== twin && !(m.hill && n === m.hill.to) && tw.indexOf(n) < 0) free.push(n);
    traps = traps.filter(function(x){ return free.indexOf(x) >= 0; }); m.pond = traps.length && r() < .75 ? pick(r, traps) : free.length ? pick(r, free) : -1;
    if(!connected(m)) m.pond = -1;
    traps.forEach(function(x){ turns.concat({ n: end }).forEach(function(t){ keep[key(t.n, x)] = 1; }); });
    shuffle(r, Object.keys(m.edges)).forEach(function(k){ if(keep[k] || r() < .6) return; var t = m.edges[k]; delete m.edges[k]; if(!connected(m)) m.edges[k] = t; });
    if(!connected(m)) return null;

    // the places: all different, but for the twin
    var names = shuffle(r, Object.keys(D.PLACES)), target;
    function take(ok){ for(var j = 0; j < names.length; j++) if(!ok || ok(names[j])) return names.splice(j, 1)[0]; }
    target = take(function(p){ return (twin < 0 || spec.m === 'b' || D.TWICE.indexOf(p) >= 0) && (!spec.look || D.PLACES[p].solid); });
    m.places[end] = target; if(twin >= 0 && spec.m === 'a') m.places[twin] = target;
    m.places[m.start] = take();
    Object.keys(needs).forEach(function(x){ m.places[x] = take(); });
    var want = m.cols === 3 ? 7 : 9, open = []; for(n = 0; n < N; n++) if(!m.places[n] && n !== m.pond) open.push(n);
    open = shuffle(r, open);
    // the goal on both sides of the last turn must not be the only place drawn twice (a child would walk to the pair without
    // the English): another place of TWICE stands twice too, where no direction names it
    if(twin >= 0 && spec.m === 'a'){
      var also = take(function(p){ return D.TWICE.indexOf(p) >= 0; });
      if(!also || open.length < 2) return null;
      open.splice(0, 2).forEach(function(x){ m.places[x] = also; });
    }
    open.slice(0, Math.max(0, want - Object.keys(m.places).length)).forEach(function(x){ if(names.length) m.places[x] = names.pop(); });
    parts.forEach(function(p){ if(p.t === 'turn'){ p.p = m.places[p.at]; delete p.at; } });
    parts = [{ t: 'start', p: m.places[m.start] }].concat(parts, { t: r() < .5 ? 'stopat' : 'stopnext', p: target });
    return finish(m, parts, path);
  }
  function finish(m, parts, path){
    var all = follow(m, parts);
    return all.length === 1 && all[0].path.join() === path.join() ? { map: m, parts: parts, path: path, done: all[0].done } : null;
  }
  // level 1 and 2: "Go to the school." The pirate knows the way; the child has to know the word.
  function town(spec, r){
    var m = { cols: 3, rows: 4, edges: {}, places: {}, pond: -1, face: 0, river: null, hill: null, start: 7 }, n;
    for(n = 0; n < 12; n++) [1, 2].forEach(function(e){ var y = ahead(m, n, e); if(y >= 0) m.edges[key(n, y)] = 'street'; });
    m.pond = pick(r, [0, 2, 9, 11, 1]);
    shuffle(r, Object.keys(m.edges)).forEach(function(k){ if(r() < .55) return; delete m.edges[k]; if(!connected(m)) m.edges[k] = 'street'; });
    var ok = function(p){ return (!spec.easy || D.EASY.indexOf(p) >= 0) && (!spec.look || D.PLACES[p].solid); };
    var names = shuffle(r, Object.keys(D.PLACES)), one = names.filter(ok)[0], rest = names.filter(function(p){ return p !== one; }), two = rest[0];
    if(spec.easy) rest = rest.filter(ok);
    var spots = shuffle(r, [0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11].filter(function(x){ return x !== m.pond; }));
    m.places[spots[0]] = one; rest.slice(0, spec.easy ? 4 : 6).forEach(function(p, i){ m.places[spots[i + 1]] = p; });
    var parts = spec.k === 'goto2' ? [{ t: 'goto', p: one }, { t: 'then', p: two }] : [{ t: spec.k, p: one }];
    var path = shortest(m, m.start, spots[0]), done = [path.length - 1];
    if(spec.k === 'goto2'){ path = path.concat(shortest(m, spots[0], spots[1]).slice(1)); done.push(path.length - 1); }
    if(done[0] < 1 || done[0] > 5 || path.length > 9) return null;
    return { map: m, parts: parts, path: path, done: done };
  }
  // the close-up: two places side by side, four closed chests (or one chest in sight, when the child tells)
  function scene(prep, r, place, twoOf){
    if(prep === '*') prep = pick(r, D.PREPS);
    var q = pick(r, D.PAIRS.filter(function(x){ return !place || x.indexOf(place) >= 0; })), ab = r() < .5 ? q.slice() : [q[1], q[0]], p = place || pick(r, q), o = q[0] === p ? q[1] : q[0];
    var goal = prep === 'between' ? { prep: prep, p: q } : { prep: prep, p: [p] }, others = D.PREPS.filter(function(x){ return x !== 'between' && x !== prep; }), l;
    // a chest between the two is also next to each of them, so "next to" is never asked when one stands there
    if(prep === 'between') l = [{ prep: 'next to', p: [o] }, { prep: 'behind', p: [p] }, { prep: 'in front of', p: [pick(r, q)] }];
    else l = [{ prep: prep, p: [o] }].concat(others.map(function(x){ return { prep: x, p: [p] }; }));
    return { ab: ab, goal: goal, spots: twoOf ? [goal] : shuffle(r, [goal].concat(l)) };
  }
  function round(spec, seed){
    for(var i = 0; i < 400; i++){
      var r = rng(hash(seed + '/' + i)), o;
      if(spec.k === 'look'){ o = { map: null, parts: [], path: [], done: [] }; o.scene = scene(spec.look, r, null, true); }
      else {
        o = plan(spec.k, spec.side, r) ? build(spec, r) : town(spec, r);
        if(!o) continue;
        if(spec.look){
          var last = o.parts[o.parts.length - 1]; o.scene = scene(spec.look, r, last.p, spec.m === 'b');
          if(spec.m === 'a') o.parts.push({ t: 'where', w: o.scene.goal });
        }
      }
      o.spec = spec; o.m = spec.m; return o;
    }
    throw new Error('no map: ' + JSON.stringify(spec) + ' ' + seed);
  }
  // what the child told in the close-up: is the treasure there? A chest between two places is also next to each of them.
  function looksRight(told, goal){
    if(told.prep === 'between') return goal.prep === 'between';
    return goal.prep === told.prep ? goal.p[0] === told.p[0] : goal.prep === 'between' && told.prep === 'next to';
  }
  // the tiles that take the pirate from here to the treasure, for help and for the tests: always a shortest way of telling it
  function tell(m, n, face, end, tiles){
    var q = [{ n: n, f: face, l: [] }], seen = {}, s, i, c;
    while(q.length){
      s = q.shift(); if(s.n === end) return s.l.concat('stop');
      if(seen[s.n + '/' + s.f]) continue; seen[s.n + '/' + s.f] = 1;
      for(i = 0; i < tiles.length; i++){ c = obey(m, s.n, s.f, tiles[i]); if(!c.ok || c.n === m.pond || tiles[i] === 'stop') continue; q.push({ n: c.n, f: c.f, l: s.l.concat(tiles[i]) }); }
    }
    return null;
  }
  // one tile, exactly as told: { ok, n, f } or { ok: false, why }
  function obey(m, n, f, w){
    var d, x;
    if(w === 'turn left' || w === 'turn right') return { ok: true, n: n, f: sideDir(f, w.slice(5)) };
    if(w === 'stop') return { ok: true, n: n, f: f };
    if(w === 'go straight'){ x = step(m, n, f); return x < 0 ? { ok: false, n: n, f: f, why: 'noStreet' } : { ok: true, n: x, f: f }; }
    for(d = 0; d < 4; d++){ x = step(m, n, d); if(x >= 0 && kindOf(m, n, x) === (w === 'cross the bridge' ? 'bridge' : 'hill') && (w === 'cross the bridge' || d === 0)) return { ok: true, n: x, f: d }; }
    return { ok: false, n: n, f: f, why: w === 'cross the bridge' ? 'noBridge' : 'noHill' };
  }
  function tiles(o){
    var k = o.spec.k, turns = ['straight', 'bridge', 'hill', 'bridgehill'].indexOf(k) < 0;
    return D.TILES.filter(function(t){ return (t.indexOf('turn') < 0 || turns) && (t !== 'cross the bridge' || !turns || o.map.river) && (t !== 'go up the hill' || !turns || o.map.hill); });
  }
  return { say: say, tr: tr, where: where, found: found, sentences: sentences, words: words, the: the, follow: follow, shortest: shortest, step: step, kindOf: kindOf, dirOf: dirOf, rel: rel, sideDir: sideDir,
    round: round, scene: scene, looksRight: looksRight, obey: obey, tell: tell, tiles: tiles, rng: rng, hash: hash, DX: DX, DY: DY, key: key, SOLID: SOLID };
})();

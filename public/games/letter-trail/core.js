/* Letter Trail: the rules, no page code. Three parts, all of them run by tests without a browser:
     the letters   letter(ch) → the strokes of data.js as points; follow() leads a finger along them (the trace step)
     the reader    judge(ch, strokes) → is what the child wrote this letter? (the steps without a path)
     the tasks     deal / look / tap, the contract of tools/next-game/check.mjs. They play the game WITHOUT drawing: every
                   letter is a row of dots to press in the order of the pencil. That is what a keyboard does, and a hand that
                   cannot draw. Drawing goes through pass() and miss() and ends in the same places.
   A task (one leaf of the path) is a list of steps, each one letter:
     trace  path, start dots and arrows: the finger leads          dot   only the start dot
     copy   empty lines, the letter printed beside the picture     mem   from memory: heard, a picture, a gap
   Nothing is lost anywhere. In dot and copy a second "not yet" brings the path back. In mem a second one puts a trace step
   in front; if that happens once more the letter is taken with its path and goes on the shaky list, so nobody is held. */
window.CDE_RULES = (function(){
  'use strict';
  var D = window.CDE_DATA;

  // ---------- the letters as points ----------
  var STEP = 4;   // a point every 4 units at most
  function far(a, b){ var x = a[0] - b[0], y = a[1] - b[1]; return Math.sqrt(x * x + y * y); }
  function line(out, x, y){ var a = out[out.length - 1], n = Math.max(1, Math.ceil(far(a, [x, y]) / STEP)), i; for(i = 1; i <= n; i++) out.push([a[0] + (x - a[0]) * i / n, a[1] + (y - a[1]) * i / n]); }
  function stroke(text){
    var out = [], dot = false;
    text.replace(/([MLAQD])([^MLAQD]*)/g, function(_, c, rest){
      var n = rest.split(/[ ,]+/).filter(Boolean).map(Number), i, k, a, t, p;
      if(c === 'M' || c === 'D'){ out.push([n[0], n[1]]); dot = c === 'D'; }
      else if(c === 'L') line(out, n[0], n[1]);
      else if(c === 'A'){
        k = Math.max(2, Math.ceil(Math.abs(n[5] - n[4]) * Math.PI / 180 * Math.max(n[2], n[3]) / STEP));
        for(i = 0; i <= k; i++){
          a = (n[4] + (n[5] - n[4]) * i / k) * Math.PI / 180; p = [n[0] + n[2] * Math.cos(a), n[1] + n[3] * Math.sin(a)];
          if(i || !out.length) out.push(p); else if(far(out[out.length - 1], p) > 0.5) line(out, p[0], p[1]);
        }
      } else { p = out[out.length - 1].slice(); for(i = 1; i <= 12; i++){ t = i / 12; out.push([(1 - t) * (1 - t) * p[0] + 2 * t * (1 - t) * n[0] + t * t * n[2], (1 - t) * (1 - t) * p[1] + 2 * t * (1 - t) * n[1] + t * t * n[3]]); } }
    });
    return { p: out, dot: dot };
  }
  function box(points){ var b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }; points.forEach(function(p){ b.x0 = Math.min(b.x0, p[0]); b.x1 = Math.max(b.x1, p[0]); b.y0 = Math.min(b.y0, p[1]); b.y1 = Math.max(b.y1, p[1]); }); return b; }
  function length(p){ var n = 0, i; for(i = 1; i < p.length; i++) n += far(p[i - 1], p[i]); return n; }
  function form(texts){ var s = texts.map(stroke); return { s: s, box: box([].concat.apply([], s.map(function(x){ return x.p; }))) }; }
  var made = {};
  function letter(ch){ return made[ch] || (made[ch] = form(D.LETTERS[ch])); }
  // the pad is 360 units wide and a letter stands in its middle: ox(ch) is added to every x of the letter
  var WIDE = 360;
  function ox(ch){ var b = letter(ch).box; return Math.round((WIDE - (b.x0 + b.x1)) / 2); }
  // every form of a letter that counts as right: the one that is shown, the other school forms, and (any) other places to begin a round letter
  function forms(ch, any){ return [letter(ch)].concat((D.ALSO[ch] || []).concat(any && D.ANY[ch] || []).map(function(t, i){ return made[ch + i] || (made[ch + i] = form(t)); })); }

  // ---------- the trace step: a finger leads along the path ----------
  // tr = { ch, s: the stroke being written, k: how far along it, at: where the finger was when the trail last moved on }.
  // The trail moves on only when the finger MOVES, the way the stroke goes, and is near the next few points of the path: never
  // further ahead than LOOK points, and a stroke begins at its start. So a touch moves nothing, a stroke cannot be taken from its
  // far end, and writing it backwards gets nowhere: this step is there to teach the direction. Away from the path nothing
  // happens: what is written stays, and a lifted finger (lift) goes on from there.
  var LOOK = 5, FIRST = 3, MOVED = 3, TAIL = 12;
  function tracer(ch){ return { ch: ch, s: 0, k: 0, at: null }; }
  function lift(tr){ tr.at = null; }
  function follow(tr, x, y, tol){
    var all = letter(tr.ch).s, st = all[tr.s], here = [x, y], j, best = -1, p, d, v, dl;
    if(!st) return false;
    p = st.p;
    if(st.dot){ if(far(p[0], here) > tol * 1.3) return false; tr.s++; tr.k = 0; tr.at = here; return true; }
    if(!tr.at){ tr.at = here; return tr.k === 0 && far(p[0], here) <= tol; }   // the finger has come down: on the start dot or not, nothing is written yet
    if(tr.k === 0 && far(p[0], here) <= tol && far(p[0], tr.at) > tol){ tr.at = here; return true; }   // it has slid on to the start of the next stroke: the same as coming down there
    d = [x - tr.at[0], y - tr.at[1]]; dl = Math.sqrt(d[0] * d[0] + d[1] * d[1]);
    if(dl < MOVED) return false;
    if(dl > TAIL){ tr.at = [x - d[0] * TAIL / dl, y - d[1] * TAIL / dl]; d = [x - tr.at[0], y - tr.at[1]]; dl = TAIL; }   // the direction of the last 12 units of movement
    for(j = tr.k + 1; j <= Math.min(p.length - 1, tr.k + (tr.k ? LOOK : FIRST)); j++){
      if(far(p[j], here) > tol) continue;
      v = [p[j][0] - p[tr.k][0], p[j][1] - p[tr.k][1]];
      if(d[0] * v[0] + d[1] * v[1] > 0.5 * dl * Math.sqrt(v[0] * v[0] + v[1] * v[1])) best = j;
    }
    if(best < 0) return false;
    tr.k = best;
    if(tr.k >= p.length - 2){ tr.s++; tr.k = 0; }
    return true;
  }
  function traced(tr){ return tr.s >= letter(tr.ch).s.length; }
  // The finger went from a to b along the stroke that is to be written, but against its direction (a bar from right to left,
  // a line from the bottom up, a round letter with the clock). Looked at on the piece that comes next, then on the whole stroke.
  function against(tr, a, b, tol){
    var st = letter(tr.ch).s[tr.s], p, end, i, m = -1, best = 1e9, f, t, d;
    if(!st || st.dot || far(a, b) < 25) return false;
    p = st.p; end = piece(tr.ch, tr.s, tr.k);
    for(i = tr.k; i <= end; i++){ f = far(p[i], b); if(f < best){ best = f; m = i; } }
    if(best > tol){ best = 1e9; for(i = 0; i < p.length; i++){ f = far(p[i], b); if(f < best){ best = f; m = i; } } }
    if(best > tol) return false;
    for(i = 0, f = 1e9; i < p.length; i++) f = Math.min(f, far(p[i], a));
    if(f > tol) return false;
    t = [p[Math.min(m + 2, p.length - 1)][0] - p[Math.max(m - 2, 0)][0], p[Math.min(m + 2, p.length - 1)][1] - p[Math.max(m - 2, 0)][1]]; d = [b[0] - a[0], b[1] - a[1]];
    return d[0] * t[0] + d[1] * t[1] < -0.5 * far(a, b) * Math.sqrt(t[0] * t[0] + t[1] * t[1]);
  }

  // ---------- the reader ----------
  // Everything written is joined into ONE line in the order it was written (a lifted pencil becomes a straight link, so
  // "b" with or without lifting is the same), brought to one size, and compared with the model point by point, in order,
  // with some give in time. Size, place and speed do not count; slant is tried five ways. The same is done with the
  // model's strokes turned round and in another order, and with every other letter: what is nearest decides.
  var N = 48, BAND = 12, TURN = 0.3, SLANT = [0, -0.16, 0.16, -0.32, 0.32];
  var OK = 0.2, FAR = 0.45, NEARER = 0.02, DOT = 0.15, TWIN = 0.05;
  // OK: how far from the model still is the letter (0 = the model itself; a scribble is about 0.5). NEARER: by how much another
  // reading must be nearer before it is believed. DOT: a stroke smaller than this share of the letter is a dot.
  function resample(p, n){
    var total = length(p), out = [], i = 1, at = 0, want, seg, k, t;
    if(!total) return p.length ? Array.from({ length: n }, function(){ return p[0].slice(); }) : [];
    for(k = 0; k < n; k++){
      want = total * k / (n - 1);
      while(i < p.length - 1 && at + far(p[i - 1], p[i]) < want){ at += far(p[i - 1], p[i]); i++; }
      seg = far(p[i - 1], p[i]) || 1; t = Math.min(1, Math.max(0, (want - at) / seg));
      out.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]);
    }
    return out;
  }
  function shape(path){
    var r = resample(path, N), b = box(r), s = Math.max(b.x1 - b.x0, b.y1 - b.y0) || 1, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
    var q = r.map(function(p){ return [(p[0] - cx) / s, (p[1] - cy) / s]; });
    var t = q.map(function(p, i){ var a = q[Math.max(0, i - 1)], c = q[Math.min(N - 1, i + 1)], d = far(a, c); return d > 1e-6 ? [(c[0] - a[0]) / d, (c[1] - a[1]) / d] : [0, 0]; });
    return { q: q, t: t };
  }
  function apart(A, B){   // how far two shapes are: 0 = the same line
    var prev = new Float64Array(N).fill(1e9), cur = new Float64Array(N), i, j, c, lo, hi, m;
    for(i = 0; i < N; i++){
      cur.fill(1e9); lo = Math.max(0, i - BAND); hi = Math.min(N - 1, i + BAND);
      for(j = lo; j <= hi; j++){
        c = far(A.q[i], B.q[j]) + TURN * (1 - (A.t[i][0] * B.t[j][0] + A.t[i][1] * B.t[j][1])) / 2;
        m = i === 0 && j === 0 ? 0 : Math.min(prev[j], j ? cur[j - 1] : 1e9, j ? prev[j - 1] : 1e9);
        cur[j] = c + m;
      }
      prev.set(cur);
    }
    return prev[N - 1] / N;
  }
  function join(strokes){ return [].concat.apply([], strokes); }
  function points(f){ return f.s.map(function(s){ return s.p; }); }
  // the same strokes written the wrong way: one long stroke turned round, all of them turned round, two swapped
  function wrongWays(f){
    var s = points(f), out = [], size = Math.max(f.box.x1 - f.box.x0, f.box.y1 - f.box.y0), long = s.map(function(p){ return length(p) >= 0.25 * size; }), i, c;
    var back = function(p){ return p.slice().reverse(); };
    for(i = 0; i < s.length; i++) if(long[i]){ c = s.slice(); c[i] = back(c[i]); out.push({ why: 'direction', path: join(c) }); }
    if(s.filter(function(p, k){ return long[k]; }).length > 1) out.push({ why: 'direction', path: join(s.map(function(p, k){ return long[k] ? back(p) : p; })) });
    for(i = 0; i + 1 < s.length; i++){ c = s.slice(); c[i] = s[i + 1]; c[i + 1] = s[i]; out.push({ why: 'order', path: join(c) }); }
    if(s.length > 2) out.push({ why: 'order', path: join(s.slice().reverse()) });
    return out;
  }
  var models = null;
  function build(){
    models = {};
    Object.keys(D.LETTERS).forEach(function(ch){
      var f = forms(ch, true), named = forms(ch).length;
      models[ch] = {
        right: f.map(function(x){ return shape(join(points(x))); }),
        named: named,   // the first forms: those by which the letter is recognised when ANOTHER letter was asked
        wrong: [].concat.apply([], f.map(wrongWays)).map(function(w){ return { why: w.why, shape: shape(w.path) }; }),
        bare: f[0].s.some(function(s){ return s.dot; }) ? shape(join(points(f[0]).filter(function(p, i){ return !f[0].s[i].dot; }))) : null,
        pic: f.map(function(x){ return cloud(points(x)); })
      };
    });
    // letters that are one shape: the two cases of a letter, and what comes out the same after sizing (l and the plain I)
    Object.keys(models).forEach(function(a){
      models[a].twins = Object.keys(models).filter(function(b){
        return b !== a && (b.toLowerCase() === a.toLowerCase() || models[a].right.slice(0, models[a].named).some(function(x){ return models[b].right.slice(0, models[b].named).some(function(y){ return apart(x, y) < TWIN; }); }));
      });
    });
  }
  function smooth(p, step){
    var n = Math.max(2, Math.round(length(p) / step) + 1), r = resample(p, n), pass, i, o;
    for(pass = 0; pass < 2 && r.length > 2; pass++){ o = r.map(function(q){ return q.slice(); }); for(i = 1; i < r.length - 1; i++){ r[i] = [(o[i - 1][0] + 2 * o[i][0] + o[i + 1][0]) / 4, (o[i - 1][1] + 2 * o[i][1] + o[i + 1][1]) / 4]; } }
    return r;
  }
  // what was written, made ready: a small stroke becomes a dot, the others are smoothed. null = only a touch.
  function ready(strokes, min){
    var list = strokes.filter(function(s){ return s.length; }), all = join(list), b, size, dots = 0, ext = [], raw;
    if(!all.length) return null;
    b = box(all); size = Math.max(b.x1 - b.x0, b.y1 - b.y0);
    if(size < (min || 14)) return null;
    raw = list.map(function(s, i){
      var sb = box(s); ext[i] = Math.max(sb.x1 - sb.x0, sb.y1 - sb.y0);
      if(ext[i] < DOT * size && list.length > 1){ dots++; return [[(sb.x0 + sb.x1) / 2, (sb.y0 + sb.y1) / 2]]; }
      return smooth(s, size / 50);
    });
    return { list: list, raw: raw, ext: ext, dots: dots, size: size, b: b,
      kid: SLANT.map(function(k){ return shape(join(raw).map(function(p){ return [p[0] + k * (p[1] - b.y0), p[1]]; })); }) };
  }
  // upright first; what is far off upright is not looked at slanted
  function nearness(P){ return function(m){ var best = apart(P.kid[0], m), j; if(best > FAR) return best; for(j = 1; j < P.kid.length; j++) best = Math.min(best, apart(P.kid[j], m)); return best; }; }
  function read(ch, P){
    var M = models[ch], near = nearness(P), cf, ca, co, like = '', why = '', o, i, v, bare;
    cf = Math.min.apply(null, M.right.map(near));
    ca = 1e9; for(i = 0; i < M.wrong.length; i++){ v = near(M.wrong[i].shape); if(v < ca){ ca = v; why = M.wrong[i].why; } }
    co = 1e9; for(o in models) if(o !== ch && M.twins.indexOf(o) < 0){ v = Math.min.apply(null, models[o].right.slice(0, models[o].named).map(near)); if(v < co){ co = v; like = o; } }
    if(M.bare && !P.dots){ bare = near(M.bare); if(bare <= OK && bare < cf) return { ok: false, why: 'dot', like: '', cost: cf, co: co }; }
    if(cf <= Math.min(ca, co) + NEARER) return cf <= OK ? { ok: true, why: '', like: '', cost: cf, co: co } : { ok: false, why: 'unclear', like: '', cost: cf, co: co };
    if(co < ca) return co <= OK ? { ok: false, why: 'other', like: like, cost: cf, co: co } : { ok: false, why: 'unclear', like: '', cost: cf, co: co };
    return ca <= OK ? { ok: false, why: why, like: '', cost: cf, co: co } : { ok: false, why: 'unclear', like: '', cost: cf, co: co };
  }
  // The finished PICTURE, whatever the order and the direction it was written in: points along the ink, brought to one size.
  var CLOUD = 40, SEEN = 0.075;
  function cloud(strokes){
    var total = 0, pts = [], b, s, cx, cy;
    strokes.forEach(function(p){ total += length(p); });
    strokes.forEach(function(p){ var n = total ? Math.max(1, Math.round(CLOUD * length(p) / total)) : 1; if(length(p) < 1){ pts.push(p[0]); return; } resample(p, n + 1).forEach(function(q){ pts.push(q); }); });
    b = box(pts); s = Math.max(b.x1 - b.x0, b.y1 - b.y0) || 1; cx = (b.x0 + b.x1) / 2; cy = (b.y0 + b.y1) / 2;
    return pts.map(function(q){ return [(q[0] - cx) / s, (q[1] - cy) / s]; });
  }
  function unlike(A, B){
    var one = function(X, Y){ var sum = 0, i, j, m; for(i = 0; i < X.length; i++){ m = 1e9; for(j = 0; j < Y.length; j++) m = Math.min(m, far(X[i], Y[j])); sum += m; } return sum / X.length; };
    return (one(A, B) + one(B, A)) / 2;
  }
  // which letter is the picture nearest to? { is: how far from ch, best: the nearest letter (ch itself and its twins count as ch), far: how far that is }
  function picture(ch, P){
    var mine = cloud(P.raw), M = models[ch], is = Math.min.apply(null, M.pic.map(function(c){ return unlike(mine, c); })), best = ch, d = is, rival = 1e9, o, v;
    for(o in models) if(o !== ch && M.twins.indexOf(o) < 0){ v = Math.min.apply(null, models[o].pic.map(function(c){ return unlike(mine, c); })); rival = Math.min(rival, v); if(v < d){ d = v; best = o; } }
    return { is: is, best: best, far: d, sure: is <= 0.85 * rival };   // sure: clearly nearer to ch than to any other letter
  }
  /* judge(ch, strokes, min) → { ok, why, like }. strokes = [[[x, y], ...], ...] as written, in any unit; min = the size below
     which it is only a touch (in that unit). why: '' right · 'direction' · 'order' · 'other' (like = the letter it is) ·
     'way' (the picture is the letter, but it was begun or put together another way) · 'dot' (the dot is missing) ·
     'unclear' (no letter: a touch, a line, a scribble). A clumsy letter is still the letter.
     One stray touch or one short extra mark is left out (stray: true), unless with it the writing plainly is another letter
     (a line with a dot over it is i, not l). */
  var STRAY = 0.45, GAP = 0.06, PLAIN = 0.035, CLEAR = 0.1;
  function judge(ch, strokes, min){
    if(!models) build();
    var P = ready(strokes, min), r, pic, small, tries, i, Q, a;
    if(!P) return { ok: false, why: 'unclear', like: '' };
    r = read(ch, P);
    if(r.ok) return r;
    pic = picture(ch, P);
    // a mark is stray when it is small and stands apart from the rest of the writing (the bar of t and the tail of Q touch)
    small = [];
    P.list.forEach(function(st, k){
      var rest = join(P.list.filter(function(x, n){ return n !== k; })), a = box(st), b;
      if(!rest.length || P.ext[k] >= STRAY * P.size) return;
      b = box(rest);
      if(a.y1 < b.y0 && (a.x0 + a.x1) / 2 > b.x0 - 0.2 * P.size && (a.x0 + a.x1) / 2 < b.x1 + 0.2 * P.size) return;   // straight above the rest: the dot of an i, not a stray mark
      if(Math.max(a.x0 - b.x1, b.x0 - a.x1, a.y0 - b.y1, b.y0 - a.y1) > GAP * P.size) small.push(k);
    });
    // ... unless with it the writing is another letter, by its picture alone or by its picture and its strokes together (i for l)
    if(small.length && !(pic.best !== ch && pic.far <= PLAIN) && !(r.why === 'other' && (pic.best === r.like || models[r.like].twins.indexOf(pic.best) >= 0))){
      tries = small.map(function(k){ return [k]; }); if(small.length > 1) tries.push(small);
      for(i = 0; i < tries.length; i++){
        Q = ready(P.list.filter(function(s, k){ return tries[i].indexOf(k) < 0; }), min);
        if(Q){ a = read(ch, Q); if(a.ok){ a.stray = true; return a; } }
      }
    }
    // What is said never calls a letter another letter when its finished picture is nearest to the letter that was asked: then
    // only the way it was written differs. And another letter is named only when the picture says so too.
    if(r.why === 'other'){
      if(pic.best === ch && (pic.sure || r.co > CLEAR)){ r.why = 'way'; r.like = ''; }
      else if(r.co > CLEAR && pic.best !== r.like && models[r.like].twins.indexOf(pic.best) < 0){ r.why = 'unclear'; r.like = ''; }   // (a plain p for q is named as it is)
    } else if(r.why === 'unclear' && pic.sure && pic.is <= SEEN) r.why = 'way';
    return r;
  }
  /* begun(ch, strokes, min): is what is written a possible BEGINNING of the letter: its first strokes, or a stroke as far as
     somewhere in its middle (the stem of t before its bar, the round part of a before its stem)? Then the game waits. */
  var CUTS = [0.25, 0.4, 0.5, 0.6, 0.75], starts = {};
  function begun(ch, strokes, min){
    if(!models) build();
    var P = ready(strokes, min), near, i;
    if(!P) return true;   // a touch: nothing yet
    near = nearness(P);
    if(!starts[ch]) starts[ch] = [].concat.apply([], forms(ch, true).map(function(f){
      var s = points(f), out = [];
      s.forEach(function(p, k){
        if(k) out.push(shape(join(s.slice(0, k))));
        if(p.length > 8) CUTS.forEach(function(c){ out.push(shape(join(s.slice(0, k).concat([p.slice(0, Math.max(2, Math.round(p.length * c)))])))); });
      });
      return out;
    }));
    for(i = 0; i < starts[ch].length; i++) if(near(starts[ch][i]) <= OK) return true;
    return false;
  }

  // ---------- without drawing: a letter as dots to press in order ----------
  // every stroke is cut into pieces of about 90 units (120 in a tall letter); a cut moves to a corner that is near. A place that is passed twice
  // (the stem of n) is one dot.
  var SAME = 34, ways = {};
  // where a stroke turns sharply or goes back over itself (the top of d's stem, the foot of n's): the numbers of those points
  function corners(p){
    var corner = [], i, a, c, turn;
    for(i = 3; i < p.length - 3; i++){
      a = [p[i][0] - p[i - 3][0], p[i][1] - p[i - 3][1]]; c = [p[i + 3][0] - p[i][0], p[i + 3][1] - p[i][1]];
      turn = (a[0] * c[0] + a[1] * c[1]) / ((Math.sqrt(a[0] * a[0] + a[1] * a[1]) * Math.sqrt(c[0] * c[0] + c[1] * c[1])) || 1);
      if(turn < 0.5){ if(corner.length && i - corner[corner.length - 1][1] <= 2) corner[corner.length - 1][1] = i; else corner.push([i, i]); }
    }
    return corner.map(function(q){ return Math.round((q[0] + q[1]) / 2); });
  }
  // the piece of stroke si that is written next from point k: it ends at the next corner, or at the end of the stroke
  function piece(ch, si, k){ var p = letter(ch).s[si].p, c = corners(p).filter(function(i){ return i > k + 2; })[0]; return c == null ? p.length - 1 : c; }
  // a dot is named by its place on the pad, so the same name is the same place under the finger in every letter
  function dot(ch, x, y){ return { id: 'x' + (x + ox(ch)) + 'y' + y, x: x, y: y }; }
  function way(ch){
    if(ways[ch]) return ways[ch];
    var dots = [], seq = [], cuts = [], bx = letter(ch).box, PIECE = Math.max(bx.x1 - bx.x0, bx.y1 - bx.y0) > 150 ? 120 : 90;
    var at = function(q){ var d = dots.filter(function(x){ return far([x.x, x.y], q) <= SAME; }).sort(function(a, b){ return far([a.x, a.y], q) - far([b.x, b.y], q); })[0]; if(!d){ d = dot(ch, Math.round(q[0]), Math.round(q[1])); dots.push(d); } return d; };
    var all = letter(ch).s.map(function(st){
      var p = st.p, cut = [], marks, m, from, to, len, n, k, run, j;
      // the start, the corners and the end of a stroke are dots for certain; between two of them a dot about every PIECE units
      marks = [0].concat(corners(p));
      if(p.length > 1) marks.push(p.length - 1);
      marks.forEach(function(i){ at(p[i]); });
      cut.push(0);
      for(m = 1; m < marks.length; m++){
        from = marks[m - 1]; to = marks[m]; len = length(p.slice(from, to + 1)); n = Math.max(1, Math.round(len / PIECE)); run = 0; k = 1;
        for(j = from + 1; j < to && k < n; j++){ run += far(p[j - 1], p[j]); if(run >= len * k / n){ cut.push(j); k++; } }
        cut.push(to);
      }
      return cut;
    });
    letter(ch).s.forEach(function(st, si){
      all[si].forEach(function(i){
        var d = at(st.p[i]);
        if(seq[seq.length - 1] === d.id && cuts[cuts.length - 1][0] === si){ cuts[cuts.length - 1] = [si, i]; return; }
        seq.push(d.id); cuts.push([si, i]);
      });
    });
    return (ways[ch] = { dots: dots.sort(function(a, b){ return a.y - b.y || a.x - b.x; }), seq: seq, cuts: cuts });
  }
  function mixed(list, rnd){ var a = list.slice(), i, j, t; for(i = a.length - 1; i > 0; i--){ j = Math.floor(rnd() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // from memory the letter's own dots would draw it: the dots of its mirror letter and loose ones stand among them. The same
  // ones every time for a letter, in the order of the page (from the top, from the left): a place in a list says nothing.
  var fields = {};
  function byPlace(a, b){ return a.y - b.y || a.x - b.x; }
  function field(ch){
    if(fields[ch]) return fields[ch];
    var seed = ch.charCodeAt(0) * 7919, rnd = function(){ seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    var w = way(ch), b = letter(ch).box, out = w.dots.slice(), xm = (b.x0 + b.x1) / 2, free = function(x, y, gap){ return out.every(function(o){ return far([o.x, o.y], [x, y]) > gap; }); };
    w.dots.forEach(function(d){ var x = Math.round(2 * xm - d.x); if(free(x, d.y, SAME)) out.push(dot(ch, x, d.y)); });
    var loose = [];
    [b.x0 - 55, b.x0, xm, b.x1, b.x1 + 55].forEach(function(x){ [0, 50, 100, 150, 200, 250, 300].forEach(function(y){ loose.push([Math.round(x), y]); }); });
    mixed(loose, rnd).forEach(function(q){ if(out.length < 10 && free(q[0], q[1], 46)) out.push(dot(ch, q[0], q[1])); });
    return (fields[ch] = out.sort(byPlace));
  }
  // a step carries only what changes; its dots and their order come from its letter
  function seq(s){ return way(s.ch).seq; }
  function opts(s){ return s.kind === 'mem' ? field(s.ch) : way(s.ch).dots; }

  // ---------- the tasks ----------
  var MISSES = 2;
  function step(kind, ch){ return { kind: kind, ch: ch, at: 0, miss: 0, back: 0 }; }
  // the letters taught before this task, oldest first
  function before(level, round){
    var out = '', l, r, p;
    for(l = 0; l <= level; l++) for(r = 0; r < D.LEVELS[l].plan.length; r++){ p = D.LEVELS[l].plan[r]; if(l === level && r >= round) return out; if(p.kind === 'alone' || p.kind === 'quick') out += p.letter; }
    return out;
  }
  /* deal(level, round, rnd, own) → a task. own (the page's, optional): { shaky: 'bd', old: 'cadog', warm: 'ca' }: the letters
     that went back to tracing come first in a review, then the letters in the order they were last asked (old, oldest first);
     warm = letters asked before anything else, on a later day. */
  // the row of learnt letters after ch was written from memory: ch goes to its end (learn: it joins the row if it is new)
  function asked(known, ch, learn){ return known.indexOf(ch) < 0 ? (learn ? known + ch : known) : known.replace(ch, '') + ch; }
  // the letters to begin a later day with: the hard ones first, then the ones asked longest ago
  function warmUp(known, shaky){ var k = known.split(''); return k.filter(function(ch){ return shaky.indexOf(ch) >= 0; }).concat(k.filter(function(ch){ return shaky.indexOf(ch) < 0; })).slice(0, 2).join(''); }
  function deal(level, round, rnd, own){
    var p = D.LEVELS[level].plan[round], steps = [], pool, pick;
    own = own || {};
    if(p.kind === 'learn') steps = [step('trace', p.letter), step('dot', p.letter)];
    else if(p.kind === 'alone') steps = [step('copy', p.letter), step('mem', p.letter)];
    else if(p.kind === 'quick') steps = [step('trace', p.letter), step('mem', p.letter)];
    else if(p.kind === 'word') steps = p.word.split('').map(function(ch){ return step('mem', ch); });
    else {
      // the letters that went back to tracing first, then the ones asked longest ago (own.old, oldest first), then any other
      pool = before(level, round).split('');
      var hard = function(ch){ return (own.shaky || '').indexOf(ch) >= 0; }, old = (own.old || '').split('').filter(function(ch){ return pool.indexOf(ch) >= 0 && !hard(ch); });
      // of the two, one is new: the one asked longest ago among the letters of this level and the level before (or the capitals
      // would wait until all 26 small letters had come round again)
      var fresh = before(level, round).slice(level ? before(level - 1, 0).length : 0), first = old.filter(function(ch){ return fresh.indexOf(ch) >= 0; }).slice(0, 1);
      pick = mixed(pool.filter(hard), rnd).concat(first).concat(old.filter(function(ch){ return first.indexOf(ch) < 0; })).concat(mixed(pool.filter(function(ch){ return !hard(ch) && old.indexOf(ch) < 0; }), rnd));
      steps = pick.slice(0, 2).map(function(ch){ return step('mem', ch); });
    }
    (own.warm || '').split('').reverse().forEach(function(ch){ var s = step('mem', ch); s.warm = true; steps.unshift(s); });
    return { level: level, round: round, kind: p.kind, word: p.word || '', steps: steps, i: 0, last: '' };
  }
  function now(R){ return R.steps[R.i]; }
  // by 'eye': which letter is wanted is heard, but a dot is found with the eyes, and the names of dots are no words. That the
  // rest of the word is not readable before it was heard, and that no two key words sound alike, is in letterTrailPlay.test.js.
  function look(R){
    var s = now(R);
    return { by: 'eye', ask: seq(s)[s.at], options: opts(s).map(function(o){ return { id: o.id, is: [o.id] }; }) };
  }
  // the letter of this step is written: by its dots, or drawn and read by judge()
  function pass(R){ var s = now(R); s.at = seq(s).length; R.last = s.ch; R.i++; return R.i >= R.steps.length ? 'done' : 'right'; }
  function miss(R){
    var s = now(R), t;
    s.miss++;
    if(s.miss < MISSES) return 'wrong';
    s.miss = 0; s.at = 0;
    if(s.kind !== 'mem'){ s.kind = 'trace'; s.helped = true; return 'wrong'; }   // the path is back; nothing else changes
    s.back++;
    if(s.back > 1){ s.kind = 'trace'; s.helped = true; return 'new'; }   // the second time round the traced letter counts
    t = step('trace', s.ch); t.again = true; R.steps.splice(R.i, 0, t);
    return 'new';
  }
  function tap(R, id){
    var s = now(R);
    if(id !== seq(s)[s.at]) return miss(R);
    if(++s.at < seq(s).length) return 'right';
    return pass(R);
  }
  // The cheap way through a memory step without knowing the letter (a traced step is led on purpose: null there).
  // NOT here, because a check that counts dot by dot cannot say it: "write once more what you wrote last". Letters of one
  // movement share their first dots on purpose (c, a, d), so dot by dot that is mostly right and still writes the wrong letter.
  // Counted letter by letter in src/__tests__/letterTrail.test.js: it wins straight after copying (meant so: the first, easy
  // step of remembering) and for a double letter in a word (moon), never in a review.
  var shortcuts = {
    // "the dot next to the last one"
    nextDoor: function(v, R){
      var s = now(R), from, best = null, d = 1e9;
      if(s.kind !== 'mem' || !s.at) return null;
      from = opts(s).filter(function(o){ return o.id === seq(s)[s.at - 1]; })[0];
      opts(s).forEach(function(o){ var f = far([o.x, o.y], [from.x, from.y]); if(o !== from && f < d){ d = f; best = o.id; } });
      return best;
    }
  };

  return { deal: deal, look: look, tap: tap, shortcuts: shortcuts, pass: pass, miss: miss, now: now, before: before, seq: seq, opts: opts, piece: piece, asked: asked, warmUp: warmUp,
    letter: letter, forms: forms, ox: ox, WIDE: WIDE, tracer: tracer, follow: follow, lift: lift, against: against, traced: traced, judge: judge, begun: begun, way: way, far: far, length: length, resample: resample, box: box };
})();

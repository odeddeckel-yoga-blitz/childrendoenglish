/* Letter Trail (/games/letter-trail/). A snail leaves a trail, and the trail is a letter: the child watches it, leads the snail
   along the path with a finger, writes the letter with fewer hints and then alone; the snail then writes the model over the
   child's own letter. The steps, the reader of what was written and the play without drawing are core.js; the letters are
   data.js; everything all games share is ../game-shell.js. Here: the pad, the hand on it, and the pictures.
   Nothing a child writes is saved or sent: the strokes live in this page until the next letter. */
(function(){
'use strict';
var KEY = 'cde_letter_trail';   // on this device: level, task, finished levels, sound, letters learnt, shaky letters, day of the last game
var D = window.CDE_DATA, C = window.CDE_RULES, LANG = window.CDE_LANG, $ = function(id){ return document.getElementById(id); };
var W = C.WIDE, H = 370, OY = 40, TOL = 34, SMALL = 14;   // the pad in its own units; the top line is at OY; TOL = how far from the path still counts
var SNAIL = '<g><path d="M5 46Q2 46 3 42Q6 34 16 34H42Q49 34 50 26V17Q50 10 56.5 10Q63 10 63 17V34Q63 46 50 46Z" fill="#dba868"/><circle cx="26" cy="25" r="17" fill="#ec4a48"/><path d="M26 15A10 10 0 1 1 16 25A6.5 6.5 0 1 1 22.5 31.5A3 3 0 1 1 25.5 28.5" fill="none" stroke="#b52d33" stroke-width="3.2" stroke-linecap="round"/><path d="M53 12L51 3M60 12L62 3" stroke="#dba868" stroke-width="3" stroke-linecap="round"/><circle cx="51" cy="3" r="2.8" fill="#18203a"/><circle cx="62" cy="3" r="2.8" fill="#18203a"/><circle cx="58" cy="20" r="1.8" fill="#18203a"/><path d="M55 26Q58 28.5 61 26" fill="none" stroke="#18203a" stroke-width="1.8" stroke-linecap="round"/></g>';
// what the bar says for each kind of step
var SAY = { trace: { pick: 'trace' }, dot: { pick: 'dot' }, copy: { pick: 'copy' }, mem: { pick: 'mem' }, big: { pick: 'big' }, word: { pick: 'word' }, warm: { pick: 'warm' } };

var R = null, st = null, gen = 0, live = false, dotsOn = false, pen = null, penAt = 0, mine = {};
var G = window.CDE_SHELL({
  id: 'letter-trail', levels: D.LEVELS, end: 'end',
  load: function(){ return localStorage.getItem(KEY); }, save: function(text){ localStorage.setItem(KEY, text); },
  deal: deal,
  right: function(){ var s = C.now(R); return s && !st.wait ? dotBtn(C.seq(s)[s.at]) : null; },
  wrong: function(){ var s = C.now(R), o = s && !st.wait && C.opts(s).filter(function(x){ return x.id !== C.seq(s)[s.at]; })[0]; return o ? dotBtn(o.id) : null; },
  help: help
});
var S = G.S, T = G.T, IC = window.CDE_IC;
// What this game keeps beside the level: the letters learnt (in the order they were last asked), the letters that were hard, and
// the day of the last game. Not in Spanish or Arabic: those privacy pages do not name it (the same rule as ../fit.js). There
// the game plays the same; only the letters of earlier days do not come back first.
var KEEPS = !window.CDE_FIT || window.CDE_FIT.keeps(LANG), K = { known: '', shaky: '', day: 0 };
(function(){
  var old = {}, letters = function(v){ return typeof v === 'string' && /^[A-Za-z]{0,52}$/.test(v) ? v : ''; };
  try{ old = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; }catch(e){}
  if(KEEPS) K = { known: letters(old.known), shaky: letters(old.shaky), day: old.day > 20000000 && old.day < 99999999 ? Math.floor(old.day) : 0 };
  keep();
})();
function keep(){ if(KEEPS){ S.known = K.known; S.shaky = K.shaky; S.day = K.day; } }   // S is what the shell saves
function today(){ var d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
function has(list, ch){ return list.indexOf(ch) >= 0; }
function later(fn, ms){ var my = gen; return setTimeout(function(){ if(my === gen) fn(); }, ms); }
function calm(){ try{ return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } }

// ---------- a task and its steps ----------
function deal(){
  var warm = '';
  // on a later day: two letters from before come first, the hard ones before the ones asked longest ago
  if(K.day && K.day !== today() && K.known) warm = C.warmUp(K.known, K.shaky);
  K.day = today(); keep();
  R = C.deal(S.lvl, S.round, Math.random, { shaky: K.shaky, old: K.known, warm: warm });
  if(R.kind === 'word') R.steps.forEach(function(s, i){ if(!s.warm) s.slot = i - warm.length; });
  mine = {};
  road(); stepIn();
}
function wordOf(s){ return R.kind === 'word' && !s.warm ? R.word.toLowerCase() : D.KEY[s.ch.toLowerCase()]; }
function big(ch){ return ch !== ch.toLowerCase(); }
function slotOf(s){ var i, x; if(s.slot != null) return s.slot; for(i = R.i; i < R.steps.length; i++){ x = R.steps[i]; if(x.slot != null) return x.slot; } return -1; }
function stepIn(){
  var s = C.now(R), w = wordOf(s), text, kind;
  gen++; stopPen(); $('check').classList.remove('call');
  st = { tr: C.tracer(s.ch), strokes: [], cur: null, wait: false, show: false, timer: null, quiet: null };
  if(R.kind === 'word' && !s.warm) text = s.kind === 'mem' ? R.word.slice(0, slotOf(s)) + '_'.repeat(R.word.length - slotOf(s)) : R.word;
  else if(s.kind !== 'mem') text = w;
  else text = big(s.ch) ? s.ch.toLowerCase() : w.replace(s.ch, '_');
  kind = s.warm && !big(s.ch) ? 'warm' : s.kind !== 'mem' ? s.kind : R.kind === 'word' ? 'word' : big(s.ch) ? 'big' : 'mem';
  D.LEVELS[S.lvl].pick = SAY[kind].pick; todo();
  G.ask({ say: [D.WORDS[w][2]], text: text, tr: LANG === 'en' ? '' : D.WORDS[w][LANG === 'he' ? 0 : 1] });
  key(); pad();
  // a new letter is shown first; the first one of a visit waits for the first touch
  if(s.kind === 'trace' && (R.kind === 'learn' || R.kind === 'quick' || s.again)){ if(live) demo(); else st.due = true; }
}
// The line of the bar that says what to do in this step: always there, in the child's language (the shell shows it only until the
// word of the task is shown). What the game says ("the other way round", "Yes!") takes this line while it is said: the shell writes
// it into #clue, which this page does not paint, because a bubble over the garden covered the picture on a small phone.
function todo(){
  var t = $('todo'), c = $('clue'), said = !c.hidden && c.textContent;
  t.classList.toggle('msg', !!said);
  if(said) t.textContent = c.textContent; else t.innerHTML = R ? T(D.LEVELS[S.lvl].pick) : '';
  t.lang = LANG; t.dir = LANG === 'he' ? 'rtl' : 'ltr';
}
function wake(){ if(live) return; live = true; if(st && st.due){ st.due = false; demo(); } }
function learnt(s, clean){
  if(s.kind === 'mem' || s.helped) K.known = C.asked(K.known, s.ch, R.kind === 'alone' || R.kind === 'quick');   // asked just now: it goes to the end of the row
  if(s.helped || s.back || s.again){ if(!has(K.shaky, s.ch)) K.shaky += s.ch; }
  else if(clean && s.kind === 'mem' && R.kind !== 'alone' && R.kind !== 'quick') K.shaky = K.shaky.replace(s.ch, '');
  keep();
}
// the letter of this step is written
function stepDone(how){
  var s = R.steps[R.i - 1];
  learnt(s, !s.miss);
  st.wait = true; G.note('');
  if(how === 'done'){ tools(); road(true); G.done([D.WORDS[wordOf(s)][2]]); return; }
  later(stepIn, dotsOn || !live ? 350 : 500);
}
function whyText(why, like){ return why === 'other' ? T('other').replace('{x}', like) : why === 'dot' ? T('dotGone') : why === 'direction' ? T('direction') : why === 'order' ? T('order') : why === 'way' ? T('way') : T('unclear'); }
// not yet: true = the path comes back (the second time), false = the same lines once more
function notYet(){
  var s = C.now(R), kind = s.kind, what;
  G.show(); key();
  what = C.miss(R);
  if(what !== 'new' && s.kind === kind) return false;
  st.wait = true; later(function(){ stepIn(); G.note(T('back'), 2600); }, 400);
  return true;
}

// ---------- the picture and the word beside it ----------
// A letter the child wrote, small, for its slot in the word. Every slot of a word shows the same piece of the pad from top to bottom
// (from above the top line to below the baseline, or to below the tail line when a letter of the word hangs down), so the small
// letters stand on one line as they were written: a is not as tall as d. Sideways the letter stands in the middle of its slot.
function mini(ink, word){
  var b = C.box([].concat.apply([], ink)), y0 = OY - 8, h = (/[gjpqy]/.test(word) ? 300 : 200) + 16, w = Math.round(h * 0.86 / 1.5), x0 = Math.round((b.x0 + b.x1) / 2 - w / 2);
  // the baseline from one side of the slot to the other and no further: the picture is drawn past its frame (svg, overflow)
  return '<svg viewBox="' + [x0, y0, w, h].join(' ') + '"><path class="base" d="M' + x0 + ' ' + (OY + 200) + 'H' + (x0 + w) + '" stroke="#18203a" stroke-opacity=".35" stroke-width="4"/>' + ink.map(function(p){ return line(p, 0, 0, h / 14); }).join('') + '</svg>';
}
function key(peek){
  var s = C.now(R), w = wordOf(s), g = $('gap'), html = '', guided = s.kind !== 'mem' || peek, at, i, here, rest, b = function(t){ return '<b>' + t + '</b>'; }, slot = function(t, cls){ return '<span class="slot ' + (cls || '') + '">' + (t || '') + '</span>'; };
  if($('pic').getAttribute('data-w') !== w){ $('pic').setAttribute('data-w', w); $('pic').src = '/images/' + w + '.webp'; }
  if(R.kind === 'word' && !s.warm){
    here = slotOf(s);
    for(i = 0; i < R.word.length; i++) html += i < here ? slot(mine[i] ? mini(mine[i], R.word) : R.word[i], mine[i] ? 'own' : '') : i === here ? (mine[i] ? slot(mini(mine[i], R.word), 'own') : slot(guided ? b(R.word[i]) : '', 'here')) : slot('');   // the last letter too stays as it was written
  } else if(big(s.ch)) html = s.ch.toLowerCase() + '<span class="to">' + IC('arrow-right') + '</span>' + slot(guided ? b(s.ch) : '', 'here tall');
  else {
    // from memory the word is heard, not read: its other letters are lines until the words are shown (a wrong try, "show the words", no sound)
    at = w.indexOf(s.ch); rest = function(t){ return guided || window.CDE_GAME.shown ? t : t.replace(/./g, '<span class="rest"></span>'); };
    html = rest(w.slice(0, at)) + (guided ? b(s.ch) : slot('', 'here')) + rest(w.slice(at + 1));
  }
  g.innerHTML = html; g.classList.toggle('peek', !!peek);
}
function road(over){
  var L = D.LEVELS[S.lvl], html = '', i;
  for(i = 0; i < L.rounds; i++) html += '<i class="' + (i < S.round || (over && i === S.round) ? 'did' : '') + (i === S.round + (over ? 1 : 0) ? ' now' : '') + '"></i>';
  $('road').innerHTML = html + '<i class="end' + (over && S.round === L.rounds - 1 ? ' now' : '') + '"></i>';
}

// ---------- the pad ----------
var ox = C.ox;
function line(p, dx, dy, width){
  if(p.length < 2 || C.length(p) < 1.5) return '<circle cx="' + (p[0][0] + dx).toFixed(1) + '" cy="' + (p[0][1] + dy).toFixed(1) + '" r="' + (width ? width * 0.6 : 8) + '"' + (width ? ' fill="#18203a"' : '') + '/>';
  return '<path d="M' + p.map(function(q){ return (q[0] + dx).toFixed(1) + ' ' + (q[1] + dy).toFixed(1); }).join('L') + '"' + (width ? ' fill="none" stroke="#18203a" stroke-linecap="round" stroke-linejoin="round" stroke-width="' + width.toFixed(1) + '"' : '') + '/>';
}
// the strokes of a letter as far as (stroke si, point k)
function upTo(ch, si, k){
  var x = ox(ch);
  return C.letter(ch).s.map(function(s, i){ return i < si ? line(s.p, x, OY) : i === si && k > 0 ? line(s.p.slice(0, k + 1), x, OY) : ''; }).join('');
}
// the snail comes behind the point that is being written, so it never lies on the piece of path that is still to come
function snailAt(ch, si, k){
  var all = C.letter(ch).s, s = all[Math.min(si, all.length - 1)], i = si >= all.length ? s.p.length - 1 : Math.min(k, s.p.length - 1), p = s.p[i];
  var a = s.p[Math.min(i + 3, s.p.length - 1)], b = s.p[Math.max(0, Math.min(i, s.p.length - 4))], dx = a[0] - b[0], dy = a[1] - b[1], d = Math.sqrt(dx * dx + dy * dy) || 1;
  if(s.dot || d < 2){ dx = 1; dy = 0; d = 1; }
  $('snail').innerHTML = SNAIL; $('snail').setAttribute('transform', 'translate(' + (p[0] + ox(ch) - 36 * dx / d - 28).toFixed(1) + ' ' + (p[1] + OY - 36 * dy / d - 22).toFixed(1) + ') scale(.82)');
}
// Where the number of each stroke stands: at its start, and when an earlier stroke starts on the same point or near it (A, B, D,
// E, F, M, N, P, R, the bars of I), beside that number, on the side its own start lies. r = how large a number is drawn.
function numbers(all, r){
  var at = [];
  all.forEach(function(q, i){
    var x = q.p[0][0], y = q.p[0][1], turn, j;
    for(turn = 0; turn < 6; turn++){
      for(j = 0; j < i; j++) if(Math.abs(at[j][1] - y) < 2 * r && Math.abs(at[j][0] - x) < 2 * r + 2){ x = at[j][0] + (q.p[0][0] < all[j].p[0][0] ? -1 : 1) * (2 * r + 4); break; }
      if(j === i) break;
    }
    at.push([x, y]);
  });
  return at;
}
function guide(){
  var s = C.now(R), all = C.letter(s.ch).s, x = ox(s.ch), html = '', from = st.tr.s;
  if(s.kind !== 'trace' && s.kind !== 'dot'){ $('guide').innerHTML = ''; return; }
  all.forEach(function(q, i){
    var p = q.p, a, k, end, n, j, cx = p[0][0] + x, cy = p[0][1] + OY, now = i === from;
    if(i < from || (s.kind === 'dot' && (i > 0 || st.strokes.length || st.cur))) return;
    // arrows only on the piece that is written next, as far as the next corner: where a stroke goes back over itself (the stem
    // of d) the arrows up and the arrows down would lie on each other
    if(now && s.kind === 'trace' && !q.dot){
      end = C.piece(s.ch, i, st.tr.k); k = st.tr.k + 4; n = Math.max(1, Math.round((end - 2 - k) / 11));
      for(var put = [], j = 0; j < n && end - 2 > k; j++){
        var at = Math.round(k + (end - 2 - k) * (j + 0.5) / n);
        if(put.some(function(o){ return C.far(o, p[at]) < 18; })) continue;   // a bowl that comes back to its stem: one arrow there
        put.push(p[at]);
        a = Math.atan2(p[at + 1][1] - p[at - 1][1], p[at + 1][0] - p[at - 1][0]) * 180 / Math.PI;
        html += '<path class="arrow" d="M-6 -7L5 0L-6 7" transform="translate(' + (p[at][0] + x).toFixed(1) + ' ' + (p[at][1] + OY).toFixed(1) + ') rotate(' + a.toFixed(0) + ')"/>';
      }
    }
    // the number stands above the dot, where neither hand covers it
    // ... and beside the number of an earlier stroke that starts on the same point (A, B, D, E, F, M, N, P, R)
    var nx = numbers(all, 12)[i][0] + x;
    html += '<g class="' + (now ? '' : 'later') + '"><circle class="start' + (now ? ' here' : '') + '" cx="' + cx + '" cy="' + cy + '" r="' + (now ? 13 : 9) + '"/>' +
      (all.length > 1 ? '<circle class="num" cx="' + nx + '" cy="' + (cy - 27) + '" r="12"/><text x="' + nx + '" y="' + (cy - 20.5) + '">' + (i + 1) + '</text>' : '') + '</g>';
  });
  $('guide').innerHTML = html;
}
function trail(){ var s = C.now(R); $('trail').innerHTML = upTo(s.ch, st.tr.s, st.tr.k); }
function ink(){ $('ink').innerHTML = st.strokes.concat(st.cur ? [st.cur] : []).map(function(p){ return line(p, 0, 0); }).join(''); }
function tools(){
  var s = R && C.now(R), free = !!s && s.kind !== 'trace' && !dotsOn && !st.wait, some = free && st.strokes.length > 0;
  $('wipe').hidden = !some; $('check').hidden = !some;
  $('mode').setAttribute('aria-pressed', String(dotsOn)); $('mode').innerHTML = IC(dotsOn ? 'pencil' : 'pointer'); $('mode').setAttribute('aria-label', T('dots'));
  $('dots').hidden = !dotsOn;
}
function pad(){
  var s = C.now(R), x = ox(s.ch);
  $('model').innerHTML = s.kind === 'trace' ? C.letter(s.ch).s.map(function(q){ return line(q.p, x, OY); }).join('') : '';
  $('trail').classList.remove('show'); $('ink').classList.remove('under'); $('over').innerHTML = ''; $('snail').classList.remove('wait');
  trail(); ink(); guide(); dots(); tools();
  if(s.kind === 'trace') snailAt(s.ch, 0, 0); else $('snail').innerHTML = '';
}

// ---------- watch: the snail writes the letter ----------
function demo(then){
  var s = C.now(R), f = C.letter(s.ch), d = { s: 0, k: 0 }, my = gen, slow = calm();
  st.show = true; st.kept = null; $('trail').classList.add('show'); st.tr = C.tracer(s.ch); guide();
  (function tick(){
    if(my !== gen || !st.show) return;
    var q = f.s[d.s];
    if(!q){ later(function(){ if(st.show) endDemo(); if(then) then(); }, 600); return; }
    st.tr.s = d.s; st.tr.k = d.k;
    if(q.dot || d.k >= q.p.length - 1){ d.s++; d.k = 0; $('trail').innerHTML = upTo(s.ch, d.s, 0); snailAt(s.ch, d.s, 0); guide(); setTimeout(tick, slow ? 500 : 320); return; }
    d.k = slow ? q.p.length - 1 : Math.min(q.p.length - 1, d.k + 2);
    $('trail').innerHTML = upTo(s.ch, d.s, d.k); snailAt(s.ch, d.s, d.k);
    setTimeout(tick, 30);
  })();
}
function endDemo(){ var s = C.now(R), t = C.tracer(s.ch); if(st.kept){ t.s = st.kept.s; t.k = st.kept.k; } st.kept = null; st.show = false; st.tr = t; $('trail').classList.remove('show'); trail(); guide(); snailAt(s.ch, t.s, t.k); }
// the snail shows once more the stroke that is to be written, from where the trail stands; what is traced stays
function showWay(){
  var s = C.now(R), keep = { s: st.tr.s, k: st.tr.k }, q = C.letter(s.ch).s[keep.s], d = keep.k, my = gen, slow = calm();
  if(st.show || !q || q.dot) return;
  stopPen(); st.show = true; st.kept = keep; $('trail').classList.add('show');
  (function tick(){
    if(my !== gen || !st.show) return;
    if(d >= q.p.length - 1){ later(function(){ if(st.show) endDemo(); }, 500); return; }
    d = slow ? q.p.length - 1 : Math.min(q.p.length - 1, d + 2);
    $('trail').innerHTML = upTo(s.ch, keep.s, d); snailAt(s.ch, keep.s, d);
    setTimeout(tick, 30);
  })();
}
// after a letter written alone: the model, written by the snail over the child's own letter
// (true: at its own size on the lines, to show how tall the letter is)
function model(s, then, true_){
  var f = C.letter(s.ch), d = { s: 0, k: 0 }, my = gen, b = f.box, kb, k = 1, dx = ox(s.ch), dy = OY, all = [].concat.apply([], st.strokes);
  if(all.length && !true_){   // laid over what was written: its size and its place, within reason
    kb = C.box(all); k = Math.min(1.5, Math.max(0.45, Math.max(kb.x1 - kb.x0, kb.y1 - kb.y0) / Math.max(b.x1 - b.x0, b.y1 - b.y0)));
    dx = (kb.x0 + kb.x1) / 2 - k * (b.x0 + b.x1) / 2; dy = (kb.y0 + kb.y1) / 2 - k * (b.y0 + b.y1) / 2;
  }
  var draw = function(){ $('over').innerHTML = '<g transform="translate(' + dx.toFixed(1) + ' ' + dy.toFixed(1) + ') scale(' + k.toFixed(3) + ')">' + f.s.map(function(q, i){ return i < d.s ? line(q.p, 0, 0) : i === d.s && d.k > 0 ? line(q.p.slice(0, d.k + 1), 0, 0) : ''; }).join('') + '</g>'; };
  // the snail writes it: it stands at the point that is written, as in the show
  var snail = function(){ var q = f.s[Math.min(d.s, f.s.length - 1)], p = q.p[d.s >= f.s.length ? q.p.length - 1 : Math.min(d.k, q.p.length - 1)]; $('snail').innerHTML = SNAIL; $('snail').setAttribute('transform', 'translate(' + (dx + k * p[0] - 50).toFixed(1) + ' ' + (dy + k * p[1] - 44).toFixed(1) + ') scale(.82)'); };
  $('ink').classList.add('under'); $('guide').innerHTML = ''; snail();
  (function tick(){
    if(my !== gen) return;
    var q = f.s[d.s];
    if(!q){ later(function(){ $('snail').innerHTML = ''; then(); }, true_ ? 2600 : 900); return; }
    if(q.dot || d.k >= q.p.length - 1){ d.s++; d.k = 0; draw(); snail(); setTimeout(tick, 160); return; }
    d.k = calm() ? q.p.length - 1 : Math.min(q.p.length - 1, d.k + 4); draw(); snail(); setTimeout(tick, 30);
  })();
}

// ---------- the hand ----------
function busy(){ return window.CDE_GAME.busy || !$('card').hidden || !st || st.wait; }
function where(e){ var r = $('pad').getBoundingClientRect(); return [(e.clientX - r.left) * W / (r.width || W), (e.clientY - r.top) * H / (r.height || H)]; }
function stopPen(){ if(pen !== null){ try{ $('pad').releasePointerCapture(pen.id); }catch(e){} } pen = null; if(st){ clearTimeout(st.timer); clearTimeout(st.quiet); } }
function lead(x, y){
  var s = C.now(R), from = pen.last || [x, y], n = Math.max(1, Math.ceil(C.far(from, [x, y]) / 6)), i, moved = false, dx = ox(s.ch), k0 = st.tr.s * 1000 + st.tr.k;
  for(i = 1; i <= n; i++) if(C.follow(st.tr, from[0] + (x - from[0]) * i / n - dx, from[1] + (y - from[1]) * i / n - OY, TOL)) moved = true;
  pen.last = [x, y];
  if(st.tr.s * 1000 + st.tr.k !== k0) pen.wrote = true;
  // the stroke is being written from its far end, or the round the other way: said at once, and the snail shows it again
  if(!pen.wrote && !pen.told && C.against(st.tr, [pen.from[0] - dx, pen.from[1] - OY], [x - dx, y - OY], TOL)){
    pen.told = true; clearTimeout(st.quiet); G.note(T('direction'), 3600); showWay(); return;
  }
  if(!moved) return;
  clearTimeout(st.quiet); $('snail').classList.remove('wait'); if(!pen.told) G.note('');
  trail(); guide(); snailAt(s.ch, st.tr.s, st.tr.k);
  if(C.traced(st.tr)){ stopPen(); stepDone(C.pass(R)); } else waits();
}
// the finger is down and off the path: the snail waits, and says so after a while
function waits(){ clearTimeout(st.quiet); st.quiet = later(function(){ if(pen !== null){ $('snail').classList.add('wait'); G.note(T('off'), 2200); } }, 1300); }
function down(e){
  if(e.target.closest && e.target.closest('button')) return;
  if(dotsOn || busy() || e.button > 0) return;
  // one hand writes: a second finger, a palm (a wide touch), and any touch while a pen is down or just was
  if(pen !== null) return;
  if(e.pointerType === 'touch' && (Date.now() - penAt < 700 || Math.max(e.width || 0, e.height || 0) > 60)) return;
  e.preventDefault(); wake();
  if(st.show) endDemo();
  if(window.CDE_GAME.busy) return;
  G.ready();   // the word is said at the first touch; the stroke counts all the same
  var s = C.now(R), p = where(e);
  pen = { id: e.pointerId, type: e.pointerType, last: null, from: p }; if(e.pointerType === 'pen') penAt = Date.now();
  C.lift(st.tr);
  try{ $('pad').setPointerCapture(e.pointerId); }catch(err){}
  clearTimeout(st.timer);
  if(s.kind === 'trace'){ lead(p[0], p[1]); if(pen) waits(); return; }
  st.cur = [p]; guide(); ink();
}
function move(e){
  if(pen === null || e.pointerId !== pen.id) return;
  e.preventDefault();
  var s = C.now(R), list = e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e], i, p;
  if(pen.type === 'pen') penAt = Date.now();
  for(i = 0; i < list.length && pen; i++){
    p = where(list[i]);
    if(s.kind === 'trace') lead(p[0], p[1]);
    else if(st.cur && C.far(st.cur[st.cur.length - 1], p) >= 1.5) st.cur.push(p);
  }
  if(pen && s.kind !== 'trace') ink();
}
function up(e){
  if(pen === null || e.pointerId !== pen.id) return;
  var s = C.now(R);
  if(pen.type === 'pen') penAt = Date.now();
  stopPen(); $('snail').classList.remove('wait'); C.lift(st.tr);
  if(s.kind === 'trace' || !st.cur) return;
  st.strokes.push(st.cur); st.cur = null; ink(); tools();
  // Right: taken after a moment (a bar or a dot may still come). A possible beginning of the letter (the line of t before its bar,
  // the round of a before its stem): the game waits, however long the child thinks; after a while it says how to go on, and
  // never reads, wipes or counts it. The yellow button is the child's way to say "I am done". Anything else is read after a pause.
  var r = C.judge(s.ch, st.strokes, SMALL);
  if(r.ok) st.timer = later(read, 700);
  else if(r.why !== 'direction' && r.why !== 'order' && C.begun(s.ch, st.strokes, SMALL)) st.timer = later(function(){ G.note(T('goOn'), 6000); $('check').classList.add('call'); }, 9000);
  else st.timer = later(read, 2600);
}
function read(){
  var s = C.now(R), r;
  if(busy() || !st.strokes.length) return;
  clearTimeout(st.timer);
  r = C.judge(s.ch, st.strokes, SMALL);
  $('check').classList.remove('call');
  if(r.why === 'dot'){ G.note(T('dotGone'), 3600); return; }   // the line stays: the dot can still be added, and nothing is counted
  st.wait = true; tools();
  if(r.ok){
    if(s.slot != null) mine[s.slot] = st.strokes;
    key(true);
    // a capital written as small as a small letter: taken, with a word about its size and the model at its full height
    var low = big(s.ch) && (function(){ var b = C.box([].concat.apply([], st.strokes)); return b.y1 - b.y0 < 130; })(), how = C.pass(R);
    if(low) G.note(T('size'), 3400);
    model(s, function(){ stepDone(how); }, low);
    return;
  }
  // the model over the child's letter is the answer; then the lines are empty again
  G.note(whyText(r.why, r.like), 3600);
  model(s, function(){ st.wait = false; if(!notYet()){ st.strokes = []; pad(); } });
}

// ---------- without drawing: the dots ----------
function dotBtn(id){ return document.querySelector('#dots [data-id="' + id + '"]'); }
function dots(){
  var s = C.now(R), x = ox(s.ch), box = $('dots'), lit = s.kind === 'trace' || (s.kind === 'dot' && s.at === 0) ? C.seq(s)[s.at] : '';
  box.innerHTML = '';
  C.opts(s).forEach(function(o, i){
    var b = G.btn(o.id === lit ? 'glow' : '', '', '', function(){ press(o.id); });
    b.setAttribute('data-id', o.id); b.setAttribute('aria-label', String(i + 1)); b.style.left = ((o.x + x) / W * 100).toFixed(2) + '%'; b.style.top = ((o.y + OY) / H * 100).toFixed(2) + '%';
    if(s.at && C.seq(s).slice(0, s.at).indexOf(o.id) >= 0) b.classList.add('on');
    box.appendChild(b);
  });
}
function press(id){
  if(busy()) return;
  wake(); if(st.show) endDemo();
  if(!G.ready()) return;
  var s = C.now(R), kind = s.kind, at = s.at, what = C.tap(R, id), cut, b;
  if(what === 'right' || what === 'done'){
    G.note('');
    if(R.steps[R.i] !== s){ $('trail').innerHTML = upTo(s.ch, C.letter(s.ch).s.length, 0); b = dotBtn(id); if(b) b.classList.add('on'); stepDone(what); return; }   // the letter stands there whole
    cut = C.way(s.ch).cuts[s.at - 1]; st.tr.s = cut[0]; st.tr.k = cut[1];
    trail(); guide(); dots(); if(s.kind === 'trace') snailAt(s.ch, st.tr.s, st.tr.k);
    b = dotBtn(C.seq(s)[s.at]); if(b && dotsOn) b.focus();
    return;
  }
  b = dotBtn(id); if(b) b.classList.add('no');
  G.show(); key(); G.note(T('notDot'), 2200);
  if(what === 'new' || s.kind !== kind){ st.wait = true; later(function(){ stepIn(); G.note(T('back'), 2600); }, 700); }
  else if(s.at < at){ st.tr = C.tracer(s.ch); pad(); }
}
function setDots(on){ if(dotsOn === on) return; dotsOn = on; if(st && !st.wait){ st.strokes = []; st.cur = null; var s = C.now(R); s.at = 0; st.tr = C.tracer(s.ch); pad(); } else tools(); }
// arrow keys go from dot to dot
function keys(e){
  var k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], a = document.activeElement, all, r, best = null, score = 1e9;
  if(e.key === 'Tab' && $('card').hidden && !dotsOn){ setDots(true); return; }
  if(!k || !$('card').hidden) return;
  if(!dotsOn) setDots(true);
  all = [].slice.call(document.querySelectorAll('#dots button'));
  if(!a || !a.closest || !a.closest('#dots')){ if(all[0]) all[0].focus(); e.preventDefault(); return; }
  r = a.getBoundingClientRect();
  all.forEach(function(b){
    var q = b.getBoundingClientRect(), dx = q.left - r.left, dy = q.top - r.top, on = dx * k[0] + dy * k[1], side = Math.abs(dx * k[1]) + Math.abs(dy * k[0]);
    if(b !== a && on > 4 && on + 2 * side < score){ score = on + 2 * side; best = b; }
  });
  if(best) best.focus();
  e.preventDefault();
}

// ---------- a clue, by the ? button and by itself after 15 quiet seconds: never the answer, and nothing written is lost ----------
function help(){
  var s = C.now(R), my = gen;
  if(busy() || st.show || pen !== null) return;
  if(s.kind === 'trace'){
    if(!st.tr.s && !st.tr.k && !dotsOn){ demo(); return; }                 // not begun: the snail shows it once more
    $('snail').classList.remove('wait'); void $('snail').getBoundingClientRect(); $('snail').classList.add('wait'); G.note(T('off'), 2200); return;   // begun: here is where it goes on
  }
  if(s.kind === 'mem'){ G.show(); key(); G.say(); return; }                // the word again, and its other letters; not the letter
  if(st.strokes.length) return;
  $('model').innerHTML = C.letter(s.ch).s.map(function(q){ return line(q.p, ox(s.ch), OY); }).join('');   // with fewer hints: a look at the path
  setTimeout(function(){ if(my === gen && C.now(R) === s && s.kind !== 'trace') $('model').innerHTML = ''; }, 1500);
}

// ---------- for parents: pencil sheets, one page a level. The same strokes, start dots and arrows, then empty lines. ----------
function sheet(L){
  var K = 0.38, ROW = 150, n = L.letters.length, big = n <= 4, y = 0, out = '';
  // the four lines of a row, and at its left edge an arrow: English is written from left to right
  var lines = function(y0, x0){ return '<path d="M' + x0 + ' ' + (y0 + 14) + 'H1000M' + x0 + ' ' + (y0 + 128) + 'H1000" stroke="#18203a" stroke-opacity=".35" stroke-width="1.2"/><path d="M' + x0 + ' ' + (y0 + 52) + 'H1000" stroke="#18203a" stroke-opacity=".45" stroke-width="1.2" stroke-dasharray="7 6"/><path d="M' + x0 + ' ' + (y0 + 90) + 'H1000" stroke="#18203a" stroke-width="2"/><path d="M' + (x0 + 6) + ' ' + (y0 + 71) + 'h26m-8 -6l8 6l-8 6" fill="none" stroke="#18203a" stroke-opacity=".55" stroke-width="2"/>'; };
  // a letter: strong = with the number of every stroke at its start dot and arrows along it; pale = to write over, start dots only
  var glyph = function(ch, x0, y0, k, strong){
    var f = C.letter(ch), g = '<g transform="translate(' + (x0 - f.box.x0 * k).toFixed(1) + ' ' + y0 + ') scale(' + k + ')">';
    f.s.forEach(function(q){ var p = q.p; g += q.dot ? '<circle cx="' + p[0][0] + '" cy="' + p[0][1] + '" r="9" fill="' + (strong ? '#18203a' : '#c5c9d6') + '"/>' : '<path d="M' + p.map(function(v){ return v[0].toFixed(1) + ' ' + v[1].toFixed(1); }).join('L') + '" fill="none" stroke="' + (strong ? '#18203a' : '#c5c9d6') + '" stroke-width="' + (strong ? 16 : 12) + '" stroke-linecap="round" stroke-linejoin="round"/>'; });
    f.s.forEach(function(q, i){
      var p = q.p, j, a, r = k < 0.5 ? 22 : 15;   // on the small letters the number is drawn larger
      // on paper all arrows are there at once: each stands a little to the left of its way, so up and down the stem of d they are side by side
      if(strong && !q.dot) for(j = 9; j < p.length - 3; j += 13){ a = Math.atan2(p[j + 1][1] - p[j - 1][1], p[j + 1][0] - p[j - 1][0]); g += '<path d="M-4 -4L3 0L-4 4" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(' + (p[j][0] + 4.2 * Math.sin(a)).toFixed(1) + ' ' + (p[j][1] - 4.2 * Math.cos(a)).toFixed(1) + ') rotate(' + (a * 180 / Math.PI).toFixed(0) + ')"/>'; }
      var nx = numbers(f.s, r)[i][0];   // a second stroke from the same point: its number stands beside the first
      g += strong ? '<circle class="num" cx="' + nx + '" cy="' + p[0][1] + '" r="' + r.toFixed(1) + '" fill="#fff" stroke="#18203a" stroke-width="' + (r / 4).toFixed(1) + '"/><text x="' + nx + '" y="' + (p[0][1] + r * 0.52).toFixed(1) + '" font-family="Arial,sans-serif" font-weight="700" font-size="' + (r * 1.45).toFixed(1) + '" text-anchor="middle" fill="#18203a">' + (i + 1) + '</text>'
        : '<circle cx="' + p[0][0] + '" cy="' + p[0][1] + '" r="9" fill="#8a90a3"/>';
    });
    return { svg: g + '</g>', w: (f.box.x1 - f.box.x0) * k };
  };
  var run = function(text, x, y0, copies, strong){
    var s = '', c, i, g;
    for(c = 0; c < copies; c++){ for(i = 0; i < text.length; i++){ g = glyph(text[i], x, y0 + 14, K, strong); s += g.svg; x += g.w + (text.length > 1 ? 16 : 0); } x += text.length > 1 ? 70 : 62; }
    return { svg: s, x: x };
  };
  L.letters.split('').forEach(function(ch){
    var m;
    if(big){   // a large model at the left, beside it a row to write over and an empty row
      out += glyph(ch, 20, y + 22, 0.82, true).svg + lines(y, 250) + run(ch, 300, y, 4, false).svg + lines(y + ROW, 250); y += 2 * ROW;
    } else { m = run(ch, 50, y, 1, true); out += lines(y, 0) + m.svg + run(ch, m.x + 10, y, 2, false).svg; y += ROW; }
  });
  out += lines(y, 0) + run(L.word, 50, y, 1, true).svg + run(L.word, 50 + run(L.word, 50, y, 1, true).x, y, 1, false).svg; y += ROW;
  if(n !== 4){ out += lines(y, 0); y += ROW; }
  return '<div class="pg"><h2 lang="en" dir="ltr">Letter Trail: ' + T(L.id) + '</h2><p' + (LANG === 'he' ? ' dir="rtl"' : '') + '>' + T('sheetHow') + '</p><svg viewBox="0 0 1000 ' + y + '" preserveAspectRatio="xMidYMin meet">' + out + '</svg><small lang="en" dir="ltr">childrendoenglish.com/games/letter-trail/</small></div>';
}
function print(levels){ $('sheets').innerHTML = levels.map(sheet).join(''); try{ window.print(); }catch(e){} }

// ---------- the page's own buttons ----------
$('wipe').innerHTML = IC('rotate-ccw'); $('wipe').setAttribute('aria-label', T('wipe')); $('check').innerHTML = IC('check'); $('check').setAttribute('aria-label', T('check'));
$('wipe').addEventListener('click', function(){ if(busy()) return; clearTimeout(st.timer); $('check').classList.remove('call'); st.strokes = []; st.cur = null; pad(); });
$('check').addEventListener('click', read);
$('mode').addEventListener('click', function(){ wake(); if(st.show) endDemo(); setDots(!dotsOn); });
$('hear').addEventListener('click', wake); $('show').addEventListener('click', function(){ wake(); if(st && !st.wait) key(); });
$('snd').addEventListener('click', function(){ if(st && !st.wait) key(); });
var P = $('pad');
P.addEventListener('pointerdown', down); P.addEventListener('pointermove', move); P.addEventListener('pointerup', up);
P.addEventListener('pointercancel', function(e){ if(pen !== null && e.pointerId === pen.id){ stopPen(); if(st.cur){ st.cur = null; ink(); } } });
P.addEventListener('touchmove', function(e){ e.preventDefault(); }, { passive: false });   // older Safari: the page must not move under a writing finger
P.addEventListener('contextmenu', function(e){ e.preventDefault(); });
document.addEventListener('keydown', keys);
if($('printAll')) $('printAll').addEventListener('click', function(){ print(D.LEVELS); });
// the list of levels is where a parent looks: one quiet line there prints this level's sheet, in every language
new MutationObserver(todo).observe($('clue'), { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
new MutationObserver(function(){
  var box = document.querySelector('#card .list');
  if(!box || $('sheetBtn')) return;
  box.insertBefore(G.btn('txt', IC('printer') + ' ' + T('sheet'), 'sheetBtn', function(){ print([D.LEVELS[S.lvl]]); }), $('closeBtn'));
}).observe($('card'), { childList: true });

window.LT = { get R(){ return R; }, get step(){ return R && C.now(R); }, get waits(){ return !st || st.wait || st.show; }, get dots(){ return dotsOn; }, setDots: setDots, ox: ox, OY: OY, W: W, H: H, sheet: sheet,
  get tr(){ return st && st.tr; }, get ink(){ return st ? st.strokes.length : 0; } };
G.open();
})();

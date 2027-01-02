/* Ask It!: the room of a round as one inline SVG, 360 x 200 (360 x 160 without the note). Nothing new is drawn from outside: the furniture and the things
   are the drawings of Three Blue Cats (TBC_ART), the child is one of Who Is It? (WI_ART) with a name tag, and the note on the
   wall (what, when, where) is made of a few flat shapes of our own. No emoji, no photo, no AI image.
   AI_ART.scene(S) → svg markup; S is a room of core.js. What a drawing shows one way only:
     on = standing on top · under = on the floor between the legs · in = looking out of the open box · next to = on the floor
     to the left of the furniture (the child always stands to its right). */
window.AI_ART = (function(){
'use strict';
var K = '#18203a', W = '#fff', Y = '#ffd23f', O = '#ff9533', RD = '#ec4a48', B = '#3f9bea', LB = '#a9dcff', G = '#4db552', DG = '#2c8443', BR = '#9a5f38', TN = '#dba868', PU = '#8b6be0';
var T = window.TBC_ART, WI = window.WI_ART, FLOOR = 180;
// the four children: always the same look for a name
var LOOK = [
  { g: 'she', skin: 1, hc: 'black', hl: 'long', hs: 0, low: 0, hatk: 0, top: 'dress', tc: 'red' },
  { g: 'he', skin: 0, hc: 'brown', hl: 'short', hs: 0, low: 1, hatk: 0, top: 'shirt', tc: 'blue' },
  { g: 'she', skin: 2, hc: 'brown', hl: 'short', hs: 1, low: 2, hatk: 0, top: 'shirt', tc: 'yellow' },
  { g: 'he', skin: 3, hc: 'black', hl: 'short', hs: 2, low: 0, hatk: 0, top: 'shirt', tc: 'green' }
];
function R(x, y, w, h, r, f){ return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + f + '"/>'; }
function C(x, y, r, f){ return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '"/>'; }
function P(d, f){ return '<path d="' + d + '" fill="' + f + '"/>'; }
function L(d, c, w){ return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
function txt(x, y, s, size, fill){ return '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-family="Fredoka,Rubik,Trebuchet MS,sans-serif" font-weight="600" font-size="' + size + '" fill="' + (fill || K) + '">' + s + '</text>'; }
// a drawing of another game, set at (x, y), w wide and h high
function put(svg, x, y, w, h){ return svg.replace('<svg ', '<svg x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" overflow="visible" '); }

// furniture: name → width in the room, its own width and height, how far below its top a thing stands "on" it, room under it
var F = { table: { w: 140, bw: 160, bh: 88, on: 0, under: 50 }, bed: { w: 160, bw: 216, bh: 112, on: 44 }, box: { w: 104, bw: 112, bh: 80 } };
var MID = 180;
function row(thing, color, n, cx, bottom, size){   // n things side by side, standing on a line
  var s = '', x0 = cx - n * size / 2;
  for(var i = 0; i < n; i++) s += put(T.draw(thing, color || undefined), x0 + i * size, bottom - size, size, size * 1.04);
  return s;
}
function furniture(S){
  var f = F[S.furn], k = f.w / f.bw, h = f.bh * k, x = MID - f.w / 2, y = FLOOR - h, n = S.n;
  var piece = function(part){ var p = T.place(S.furn, part); return p ? put(p, x, y, f.w, h) : ''; };
  if(S.prep === 'in') return piece('back') + row(S.thing, S.color, n, MID, y + h * .5, Math.min(36, (f.w - 14) / n)) + piece('front');
  if(S.prep === 'on') return piece('full') + row(S.thing, S.color, n, MID + (S.furn === 'bed' ? 14 : 0), y + f.on * k + 2, Math.min(36, (f.w - (S.furn === 'bed' ? 44 : 14)) / n));
  if(S.prep === 'under') return row(S.thing, S.color, n, MID, FLOOR, Math.min(f.under * k - 2, (f.w - 44) / n)) + piece('full');
  // next to: on the floor, left of the furniture; four or five stand in two rows
  var room = x - 12, back = n > 3 ? Math.ceil(n / 2) : n, front = n - back, size = Math.min(34, room / back);
  return piece('full') + row(S.thing, S.color, back, x - 6 - back * size / 2, FLOOR - (front ? 6 : 0), size) + (front ? row(S.thing, S.color, front, x - 6 - back * size / 2, FLOOR + 14, size) : '');
}
function child(S){
  var k = {}, o = LOOK[S.kid], key; for(key in o) k[key] = o[key]; k.feel = S.feel;
  var w = 86, h = w * 144 / 108, x = 270, y = FLOOR + 6 - h;
  return '<svg x="' + x + '" y="' + y.toFixed(1) + '" width="' + w + '" height="' + h.toFixed(1) + '" viewBox="-4 -12 108 144" overflow="visible">' + WI.child(k, 'stand') + '</svg>' +
    R(x + w / 2 - 28, y - 14, 56, 22, 11, W) + txt(x + w / 2, y + 2.5, window.AI_CORE.KIDS[S.kid], 16);
}
// the note on the wall: what (a balloon = party, a cup = game, a basket = picnic), when (the day, or the hour as a clock shows it), where
var EV = {
  party: function(){ return L('M24 30 Q20 36 25 42', '#6b7488', 1.6) + '<ellipse cx="24" cy="17" rx="10.5" ry="13" fill="' + RD + '"/>' + P('M21 29 H27 L24 33Z', RD) + '<ellipse cx="20.5" cy="12" rx="2.6" ry="4" fill="#ff9b92"/>'; },
  game: function(){ return P('M12 6 H36 V16 Q36 28 24 28 Q12 28 12 16Z', Y) + L('M12 10 H6 Q6 20 14 21 M36 10 H42 Q42 20 34 21', '#dd9c12', 3) + R(21, 27, 6, 8, 0, '#dd9c12') + R(14, 34, 20, 6, 2, BR); },
  picnic: function(){ return L('M12 22 Q24 0 36 22', BR, 3.4) + P('M6 20 H42 L38 40 Q37 42 35 42 H13 Q11 42 10 40Z', TN) + R(5, 18, 38, 6, 3, BR) + P('M16 18 H32 L30 26 H18Z', RD) + L('M16 30 H32 M15 36 H33', BR, 1.6); }
};
var SPOT = {
  park: function(){ return R(0, 22, 40, 8, 3, '#a5de73') + R(17, 14, 6, 12, 2, BR) + C(20, 10, 9, DG) + C(12, 14, 6, G) + C(28, 14, 6, G); },
  beach: function(){ return R(0, 20, 40, 10, 3, Y) + P('M0 14 Q5 10 10 14 T20 14 T30 14 T40 14 V22 H0Z', B) + C(32, 6, 5, O) + L('M14 26 V10', W, 2.4) + P('M4 12 Q14 -2 24 12Z', RD); },
  home: function(){ return R(5, 12, 30, 18, 2, '#ffcf9c') + P('M2 13 L20 2 L38 13Z', RD) + R(17, 19, 6, 11, 1, BR) + R(8, 16, 6, 6, 1, LB) + R(26, 16, 6, 6, 1, LB); }
};
var HOUR = { two: 2, three: 3, four: 4, five: 5, six: 6 };
function note(N){
  var s = '<g transform="translate(5 5) scale(.92)">' + R(2, 3, 100, 112, 8, 'rgba(24,32,58,.12)') + R(0, 0, 100, 112, 8, W) + C(50, 5, 4.5, RD);
  s += '<g transform="translate(6 12)">' + EV[N.ev]() + '</g>';
  s += '<g transform="translate(54 16)">' + SPOT[N.spot]() + '</g>';
  s += R(8, 58, 84, 3, 1.5, '#e6e9f0');
  if(N.day) s += R(8, 68, 84, 34, 8, LB) + R(8, 68, 84, 9, 4, B) + txt(50, 96, N.day, N.day.length > 7 ? 14 : 16);
  else s += R(14, 68, 72, 34, 8, K) + txt(50, 93, HOUR[N.hour] + ':00', 24, Y);
  return s + '</g>';
}
function scene(S){
  // without a note the room is lower: the empty wall is left out
  return '<svg viewBox="' + (S.note ? '0 0 360 200' : '0 40 360 160') + '" role="img" aria-hidden="true" focusable="false">' + R(0, 0, 360, 200, 0, '#fff1d0') + R(0, 150, 360, 50, 0, '#e9c98f') + R(0, 150, 360, 4, 0, '#d9b477') +
    (S.note ? note(S.note) : '') + furniture(S) + child(S) + '</svg>';
}
return { scene: scene, LOOK: LOOK };
})();

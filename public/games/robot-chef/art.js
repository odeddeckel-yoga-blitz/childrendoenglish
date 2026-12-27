/* Robot Chef: every picture in the game, our own drawings (flat shapes, one palette, dot eyes, no outlines, no emoji).
   RC_ART.food(it, ctx, open) → a food in the state it is in (whole, cut, mixed, cooked, dirty, wet), 100 × 104, ground at 94.
   ctx '' = standing · 'bowl' / 'pan' = filling it · 'top' = poured over another food · 'flat' = lying. open = food lies on it.
   back(K, …) / front(K, …) = the kitchen (200 × 104) behind and in front of the food; robot(mood) · tool(name) · ui(name). */
window.RC_ART = (function(){
  'use strict';
  var D = window.RC_DATA, C0 = window.RC_CORE;
  var K='#18203a',W='#fff',CR='#fff1d0',Y='#ffd23f',DY='#dd9c12',O='#ff9533',DO='#d9701c',RD='#ec4a48',DR='#b52d33',PK='#ff9ec4',PU='#8b6be0',B='#3f9bea',LB='#a9dcff',DB='#2a63b5',G='#4db552',DG='#2c8443',LG='#a5de73',BR='#9a5f38',DBR='#6b3f26',TN='#dba868',GR='#9aa4b5',LGR='#dbe1ea',DGR='#5d6778';
  function n1(v){ return Math.round(v * 10) / 10; }
  function E(x,y,a,b,f,t){ return '<ellipse cx="'+n1(x)+'" cy="'+n1(y)+'" rx="'+n1(a)+'" ry="'+n1(b)+'" fill="'+f+'"'+(t?' transform="'+t+'"':'')+'/>'; }
  function C(x,y,r,f){ return E(x,y,r,r,f); }
  function P(d,f){ return '<path d="'+d+'" fill="'+f+'"/>'; }
  function R(x,y,w,h,r,f,t){ return '<rect x="'+n1(x)+'" y="'+n1(y)+'" width="'+n1(w)+'" height="'+n1(h)+'" rx="'+r+'" fill="'+f+'"'+(t?' transform="'+t+'"':'')+'/>'; }
  function L(d,c,w){ return '<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function T(s,t){ return '<g transform="'+t+'">'+s+'</g>'; }
  function leaf(x,y,l,w,a,f){ return '<path transform="translate('+x+' '+y+') rotate('+a+')" d="M0 0 C'+w+' '+(-l*.3)+' '+w+' '+(-l*.8)+' 0 '+(-l)+' C'+(-w)+' '+(-l*.8)+' '+(-w)+' '+(-l*.3)+' 0 0Z" fill="'+f+'"/>'; }
  function hex(c){ if(c.length===4) c='#'+c[1]+c[1]+c[2]+c[2]+c[3]+c[3]; return [1,3,5].map(function(i){ return parseInt(c.substr(i,2),16); }); }
  function mix(a,b,t){ a=hex(a); b=hex(b); return '#'+a.map(function(v,i){ return ('0'+Math.round(v+(b[i]-v)*t).toString(16)).slice(-2); }).join(''); }
  // out of the pan or the oven: every colour a little golden brown (not the ink, not the dishes)
  function toast(s,t){ return s.replace(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/g,function(c){ return c===K?c:mix(c,'#a85f22',t||.25); }); }
  function three(f){ return T(f(0),'translate(-23 0)')+T(f(1),'translate(23 0)')+T(f(2),'translate(0 9)'); }   // three slices, the front one last
  function coin(r,skin,flesh,inner){ return function(){ return C(50,94-r-9,r,skin)+C(50,94-r-9,r*.86,flesh)+(inner?T(inner,'translate(50 '+(94-r-9)+')'):''); }; }
  function ring(n,r,f){ var s=''; for(var i=0;i<n;i++){ var a=i*2*Math.PI/n; s+=f(r*Math.cos(a),r*Math.sin(a),i*360/n); } return s; }

  var toastSlice=function(x,y,s,a){ return T(P('M-26 30 V-8 Q-34 -12 -32 -22 Q-28 -34 0 -34 T32 -22 Q34 -12 26 -8 V30 Q26 34 22 34 H-22 Q-26 34 -26 30Z',BR)+P('M-21 27 V-10 Q-28 -14 -26 -21 Q-22 -29 0 -29 T26 -21 Q28 -14 21 -10 V27 Q21 29 19 29 H-19 Q-21 29 -21 27Z',CR),'translate('+x+' '+y+') rotate('+(a||0)+') scale('+(s||1)+')'); };
  function glass(f,t){ return P('M28 26 H72 L66 90 Q65 94 61 94 H39 Q35 94 34 90Z','#d3ecf8')+P('M31.5 '+(t||44)+' H68.5 L64 88 Q63.6 91 61 91 H39 Q36.4 91 36 88Z',f)+R(26,22,48,7,3.5,W); }
  function dish(f,rim){ return E(50,60,42,13,rim)+E(50,59,37,9.5,f)+P('M8 60 Q10 94 38 94 H62 Q90 94 92 60 Q88 74 50 74 T8 60Z',rim); }
  function blob(f,x){ return P('M6 84 Q4 74 20 73 Q34 66 50 71 Q68 65 80 73 Q98 75 94 85 Q92 95 72 93 Q58 98 44 94 Q24 98 12 92 Q6 90 6 84Z',f)+(x||''); }

  // one food: whole / cut, each as a function of s = { cook, open }
  var FOOD={
    tomato:[function(){ return C(50,60,34,RD)+E(36,48,6,10,'#ff8b87','rotate(28 36 48)')+[-64,-26,26,64].map(function(a){ return leaf(50,31,19,6,a,DG); }).join('')+L('M50 30 Q50 22 55 18',DG,5); },
      function(){ return three(coin(25,RD,'#ff8a80',ring(4,11,function(x,y,a){ return E(x,y,7,4.6,'#ffd9a0','rotate('+a+' '+n1(x)+' '+n1(y)+')'); }))); }],
    bread:[function(){ return P('M8 88 V58 Q2 52 4 44 Q10 28 50 28 T96 44 Q98 52 92 58 V88 Q92 94 86 94 H14 Q8 94 8 88Z',TN)+P('M8 58 Q2 52 4 44 Q10 28 50 28 T96 44 Q98 52 92 58 Q50 48 8 58Z',BR)+L('M30 36 L24 48 M50 33 V46 M70 36 L76 48',CR,4); },
      function(s){ return s.open ? R(5,79,90,15,7,BR)+E(50,81,45,9,BR)+E(50,80,41,7,CR) : toastSlice(34,58,.96,-9)+toastSlice(66,60,.96,7); }],
    cheese:[function(s){ return s.cook ? blob(Y)+P('M10 74 L60 40 Q88 44 92 74Z',Y)+P('M10 74 H92 Q94 88 86 88 Q80 88 80 80 Q72 80 72 90 Q70 96 64 92 Q62 82 50 82 Q44 82 44 88 Q38 94 34 86 Q34 80 22 80 Q10 82 10 74Z','#ffc52e')+E(58,60,8,5,DY)+E(76,66,5,3.6,DY) : P('M6 62 L62 30 Q90 34 94 62Z','#ffe27a')+R(6,61,88,33,4,Y)+C(26,78,7,DY)+C(54,72,5,DY)+C(74,82,8,DY)+E(62,48,8,4,DY); },
      function(s){ return s.cook ? FOOD.cheese[0](s) : [[-20,-8,-6],[20,-4,8],[0,4,0]].map(function(q,i){ return T(R(24,40,52,48,7,i===2?Y:'#ffc52e')+C(40,54,6,DY)+C(60,64,7,DY)+C(42,76,5,DY),'translate('+q[0]+' '+q[1]+') rotate('+q[2]+' 50 60)'); }).join(''); }],
    egg:[function(s){ return s.cook ? P('M4 78 Q4 64 22 64 Q34 52 52 58 Q72 50 82 64 Q98 66 96 80 Q96 92 76 90 Q62 98 46 92 Q28 98 16 90 Q4 90 4 78Z',W)+E(50,74,19,12,Y)+E(44,70,6,3,'#fff0a8') : P('M50 18 C68 18 80 46 80 64 A30 30 0 0 1 20 64 C20 46 32 18 50 18Z','#f0bf8a')+E(38,48,5.4,10,W,'rotate(18 38 48)'); },
      function(){ return [[30,66,-10],[70,68,10]].map(function(q){ return T(P('M0 -32 C16 -32 25 -8 25 6 A25 22 0 0 1 -25 6 C-25 -8 -16 -32 0 -32Z','#e9d6b6')+P('M0 -28 C13 -28 21.5 -7 21.5 5 A21.5 18.5 0 0 1 -21.5 5 C-21.5 -7 -13 -28 0 -28Z',W)+C(0,3,11,Y),'translate('+q[0]+' '+q[1]+') rotate('+q[2]+')'); }).join(''); }],
    milk:[function(){ return R(37,6,26,12,4,B)+P('M39 16 H61 V32 Q74 42 74 54 V86 Q74 94 66 94 H34 Q26 94 26 86 V54 Q26 42 39 32Z','#d3ecf8')+P('M31 50 Q50 44 69 50 V85 Q69 90 65 90 H35 Q31 90 31 85Z',W)+R(26,58,48,20,0,B)+E(44,68,7,5.4,W)+E(57,66,5,4,W); }],
    banana:[function(){ return P('M78 10 Q86 8 86 16 Q92 58 62 80 Q36 96 12 84 Q8 80 14 76 Q44 74 60 52 Q74 34 76 14Z',Y)+L('M22 80 Q50 78 66 56 Q78 38 80 22','#fff0a8',4)+R(76,5,10,12,3,DBR,'rotate(8 81 11)')+C(13,80,4.4,DBR); },
      function(){ return three(coin(23,Y,'#fff6cf',ring(3,6,function(x,y){ return C(x,y,2.4,DY); }))); }],
    apple:[function(){ return P('M50 32 C62 20 90 24 88 54 C86 80 68 94 58 92 Q50 88 42 92 C32 94 14 80 12 54 C10 24 38 20 50 32Z',RD)+L('M50 32 Q50 18 56 10',DBR,5)+leaf(54,22,26,9,68,G)+E(30,46,5,10,'#ff8b87','rotate(16 30 46)'); },
      function(){ return [[28,-10],[72,10]].map(function(q){ return T(P('M0 -24 C10 -32 27 -28 26 -4 C25 16 10 28 0 24 C-10 28 -25 16 -26 -4 C-27 -28 -10 -32 0 -24Z',RD)+P('M0 -19 C9 -26 22 -23 21.5 -4 C20 13 9 22 0 19 C-9 22 -20 13 -21.5 -4 C-22 -23 -9 -26 0 -19Z','#fff6df')+P('M0 -11 Q12 2 0 13 Q-12 2 0 -11Z','#f1dfb0')+E(-3.6,2,1.9,4,DBR,'rotate(12)')+E(3.6,2,1.9,4,DBR,'rotate(-12)')+L('M0 -23 V-31',DBR,3.6),'translate('+q[0]+' 66) rotate('+q[1]+')'); }).join(''); }],
    carrot:[function(){ return leaf(70,34,30,8,10,DG)+leaf(72,36,28,8,48,G)+leaf(74,40,26,7,84,DG)+P('M60 28 Q80 26 80 46 Q74 60 14 92 Q8 94 10 88 Q42 32 60 28Z',O)+L('M50 42 L58 50 M38 56 L46 62 M56 60 L62 54 M28 74 L34 77',DO,3.4); },
      function(){ return three(coin(23,DO,O,C(0,0,9,'#ffc077')+ring(6,14,function(x,y){ return C(x,y,1.7,'#ffc077'); }))); }],
    potato:[function(){ return P('M16 66 Q12 42 36 38 Q58 28 78 42 Q94 58 84 76 Q74 94 48 92 Q20 92 16 66Z','#cf9d5b')+E(38,54,9,5,'#e3bd84','rotate(-22 38 54)')+E(58,52,3.6,2.2,BR)+E(70,66,3.6,2.2,BR)+E(46,74,3.6,2.2,BR)+E(28,70,3,2,BR); },
      function(s){ var c=s.cook?'#ffc94d':'#ffe9ae', d=s.cook?DY:'#e8c876'; return [[12,44,-24],[30,32,-9],[46,28,3],[60,32,14],[74,44,27],[24,58,-60],[62,62,58],[38,50,-2]].map(function(q){ return R(q[0],q[1],12,46,2.4,d,'rotate('+q[2]+' '+(q[0]+6)+' '+(q[1]+30)+')')+R(q[0],q[1],8,46,2.4,c,'rotate('+q[2]+' '+(q[0]+6)+' '+(q[1]+30)+')'); }).join(''); }],
    onion:[function(){ return L('M50 30 Q46 16 40 10 M51 30 Q54 14 62 9',G,5)+P('M50 28 Q56 38 74 44 Q92 54 86 74 Q80 92 50 92 T14 74 Q8 54 26 44 Q44 38 50 28Z','#b98ad0')+L('M50 34 Q30 52 40 90 M50 34 Q70 52 60 90 M46 36 Q14 54 24 84 M54 36 Q86 54 76 84','#dcbfe8',3)+L('M44 93 L42 98 M50 93 V99 M56 93 L58 98',TN,2.4); },
      function(){ return three(function(){ return C(50,64,24,'#b98ad0')+C(50,64,20.5,W)+C(50,64,16,'#d9b9e6')+C(50,64,13,W)+C(50,64,8.4,'#d9b9e6')+C(50,64,5.4,W); }); }],
    fish:[function(s){ return P('M68 66 L95 46 Q88 66 95 88Z',DO)+P('M42 44 Q54 32 66 50Z',DO)+E(43,67,37,23,O)+P('M52 46 Q62 67 52 88 Q44 67 52 46Z',Y)+C(23,62,5.6,W)+C(22,62,3.2,K)+L('M10 72 Q15 75 19 72',K,2.6)+(s.cook?L('M36 50 L30 84 M66 54 L62 80',DBR,4):''); },
      function(s){ return [[20,6],[50,-6],[80,6]].map(function(q){ return T(R(-17,-14,34,26,8,'#ff8f6b')+L('M-9 -11 Q-3 0 -9 9 M0 -12 Q6 0 0 10 M9 -11 Q15 0 9 9','#ffd3c2',3)+R(-17,9,34,5,2.5,s.cook?DBR:GR),'translate('+q[0]+' '+(74+q[1])+')'); }).join(''); }],
    rice:[function(){ return P('M16 58 Q22 28 50 28 T84 58Z',W)+[[34,46,20],[44,36,-30],[56,42,10],[66,50,-20],[48,52,60],[28,54,-40],[60,32,40],[74,55,30]].map(function(q){ return E(q[0],q[1],5,2.3,'#e6dcc4','rotate('+q[2]+' '+q[0]+' '+q[1]+')'); }).join('')+P('M8 56 H92 Q90 94 62 94 H38 Q10 94 8 56Z',B)+R(6,52,88,8,4,DB); }],
    cucumber:[function(){ return T(R(6,48,88,30,15,'#3f9f48')+L('M20 55 H80 M16 64 H84 M22 72 H78','#7fcf6d',2.6)+E(92,63,3,5,DG),'rotate(-20 50 64) translate(0 4)'); },
      function(){ return three(coin(23,'#3f9f48','#d6f2b8',ring(6,10,function(x,y,a){ return E(x,y,3.6,1.8,'#8fcf72','rotate('+a+' '+n1(x)+' '+n1(y)+')'); }))); }],
    strawberry:[function(){ return P('M50 94 Q18 76 16 50 Q16 32 34 32 Q44 32 50 36 Q56 32 66 32 Q84 32 84 50 Q82 76 50 94Z','#f0466a')+[[34,50],[50,48],[66,50],[42,63],[58,63],[50,77]].map(function(q){ return E(q[0],q[1],2,3.2,CR); }).join('')+[-78,-38,0,38,78].map(function(a){ return leaf(50,34,22,7,a,DG); }).join('')+L('M50 30 V18',DG,5); },
      function(){ return [[30,-8],[70,8]].map(function(q){ return T(P('M0 32 Q-24 16 -25 -6 Q-25 -20 -12 -20 Q-4 -20 0 -16 Q4 -20 12 -20 Q25 -20 25 -6 Q24 16 0 32Z','#f0466a')+P('M0 22 Q-15 10 -15 -4 Q-14 -12 0 -9 Q14 -12 15 -4 Q15 10 0 22Z','#ffb3c2')+P('M0 12 Q-6 4 0 -5 Q6 4 0 12Z',W)+leaf(0,-15,13,4,-40,DG)+leaf(0,-15,13,4,40,DG),'translate('+q[0]+' 62) rotate('+q[1]+')'); }).join(''); }],
    lemon:[function(){ return T(P('M6 60 Q14 56 18 48 Q30 30 50 30 T82 48 Q86 56 94 60 Q86 64 82 72 Q70 90 50 90 T18 72 Q14 64 6 60Z','#ffe14d')+E(38,46,10,5,'#fff6b8','rotate(-24 38 46)')+[[60,50],[66,66],[46,72],[32,64]].map(function(q){ return C(q[0],q[1],1.8,DY); }).join(''),'rotate(-10 50 60)'); },
      function(){ return three(coin(24,'#ffd21f','#fffbe0',ring(6,10.5,function(x,y,a){ return P('M0 -5 Q8 -6 8 0 T0 5 Q-6 0 0 -5Z','#ffe14d').replace('/>',' transform="translate('+n1(x)+' '+n1(y)+') rotate('+a+')"/>'); }))); }],
    flour:[function(){ return P('M22 26 Q24 20 30 20 H70 Q76 20 78 26 L82 88 Q82 94 76 94 H24 Q18 94 18 88Z','#e9cb93')+P('M22 26 Q24 14 32 10 Q50 16 68 10 Q76 14 78 26Z','#d3ad6b')+R(28,42,44,36,6,W)+L('M50 74 V50',DY,3)+[[52,-1],[59,-1],[66,-1],[52,1],[59,1],[66,1]].map(function(q){ return E(50+q[1]*6,q[0],5.6,2.8,DY,'rotate('+(q[1]*-38)+' '+(50+q[1]*6)+' '+q[0]+')'); }).join(''); }],
    honey:[function(){ return L('M60 30 L76 4',BR,6)+P('M22 36 H78 Q88 50 88 66 T76 94 H24 Q12 82 12 66 T22 36Z','#f2a51d')+E(30,58,5,13,'#ffd68a','rotate(8 30 58)')+R(18,26,64,12,6,'#c9812f')+R(34,56,38,24,5,CR)+E(53,68,8,6,Y)+L('M50 63 V73 M56 63 V73',K,2.6)+E(47,61,4.6,3,LB,'rotate(-24 47 61)')+E(58,61,4.6,3,LB,'rotate(24 58 61)'); }],
    cake:[function(s){ var c=s.cook; return (c?P('M10 66 V44 Q10 28 24 30 Q36 20 50 28 Q64 20 76 30 Q90 28 90 44 V66Z','#f0b04a')+P('M10 48 Q10 28 24 30 Q36 20 50 28 Q64 20 76 30 Q90 28 90 48 Q84 58 76 48 Q68 42 62 52 Q56 62 48 50 Q42 42 34 50 Q26 60 20 50 Q14 44 10 48Z',PK)+C(28,38,2.4,W)+C(44,36,2.4,Y)+C(60,38,2.4,W)+C(76,40,2.4,Y):E(50,58,41,9,'#ffd3e0')+E(50,57,36,6.4,'#ffe6ee'))+P('M6 58 H94 L88 90 Q87 94 83 94 H17 Q13 94 12 90Z',GR)+R(4,56,92,7,3.5,LGR)+L('M24 68 L26 88 M42 68 L43 88 M58 68 L57 88 M76 68 L74 88','#808b9d',3); },
      function(s){ var a=s.cook?'#f0b04a':'#ffe9c2'; return P('M8 58 L72 44 Q92 48 92 58Z',PK)+R(8,58,84,36,5,a)+R(8,72,84,8,0,W)+P('M8 56 H92 V62 Q84 70 77 63 Q70 58 64 64 Q56 72 49 64 Q42 58 35 64 Q28 70 21 63 Q14 58 8 63Z',PK); }],
    cookie:[function(s){ return C(50,62,32,s.cook?'#d59a55':'#f2ddb0')+C(50,60,29,s.cook?'#e0aa66':'#f9ebc9')+[[38,48],[58,46],[46,64],[66,64],[34,70],[54,80]].map(function(q){ return C(q[0],q[1],4.2,DBR); }).join(''); },
      function(s){ var c=s.cook?'#e0aa66':'#f9ebc9', d=s.cook?'#d59a55':'#f2ddb0'; return P('M42 30 Q10 34 10 62 T42 94 L36 82 L44 72 L35 62 L44 50 L36 40Z',d)+P('M60 30 Q92 34 92 62 T60 94 L54 82 L62 72 L53 62 L62 50 L54 40Z',c)+[[24,54],[28,74],[72,48],[78,66],[70,80]].map(function(q){ return C(q[0],q[1],4.2,DBR); }).join(''); }],
    pizza:[function(s){ var cr=s.cook?'#d99a4e':'#f5dfb0'; return E(50,80,49,15,mix(cr,'#8a5a2b',.25))+E(50,78,49,14.5,cr)+E(50,77.5,42,11.4,RD)+E(50,77,39.6,10,s.cook?'#ffc94d':'#ffe9a8')+[[30,75],[50,82],[69,76],[50,71]].map(function(q){ return E(q[0],q[1],6.4,2.8,s.cook?'#b52d33':RD); }).join('')+(s.cook?E(40,79,3,1.4,DO)+E(61,80,3,1.4,DO):''); },
      function(s){ return FOOD.pizza[0](s)+L('M8 75 L92 81 M34 65 L66 91 M68 65 L32 91',s.cook?'#9b5b25':'#c9a45f',2.6); }],
    soup:[function(){ return dish('#f08c2e',W)+E(36,58,5,2,G)+E(58,60,5,2,'#ffc077')+E(66,56,3.4,1.6,G)+E(48,56,4,1.7,'#ffc077')+R(22,82,56,4,2,LB); }],
    water:[function(){ return glass('#7cc8f2')+E(44,60,3.4,3.4,W)+E(55,72,2.6,2.6,W); }],
    mushroom:[function(){ return P('M38 56 H62 L66 88 Q50 98 34 88Z',CR)+P('M8 58 Q12 18 50 18 T92 58 Q50 70 8 58Z','#c08a5c')+E(34,40,9,5,'#e0b58c','rotate(-24 34 40)')+E(62,36,6,3.6,'#e0b58c'); },
      function(){ return three(function(){ return P('M41 62 H59 L61 86 Q50 91 39 86Z',CR)+P('M22 64 Q24 38 50 38 T78 64 Q50 71 22 64Z','#c08a5c')+P('M27 62 Q29 43 50 43 T73 62 Q50 67 27 62Z',CR)+L('M34 58 V54 M42 60 V54 M58 60 V54 M66 58 V54','#c9a583',2.4); }); }],
    chocolate:[function(s){ return s.cook ? blob('#7a4528',E(34,79,9,3,'#a5694a')) : T(R(20,24,60,70,6,'#7a4528')+[0,1,2].map(function(r){ return [0,1].map(function(c){ return R(25+c*26,29+r*21,24,18,3,'#935a38')+R(28+c*26,31+r*21,18,4,2,'#ad7450'); }).join(''); }).join(''),'rotate(-8 50 60)'); },
      function(s){ return s.cook ? FOOD.chocolate[0](s) : [[10,64,-8],[40,68,4],[68,62,10],[26,40,6],[54,42,-8]].map(function(q){ return R(q[0],q[1],25,24,3,'#7a4528','rotate('+q[2]+' '+(q[0]+12)+' '+(q[1]+12)+')')+R(q[0]+4,q[1]+3,17,5,2,'#a5694a','rotate('+q[2]+' '+(q[0]+12)+' '+(q[1]+12)+')'); }).join(''); }],
    'ice cream':[function(s){ return s.cook ? blob('#ffb9d3',E(30,80,9,3,W)+E(66,84,11,3.4,CR))+T(P('M28 52 H72 L52 92 Q50 96 48 92Z',TN)+L('M36 56 L56 82 M64 56 L44 82',BR,3),'rotate(-76 50 70) translate(-6 16) scale(.9)')+C(62,68,5,RD) : P('M28 54 H72 L52 92 Q50 96 48 92Z',TN)+L('M36 58 L56 80 M64 58 L44 80',BR,3)+C(37,44,16,PK)+C(63,44,16,CR)+C(50,28,17,'#7a4528')+C(50,11,5.6,RD); },
      function(s){ return s.cook ? FOOD['ice cream'][0](s) : T(P('M30 54 H70 L52 92 Q50 96 48 92Z',TN)+L('M38 58 L56 78 M62 58 L44 78',BR,3)+C(50,44,17,PK),'translate(-24 0)')+C(64,77,16,CR)+C(84,82,12,'#7a4528')+C(76,58,5.6,RD); }]
  };
  var POUR={ milk:W, honey:'#f2a51d', soup:'#f08c2e', water:'#8fd0f5', chocolate:'#7a4528', flour:'#fff8ea', rice:'#fff8ea' };
  function grains(x0,y0,w,h,c){ var s='',i; for(i=0;i<9;i++) s+=E(x0+(i*37%100)/100*w,y0+(i*53%100)/100*h,3.4,1.6,c,'rotate('+(i*47%180)+' '+n1(x0+(i*37%100)/100*w)+' '+n1(y0+(i*53%100)/100*h)+')'); return s; }
  function blend(parts){ var c=null,i; parts.forEach(function(p){ if(p==='water') return; var q=D.FOODS[p].c; c=c?mix(c,q,.42):q; }); return c||D.FOODS.water.c; }
  function bits(parts,pts){   // what is in it can still be seen: a few bits in its own colour
    var show=parts.filter(function(p){ return ['milk','water','flour','egg','honey','soup'].indexOf(p)<0; }); if(!show.length) return '';
    return pts.map(function(q,i){ var c=D.FOODS[show[i%show.length]].c; return i%2?E(q[0],q[1],4.6,2.8,c):R(q[0]-4,q[1]-3,8,6,1.8,mix(c,K,.08),'rotate('+(i*31%60-30)+' '+q[0]+' '+q[1]+')'); }).join('');
  }
  // a mixture, or something poured: in the bowl, in the pan, over a food, or flat on a plate
  function lying(it,ctx){
    var parts=it.f==='mix'?it.parts:[it.f], kind=it.f==='mix'?C0.kind(it):'', col=it.f==='mix'?blend(parts):POUR[it.f]||D.FOODS[it.f].c, s='';
    if(it.f==='mix'&&kind==='batter') col=mix(col,CR,.3);
    var li=mix(col,W,.4), dk=mix(col,'#8a4a1a',.22);
    if(kind==='salad'){
      var heap=[]; for(var i=0;i<20;i++){ var r=i<8?0:i<14?1:i<18?2:3, m=[8,6,4,2][r], j=[i,i-8,i-14,i-18][r]; heap.push([50+(j-(m-1)/2)*(ctx==='bowl'?9.6:9.6),(ctx==='bowl'?90:88)-r*8]); }
      s=heap.map(function(q,i){ var c=D.FOODS[parts[i%parts.length]].c; if(it.cook) c=mix(c,'#a85f22',.28); return i%3===1?C(q[0],q[1],5.8,mix(c,W,.25)):R(q[0]-6,q[1]-6,12,11,3,i%2?c:mix(c,K,.1),'rotate('+(i*41%70-35)+' '+n1(q[0])+' '+n1(q[1])+')'); }).join('');
      return s;
    }
    if(ctx==='bowl'){ return E(50,88,45,10.5,dk)+E(50,87,43,9,col)+(it.f==='mix'?L('M26 87 Q36 80 50 82 T70 88 Q60 94 48 91 T44 86',li,3):E(38,85,12,2.6,li))+(it.f==='rice'||it.f==='flour'?P('M14 87 Q30 66 50 66 T86 87Z',col)+(it.f==='rice'?grains(26,70,46,14,'#e0d3b4'):''):'')+bits(parts,[[24,88],[37,92],[62,85],[74,89],[52,94],[46,80]])+(it.cook?C(30,84,3,li)+C(66,92,2.6,li):''); }
    if(kind==='batter'&&it.cook){ return E(50,86,46,11,'#b9752f')+E(50,82,46,11,mix('#eaae55',col,.25))+E(50,80.5,38,7.6,mix('#f6cc80',col,.3))+bits(parts,[[28,81],[44,85],[60,78],[72,83],[50,76],[36,76]]); }
    if(kind==='soup'&&ctx!=='pan') return dish(col,W)+bits(parts,[[28,60],[42,63],[58,57],[70,61],[50,55]])+R(22,82,56,4,2,LB);
    if(ctx==='pan') return E(50,88,46,9,dk)+E(50,87,43,7.4,col)+L('M22 86 Q36 81 50 85',li,2.6)+bits(parts,[[26,87],[42,90],[60,84],[74,88]])+(it.cook&&(D.FOODS[parts[0]]||{}).wet?C(36,86,3.4,li)+C(60,89,3,li)+C(68,84,2.2,li):'');
    if(ctx==='top') return P('M4 84 Q6 74 50 74 T96 84 Q98 92 92 104 Q88 110 84 102 Q82 94 74 94 Q70 100 68 112 Q64 118 60 110 Q60 96 50 96 Q42 96 40 104 Q36 110 32 102 Q30 94 22 94 Q18 96 16 106 Q12 112 8 104 Q2 92 4 84Z',col)+E(34,80,14,2.8,li)+(it.f==='rice'?grains(16,76,64,14,'#d9caa6'):'');
    return blob(col,E(34,78,13,3,li)+(it.f==='rice'?grains(16,74,66,16,'#d9caa6'):'')+bits(parts,[[26,84],[44,88],[62,80],[76,86]]));
  }
  function one(it,open){
    var F=FOOD[it.f], s=F[it.cut&&F[1]?1:0]({ cook:it.cook, open:open });
    if(it.f==='cake'&&it.parts) s+=bits(it.parts,it.cut?[[24,66],[44,86],[66,68],[80,86]]:it.cook?[[22,56],[40,58],[60,58],[78,56]]:[[30,58],[50,60],[70,57]]);
    if(it.cook&&['egg','cake','cookie','pizza','chocolate','ice cream','milk','water','soup','honey','rice'].indexOf(it.f)<0) s=toast(s);
    if(it.dirty) s+=P('M26 52 Q34 42 42 52 Q48 60 38 64 Q24 64 26 52Z M56 66 Q66 58 72 68 Q74 80 62 80 Q52 76 56 66Z M50 36 Q58 30 62 40 Q58 48 50 44Z','#7a5a3a')+C(30,74,4,'#7a5a3a')+C(74,54,3.4,'#7a5a3a');
    if(it.wet) s+=[[20,50],[50,34],[80,52],[34,70],[68,74]].map(function(q){ return P('M'+q[0]+' '+(q[1]-9)+' Q'+(q[0]+7)+' '+(q[1]+1)+' '+(q[0]+5)+' '+(q[1]+4)+' A5.4 5.4 0 0 1 '+(q[0]-5)+' '+(q[1]+4)+' Q'+(q[0]-7)+' '+(q[1]+1)+' '+q[0]+' '+(q[1]-9)+'Z',B); }).join('');
    if(it.clean) s+=[[16,34,1],[86,42,.8],[80,16,.6]].map(function(q){ return T(P('M0 -11 Q2 -2 11 0 Q2 2 0 11 Q-2 2 -11 0 Q-2 -2 0 -11Z',W),'translate('+q[0]+' '+q[1]+') scale('+q[2]+')'); }).join('');
    return s;
  }
  var CLUSTER={ 1:[[50,94,1]], 2:[[27,94,.6],[73,94,.6]], 3:[[50,72,.54],[24,94,.56],[76,94,.56]], 4:[[30,72,.5],[70,72,.5],[24,94,.52],[76,94,.52]] };
  function food(it,ctx,open){
    var s;
    if(it.f==='mix'||(it.poured&&POUR[it.f])) s=lying(it,ctx||'flat');
    else { var o=one(it,open); s=(it.n||1)<2?o:CLUSTER[Math.min(4,it.n)].map(function(q){ return T(o,'translate('+n1(q[0]-50*q[2])+' '+n1(q[1]-94*q[2])+') scale('+q[2]+')'); }).join(''); }
    if(it.dizzy) s+='<g class="dizzy">'+L('M22 14 Q50 0 78 14 Q50 28 22 14',PU,4)+C(22,14,5,Y)+C(78,14,5,Y)+C(50,21,5,Y)+'</g>';
    if(it.cook&&typeof it.at!=='number') s+='<g class="steam">'+L('M36 14 Q28 4 36 -6 T36 -24 M62 14 Q54 4 62 -6 T62 -24',W,4.4)+'</g>';
    return wrap(s,100,104,0);
  }
  function lid(it){ return wrap(T((it.cook?function(x){ return toast(x); }:String)(R(5,79,90,14,7,CR)+P('M5 84 Q6 58 50 58 T95 84 Q50 92 5 84Z',BR)),'rotate(-9 50 90)'),100,104,0); }
  function wrap(s,w,h,y){ return '<svg viewBox="0 '+(y||0)+' '+w+' '+h+'" aria-hidden="true" focusable="false">'+s+'</svg>'; }

  // ---- the kitchen, 200 × 104. Everything runs on past the edges, so a wide or tall screen only shows more of it. ----
  var BOWL=B, WALL='#ffe2b8', TILE='#fff3dc';
  function tiles(){ var s='',x,y; for(y=0;y<3;y++) for(x=-22;x<33;x++) s+=R(x*13+(y%2?6.5:0),34+y*13,12,12,1.6,(x+y)%5?TILE:'#ffd9c2'); return s; }
  function board(x,y,w){ return R(x,y,w,2.6,1.3,BR)+P('M'+n1(x+6)+' '+n1(y+2)+' h4 v5Z M'+n1(x+w-10)+' '+n1(y+2)+' h4 l-4 5Z',DBR); }
  function windowPic(x,y){ return R(x,y,46,38,4,W)+R(x+3,y+3,40,32,2,'#bfe8ff')+P('M'+(x+3)+' '+(y+28)+' Q'+(x+14)+' '+(y+20)+' '+(x+24)+' '+(y+27)+' T'+(x+43)+' '+(y+25)+' V'+(y+35)+' H'+(x+3)+'Z',G)+C(x+34,y+11,5,Y)+L('M'+(x+23)+' '+(y+3)+' V'+(y+35),W,2.4)+R(x-3,y+36,52,4,2,BR); }
  // V = the scene (RC_CORE.scene): x = how much further down fridge, oven and cupboards reach on a tall screen
  function deep(V){ return V&&V.low?V.low-(V.low>8?5:0):0; }
  function back(K1,V){
    var open=K1.open, x=deep(V), sh=V?V.shelf:{x:124,y:23,w:74,jars:null}, win=V?V.windows:[];
    return '<svg viewBox="0 0 200 104" aria-hidden="true" focusable="false">'+R(-600,-600,1400,800,0,WALL)+tiles()+win.map(function(q){ return windowPic(n1(q.x),n1(q.y)); }).join('')+
      (sh.jars==null?'':board(sh.x,sh.jars,sh.w)+T(FOOD.honey[0]({}),'translate('+n1(sh.x+5)+' '+n1(sh.jars-14.1)+') scale(.15)')+T(FOOD.flour[0]({}),'translate('+n1(sh.x+20)+' '+n1(sh.jars-16)+') scale(.17)')+T(FOOD.rice[0]({}),'translate('+n1(sh.x+36)+' '+n1(sh.jars-14.1)+') scale(.15)'))+
      board(sh.x,sh.y,sh.w)+
      // fridge
      R(2,31,36,73+x,4,'#6fb7e8')+R(4,33,32,69+x,3,open==='fridge'?'#eaf6fd':'#8cc8f0')+(open==='fridge'?R(4,62.5,32,1.8,0,'#9fcbe6')+R(4,80,32,1.8,0,'#9fcbe6')+T(penguin(),'translate(9 81.4) scale(.2)')+T(FOOD.milk[0]({}),'translate(24 87.4) scale(.14)'):'')+
      // oven with its hob
      R(161,57,40,47+x,3,W)+(x>10?R(165,104,32,x-5,2,LGR)+R(173,104+x/2-3.5,16,2.4,1.2,GR):'')+R(161,57,40,4,2,DGR)+R(166,72,30,23,3,'#3b4260')+(K1.items.some(function(i){ return i.at==='oven'; })||open==='oven'?R(168,74,26,19,2,K1.hot?'#ff9f45':'#5a6286')+L('M168 91.6 H194',GR,1):R(168,74,26,19,2,'#4a5272'))+
      '</svg>';
  }
  function penguin(){ return E(40,93,11,5,O)+E(62,93,11,5,O)+E(51,56,30,38,'#2f3a5c')+E(20,60,7,20,'#1d2540','rotate(16 20 60)')+E(82,60,7,20,'#1d2540','rotate(-16 82 60)')+E(51,66,20,25,W)+E(42,36,11,13,W)+E(60,36,11,13,W)+C(44,37,3.4,K)+C(58,37,3.4,K)+P('M44 45 H58 L51 54Z',O)+L('M34 62 Q51 72 70 62',RD,7); }
  function counter(V){
    var x=deep(V), y=104+x;
    return '<svg viewBox="0 0 200 104" aria-hidden="true" focusable="false">'+R(-600,76,602,130,0,'#c98f58')+R(-600,74,602,5,0,'#f3dcb4')+R(202,76,600,130,0,'#c98f58')+R(202,74,600,5,0,'#f3dcb4')+R(40,76,120,20,0,'#f3dcb4')+R(40,94,120,30+x,0,'#b97a45')+R(40,94,120,2,0,'#9a5f38')+L('M80 100 V'+n1(y+9)+' M120 100 V'+n1(y+9),'#9a5f38',1)+(x>10?C(75,108,1.6,CR)+C(85,108,1.6,CR)+C(115,108,1.6,CR)+C(125,108,1.6,CR):'')+(x?R(-600,y,1400,200,0,'#e2c59b')+R(-600,y,1400,1.6,0,'#9a5f38'):'')+
      E(62,87,19.5,5.4,'#d8c39b')+E(62,86,19.5,5.2,W)+E(62,86,14,3.4,'#e8eef6')+
      R(84,83,34,8,3,'#d8a468')+R(84,82,34,7,3,'#e8bd86')+C(115,85.4,1.2,BR)+
      E(140,91.5,12,2.4,'#d8c39b')+E(140,75,17,4.6,mix(BOWL,K,.3))+E(183,50.6,15.4,3.5,'#3f4858')+'</svg>';
  }
  function front(K1,V){
    var x=deep(V), open=K1.open, hot=K1.hot, s='<svg viewBox="0 0 200 104" aria-hidden="true" focusable="false">';
    s+=P('M123 75 Q124 91 134 91.6 H146 Q156 91 157 75 Q154 80 140 80 T123 75Z',BOWL)+L('M125.4 81 Q140 87 154.6 81',LB,1.6);
    s+=(hot==='pan'?E(183,57.4,14,2,'#ff7a2e'):'')+P('M167.6 50.4 Q169 54.6 183 54.6 T198.4 50.4 Q198 57 192 57 H174 Q168 57 167.6 50.4Z',DGR)+R(196.5,49.6,22,3,1.5,K);
    if(open!=='fridge') s+=R(2,31,36,26,4,B)+R(2,58.5,36,45.5+x,4,B)+R(31,40,2.6,11,1.3,W)+R(31,64,2.6,16,1.3,W)+star(13,43,4.4)+R(8,68,13,10,1.6,CR,'rotate(-5 14 73)')+C(14,68.5,1.3,RD);
    else s+=P('M38 31 L47 27 V'+n1(108+x)+' L38 '+n1(104+x)+'Z',B)+R(39,33,2,68+x,1,LB);
    if(open==='oven') s+=P('M164 95 H198 L203 108 H159Z','#3b4260')+R(168,99,26,3,1.5,LGR);
    else s+=P('M168 74 H176 L170 93 H168Z','rgba(255,255,255,.22)')+R(168,67.5,26,2,1,GR);
    [166,173,189,196].forEach(function(x){ s+=C(x,64.4,1.5,hot==='oven'||hot==='pan'?O:GR); });
    return s+'</svg>';
  }
  function star(x,y,r){ var d='',i,a,q; for(i=0;i<10;i++){ a=-Math.PI/2+i*Math.PI/5; q=i%2?r*.5:r; d+=(i?'L':'M')+n1(x+q*Math.cos(a))+' '+n1(y+q*Math.sin(a)); } return P(d+'Z',Y); }

  // ---- the robot: 100 × 150, screen face, chef's hat, a slicer in its belly instead of any knife ----
  var FACE={
    ok:C(38,58,5,Y)+C(62,58,5,Y)+L('M42 69 Q50 75 58 69',Y,3),
    happy:L('M32 60 Q38 51 44 60 M56 60 Q62 51 68 60',Y,3.8)+P('M40 66 H60 Q58 77 50 77 T40 66Z',Y),
    think:C(41,54,4.6,Y)+C(65,54,4.6,Y)+L('M44 71 H57',Y,3)+L('M58 45 L70 43',Y,2.8),
    work:L('M32 56 H44 M56 56 H68',Y,4.6)+L('M43 70 Q50 73 57 70',Y,3),
    yum:L('M32 59 Q38 50 44 59 M56 59 Q62 50 68 59',Y,3.8)+L('M38 67 Q50 76 62 67',Y,3.4)+P('M52 71.6 Q54 80 60 78 Q63 74 60 68.6Z',PK),
    oops:C(38,57,7,Y)+C(62,57,7,Y)+C(38,57,3,K)+C(62,57,3,K)+E(50,72,4.4,4.8,Y),
    no:C(38,59,4.6,Y)+C(62,59,4.6,Y)+L('M31 51 L43 46 M69 51 L57 46',Y,3)+L('M43 73 Q50 67 57 73',Y,3),
    wet:L('M32 55 L43 59 L32 63 M68 55 L57 59 L68 63',Y,3.4)+L('M40 71 Q45 67 50 71 T60 71',Y,3)
  };
  function robot(mood,bare){
    return wrap(L('M18 112 Q6 120 12 136 M82 112 Q94 120 88 136','#5f83ad',9)+R(20,88,60,66,14,'#8fb3d9')+R(32,98,36,26,6,W)+R(36,103,28,3.4,1.7,GR)+R(36,109,28,3.4,1.7,GR)+R(36,115,28,3.4,1.7,GR)+C(32,134,3.6,RD)+C(44,134,3.6,Y)+C(56,134,3.6,G)+
      R(42,80,16,12,3,'#5f83ad')+R(8,52,10,18,5,'#5f83ad')+R(82,52,10,18,5,'#5f83ad')+R(14,36,72,48,16,'#8fb3d9')+R(22,43,56,36,11,K)+(FACE[mood]||FACE.ok)+C(26,40,2,W)+
      (bare?'':P('M24 38 V24 Q10 22 12 10 Q16 -4 32 0 Q40 -10 52 -8 Q64 -10 70 0 Q86 -4 89 10 Q90 22 76 24 V38Z',W)+R(24,30,52,9,2,'#e3e9f2')+L('M38 26 V14 M50 26 V11 M62 26 V14','#dbe1ea',2.6))+
      (mood==='wet'?[[10,30],[92,34],[30,96],[74,92],[50,28]].map(function(q){ return P('M'+q[0]+' '+(q[1]-8)+' Q'+(q[0]+6)+' '+(q[1]+2)+' '+q[0]+' '+(q[1]+5)+' Q'+(q[0]-6)+' '+(q[1]+2)+' '+q[0]+' '+(q[1]-8)+'Z',B); }).join(''):''),100,164,-12);
  }
  // ---- what the robot's long arm holds, 100 × 104, over the food ----
  var TOOL={
    cut:R(6,8,88,12,6,DGR)+L('M12 20 V92 M88 20 V92',DGR,7)+L('M26 20 V90 M38 20 V90 M50 20 V90 M62 20 V90 M74 20 V90','#e8eef6',3)+R(8,88,84,8,4,DGR)+R(38,-2,24,14,6,B),
    wash:R(42,-6,16,16,5,DGR)+P('M22 24 Q24 8 50 8 T78 24Z',GR)+R(18,22,64,7,3.5,DGR)+'<g class="rain">'+[[26,40],[42,36],[58,41],[74,37],[34,58],[50,54],[66,60],[28,78],[46,74],[62,80],[76,72]].map(function(q){ return L('M'+q[0]+' '+q[1]+' l-2 9',B,4.4); }).join('')+'</g>'+C(16,88,7,W)+C(28,94,5,W)+C(84,90,7,W)+C(72,95,4.6,W),
    mix:'<g class="whisk">'+R(45,-4,10,40,5,DGR)+L('M50 34 Q24 52 32 76 Q38 90 50 90 Q62 90 68 76 Q76 52 50 34 M50 34 Q38 56 42 78 Q46 90 50 90 M50 34 Q62 56 58 78 Q54 90 50 90','#dfe7f1',4)+'</g>',
    grip:R(42,-4,16,22,6,DGR)+L('M46 16 Q22 22 24 46 M54 16 Q78 22 76 46',DGR,8)+C(24,48,5,B)+C(76,48,5,B),
    cook:'<g class="heat">'+L('M26 92 Q18 80 26 68 T26 44 M50 92 Q42 80 50 68 T50 44 M74 92 Q66 80 74 68 T74 44',O,5)+'</g>', bake:''
  };
  function tool(n,f){
    if(n==='pour') return wrap('<g transform="rotate(112 50 30) translate(4 -22) scale(.72)">'+(f&&FOOD[f]?FOOD[f][0]({}):'')+'</g>'+L('M50 46 V100',POUR[f]||Y,7),100,104,0);
    return wrap(TOOL[n]||'',100,104,-8);
  }

  function dishPic(N){   // a kept dish: its plate or bowl with everything on it
    var bowl=N.items.some(function(i){ return i.at==='bowl'; }), l=C0.layout(N,bowl?'bowl':'plate').sort(function(a,b){ return a.z-b.z; });
    var S=C0.SPOT[bowl?'bowl':'plate'], x0=S.x-22, y0=48, s=bowl?E(140,75,17,4.6,mix(BOWL,K,.3)):E(62,87,19.5,5.4,'#d8c39b')+E(62,86,19.5,5.2,W)+E(62,86,14,3.4,'#e8eef6');
    l.forEach(function(q){ var pic=(q.lid?lid(q.it):food(q.it,q.ctx,q.open)).replace('<svg ','<svg x="'+n1(q.x-q.w/2)+'" y="'+n1(q.y-q.w*.94)+'" width="'+n1(q.w)+'" height="'+n1(q.w*1.04)+'" overflow="visible" '); s+=pic; });
    if(bowl) s+=P('M123 75 Q124 91 134 91.6 H146 Q156 91 157 75 Q154 80 140 80 T123 75Z',BOWL)+L('M125.4 81 Q140 87 154.6 81',LB,1.6);
    return '<svg viewBox="'+x0+' '+y0+' 44 46" aria-hidden="true" focusable="false">'+s+'</svg>';
  }

  var UI={
    on:P('M12 38 H30 L52 18 V82 L30 62 H12Z',K)+L('M66 36 Q76 50 66 64 M78 24 Q96 50 78 76',K,7),
    off:P('M12 38 H30 L52 18 V82 L30 62 H12Z',K)+L('M66 38 L88 62 M88 38 L66 62',K,7),
    help:L('M32 34 Q34 14 52 14 Q72 14 72 34 Q72 46 60 52 Q50 57 50 68',K,11)+C(50,87,7.5,K),
    clear:L('M24 28 L76 80 M76 28 L24 80',K,11),
    words:R(8,18,84,64,12,K)+L('M22 38 H78 M22 52 H66 M22 66 H54',W,6),
    clean:L('M76 8 L48 52',BR,8)+P('M34 46 L62 62 L52 92 Q26 92 12 78 Q28 72 34 46Z',Y)+L('M30 66 L24 80 M42 70 L38 88',DY,4),
    shelf:R(6,46,88,7,3,K)+R(6,86,88,7,3,K)+P('M16 44 Q18 24 34 24 T52 44Z',K)+C(72,33,12,K)+R(20,62,24,24,4,K)+P('M58 86 L62 62 H82 L86 86Z',K),
    star:T(star(50,52,42),'translate(0 0)'), starOff:T(star(50,52,42).replace(Y,'#d8cfc0'),'translate(0 0)')
  };
  function ui(n){ return wrap(UI[n],100,104,-4); }
  return { food:food, lid:lid, back:back, counter:counter, front:front, robot:robot, tool:tool, dish:dishPic, ui:ui, moods:Object.keys(FACE), foods:Object.keys(FOOD), POUR:POUR };
})();

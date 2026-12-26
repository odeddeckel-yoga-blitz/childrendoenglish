/* Three Blue Cats: every picture in the game, our own drawings (flat shapes, one palette, dot eyes, no outlines, no emoji).
   TBC_ART.draw(thing, color, asleep) → svg markup, 100 × 104. A thing is drawn from three of its own colours (a main,
   b dark, c light); a colour word swaps those three. TBC_ART.place(at, part) → the places; 'back' / 'front' is the same
   place opened up, so something can stand between the two parts ("in the box"). */
window.TBC_ART = (function(){
  'use strict';
  var K='#18203a',W='#fff',CR='#fff1d0',Y='#ffd23f',DY='#dd9c12',O='#ff9533',DO='#d9701c',RD='#ec4a48',DR='#b52d33',PK='#ff9ec4',PU='#8b6be0',B='#3f9bea',LB='#a9dcff',DB='#2a63b5',G='#4db552',DG='#2c8443',LG='#a5de73',BR='#9a5f38',DBR='#6b3f26',TN='#dba868',GR='#9aa4b5',LGR='#dbe1ea',DGR='#5d6778';
  var COLOR={red:['#ec4a48','#b52d33','#ff9b92'],blue:['#3f9bea','#2a63b5','#a9dcff'],green:['#4db552','#2c8443','#a5de73'],yellow:['#ffd23f','#dd9c12','#fff0a8'],orange:['#ff9533','#d9701c','#ffcf9c'],purple:['#8b6be0','#6244b5','#cbb9ff'],pink:['#ff8fbb','#e2578f','#ffd0e2'],black:['#3b4260','#20263f','#8f97b3']};
  var asleep=false, ink=K;
  function E(x,y,a,b,f,t){ return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+f+'"'+(t?' transform="'+t+'"':'')+'/>'; }
  function C(x,y,r,f){ return E(x,y,r,r,f); }
  function P(d,f){ return '<path d="'+d+'" fill="'+f+'"/>'; }
  function R(x,y,w,h,r,f,t){ return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+f+'"'+(t?' transform="'+t+'"':'')+'/>'; }
  function L(d,c,w){ return '<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>'; }
  // eyes on the body colour (white on a black animal) / eyes on a white eyeball or a light face; asleep: closed
  function eye(x,y,r,f){ return asleep?L('M'+(x-r*1.5)+' '+(y-r*.3)+' Q'+x+' '+(y+r*1.5)+' '+(x+r*1.5)+' '+(y-r*.3),f,2.8):C(x,y,r,f); }
  function I(){ var s=''; for(var i=0;i<arguments.length;i++) s+=eye(arguments[i][0],arguments[i][1],arguments[i][2]||3.4,ink); return s; }
  function J(){ var s=''; for(var i=0;i<arguments.length;i++) s+=eye(arguments[i][0],arguments[i][1],arguments[i][2]||3.4,K); return s; }
  function legs(xs,y,h,w,f){ return xs.map(function(x){ return R(x,y,w,h,w/2,f); }).join(''); }
  function leaf(x,y,l,w,a,f){ return '<path transform="translate('+x+' '+y+') rotate('+a+')" d="M0 0 C'+w+' '+(-l*.3)+' '+w+' '+(-l*.8)+' 0 '+(-l)+' C'+(-w)+' '+(-l*.8)+' '+(-w)+' '+(-l*.3)+' 0 0Z" fill="'+f+'"/>'; }
  function starP(x,y,r,f){ var d='',i,a,q; for(i=0;i<10;i++){ a=-Math.PI/2+i*Math.PI/5; q=i%2?r*.52:r; d+=(i?'L':'M')+(x+q*Math.cos(a)).toFixed(1)+' '+(y+q*Math.sin(a)).toFixed(1); } return '<path d="'+d+'Z" fill="'+f+'" stroke="'+f+'" stroke-width="7" stroke-linejoin="round"/>'; }
  function smile(x1,y1,x2,y2,f){ return L('M'+x1+' '+y1+' Q'+(x1+x2)/2+' '+(Math.max(y1,y2)+5)+' '+x2+' '+y2,f||ink,2.6); }
  function horse(a,b,x){ return L('M20 50 Q6 56 9 78',b,9)+legs([25,36,56,66],62,34,9,a)+E(46,54,26,17,a)+P('M56 54 L66 18 Q74 8 84 20 L80 56Z',a)+P('M60 48 L62 16 Q56 24 53 44Z',b)+E(83,27,14,9,a,'rotate(24 83 27)')+P('M67 17 L70 4 L77 14Z',a)+I([79,22])+(x||''); }

  // thing: [its own three colours, the drawing(a,b,c), 1 when it looks to the left]
  var T={
    cat:[[O,DO,CR],function(a,b,c){ return L('M24 72 Q4 70 10 42',a,8)+legs([28,38,56,65],70,26,9,a)+E(48,66,26,15,a)+P('M56 34 L56 12 L71 24Z M92 34 L92 12 L77 24Z',a)+E(74,40,21,18,a)+L('M34 55 L36 65 M43 53 L45 64',b,4)+E(74,48,9,6,c)+I([66,37],[82,37])+P('M71 44 H78 L74.5 48Z','#ff7aa8')+L('M70 50 Q74 53 78 50',K,2.2)+L('M60 45 H51 M60 49 L52 52 M88 45 H97 M88 49 L96 52',ink,1.8); }],
    dog:[[TN,BR,CR],function(a,b,c){ return L('M24 58 Q10 52 12 38',a,8)+legs([26,36,58,67],68,28,9,a)+E(47,62,26,15,a)+C(72,42,19,a)+E(58,42,7,15,b,'rotate(14 58 42)')+E(82,49,12,8.5,c)+E(91,46,4.5,3.6,K)+I([71,39])+L('M80 55 Q84 58 88 54',K,2.4); }],
    frog:[[G,DG,LG],function(a,b,c){ return E(22,82,18,10,b)+E(78,82,18,10,b)+E(50,68,32,24,a)+E(50,78,20,13,c)+C(32,38,13,a)+C(68,38,13,a)+C(32,37,8,W)+C(68,37,8,W)+J([33,38,4],[67,38,4])+L('M34 60 Q50 72 66 60',ink,3.4); }],
    bird:[[B,DB,CR],function(a,b){ return P('M10 58 L30 50 L28 66Z',b)+L('M44 82 V94 M56 82 V94',O,5)+E(48,60,29,25,a)+C(66,38,20,a)+P('M84 34 L99 41 L83 46Z',a===COLOR.orange[0]?DY:O)+E(54,68,17,14,CR)+P('M22 52 Q40 44 48 62 Q34 76 22 52Z',b)+I([71,34]); }],
    fish:[[O,DO,Y],function(a,b,c){ return P('M70 50 L96 28 Q90 50 96 72Z',b)+P('M44 26 Q54 12 64 30Z',b)+E(44,50,36,25,a)+P('M54 28 Q64 50 54 72 Q46 50 54 28Z',c)+C(24,44,6,W)+J([23,44])+L('M12 56 Q18 60 23 57',ink,2.6); },1],
    mouse:[['#a9b3c4','#8792a6',PK],function(a,b){ return L('M18 74 Q-2 74 8 52',PK,4)+legs([34,56],80,13,9,PK)+E(46,68,32,20,a)+C(62,38,15,a)+C(62,38,9,PK)+P('M56 54 Q86 46 97 70 Q82 88 58 86Z',a)+C(96,69,4.5,'#ff7aa8')+I([79,64])+L('M86 76 L94 80 M85 72 L95 74',b,2); }],
    owl:[[BR,DBR,TN],function(a,b,c){ return P('M22 30 L22 8 L42 20Z M78 30 L78 8 L58 20Z',b)+E(50,56,32,38,a)+E(50,70,19,20,c)+C(36,40,14,W)+C(64,40,14,W)+J([38,41,6],[62,41,6])+P('M44 48 H56 L50 59Z',a===COLOR.orange[0]?DY:O)+E(20,62,7,19,b)+E(80,62,7,19,b)+L('M42 94 H46 M54 94 H58',O,6); }],
    horse:[[BR,DBR,TN],function(a,b){ return horse(a,b); }],
    unicorn:[[W,PK,LGR],function(a,b){ return horse(a,b,P('M75 13 L84 -4 L82 15Z',a===COLOR.yellow[0]?O:Y)); }],
    cow:[[W,'#3b4260',PK],function(a,b){ return L('M16 48 Q6 60 10 74',b,4)+legs([22,34,54,65],64,30,10,a)+R(14,38,60,34,16,a)+P('M24 38 Q40 36 42 46 Q38 60 26 56 Q18 48 24 38Z M54 60 Q64 52 68 62 Q66 72 56 72Z',b)+E(40,74,9,5,PK)+E(63,30,7,4.5,b,'rotate(20 63 30)')+E(94,30,6,4.5,b,'rotate(-20 94 30)')+R(66,22,28,32,12,a)+E(80,48,15,9.5,PK)+P('M70 24 L68 12 L76 21Z M86 21 L93 12 L91 24Z',TN)+I([74,34],[87,34])+C(76,48,1.9,K)+C(85,48,1.9,K); }],
    turtle:[[G,DG,LG],function(a,b,c){ return legs([24,62],66,18,14,c)+P('M8 72 L20 64 V74Z',c)+E(84,54,13,12,c)+P('M14 70 Q18 30 48 30 T80 70Z',b)+P('M36 48 L48 40 L60 48 L56 62 H40Z',a)+C(24,60,5,a)+C(70,60,5,a)+J([87,51])+L('M84 60 Q90 62 94 58',K,2.4); }],
    dinosaur:[[G,DG,O],function(a,b,c){ return L('M30 70 Q10 74 4 54',a,12)+legs([28,50],72,24,14,b)+[[22,51],[34,46],[47,46]].map(function(q){ return P('M'+(q[0]-8)+' '+(q[1]+8)+' L'+q[0]+' '+(q[1]-10)+' L'+(q[0]+9)+' '+(q[1]+8)+'Z',c); }).join('')+E(44,66,26,19,a)+L('M60 58 Q74 50 72 26',a,17)+E(78,20,17,11,a)+I([78,16])+L('M82 25 Q88 27 93 23',ink,2.4); }],
    dragon:[[G,DG,LG],function(a,b,c){ var w=a===COLOR.purple[0]?PK:PU, d=a===COLOR.purple[0]?'#e2578f':'#6244b5', h=a===COLOR.orange[0]||a===COLOR.yellow[0]?CR:O;
      return P('M40 62 Q26 36 3 30 Q8 42 4 54 Q12 53 15 63 Q23 60 26 69 Q33 66 42 74Z M60 62 Q74 36 97 30 Q92 42 96 54 Q88 53 85 63 Q77 60 74 69 Q67 66 58 74Z',w)+L('M38 62 Q24 45 9 36 M37 65 Q28 56 16 59 M62 62 Q76 45 91 36 M63 65 Q72 56 84 59',d,2)
        +L('M58 90 Q88 100 88 80',a,9)+P('M88 65 Q99 76 95 83 Q88 79 81 83 Q77 76 88 65Z',h)
        +E(50,76,21,22,a)+E(50,80,13.5,17,c)+L('M40 72 Q50 76 60 72 M38 80 Q50 84.5 62 80 M40.5 88 Q50 92 59.5 88',a,2.2)+E(35,96,10,6,b)+E(65,96,10,6,b)+E(31,73,5.5,9.5,b,'rotate(24 31 73)')+E(69,73,5.5,9.5,b,'rotate(-24 69 73)')
        +P('M36 22 Q24 17 24 1 Q38 5 45 18Z M64 22 Q76 17 76 1 Q62 5 55 18Z',h)+P('M44 19 L50 6 L56 19Z',b)+P('M28 38 L13 33 L27 26Z M72 38 L87 33 L73 26Z',b)
        +E(50,35,25,20,a)+E(50,45,19,12,c)+C(43.5,40.5,1.9,ink===W?K:ink)+C(56.5,40.5,1.9,ink===W?K:ink)
        +(asleep?'':C(39,28.5,6.8,W)+C(61,28.5,6.8,W))+(asleep?I([39,29,4],[61,29,4]):J([40.5,29.5,4.2],[59.5,29.5,4.2])+C(42,28,1.3,W)+C(61,28,1.3,W))
        +L('M39 48 Q50 56 61 48',ink===W?K:ink,2.4)+P('M43 50.5 L45 55.5 L47.5 51.8Z M57 50.5 L55 55.5 L52.5 51.8Z',W); }],
    butterfly:[[PU,'#6244b5',PK],function(a,b,c){ return E(28,34,22,24,a,'rotate(-20 28 34)')+E(72,34,22,24,a,'rotate(20 72 34)')+E(32,70,16,18,c,'rotate(20 32 70)')+E(68,70,16,18,c,'rotate(-20 68 70)')+C(28,34,8,a===COLOR.yellow[0]?O:Y)+C(72,34,8,a===COLOR.yellow[0]?O:Y)+R(45,24,10,60,5,K)+L('M48 26 Q42 10 34 10 M52 26 Q58 10 66 10',K,3.4); }],
    bee:[[Y,K,CR],function(a,b){ return E(40,28,14,20,LB,'rotate(-22 40 28)')+E(62,28,14,20,'#cfecff','rotate(18 62 28)')+E(50,58,34,23,a)+P('M42 36 H54 V80 H42Z',b)+P('M64 39 Q72 42 76 45 V71 Q71 76 64 78Z',b)+P('M83 52 L96 58 L83 64Z',K)+I([26,52])+smile(22,63,32,64)+L('M24 38 Q18 28 10 30',K,3); },1],
    shark:[[GR,'#7b8597',W],function(a,b){ return P('M4 40 Q30 28 58 34 L70 10 L78 38 Q88 44 90 48 L98 32 L97 72 L86 58 Q56 80 22 66 Q6 58 4 40Z',a)+P('M8 52 Q34 58 60 56 L82 58 Q54 78 22 66 Q12 60 8 52Z',W)+P('M10 53 L16 59 L20 54 L26 61 L30 55 L36 61 L40 56Z',K)+I([24,44])+L('M50 44 V52 M56 44 V52',b,2.6); },1],
    whale:[[DB,'#1f4c8f',LB],function(a,b,c){ return L('M34 26 Q34 10 22 12 M34 26 Q34 10 46 12','#6fc3f5',6)+P('M6 58 Q6 32 36 32 Q62 32 74 56 Q82 54 82 40 L70 28 Q84 26 88 34 Q92 24 100 28 Q100 44 92 52 Q88 88 44 88 Q6 88 6 58Z',a)+P('M7 66 Q28 76 54 72 Q50 88 40 88 Q10 88 7 66Z',c)+I([22,56])+E(52,64,11,6,b,'rotate(24 52 64)'); },1],
    hen:[[W,'#cfd6e2',CR],function(a,b){ return P('M8 34 L26 46 L20 68Z',b)+L('M42 82 V95 M58 82 V95',O,5)+E(48,62,33,24,a)+C(68,34,17,a)+C(62,16,6,RD)+C(71,13,6.5,RD)+P('M83 30 L97 37 L82 42Z',O)+E(80,49,4,7,RD)+P('M24 58 Q42 50 52 66 Q36 80 24 58Z',b)+I([71,31]); }],
    sheep:[[CR,'#e8d3a4',W],function(a,b){ return legs([28,38,54,63],70,25,8,'#5b4636')+C(22,54,14,a)+C(36,42,16,a)+C(54,42,16,a)+C(68,54,13,a)+C(26,68,13,a)+C(44,72,14,a)+C(62,69,12,a)+C(46,56,20,a)+L('M32 54 Q38 60 44 54 M48 64 Q54 70 60 64',b,3)+E(62,38,8,5,'#5b4636','rotate(24 62 38)')+E(78,46,13,17,'#5b4636','rotate(-14 78 46)')+C(72,31,9,a)+C(80,32,7,a)+eye(76,43,3.2,W)+eye(86,43,3.2,W); }],
    elephant:[['#9fb0c6','#7d8fa9','#c9d5e4'],function(a,b){ return L('M14 52 Q6 60 9 72',b,4)+legs([18,32,48,60],64,30,13,a)+E(40,54,30,23,a)+C(70,38,20,a)+L('M84 40 Q96 50 92 72 Q90 82 82 80',a,11)+E(58,40,13,18,b)+E(59,41,8,12,PK)+I([77,34])+P('M80 52 Q86 62 78 66 Q78 58 74 54Z',W); }],
    rabbit:[['#d9b08c','#b98a63',CR],function(a,b,c){ return C(18,72,9,W)+E(42,72,27,20,a)+E(32,80,15,11,b)+E(60,88,14,6,a)+E(62,20,7.5,21,a,'rotate(-10 62 20)')+E(78,20,7.5,21,a,'rotate(12 78 20)')+E(62,21,3.6,14,PK,'rotate(-10 62 21)')+E(78,21,3.6,14,PK,'rotate(12 78 21)')+C(70,50,18,a)+E(76,57,10,7,c)+I([66,46],[80,46])+E(77,53,3.2,2.4,'#ff7aa8')+L('M73 58 Q77 62 81 58',K,2.2); }],
    octopus:[['#ff7a6b','#d9503f','#ffc3b8'],function(a,b,c){ return L('M28 58 Q18 74 8 70',a,9)+L('M36 62 Q32 86 20 88',a,9)+L('M46 64 Q46 88 40 92',a,9)+L('M56 64 Q56 88 62 92',a,9)+L('M64 62 Q68 86 80 88',a,9)+L('M72 58 Q82 74 92 70',a,9)+E(50,38,30,31,a)+C(38,40,8,W)+C(62,40,8,W)+J([39,41,4],[61,41,4])+L('M42 55 Q50 62 58 55',ink,3)+C(34,20,3.6,c)+C(44,14,3,c)+C(68,24,3,c); }],
    penguin:[['#2f3a5c','#1d2540',W],function(a,b){ return E(40,93,11,5,O)+E(62,93,11,5,O)+E(51,56,30,38,a)+E(20,60,7,20,b,'rotate(16 20 60)')+E(82,60,7,20,b,'rotate(-16 82 60)')+E(51,66,20,25,W)+E(42,36,11,13,W)+E(60,36,11,13,W)+J([44,37],[58,37])+P('M44 45 H58 L51 54Z',O); }],
    duck:[[Y,DY,CR],function(a,b){ return L('M42 84 V94 M54 84 V94',O,5)+P('M8 48 L30 54 L22 74Z',b)+E(46,66,34,21,a)+C(68,36,19,a)+P('M82 32 Q98 32 99 39 Q98 46 82 45Z',a===COLOR.orange[0]?RD:O)+E(42,66,18,11,b)+I([71,31]); }],
    robot:[['#8fb3d9','#5f83ad',Y],function(a,b,c){ return L('M50 18 V8',b,5)+C(50,7,5.5,RD)+L('M22 58 Q10 62 12 76 M78 58 Q90 62 88 76',b,7)+legs([32,56],80,16,12,b)+R(26,48,48,38,8,a)+R(24,16,52,32,10,a)+R(31,23,38,17,8,K)+(asleep?L('M36 32 H44 M56 32 H64',Y,3.4):C(41,31.5,4.6,Y)+C(59,31.5,4.6,Y))+R(34,56,32,15,4,W)+C(42,63.5,3.6,RD)+C(50,63.5,3.6,Y)+C(58,63.5,3.6,G)+L('M42 78 H58',b,3.4)+C(12,79,6,c===Y?b:c)+C(88,79,6,c===Y?b:c); }],
    apple:[[RD,DR,'#ff8b87'],function(a,b,c){ return P('M50 32 C62 20 90 24 88 54 C86 80 68 94 58 92 Q50 88 42 92 C32 94 14 80 12 54 C10 24 38 20 50 32Z',a)+L('M50 32 Q50 18 56 10',DBR,5)+leaf(54,22,26,9,68,a===G?DG:G)+E(30,46,5,10,c,'rotate(16 30 46)'); }],
    egg:[[CR,TN,W],function(a,b){ return P('M50 10 C70 10 84 42 84 62 A34 32 0 0 1 16 62 C16 42 30 10 50 10Z',a)+E(36,42,6,11,W,'rotate(18 36 42)')+C(60,62,4,b)+C(46,76,3.4,b)+C(66,44,3,b); }],
    pizza:[[Y,RD,CR],function(a,b){ return P('M8 24 Q50 2 92 24 L52 96 Q50 99 48 96Z',a)+P('M6 24 Q50 0 94 24 L89 34 Q50 14 11 34Z',BR)+C(38,40,8,b)+C(62,42,8,b)+C(51,66,8,b)+leaf(52,54,12,4,70,a===G?W:DG)+leaf(30,52,11,4,-30,a===G?W:DG); }],
    cake:[[PK,'#e2578f',W],function(a,b){ return R(10,48,80,40,8,a)+R(10,66,80,6,0,b)+P('M10 54 Q10 42 20 42 H80 Q90 42 90 54 V60 Q82 70 75 60 Q68 52 62 62 Q56 72 49 61 Q42 52 36 62 Q29 70 23 60 Q16 54 10 62Z',W)+[[30,B],[50,G],[70,PU]].map(function(q){ return R(q[0]-3,24,6,20,2,q[1])+P('M'+q[0]+' 10 C'+(q[0]+6)+' 18 '+(q[0]+5)+' 24 '+q[0]+' 24 C'+(q[0]-5)+' 24 '+(q[0]-6)+' 18 '+q[0]+' 10Z',O); }).join('')+R(4,86,92,8,4,LGR); }],
    'ice cream':[[PK,'#c98d5b',CR],function(a,b,c){ return P('M28 52 H72 L52 96 Q50 99 48 96Z',TN)+L('M36 56 L56 82 M64 56 L44 82',BR,3)+C(37,42,17,a)+C(63,42,17,c)+C(50,25,18,b)+C(50,7,6,a===RD?Y:RD); }],
    mushroom:[[RD,DR,W],function(a){ return P('M38 56 H62 L66 88 Q50 98 34 88Z',CR)+P('M8 58 Q12 14 50 14 T92 58 Q50 70 8 58Z',a)+C(34,38,7,W)+C(60,30,8,W)+C(76,48,5,W)+C(50,52,5,W); }],
    banana:[[Y,DY,'#fff0a8'],function(a,b,c){ return P('M78 10 Q86 8 86 16 Q92 58 62 80 Q36 96 12 84 Q8 80 14 76 Q44 74 60 52 Q74 34 76 14Z',a)+L('M22 80 Q50 78 66 56 Q78 38 80 22',c,4)+R(76,5,10,12,3,DBR,'rotate(8 81 11)')+C(13,80,4.4,b===DY?DBR:b); }],
    flower:[[PK,'#e2578f',W],function(a){ return L('M50 96 V52',DG,6)+leaf(50,86,26,11,62,G)+leaf(50,80,26,11,-62,G)+[0,72,144,216,288].map(function(q){ return E(50,18,12,15,a,'rotate('+q+' 50 36)'); }).join('')+C(50,36,10,a===Y||a===O?BR:Y); }],
    star:[[Y,DY,W],function(a){ return starP(50,52,38,a); }],
    rocket:[[W,RD,LB],function(a,b){ return P('M30 60 L12 84 L34 80Z M70 60 L88 84 L66 80Z',b)+P('M50 2 Q76 26 70 78 H30 Q24 26 50 2Z',a)+P('M50 2 Q62 13 67 28 H33 Q38 13 50 2Z',b)+C(50,44,10,DB)+C(50,44,6.5,LB)+P('M38 80 H62 Q60 92 50 100 Q40 92 38 80Z',a===O?Y:O); }],
    ball:[[B,DB,W],function(a,b){ return C(50,56,37,W)+P('M50 19 Q26 34 26 66 Q14 58 14 50 Q20 24 50 19Z',a)+P('M50 19 Q74 34 74 66 Q86 58 86 50 Q80 24 50 19Z',a)+P('M50 19 Q38 40 40 92 Q50 95 60 92 Q62 40 50 19Z',a)+C(50,20,6,b)+'<circle cx="50" cy="56" r="35.5" fill="none" stroke="'+b+'" stroke-width="3"/>'; }],
    hat:[[PU,'#6244b5',Y],function(a,b,c){ return E(50,78,46,12,b)+P('M24 76 Q22 26 34 22 Q50 30 66 22 Q78 26 76 76 Q50 88 24 76Z',a)+P('M23 60 Q50 72 77 60 L76.5 73 Q50 86 23.5 73Z',c)+R(43,64,14,13,3,b); }],
    car:[[B,DB,LB],function(a,b){ return P('M22 52 Q28 28 40 28 H62 Q72 28 82 52Z',a)+P('M31 50 Q35 35 42 35 H49 V50Z M54 35 H60 Q67 35 73 50 H54Z','#dff3ff')+R(5,49,91,25,11,a)+R(5,62,91,6,3,b)+C(27,74,12,K)+C(27,74,5.5,LGR)+C(74,74,12,K)+C(74,74,5.5,LGR)+E(92,57,4,4.5,a===Y?O:Y); }],
    balloon:[[RD,DR,'#ff9b92'],function(a,b,c){ return L('M50 70 Q42 80 50 86 Q57 92 50 99','#6b7488',2.6)+P('M44 74 L50 64 L56 74Z',b)+E(50,36,28,34,a)+E(39,24,5,10,c,'rotate(24 39 24)'); }],
    book:[[B,DB,W],function(a,b){ return R(16,10,70,82,7,b)+R(24,16,58,72,3,W)+L('M28 82 H80 M28 86 H80','#c7cfdd',1.8)+R(16,10,64,70,7,a)+R(16,10,11,72,5,b)+R(36,24,34,16,4,W)+L('M42 32 H64',b,4)+starP(53,58,9,a===Y?O:Y); }]
  };
  // the words came before the thing ("big blue …"): somebody has to obey them
  T.blob=[['#c3cbe0','#9aa4b5',W],function(a,b,c){ return C(30,64,20,a)+C(70,64,20,a)+C(50,48,28,a)+R(16,60,68,28,14,a)+E(38,34,6,9,c,'rotate(28 38 34)')+I([41,54,4.4],[61,54,4.4])+L('M44 67 Q51 73 58 67',ink,3); }];

  function wrap(s,w,h,y){ return '<svg viewBox="0 '+(y||0)+' '+w+' '+h+'" aria-hidden="true" focusable="false">'+s+'</svg>'; }
  function draw(t,color,sleeping){
    asleep=!!sleeping; ink=color==='black'||(!color&&t==='penguin')?W:K;
    var k=color?COLOR[color]:T[t][0], s=T[t][1](k[0],k[1],k[2]);
    asleep=false; ink=K;
    return wrap(s,100,104,-4);
  }

  // places: 4 drawing units = 1 unit of TBC_CORE.PL
  var PLACE={
    house:[176,160,{
      full:function(){ return R(128,14,18,40,2,BR)+R(20,62,136,98,4,CR)+P('M4 72 L42 5 Q46 0 52 0 H124 Q130 0 134 5 L172 72Z',RD)+P('M4 72 H172 L168 64 H8Z',DR)+R(74,94,30,66,4,DB)+C(97,128,3,Y)+R(34,92,28,28,3,LB)+R(114,92,28,28,3,LB)+L('M48 92 V120 M34 106 H62 M128 92 V120 M114 106 H142',W,3); },
      back:function(){ return R(128,14,18,40,2,BR)+R(20,62,136,98,4,CR)+P('M4 72 L42 5 Q46 0 52 0 H124 Q130 0 134 5 L172 72Z',RD)+P('M4 72 H172 L168 64 H8Z',DR)+R(30,78,116,76,4,'#8a5a3b')+R(30,142,116,12,2,'#6b3f26')+R(102,88,26,22,3,LB)+L('M115 88 V110 M102 99 H128',W,2.4); },
      front:function(){ return ''; }
    }],
    tree:[152,184,{
      full:function(){ return R(66,112,20,72,7,BR)+C(34,74,32,DG)+C(118,74,32,DG)+C(76,44,37,G)+C(50,104,30,DG)+C(102,104,30,DG)+C(76,94,34,G); },
      back:function(){ return R(66,112,20,72,7,BR)+C(34,74,32,DG)+C(118,74,32,DG)+C(76,44,37,G)+C(50,104,30,DG)+C(102,104,30,DG)+C(76,94,34,G); },
      front:function(){ return C(24,112,15,G)+C(50,122,16,DG)+C(76,126,17,G)+C(102,122,16,DG)+C(128,112,15,G); }
    }],
    table:[160,88,{ full:function(){ return R(14,12,13,76,4,DBR)+R(133,12,13,76,4,DBR)+R(0,0,160,20,8,BR)+R(8,4,144,4,2,'#b67a4e'); } }],
    bed:[216,112,{
      full:function(){ return R(0,0,16,112,6,DBR)+R(200,26,16,86,6,DBR)+R(8,58,200,18,3,BR)+R(12,44,192,24,8,W)+E(42,42,27,11,'#dff3ff')+R(78,42,124,30,8,PU)+R(78,42,18,30,6,'#cbb9ff'); },
      back:function(){ return R(0,0,16,112,6,DBR)+R(200,26,16,86,6,DBR)+R(8,58,200,18,3,BR)+R(12,44,192,24,8,W)+R(20,16,176,34,14,'#dff3ff'); },
      front:function(){ return R(14,50,188,30,8,PU)+R(14,50,188,9,5,'#cbb9ff'); }
    }],
    box:[112,80,{
      full:function(){ return R(4,8,104,72,4,TN)+R(0,0,112,18,4,'#c48f50')+R(48,0,16,80,0,'#f0cf9c')+L('M74 58 V46 M68 50 L74 44 L80 50 M90 58 V46 M84 50 L90 44 L96 50',BR,3); },
      back:function(){ return P('M6 24 L-10 40 L-2 46 L12 30Z M106 24 L122 40 L114 46 L100 30Z','#c48f50')+R(4,14,104,24,2,'#7d5530'); },
      front:function(){ return R(4,28,104,52,4,TN)+R(48,28,16,52,0,'#f0cf9c')+L('M74 66 V54 M68 58 L74 52 L80 58 M90 66 V54 M84 58 L90 52 L96 58',BR,3); }
    }],
    boat:[208,152,{
      full:function(){ return R(142,0,22,34,3,DGR)+R(142,8,22,9,0,RD)+R(38,28,132,60,8,W)+R(34,26,140,10,4,B)+C(66,60,11,LB)+C(104,60,11,LB)+C(142,60,11,LB)+P('M2 82 H206 Q198 136 160 150 H48 Q10 136 2 82Z',RD)+R(0,80,208,11,5,CR); },
      back:function(){ return P('M2 82 Q104 50 206 82 L190 104 H18Z',DBR); },
      front:function(){ return P('M2 82 H206 Q198 136 160 150 H48 Q10 136 2 82Z',RD)+R(0,80,208,11,5,CR)+C(56,112,8,CR)+C(104,112,8,CR)+C(152,112,8,CR); }
    }],
    island:[248,172,{ full:function(){ return P('M0 160 Q20 100 70 100 H190 Q232 104 248 160 Q190 176 124 172 Q50 176 0 160Z',Y)+P('M0 160 Q124 140 248 160 Q190 176 124 172 Q50 176 0 160Z',DY)+L('M208 114 Q202 70 214 34',BR,11)+[-108,-60,-8,50,100].map(function(a,i){ return leaf(214,36,i===2?36:46,12,a*.82,i%2?G:DG); }).join('')+C(208,42,6,DBR)+C(219,43,6,DBR); } }]
  };
  function place(at,part){ var p=PLACE[at], d=p[2][part||'full']; return d?wrap(d(),p[0],p[1]):''; }

  var Hh='#5a3825',SK='#e9b48a';
  var UI={
    girl:C(50,46,34,Hh)+R(16,44,14,34,7,Hh)+R(70,44,14,34,7,Hh)+P('M20 100 Q22 78 50 78 T80 100Z',B)+C(50,52,25,SK)+P('M24 46 Q30 26 52 26 T76 46 Q60 44 50 36 Q42 46 24 46Z',Hh)+C(41,54,3.4,K)+C(59,54,3.4,K)+L('M41 64 Q50 71 59 64',K,3),
    on:P('M12 38 H30 L52 18 V82 L30 62 H12Z',K)+L('M66 36 Q76 50 66 64 M78 24 Q96 50 78 76',K,7),
    off:P('M12 38 H30 L52 18 V82 L30 62 H12Z',K)+L('M66 38 L88 62 M88 38 L66 62',K,7),
    help:L('M32 34 Q34 14 52 14 Q72 14 72 34 Q72 46 60 52 Q50 57 50 68',K,11)+C(50,87,7.5,K),
    clear:L('M24 28 L76 80 M76 28 L24 80',K,11),
    star:starP(50,52,38,Y), starOff:starP(50,52,38,'#d5cfe8'),
    go:P('M30 16 Q26 14 26 20 V80 Q26 86 31 84 L80 54 Q84 50 80 46Z',K),
    note:E(36,78,14,11,K,'rotate(-16 36 78)')+L('M48 74 V22 Q64 28 72 42',K,7),
    cookie:C(50,52,32,TN)+C(40,42,5,DBR)+C(60,46,5,DBR)+C(46,62,5,DBR)+C(64,64,4,DBR),
    wing:P('M96 74 Q70 20 14 12 Q18 30 34 36 Q22 38 14 36 Q24 54 44 54 Q36 58 28 57 Q50 82 96 74Z',W)+L('M34 36 Q50 40 62 50 M44 54 Q56 56 68 62',LGR,3)
  };
  function ui(n){ return wrap(UI[n],100,104,-4); }
  // flies with its own wings (or engine); anything else gets a pair
  var WINGS=['bird','owl','bee','butterfly','dragon','rocket','balloon','duck','hen'];
  return { draw:draw, place:place, ui:ui, things:Object.keys(T).filter(function(t){ return t!=='blob'; }), COLOR:COLOR, looksLeft:function(t){ return !!T[t][2]; }, ownWings:function(t){ return WINGS.indexOf(t)>=0; } };
})();

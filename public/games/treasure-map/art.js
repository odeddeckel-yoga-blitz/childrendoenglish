/* Treasure Map: every picture in the game, our own drawings (flat shapes, one palette, dot eyes, no outlines, no emoji, no
   letters on the buildings: a word on a picture would give the answer away).
   TM_ART.place(name) 100 × 100, stands on y = 98 · pirate(kid, dir) 80 × 100, dir 0 seen from behind (walks up the page),
   1 right, 2 from the front, 3 left; the telescope is always in the right hand · chest(open) · treasure(name, color) · ui(name)
   · land(map) the island, streets, river, hill and pond of a map in map units (a crossing every 100). */
window.TM_ART = (function(){
  'use strict';
  var K='#18203a',W='#fff',CR='#fff1d0',Y='#ffd23f',DY='#dd9c12',O='#ff9533',DO='#d9701c',RD='#ec4a48',DR='#b52d33',PK='#ff9ec4',PU='#8b6be0',DPU='#6244b5',B='#3f9bea',LB='#a9dcff',DB='#2a63b5',G='#4db552',DG='#2c8443',LG='#a5de73',BR='#9a5f38',DBR='#6b3f26',TN='#dba868',GR='#9aa4b5',LGR='#dbe1ea',DGR='#5d6778';
  function E(x,y,a,b,f,t){ return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+f+'"'+(t?' transform="'+t+'"':'')+'/>'; }
  function C(x,y,r,f){ return E(x,y,r,r,f); }
  function P(d,f){ return '<path d="'+d+'" fill="'+f+'"/>'; }
  function R(x,y,w,h,r,f,t){ return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+f+'"'+(t?' transform="'+t+'"':'')+'/>'; }
  function L(d,c,w){ return '<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function star(x,y,r,f){ var d='',i,a,q; for(i=0;i<10;i++){ a=-Math.PI/2+i*Math.PI/5; q=i%2?r*.5:r; d+=(i?'L':'M')+(x+q*Math.cos(a)).toFixed(1)+' '+(y+q*Math.sin(a)).toFixed(1); } return '<path d="'+d+'Z" fill="'+f+'" stroke="'+f+'" stroke-width="'+(r*.2).toFixed(1)+'" stroke-linejoin="round"/>'; }
  function wrap(s,w,h,x,y){ return '<svg viewBox="'+(x||0)+' '+(y||0)+' '+w+' '+h+'" aria-hidden="true" focusable="false">'+s+'</svg>'; }
  function win(x,y,w,h){ return R(x,y,w,h,2,LB)+L('M'+(x+w/2)+' '+y+' V'+(y+h)+' M'+x+' '+(y+h/2)+' H'+(x+w),W,2); }

  var PLACE={
    'school':function(){ return R(6,44,88,54,3,'#ffcf9c')+R(6,44,88,6,2,DO)+R(33,28,34,70,3,O)+P('M28 32 L50 10 L72 32Z',DR)+C(50,40,9,W)+L('M50 40 V34.5 M50 40 L54 42',K,2.4)+R(42,70,16,28,3,DB)+C(54,85,1.6,Y)+win(12,56,15,14)+win(73,56,15,14)+win(12,77,15,14)+win(73,77,15,14)+P('M46 24 Q45 17 50 16.5 Q55 17 54 24 L56 26 H44Z',Y)+C(50,27,2,Y)+L('M50 10 V1',DGR,2.6)+P('M51 1 L66 4.5 L51 9Z',B); },
    'house':function(){ return R(66,18,11,24,1,BR)+R(14,48,72,50,3,CR)+P('M4 52 L50 12 L96 52 Q97 56 92 56 H8 Q3 56 4 52Z',RD)+R(42,68,17,30,3,G)+C(55,84,1.7,Y)+win(20,64,16,15)+win(65,64,16,15)+E(24,97,10,5,DG)+E(77,97,10,5,DG)+C(21,93,2.4,PK)+C(27,94,2.4,Y)+C(74,93,2.4,Y)+C(80,94,2.4,PK); },
    'tree':function(){ return P('M43 98 Q46 80 44 60 H56 Q54 80 58 98Z',BR)+C(27,46,20,DG)+C(73,46,20,DG)+C(50,24,23,G)+C(36,60,17,DG)+C(65,60,17,DG)+C(50,48,22,G)+C(38,34,4,LG)+C(60,20,4,LG)+C(56,46,4,LG); },
    'shop':function(){ return R(10,30,80,68,3,'#cbb9ff')+R(10,30,80,8,2,PU)+R(17,62,38,24,2,LB)+R(62,60,20,38,2,DPU)+R(65,64,14,16,1.5,LB)+C(66.5,83,1.6,Y)+[0,1,2,3,4,5].map(function(i){ return P('M'+(6+i*14.67)+' 40 H'+(20.67+i*14.67)+' V54 A7.335 7.335 0 0 1 '+(6+i*14.67)+' 54Z',i%2?W:RD); }).join('')+P('M22 86 L25 75 H47 L50 86Z',TN)+C(29,74,5,RD)+C(36,72,5,O)+C(43,74,5,G)+P('M32 31 V14 H68 V31Z',W)+P('M42 20 H58 L56 28 H44Z',DB)+L('M45 20 Q50 11 55 20',DB,2.4); },
    'bus stop':function(){ return R(30,34,64,5,2.5,DB)+R(34,38,4,60,1.5,DGR)+R(86,38,4,60,1.5,DGR)+R(38,42,48,34,1,'#dff3ff')+L('M44 70 L58 48 M54 70 L66 52',W,3)+R(40,78,44,6,3,O)+R(45,82,4,16,1,DGR)+R(75,82,4,16,1,DGR)+R(13,30,4.5,68,2,DGR)+R(1,4,29,29,6,DB)+R(6,9,19,15,3,Y)+R(8.5,11.5,6,6,1,K)+R(16.5,11.5,6,6,1,K)+C(10.5,25,2.8,W)+C(20.5,25,2.8,W); },
    'bank':function(){ return P('M50 8 L96 38 Q97 42 93 42 H7 Q3 42 4 38Z','#b9c4d4')+P('M50 15 L82 36 H18Z',LGR)+C(50,29,7.5,Y)+C(50,29,4.6,DY)+R(9,42,82,8,1,GR)+R(13,50,74,38,0,'#7e8ca3')+[15,33,57,75].map(function(x){ return R(x,50,10,38,2,W)+R(x-1.5,50,13,4,1,LGR)+R(x-1.5,84,13,4,1,LGR); }).join('')+R(45,62,10,26,1,DBR)+R(6,87,88,5.5,1,GR)+R(2,92.5,96,5.5,1,'#7e8ca3'); },
    'hospital':function(){ return R(10,28,80,70,3,W)+R(10,28,80,6,2,'#8fd3c8')+R(32,6,36,28,5,'#2f9c8c')+P('M50 29 C36 20 40 10 46 11.5 Q49 12 50 15 Q51 12 54 11.5 C60 10 64 20 50 29Z',W)+[17,38,60].map(function(x){ return win(x,42,14,12); }).join('')+win(17,62,14,12)+win(60,62,14,12).replace('x="60"','x="69"').replace('M67','M76').replace('M60','M69').replace('H74','H83')+R(37,64,26,34,2,'#2f9c8c')+R(40,68,9,30,1,LB)+R(51,68,9,30,1,LB)+R(30,58,40,6,2,'#8fd3c8'); },
    'library':function(){ return R(8,44,84,54,3,TN)+P('M50 14 Q34 4 14 10 V38 Q34 32 50 42 Q66 32 86 38 V10 Q66 4 50 14Z',DB)+P('M50 16 Q35 8 18 12 V33 Q35 29 50 37Z',W)+P('M50 16 Q65 8 82 12 V33 Q65 29 50 37Z',W)+L('M24 18 Q35 16 44 21 M24 25 Q35 23 44 28 M76 18 Q65 16 56 21 M76 25 Q65 23 56 28',GR,2)+R(8,44,84,6,2,BR)+R(42,68,17,30,2,DBR)+C(55,84,1.6,Y)+[14,66].map(function(x){ return R(x,57,21,30,2,CR)+[[RD,3],[B,8],[G,13]].map(function(q){ return R(x+q[1],60,4,11,1,q[0])+R(x+q[1]+1,74,4,11,1,q[0]===RD?Y:q[0]===B?PU:O); }).join('')+R(x,71,21,2,0,BR); }).join(''); },
    'police station':function(){ return R(8,36,84,62,3,B)+R(8,36,84,7,2,DB)+R(28,20,44,24,4,DB)+star(50,32.5,8.5,Y)+R(44,8,12,9,4,'#57c4ff')+R(41,16,18,4,1.5,DGR)+L('M37 10 L32 7 M63 10 L68 7 M50 4 V1','#57c4ff',2.6)+R(39,62,22,36,2,DB)+R(42,66,7.5,18,1,LB)+R(50.5,66,7.5,18,1,LB)+win(15,54,17,14)+win(68,54,17,14)+R(15,76,17,3,1,DB)+R(68,76,17,3,1,DB); },
    'cinema':function(){ return R(8,36,84,62,3,'#4b3a86')+R(16,50,68,20,3,Y)+R(20,54,60,12,2,W)+[22,32,42,52,62,72].map(function(x){ return C(x+3,51.8,1.5,O)+C(x+3,68.2,1.5,O); }).join('')+P('M28 57 L31 54 H43 L40 60 H28Z M44 57 L47 54 H59 L56 60 H44Z M60 57 L63 54 H72 V60 H60Z',K)+R(22,76,22,22,1,DBR)+R(56,76,22,22,1,DBR)+C(41,87,1.5,Y)+C(59,87,1.5,Y)+C(36,20,14,DGR)+C(64,22,12,DGR)+[[36,20,14],[64,22,12]].map(function(q){ return [0,1,2,3,4].map(function(i){ return C(q[0]+q[2]*.58*Math.cos(i*1.257),q[1]+q[2]*.58*Math.sin(i*1.257),q[2]*.2,LGR); }).join('')+C(q[0],q[1],q[2]*.16,LGR); }).join('')+R(26,30,48,9,3,DGR); },
    'castle':function(){ return R(24,46,52,52,0,'#b9a7e6')+P('M24 48 V38 H32 V43 H40 V38 H46 V43 H54 V38 H60 V43 H68 V38 H76 V48Z','#b9a7e6')+[4,72].map(function(x){ return R(x,34,24,64,2,'#9d87d8')+P('M'+(x-3)+' 36 L'+(x+12)+' 10 L'+(x+27)+' 36Z',RD)+R(x+8,46,8,13,4,K)+L('M'+(x+12)+' 11 V2',DGR,2)+P('M'+(x+13)+' 2 L'+(x+23)+' 5 L'+(x+13)+' 8Z',Y); }).join('')+P('M38 98 V78 Q38 66 50 66 Q62 66 62 78 V98Z',DBR)+L('M44 72 V97 M50 68 V97 M56 72 V97',BR,2)+R(44,51,12,10,5,K); },
    'park':function(){ return E(50,82,48,17,LG)+R(20,30,4.5,58,2,B)+R(37,30,4.5,58,2,B)+R(17,42,28,5,2,O)+P('M12 34 L30.5 18 L49 34Z',RD)+P('M40 42 Q58 46 68 76 Q71 82 82 82 V90 Q66 91 60 80 Q52 56 40 52Z',Y)+L('M21 56 H40 M21 66 H40 M21 76 H40',W,3)+R(70,48,26,4,1.5,BR)+R(70,55,26,4,1.5,BR)+R(68,62,30,5,1.5,BR)+R(72,48,3,27,1,DGR)+R(91,48,3,27,1,DGR)+C(10,88,3,PK)+C(14,90,2,Y)+C(90,90,3,PK); },
    'beach':function(){ return E(50,84,48,16,'#ffe3a0')+P('M2 88 Q12 80 22 88 T42 88 T62 88 T82 88 T98 86 Q92 100 50 100 T2 88Z','#58b7ea')+L('M52 78 L42 26',BR,4)+P('M8 40 Q10 10 40 12 Q70 8 80 34 Q72 30 64 37 Q54 29 44 38 Q34 32 26 40 Q16 34 8 40Z',RD)+P('M26 40 Q24 20 40 12 Q50 22 44 38 Q34 32 26 40Z',W)+P('M64 37 Q58 16 40 12 Q74 6 80 34 Q72 30 64 37Z',Y)+C(76,74,8,W)+P('M76 66 A8 8 0 0 1 83 78 L76 74Z',B)+P('M76 82 A8 8 0 0 1 69 70 L76 74Z',RD)+P('M22 80 L25 70 H37 L40 80Z','#f3c96b')+P('M25 71 V66 H29 V69 H33 V66 H37 V71Z','#f3c96b'); }
  };

  // ---- the pirate: a child in a costume, with a paper hat, a striped shirt and a telescope ----
  var KIDS=[{skin:'#d99f74',hair:'#3a2418',shirt:RD,pants:DB,long:1},{skin:'#7d4c2d',hair:'#241a16',shirt:B,pants:BR,glasses:1,curly:1},{skin:'#f2c29c',hair:'#c26a2e',shirt:G,pants:DPU,aid:1},{skin:'#a86b43',hair:'#241a16',shirt:PU,pants:DGR,long:1,glasses:1},{skin:'#f2c29c',hair:'#e0b04c',shirt:O,pants:DB}];
  function stripes(x,w){ return [54,62,70].map(function(y){ return R(x,y,w,4,1.5,W); }).join(''); }
  function hat(){ return P('M12 27 L40 3 L68 27 Q40 35 12 27Z',W)+P('M8 25 Q40 37 72 25 L68 33 Q40 43 12 33Z',LGR)+L('M22 20 H34 M46 20 H58 M30 14 H50','#b9c4d4',2); }
  function scope(x,y,a){ return '<g transform="translate('+x+' '+y+') rotate('+a+')">'+R(-4,-22,8,16,2,DY)+R(-5.5,-26,11,6,2,BR)+R(-3,-8,6,12,2,Y)+'</g>'; }
  function hairBack(k){ return k.curly?[[22,36],[28,28],[52,28],[58,36],[22,46],[58,46],[30,52],[50,52],[40,52]].map(function(q){ return C(q[0],q[1],7,k.hair); }).join('')+C(40,40,18,k.hair):C(40,38,19.5,k.hair)+(k.long?R(20.5,38,39,20,9,k.hair):''); }
  function pirate(n,dir){
    var k=KIDS[n%KIDS.length], legs=R(28,76,10,20,5,k.pants)+R(42,76,10,20,5,k.pants)+E(32,96,7,4,K)+E(48,96,7,4,K), body=R(25,50,30,32,10,k.shirt), s;
    if(dir===0) s=legs+body+stripes(25,30)+L('M27 56 L17 68',k.shirt,8)+C(16,70,4.5,k.skin)+L('M53 56 L63 66',k.shirt,8)+scope(65,66,14)+C(64,68,4.5,k.skin)+C(40,38,19,k.skin)+E(20.5,40,3.5,5,k.skin)+E(59.5,40,3.5,5,k.skin)+(k.long||k.curly?hairBack(k):P('M21 38 Q21 56 40 56.5 Q59 56 59 38 V30 H21Z',k.hair))+(k.aid?E(60,41,2.8,4,B):'')+hat();
    else if(dir===2) s=legs+body+stripes(25,30)+(k.long?R(20,34,40,24,9,k.hair):k.curly?hairBack(k):'')+L('M27 56 L17 66',k.shirt,8)+scope(15,66,-14)+C(16,68,4.5,k.skin)+L('M53 56 L63 68',k.shirt,8)+C(64,70,4.5,k.skin)+C(40,39,18.5,k.skin)+E(21,41,3.5,5,k.skin)+E(59,41,3.5,5,k.skin)+P('M22 38 Q22 28 40 28 Q58 28 58 38 Q50 33 40 33 T22 38Z',k.hair)+(k.aid?E(59.5,41,2.8,4,B):'')+C(33,42,2.8,K)+C(47,42,2.8,K)+(k.glasses?'<g fill="none" stroke="#18203a" stroke-width="2"><circle cx="33" cy="42" r="6"/><circle cx="47" cy="42" r="6"/><path d="M39 42 H41"/></g>':'')+L('M34 50 Q40 55 46 50',K,2.4)+hat();
    else {   // from the side, looking right; looking left, the right hand is the one on the far side
      var far=dir===3, tele=scope(62,64,58)+C(60,66,4.5,k.skin);
      s=(far?L('M44 57 L58 65',k.shirt,8)+tele:'')+R(26,76,10,20,5,k.pants)+R(41,76,10,20,5,k.pants)+E(33,96,7.5,4,K)+E(48,96,7.5,4,K)+R(27,50,25,32,10,k.shirt)+stripes(27,25)+(k.long?R(18,34,22,26,9,k.hair):k.curly?C(24,38,9,k.hair)+C(24,48,8,k.hair):'')+(far?L('M38 57 L34 70',k.shirt,8)+C(33.5,72,4.5,k.skin):L('M38 57 L56 65',k.shirt,8)+tele)+
        C(41,39,18.5,k.skin)+C(59.5,43,3,k.skin)+P('M22.5 42 Q20 28 40 27 Q56 27 58 34 Q46 33 40 38 Q38 48 32 52 Q23 50 22.5 42Z',k.hair)+E(38,43,3.5,5,k.skin)+(k.aid?E(37,43,2.8,4,B):'')+C(52,41,2.8,K)+(k.glasses?'<g fill="none" stroke="#18203a" stroke-width="2"><circle cx="52" cy="41" r="6"/><path d="M46 41 H39"/></g>':'')+L('M48 50 Q52 53 56 49',K,2.4)+hat();
      if(far) s='<g transform="translate(80 0) scale(-1 1)">'+s+'</g>';
    }
    return wrap(s,80,102,0,0);
  }

  // ---- the chest and what is in it ----
  function chest(open){
    return wrap(open?P('M10 40 L16 12 Q18 6 26 6 H74 Q82 6 84 12 L90 40Z',DBR)+P('M16 38 L21 15 Q22 12 27 12 H73 Q78 12 79 15 L84 38Z','#4c2a18')+E(50,42,38,7,'#4c2a18')+R(8,42,84,44,5,BR)+R(8,42,84,7,2,Y)+R(20,42,7,44,1,Y)+R(73,42,7,44,1,Y)+R(43,44,14,14,3,DY)
      :P('M8 44 Q8 16 34 16 H66 Q92 16 92 44Z',BR)+P('M8 44 Q8 16 34 16 H66 Q92 16 92 44 H84 Q84 23 64 23 H36 Q16 23 16 44Z','#b67a4e')+R(8,44,84,42,5,BR)+R(8,42,84,7,2,Y)+P('M20 42 Q20 22 27 17 L33 16.5 Q27 24 27 42Z M80 42 Q80 22 73 17 L67 16.5 Q73 24 73 42Z',Y)+R(20,48,7,38,1,Y)+R(73,48,7,38,1,Y)+R(42,40,16,18,3.5,DY)+C(50,47,3,K)+R(48.8,47,2.4,7,1,K),100,90,0,0);
  }
  var OWN={
    crown:function(){ return P('M12 80 L6 30 L30 50 L50 16 L70 50 L94 30 L88 80Z',Y)+R(12,74,76,14,4,DY)+C(6,28,6,RD)+C(50,14,7,B)+C(94,28,6,RD)+C(30,81,4,B)+C(50,81,4,RD)+C(70,81,4,G); },
    kite:function(){ return P('M54 4 L86 38 L50 74 L22 32Z',RD)+P('M54 4 L86 38 L52 36Z',Y)+P('M50 74 L22 32 L52 36Z',B)+L('M50 74 Q36 84 46 92 T36 104',DGR,3)+P('M40 84 L30 78 V90Z M42 84 L54 80 V90Z',G); },
    shell:function(){ return P('M50 90 L40 82 H34 L38 74 Q4 58 10 38 Q14 26 24 28 Q26 14 38 18 Q50 4 62 18 Q74 14 76 28 Q86 26 90 38 Q96 58 62 74 L66 82 H60Z',PK)+L('M50 78 V24 M45 76 L34 28 M55 76 L66 28 M41 74 L20 40 M59 74 L80 40','#e2578f',3.4); },
    'teddy bear':function(){ return '<g transform="translate(3 0) scale(.94)">'+C(28,18,11,BR)+C(72,18,11,BR)+C(28,18,5.5,TN)+C(72,18,5.5,TN)+E(22,64,9,14,BR,'rotate(24 22 64)')+E(78,64,9,14,BR,'rotate(-24 78 64)')+E(50,72,25,24,BR)+E(50,75,15,15,TN)+C(32,93,10,BR)+C(68,93,10,BR)+C(32,94,5,TN)+C(68,94,5,TN)+C(50,34,26,BR)+E(50,43,12,9.5,TN)+C(40,31,3.4,K)+C(60,31,3.4,K)+E(50,39,4.5,3.2,K)+L('M45 46 Q50 50 55 46',K,2.4)+'</g>'; },
    drum:function(){ return P('M10 40 V78 Q30 94 50 94 T90 78 V40Z',RD)+L('M12 46 L30 86 L50 52 L70 86 L88 46',Y,3.6)+E(50,38,40,14,Y)+E(50,36,36,11.5,CR)+L('M34 32 L14 8 M62 34 L88 10',BR,4.5)+C(36,34,5,TN)+C(60,36,5,TN); },
    umbrella:function(){ return L('M50 44 V84 Q50 94 40 94 Q32 94 32 86',DBR,5)+P('M6 50 Q8 12 50 12 T94 50 Q86 42 78 50 Q70 42 64 50 Q56 42 50 50 Q44 42 36 50 Q30 42 22 50 Q14 42 6 50Z',PU)+P('M36 50 Q36 22 50 12 Q64 22 64 50 Q56 42 50 50 Q44 42 36 50Z','#cbb9ff')+R(48.2,5,3.6,9,1.5,DBR); },
    key:function(){ return '<circle cx="30" cy="32" r="17" fill="none" stroke="'+Y+'" stroke-width="10"/>'+L('M43 45 L82 84',Y,10)+L('M72 74 L82 64 M80 82 L90 72',Y,8)+L('M20 26 Q23 20 29 19',W,3); },
    trumpet:function(){ return P('M66 40 Q82 38 92 20 Q98 46 92 74 Q82 54 66 52Z',Y)+E(92,47,5,27,DY)+R(10,41,60,10,4,Y)+R(3,39,9,14,3,DY)+'<rect x="28" y="50" width="34" height="22" rx="10" fill="none" stroke="'+DY+'" stroke-width="6"/>'+[34,45,56].map(function(x){ return R(x-3,30,6,14,2,DY)+R(x-4.5,26,9,5,2,W); }).join(''); },
    train:function(){ return R(8,28,38,46,4,RD)+R(4,20,46,10,4,DR)+R(16,36,22,18,2,LB)+R(44,44,44,30,8,B)+R(66,24,12,22,2,DGR)+R(62,18,20,8,3,K)+C(90,58,5,Y)+R(6,72,86,7,2,DGR)+P('M88 70 L100 86 H84Z',Y)+[22,50,74].map(function(x){ return C(x,82,11,K)+C(x,82,5,LGR); }).join(''); },
    guitar:function(){ return L('M56 44 L88 10',DBR,8)+R(80,1,16,12,3,DBR,'rotate(45 88 7)')+C(36,66,26,O)+C(56,46,17,O)+C(40,62,9,DBR)+L('M26 78 L88 11 M30 82 L91 14',CR,1.6)+L('M20 72 L36 88',DBR,5); }
  };
  function treasure(t,color){ return OWN[t]?wrap(OWN[t](),100,104,0,-4):window.TBC_ART.draw(t,color); }

  // ---- the island: green land, sand round it, streets, one river with its bridge, one hill, one pond ----
  function at(m,n){ return [n%m.cols*100,Math.floor(n/m.cols)*100]; }
  function pondOf(x,y){ return E(x,y+2,39,31,'#e9cf8a')+E(x,y+2,34,26,'#58b7ea')+L('M'+(x-20)+' '+(y+10)+' q5 -4 10 0 t10 0 M'+(x-2)+' '+(y-10)+' q5 -4 10 0 t10 0','#a9dcff',3)+E(x+14,y+12,8,4.5,G)+C(x+12,y+9,2.6,PK); }
  function duck(x,y){ return '<g transform="translate('+x+' '+y+') scale(.24)">'+P('M8 48 L30 54 L22 74Z',DY)+E(46,66,34,21,Y)+C(68,36,19,Y)+P('M82 32 Q98 32 99 39 Q98 46 82 45Z',O)+E(42,66,18,11,DY)+C(71,31,4,K)+'</g>'; }
  function flow(d){ return '<path d="'+d+'" fill="none" stroke="#e9cf8a" stroke-width="29"/><path d="'+d+'" fill="none" stroke="#58b7ea" stroke-width="20"/>'; }
  function land(m){
    var w=(m.cols-1)*100, h=(m.rows-1)*100, s='', k, a, b, i, n, r=window.TM_CORE.rng(m.cols*7+m.start*13+m.pond*31+Object.keys(m.edges).length), streets='', lines='';
    s+=R(-44,-78,w+118,h+122,56,'#f6dc96')+R(-34,-68,w+98,h+102,48,'#8ed47a');
    // little flowers and stones, never a tree or a house: "the tree" has to be the only one
    for(i=0;i<m.cols*m.rows*2;i++){ a=-22+r()*(w+74); b=-56+r()*(h+80); k=r(); s+=k<.4?E(a,b,9,4,'#7cc668'):k<.7?C(a,b,2.6,W)+C(a+6,b+3,2.6,k<.55?PK:Y):L('M'+a+' '+b+' l-3 -7 M'+a+' '+b+' l3 -8','#5fae52',2.4); }
    if(m.river){ a=at(m,m.river.from); if(m.river.upright){ i=a[0]+77; s+=flow('M'+i+' -78 Q'+(i+5)+' '+(h*.2)+' '+i+' '+(h*.4)+' T'+i+' '+(h+44)); }
      else { i=a[1]+26; s+=flow('M-44 '+i+' H'+(w+74)); } }
    if(m.hill){ a=at(m,m.hill.to); s+=P('M'+(a[0]-38)+' '+(a[1]+74)+' Q'+(a[0]-37)+' '+(a[1]-34)+' '+a[0]+' '+(a[1]-34)+' T'+(a[0]+58)+' '+(a[1]+74)+' Q'+a[0]+' '+(a[1]+88)+' '+(a[0]-38)+' '+(a[1]+74)+'Z','#5fb651')+P('M'+(a[0]-29)+' '+(a[1]+36)+' Q'+(a[0]-28)+' '+(a[1]-26)+' '+a[0]+' '+(a[1]-27)+' T'+(a[0]+46)+' '+(a[1]+36)+' Q'+a[0]+' '+(a[1]+50)+' '+(a[0]-29)+' '+(a[1]+36)+'Z','#79c866'); }
    for(k in m.edges){ n=k.split('-').map(Number); a=at(m,n[0]); b=at(m,n[1]); i='M'+a+' L'+b+' '; streets+=i; if(m.edges[k]==='street') lines+=i; }
    s+=L(streets,'#e2bf7d',25)+L(streets,'#fbeccb',19)+(lines?'<path d="'+lines+'" fill="none" stroke="#e8cf9c" stroke-width="2.2" stroke-dasharray="7 9"/>':'');
    for(n=0;n<m.cols*m.rows;n++){ a=at(m,n); if(n===m.pond) continue;
      if(m.places[n]) s+=L('M'+(a[0]+2)+' '+(a[1]-2)+' L'+(a[0]+30)+' '+(a[1]-16),'#fbeccb',12);
      s+=C(a[0],a[1],16,'#e2bf7d')+C(a[0],a[1],13,m.places[n]?'#ffe08a':'#fff8e6'); }
    if(m.pond>=0){ a=at(m,m.pond); s+=pondOf(a[0],a[1])+duck(a[0]-26,a[1]-22); }
    if(m.river){ a=at(m,m.river.from); if(m.river.upright){ i=a[0]+77; b=a[1]; s+=R(i-18,b-17,36,34,4,BR)+[0,1,2,3].map(function(q){ return R(i-16+q*8.3,b-14,6.5,28,1.5,TN); }).join('')+R(i-20,b-20,40,5,2.5,RD)+R(i-20,b+15,40,5,2.5,RD); }
      else { i=a[1]+26; b=a[0]; s+=R(b-17,i-23,34,46,4,BR)+[0,1,2,3,4].map(function(q){ return R(b-14,i-21+q*9,28,7,1.5,TN); }).join('')+R(b-20,i-26,5,52,2.5,RD)+R(b+15,i-26,5,52,2.5,RD); } }
    if(m.hill){ a=at(m,m.hill.to); s+=[26,38,50,62].map(function(y){ return R(a[0]-10,a[1]+y,20,4,2,'#c99b5a'); }).join(''); }
    for(n=0;n<m.cols*m.rows;n++) if(m.places[n]){ a=at(m,n); s+='<g data-place="'+m.places[n]+'" data-n="'+n+'" transform="translate('+(a[0]+11)+' '+(a[1]-60)+') scale(.52)">'+E(50,97,46,6,'rgba(24,32,58,.14)')+PLACE[m.places[n]]()+'</g>'; }
    return s;
  }
  // the box of a map in map units: [x, y, width, height]
  function box(m){ return [-44,-78,(m.cols-1)*100+118,(m.rows-1)*100+122]; }

  var UI={
    chest:function(){ return '<g transform="translate(0 6)">'+chest(false).replace(/<\/?svg[^>]*>/g,'')+'</g>'; },
    hands:function(){ return P('M38 30 L12 50 L38 70 V58 H46 V42 H38Z',K)+P('M62 30 L88 50 L62 70 V58 H54 V42 H62Z',K); },
    again:function(){ return L('M26 34 A32 32 0 1 1 18 56',K,9)+P('M34 12 L36 44 L8 32Z',K); },
    arrow:function(){ return P('M50 8 L90 52 H66 V92 H34 V52 H10Z',K); },
    on:function(){ return P('M12 38 H30 L52 18 V82 L30 62 H12Z',K)+L('M66 36 Q76 50 66 64 M78 24 Q96 50 78 76',K,7); },
    off:function(){ return P('M12 38 H30 L52 18 V82 L30 62 H12Z',K)+L('M66 38 L88 62 M88 38 L66 62',K,7); },
    help:function(){ return L('M32 34 Q34 14 52 14 Q72 14 72 34 Q72 46 60 52 Q50 57 50 68',K,11)+C(50,87,7.5,K); },
    star:function(){ return star(50,52,36,Y); }, starOff:function(){ return star(50,52,36,'#d5cfe8'); },
    face:function(){ return P('M14 30 H86 L50 78Z',Y)+L('M14 30 H86 L50 78Z',K,6); },
    splash:function(){ return P('M50 6 C58 22 60 28 50 36 C40 28 42 22 50 6Z M16 26 C28 34 32 40 28 50 C16 48 14 40 16 26Z M84 26 C72 34 68 40 72 50 C84 48 86 40 84 26Z','#58b7ea')+E(50,74,42,15,'#58b7ea')+E(50,72,30,9,'#a9dcff')+C(34,54,5,'#a9dcff')+C(66,54,5,'#a9dcff'); },
    sock:function(){ return P('M34 8 H64 V48 Q66 56 78 62 Q90 70 84 82 Q78 92 62 88 L38 76 Q32 72 34 60Z',PK)+R(32,6,34,13,4,W)+P('M34 30 H64 V38 H34Z',W)+P('M72 60 Q90 68 85 82 Q80 90 68 89 Q74 74 72 60Z',W)+L('M12 34 Q6 26 12 18 M20 52 Q12 46 14 38',G,4); }
  };
  // the sea round the island, for wide screens too
  function sea(){ var s='',i; for(i=0;i<14;i++) s+=L('M'+(30+i%4*110+(i%3)*22)+' '+(26+i*28)+' q8 -6 16 0 t16 0','#b5e4fa',3.4); return '<svg viewBox="0 0 440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">'+R(0,0,440,420,0,'#93d5f5')+s+'</svg>'; }
  function ui(n){ return wrap(UI[n](),100,104,0,-4); }
  return { place:function(p){ return wrap(PLACE[p](),100,102,0,0); }, pirate:pirate, kids:KIDS.length, chest:chest, treasure:treasure, land:land, box:box, sea:sea, ui:ui, places:Object.keys(PLACE), own:Object.keys(OWN) };
})();

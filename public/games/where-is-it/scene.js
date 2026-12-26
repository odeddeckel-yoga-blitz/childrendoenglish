/* Where Is It? — the scenes, our own drawings as inline SVG (flat shapes, the palette of all games, no outlines, no emoji).
   WI_SCENE({obj, rel, ref, ref2}) returns one scene: a room, the furniture and the ball, the cat or the book IN / ON / UNDER /
   NEXT TO / BEHIND it. With ref2 there are two pieces of furniture and the thing is BETWEEN them, or on or under the first or
   the second (at = 'ref' | 'ref2'). Used by game.js, by the worksheet (scripts/build-worksheets.mjs) and by the pictures of the
   start screen (scripts/art/grammar.mjs), which run this file in a sandbox.
   Drawing rules: "in" = the thing looks out of an open box whose front hides its lower half; "behind" = only its top shows
   over the back of the sofa; "under" = all of it on the floor between the legs; "next to" = on the floor beside the piece and
   not touching it; "between" = on the floor in the gap. Which pairs may be asked is decided in items.js. */
(function(){
'use strict';
var K='#18203a',W='#fff',CR='#fff1d0',Y='#ffd23f',O='#ff9533',DO='#d9701c',RD='#ec4a48',DR='#b52d33',PK='#ff9ec4',DPK='#e2578f',PU='#8b6be0',LPU='#cbb9ff',B='#3f9bea',DB='#2a63b5',G='#4db552',DG='#2c8443',BR='#9a5f38',DBR='#6b3f26',TN='#dba868';
var FLOOR=140;
function E(x,y,a,b,f,t){ return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+f+'"'+(t?' transform="'+t+'"':'')+'/>'; }
function C(x,y,r,f){ return E(x,y,r,r,f); }
function P(d,f){ return '<path d="'+d+'" fill="'+f+'"/>'; }
function R(x,y,w,h,r,f){ return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+f+'"/>'; }
function L(d,c,w){ return '<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>'; }

// a thing: [its own height, the middle of its width, its lowest point, the drawing] in the 100 x 100 of our word drawings
var OBJ={
  cat:[84,52,96,L('M24 72 Q4 70 10 42',O,8)+[28,38,56,65].map(function(x){ return R(x,70,9,26,4.5,O); }).join('')+E(48,66,26,15,O)+
    P('M56 34 L56 12 L71 24Z M92 34 L92 12 L77 24Z',O)+E(74,40,21,18,O)+L('M34 55 L36 65 M43 53 L45 64',DO,4)+E(74,48,9,6,CR)+C(66,37,3.4,K)+C(82,37,3.4,K)+
    P('M71 44 H78 L74.5 48Z','#ff7aa8')+L('M70 50 Q74 53 78 50',K,2.2)+L('M60 45 H51 M60 49 L52 52 M88 45 H97 M88 49 L96 52',K,1.8)],
  ball:[74,50,93,C(50,56,37,W)+P('M50 19 Q26 34 26 66 Q14 58 14 50 Q20 24 50 19Z',RD)+P('M50 19 Q74 34 74 66 Q86 58 86 50 Q80 24 50 19Z',RD)+P('M50 19 Q38 40 40 92 Q50 95 60 92 Q62 40 50 19Z',RD)+
    C(50,20,6,DR)+'<circle cx="50" cy="56" r="35.5" fill="none" stroke="'+DR+'" stroke-width="3"/>'],
  book:[82,51,92,R(16,10,70,82,7,DB)+R(24,16,58,72,3,W)+L('M28 82 H80 M28 86 H80','#c7cfdd',1.8)+R(16,10,64,70,7,B)+R(16,10,11,72,5,DB)+R(36,24,34,16,4,W)+L('M42 32 H64',DB,4)+
    P('M53 47 L56 54 L64 55 L58 60 L60 68 L53 64 L46 68 L48 60 L42 55 L50 54Z',Y)]
};
var BIG={cat:56,ball:45,book:46};   // how tall each one stands in the room where nothing is in its way
function thing(o,cx,by,h){ var t=OBJ[o], s=h/t[0]; return '<g transform="translate('+(cx-t[1]*s).toFixed(1)+' '+(by-t[2]*s).toFixed(1)+') scale('+s.toFixed(3)+')">'+t[3]+'</g>'; }
function shade(cx,w){ return '<ellipse cx="'+cx+'" cy="'+(FLOOR+3)+'" rx="'+w+'" ry="3.6" fill="'+K+'" opacity=".13"/>'; }

// furniture around x = 120, standing on the floor
var REF={
  table:function(){ return R(70,86,10,54,3,DBR)+R(160,86,10,54,3,DBR)+R(60,76,120,14,5,BR)+R(66,79,108,3,1.5,'#b67a4e'); },
  chair:function(){ return R(152,28,10,62,4,DG)+R(152,36,10,8,2,'#7fd07f')+R(88,84,9,56,3,DG)+R(152,84,10,56,3,DG)+R(82,76,82,13,5,G); },
  bed:function(){ return R(40,38,10,102,4,DBR)+R(192,64,10,76,4,DBR)+R(46,82,150,9,2,BR)+R(50,70,144,14,5,W)+E(70,68,18,7,'#dff3ff')+R(92,66,102,18,5,PU)+R(92,66,12,18,4,LPU); },
  sofa:function(){ return R(66,128,9,12,3,DBR)+R(165,128,9,12,3,DBR)+R(58,60,124,50,14,PK)+L('M120 66 V96',DPK,3)+R(58,100,124,30,7,'#ffb7d3')+L('M120 104 V126',DPK,2.4)+R(44,82,22,48,10,DPK)+R(174,82,22,48,10,DPK); }
};
function boxBack(){ return P('M84 94 L68 78 L76 72 L92 88Z M156 94 L172 78 L164 72 L148 88Z','#c48f50')+R(83,88,74,16,2,'#7d5530'); }
function boxFront(){ return R(83,98,74,42,4,TN)+R(113,98,14,42,0,'#f0cf9c')+R(83,98,74,4,2,'#c48f50'); }
REF.box=function(){ return boxBack()+boxFront(); };
// where a thing goes: middle, lowest point, tallest it may be
var SPOT={
  table:{on:[120,77,54],under:[120,FLOOR,46],next:[214,FLOOR,56]},
  chair:{on:[116,77,54],under:[124,FLOOR,45],next:[200,FLOOR,56]},
  bed:{on:[142,67,48],under:[121,FLOOR,45],next:[235,FLOOR,52]},
  sofa:{on:[120,106,50],next:[231,FLOOR,56]},
  box:{next:[208,FLOOR,56]}
};
var SPAN={table:[60,180],chair:[82,164],bed:[40,202]};   // from where to where a piece stands
var IN={cat:[128,60],ball:[116,42],book:[122,52]}, BEHIND={cat:[96,66],ball:[86,50]};   // [lowest point, height]: the part that has to show is above the edge
function at(ref,dx,s,inner){ return '<g transform="translate('+dx+' '+(FLOOR*(1-s)).toFixed(1)+') scale('+s+')">'+inner+'</g>'; }
function piece(ref,rel,obj){   // one piece of furniture with or without the thing
  if(ref==='box') return rel==='in'?boxBack()+thing(obj,118,IN[obj][0],IN[obj][1])+boxFront():REF.box()+(rel?shade(208,22)+thing(obj,208,FLOOR,BIG[obj]):'');
  if(rel==='behind') return thing(obj,obj==='cat'?112:120,BEHIND[obj][0],BEHIND[obj][1])+REF[ref]();
  if(!rel) return REF[ref]();
  var s=SPOT[ref][rel==='next to'?'next':rel];
  return REF[ref]()+(rel==='on'?'':shade(s[0],20))+thing(obj,s[0],s[1],Math.min(BIG[obj],s[2]));
}
window.WI_SCENE=function(sc){
  var two=!!sc.ref2, x=two?0:36, w=two?300:228, body;
  if(two){
    var s=.76, here=sc.at||'ref', mid=((SPAN[sc.ref][1]*s-25)+(SPAN[sc.ref2][0]*s+143))/2;
    body=at(sc.ref,-25,s,piece(sc.ref,sc.rel!=='between'&&here==='ref'?sc.rel:null,sc.obj))+at(sc.ref2,143,s,piece(sc.ref2,sc.rel!=='between'&&here==='ref2'?sc.rel:null,sc.obj))+
      (sc.rel==='between'?shade(mid,16)+thing(sc.obj,mid,FLOOR,BIG[sc.obj]*.76):'');
  } else body=piece(sc.ref,sc.rel,sc.obj);
  return '<svg class="scene" viewBox="'+x+' 16 '+w+' 144" width="'+w+'" height="144" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">'+
    '<rect x="'+x+'" y="16" width="'+w+'" height="144" fill="#dff0ff"/><rect x="'+x+'" y="'+(FLOOR-6)+'" width="'+w+'" height="6" fill="#fff"/><rect x="'+x+'" y="'+FLOOR+'" width="'+w+'" height="20" fill="#f2d9ae"/>'+body+'</svg>';
};
})();

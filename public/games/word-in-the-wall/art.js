/* Word in the Wall: the road, the wall and the word on legs, our own drawings (flat shapes, one palette, no outlines, no emoji).
   wall(n) the brick wall with a hole for three blocks (540 × 330, colour n) · paper() what covers the hole until somebody runs
   through it · back() hills and road · legs() / head() of the word that runs · ui(name) icons that the site's sprite does not have.
   The little pictures of the words are in pics.js. */
window.WITW_ART = (function(){
  'use strict';
  var K='#18203a',W='#fff',Y='#ffd23f',O='#ff9533',RD='#ec4a48',B='#3f9bea',G='#4db552',DG='#2c8443',LG='#a5de73',PU='#8b6be0',GR='#9aa4b5';
  function E(x,y,a,b,f){ return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+f+'"/>'; }
  function C(x,y,r,f){ return E(x,y,r,r,f); }
  function P(d,f){ return '<path d="'+d+'" fill="'+f+'"/>'; }
  function R(x,y,w,h,r,f){ return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+f+'"/>'; }
  function L(d,c,w){ return '<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function svg(w,h,s,x){ return '<svg viewBox="0 0 '+w+' '+h+'" aria-hidden="true" focusable="false"'+(x||'')+'>'+s+'</svg>'; }
  // the hole: three blocks side by side with room for eyes above the middle one and for legs below
  var HOLE='M108 122 Q108 104 126 104 H206 Q212 66 270 66 T334 104 H414 Q432 104 432 122 V226 Q432 238 420 238 H352 V330 H188 V238 H120 Q108 238 108 226Z';
  var COLORS=[['#e2705a','#c9543f','#f2b09f'],['#8b6be0','#6f50c4','#c9b8f4'],['#3f9bea','#2878c2','#a9dcff'],['#46ad6c','#2f8a50','#b0e3bf'],['#e2903a','#c47422','#f6cf9b']];
  function wall(n){
    var c=COLORS[n%COLORS.length], s='', row, x;
    for(row=0;row<8;row++) for(x=row%2?-34:0;x<540;x+=68) s+=R(x+3,row*41+4,62,35,5,(x+row*3)%5===1?c[2]:c[0]);
    var id='wh'+(n%COLORS.length);
    return svg(540,330,'<defs><clipPath id="'+id+'"><path clip-rule="evenodd" d="M14 0 H526 Q540 0 540 14 V330 H0 V14 Q0 0 14 0Z '+HOLE+'"/></clipPath></defs><g clip-path="url(#'+id+')">'+R(0,0,540,330,0,c[1])+s+R(0,0,540,16,0,c[1])+'</g><path d="'+HOLE+'" fill="none" stroke="'+c[1]+'" stroke-width="9"/>');
  }
  function paper(){ return svg(540,330,'<path d="'+HOLE+'" fill="#fff6dd"/>'+L('M150 132 H196 M344 132 H392 M150 212 H190 M350 212 H392','#ecdcb4',7)); }
  function back(){
    return svg(400,300,R(0,0,400,300,0,'#bfe6ff')+C(330,46,24,Y)+
      [[70,48,1],[200,30,.8],[262,78,.7]].map(function(q){ return '<g transform="translate('+q[0]+' '+q[1]+') scale('+q[2]+')">'+E(0,0,32,14,W)+C(-14,-7,13,W)+C(8,-12,17,W)+'</g>'; }).join('')+
      P('M0 150 Q60 96 130 140 Q200 90 280 136 Q340 104 400 140 V300 H0Z','#8fd6a0')+P('M0 168 Q100 140 200 160 T400 158 V300 H0Z','#6cc37f')+
      P('M178 160 H222 L352 300 H48Z','#5d6778')+P('M178 160 H183 L74 300 H48Z M217 160 H222 L352 300 H326Z','#ecd2a0'),' preserveAspectRatio="xMidYMax slice"');
  }
  function leg(x,c){ return '<g class="leg" style="transform-origin:'+x+'px 4px">'+L('M'+x+' 4 V34','#18203a',10)+P('M'+(x-9)+' 30 H'+(x+9)+' Q'+(x+22)+' 32 '+(x+22)+' 44 H'+(x-9)+'Z',c)+'</g>'; }
  function legs(){ return svg(100,48,leg(32,RD)+leg(60,RD)); }
  // eyes on stalks: ok · flat (two crosses) · wow
  function head(m){
    var e=m==='flat'?L('M30 14 L42 26 M42 14 L30 26 M58 14 L70 26 M70 14 L58 26',K,5):C(36,20,15,W)+C(64,20,15,W)+C(m==='wow'?36:39,m==='wow'?20:22,m==='wow'?8:6.5,K)+C(m==='wow'?64:67,m==='wow'?20:22,m==='wow'?8:6.5,K)+C(m==='wow'?39:41,18,2.2,W)+C(m==='wow'?67:69,18,2.2,W);
    return svg(100,44,(m==='flat'?'':L('M36 34 V44 M64 34 V44',K,6))+e);
  }
  var UI={
    on:P('M12 40 H30 L56 16 V84 L30 60 H12Z',K)+L('M68 36 Q78 50 68 64 M80 24 Q98 50 80 76',K,8),
    off:P('M12 40 H30 L56 16 V84 L30 60 H12Z',K)+L('M68 38 L92 62 M92 38 L68 62',K,8),
    star:P('M50 8 L62.6 35.6 L92.8 39.1 L70.4 59.6 L76.5 89.4 L50 74.6 L23.5 89.4 L29.6 59.6 L7.2 39.1 L37.4 35.6Z',Y),
    starOff:P('M50 8 L62.6 35.6 L92.8 39.1 L70.4 59.6 L76.5 89.4 L50 74.6 L23.5 89.4 L29.6 59.6 L7.2 39.1 L37.4 35.6Z','#d3d8e2'),
    wall:R(6,18,88,68,8,'#c9543f')+[[12,24,36],[52,24,36],[12,44,16],[32,44,36],[72,44,16],[12,64,36],[52,64,36]].map(function(q){ return R(q[0],q[1],q[2],16,3,'#f2b09f'); }).join('')
  };
  function ui(n){ return svg(100,100,UI[n]); }
  function pic(w){ var p=window.WITW_PICS&&window.WITW_PICS[w]; return p?svg(100,100,p):''; }
  return { wall:wall, paper:paper, back:back, legs:legs, head:head, ui:ui, pic:pic, colors:COLORS.length };
})();

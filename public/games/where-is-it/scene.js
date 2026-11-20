/* Where Is It? — the scenes, drawn as inline SVG (no photos; one flat style). WI_SCENE({obj, ref, rel, ref2}) returns
   the markup of one scene: a room floor, the reference furniture and the object placed IN / ON / UNDER / NEXT TO /
   BEHIND it, or BETWEEN two pieces. Shared by game.js, the printable worksheet (scripts/build-worksheets.mjs runs this
   file in a sandbox) and the e2e spec. Which relations each piece may show (a bed is never "in", a box never "on") is
   decided by the ambiguity gate's REF_OK in scripts/grammar-gate.mjs, not here.
   Drawing rules: "in" = the object rises out of an open box (its front hides the lower half); "behind" = only the
   cat's head shows over the sofa's back; "under" = the whole object on the floor between the legs; "next to" = on the
   floor beside the piece, never touching it; "between" = on the floor in the gap between two pieces. */
(function(){
'use strict';
var FLOOR=140;
function ball(cx,by,k){ k=k||1; var r=13*k, cy=by-r;
  return '<g class="o-ball"><circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="#ef4444"/>'+
    '<path d="M'+(cx-r)+' '+cy+'Q'+cx+' '+(cy-r*.55)+' '+(cx+r)+' '+cy+'L'+(cx+r)+' '+(cy+r*.28)+'Q'+cx+' '+(cy-r*.27)+' '+(cx-r)+' '+(cy+r*.28)+'Z" fill="#fff"/>'+
    '<circle cx="'+(cx-r*.35)+'" cy="'+(cy-r*.45)+'" r="'+(r*.2)+'" fill="#fecaca"/></g>'; }
function cat(cx,by,k){ k=k||1; var s=function(v){ return v*k; };
  return '<g class="o-cat" transform="translate('+cx+' '+by+') scale('+k+')">'+
    '<path d="M11 -6 Q26 -4 22 -22 Q20 -30 25 -32" fill="none" stroke="#d97706" stroke-width="4" stroke-linecap="round"/>'+
    '<ellipse cx="0" cy="-14" rx="13" ry="14" fill="#f59e0b"/>'+
    '<circle cx="0" cy="-33" r="11" fill="#f59e0b"/>'+
    '<path d="M-10 -38 L-9 -50 L-2 -42 Z M10 -38 L9 -50 L2 -42 Z" fill="#f59e0b"/>'+
    '<path d="M-8 -40 L-8 -46 L-4 -42 Z M8 -40 L8 -46 L4 -42 Z" fill="#fda4af"/>'+
    '<circle cx="-4" cy="-34" r="1.8" fill="#1e293b"/><circle cx="4" cy="-34" r="1.8" fill="#1e293b"/>'+
    '<path d="M-2 -29.5 L2 -29.5 L0 -27.5 Z" fill="#be185d"/>'+
    '<path d="M-6 -8 L-6 0 M6 -8 L6 0" stroke="#d97706" stroke-width="2"/></g>'; void s; }
function book(cx,by,k){ k=k||1; var w=22*k,h=30*k,x=cx-w/2,y=by-h;
  return '<g class="o-book"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="2" fill="#2563eb"/>'+
    '<rect x="'+(x+w-4*k)+'" y="'+(y+2*k)+'" width="'+(3*k)+'" height="'+(h-4*k)+'" fill="#e2e8f0"/>'+
    '<rect x="'+(x+4*k)+'" y="'+(y+7*k)+'" width="'+(10*k)+'" height="'+(3*k)+'" fill="#bfdbfe"/></g>'; }
var OBJ={ball:ball,cat:cat,book:book};
// height of each object at scale 1 (to fit under furniture), and the scale it is drawn at where it fits: big enough to
// read on a phone when three scenes share the width (level 1)
var OBJ_H={ball:26,cat:50,book:30};
var BASE={ball:1.4,cat:1.2,book:1.35};
// "in" the box: base line so the top half rises above the front (y = 98)
var IN_BOX={ball:110,cat:126,book:118};

// furniture: draw(dx, k) at offset dx (centre x = 120+dx) and scale k; spots = where the object sits for each relation
function table(dx,k){ return '<g transform="translate('+dx+' 0)'+(k!==1?' translate(120 '+FLOOR+') scale('+k+') translate(-120 -'+FLOOR+')':'')+'">'+
  '<rect x="72" y="100" width="8" height="40" fill="#92400e"/><rect x="160" y="100" width="8" height="40" fill="#92400e"/>'+
  '<rect x="64" y="90" width="112" height="11" rx="3" fill="#b45309"/></g>'; }
function chair(dx,k){ return '<g transform="translate('+dx+' 0)'+(k!==1?' translate(120 '+FLOOR+') scale('+k+') translate(-120 -'+FLOOR+')':'')+'">'+
  '<rect x="140" y="40" width="8" height="58" rx="2" fill="#15803d"/>'+
  '<rect x="96" y="92" width="7" height="48" fill="#166534"/><rect x="141" y="92" width="7" height="48" fill="#166534"/>'+
  '<rect x="92" y="86" width="58" height="9" rx="3" fill="#16a34a"/></g>'; }
function bed(dx,k){ return '<g transform="translate('+dx+' 0)'+(k!==1?' translate(120 '+FLOOR+') scale('+k+') translate(-120 -'+FLOOR+')':'')+'">'+
  '<rect x="44" y="50" width="9" height="90" rx="2" fill="#7c2d12"/>'+
  '<rect x="186" y="96" width="7" height="44" fill="#7c2d12"/><rect x="56" y="96" width="7" height="44" fill="#7c2d12"/>'+
  '<rect x="50" y="86" width="144" height="12" rx="2" fill="#9a3412"/>'+
  '<rect x="52" y="76" width="140" height="12" rx="4" fill="#bfdbfe"/>'+
  '<rect x="56" y="68" width="30" height="10" rx="4" fill="#fff"/>'+
  '<rect x="92" y="74" width="100" height="14" rx="4" fill="#60a5fa"/></g>'; }
function sofa(dx,k,front){ var g='<g transform="translate('+dx+' 0)'+(k!==1?' translate(120 '+FLOOR+') scale('+k+') translate(-120 -'+FLOOR+')':'')+'">';
  return g+'<rect x="62" y="64" width="116" height="40" rx="10" fill="#7c3aed"/>'+
    '<rect x="62" y="98" width="116" height="24" rx="5" fill="#8b5cf6"/>'+
    '<rect x="50" y="82" width="18" height="44" rx="7" fill="#6d28d9"/><rect x="172" y="82" width="18" height="44" rx="7" fill="#6d28d9"/>'+
    '<rect x="58" y="126" width="6" height="14" fill="#4c1d95"/><rect x="176" y="126" width="6" height="14" fill="#4c1d95"/></g>'+(front||''); }
function boxBack(dx){ return '<g transform="translate('+dx+' 0)"><path d="M88 98 L96 86 L144 86 L152 98 Z" fill="#78350f"/>'+
  '<path d="M96 86 L80 72 L88 98 Z" fill="#d6a064"/><path d="M144 86 L160 72 L152 98 Z" fill="#d6a064"/></g>'; }
function boxFront(dx){ return '<g transform="translate('+dx+' 0)"><rect x="88" y="98" width="64" height="42" fill="#c0843f"/>'+
  '<rect x="88" y="98" width="64" height="5" fill="#a16207"/><rect x="116" y="103" width="8" height="37" fill="#e5c08a" opacity=".55"/></g>'; }
function boxFull(dx,k){ var t=k!==1?' translate(120 '+FLOOR+') scale('+k+') translate(-120 -'+FLOOR+')':''; return '<g transform="translate('+dx+' 0)'+t+'">'+boxBack(0)+boxFront(0)+'</g>'; }
var REF={table:table,chair:chair,bed:bed,sofa:sofa};
// object spots per reference (scale 1, reference centred at x = 120): [cx, base y, max object height]
var SPOT={
  table:{on:[120,90,60],under:[120,FLOOR,36],next:[214,FLOOR,60]},
  chair:{on:[118,86,60],under:[120,FLOOR,40],next:[202,FLOOR,60]},
  bed:{on:[140,76,60],under:[124,FLOOR,38],next:[224,FLOOR,60]},
  sofa:{on:[120,98,60],behind:[120,90,60],next:[224,FLOOR,60]},
  box:{next:[198,FLOOR,60]}
};
function place(obj,cx,by,maxH){ var k=Math.min(BASE[obj],maxH/OBJ_H[obj]); return OBJ[obj](cx,by,k); }

window.WI_SCENE=function(sc){
  var o=sc.obj, r=sc.rel, ref=sc.ref, body='';
  if(r==='between'){
    // two smaller pieces, the object on the floor in the gap between them
    var drawRef=function(name,dx){ return name==='box'?boxFull(dx,.7):REF[name](dx,.7); };
    body=drawRef(ref,-72)+drawRef(sc.ref2,72)+place(o,120,FLOOR,40);
  } else if(ref==='box'){
    if(r==='in') body=boxBack(0)+place(o,120,IN_BOX[o],60)+boxFront(0);
    else body=boxBack(0)+boxFront(0)+place(o,SPOT.box.next[0],FLOOR,60);
  } else if(r==='behind'){
    body=place(o,120,SPOT[ref].behind[1],60)+REF[ref](0,1);
  } else {
    var key=r==='next to'?'next':r, s=SPOT[ref][key];
    body=REF[ref](0,1)+place(o,s[0],s[1],s[2]);
  }
  // the empty top 20 px is cropped; the right side is wider than the left, for "next to"
  return '<svg class="scene" viewBox="0 20 256 140" width="256" height="140" role="img" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">'+
    '<rect y="20" width="256" height="140" fill="#eef2fb"/><rect y="'+FLOOR+'" width="256" height="20" fill="#d6c4a0"/>'+
    '<line x1="0" y1="'+FLOOR+'" x2="256" y2="'+FLOOR+'" stroke="#b9a57f" stroke-width="2"/>'+body+'</svg>';
};
})();

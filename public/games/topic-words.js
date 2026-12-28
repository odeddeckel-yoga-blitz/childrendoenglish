/* Words of a topic for the static games, from the full word list (word-bank.js, generated from src/data/words.js).
 * CDE_TOPICS:
 *   get(id)                 {id, en, he, es, t (topic), lv (1..3), drawn}
 *   pictures(topic)         words for a round of pictures: one picture style (photos, or drawings where the topic is drawn),
 *                           unclear pictures left out. '' = all topics, photos.
 *   clash(a,b)              true when the two may not stand side by side (same meaning, or one picture fits both words)
 *   apart(list,n,first)     n random words of which no two clash (fresh ones of `first` first); shorter when there are not enough
 *   later(list,n,seen)      the same for a game that goes on and on: seen = {id: number of the board it was last on}; the words seen
 *                           longest ago come first, so nothing comes back soon
 *   sort(topic), partners(topic)   words that fit this topic only, and the topics it can be told apart from (nearest last)
 *   spell(topic,a,b)        one-word words of a..b letters
 *   actions                 the 16 actions of Simon Says as words: its drawings and its recordings ("clap" has its own), never mixed with the word list (ids act-*)
 *   byEar(a,b)              two numbers that sound alike (13 and 30) and may meet in Word Zapper's numbers topic from level 3
 *   fit[game](topic)        does this game find enough fair words? scripts/gen-word-bank.mjs builds the topic table from these
 *   chips(game,opts)        the row of topic buttons under Play
 * ?words=id,id (the app's word path) still wins over ?topic= in the games that know it. Tests: src/__tests__/gameTopics.test.js */
(function(){
  'use strict';
  var B=window.CDE_BANK, by={}, ALL=B.words.map(function(r){ return by[r[0]]={id:r[0],en:r[1],he:r[2],es:r[3],t:B.topics[r[4]],lv:r[5],drawn:!!(r[6]&1),skip:!!(r[6]&2),mixed:!!(r[6]&4)}; });
  var bad={}; Object.keys(B.clash).forEach(function(a){ B.clash[a].forEach(function(b){ bad[a+' '+b]=bad[b+' '+a]=1; }); });
  /* the topic 'actions' (12-25): not a topic of the word list. [action, what the recording says, short form for a word card, he, es, level, own recording].
     "clap" is one word here; Simon Says says "clap your hands" */
  var ACTIONS=[
    ["clap", "clap", "", "למחוא כפיים", "aplaudir", 1, "/games/word-zapper/audio/clap.mp3"],
    ["run", "run", "", "לרוץ", "correr", 1],
    ["sleep", "sleep", "", "לישון", "dormir", 1],
    ["dance", "dance", "", "לרקוד", "bailar", 1],
    ["swim", "swim", "", "לשחות", "nadar", 1],
    ["climb", "climb", "", "לטפס", "trepar", 1],
    ["cry", "cry", "", "לבכות", "llorar", 1],
    ["ride", "ride a bike", "ride", "לרכוב על אופניים", "montar en bicicleta", 1],
    ["walk", "walk", "", "ללכת", "caminar", 2],
    ["laugh", "laugh", "", "לצחוק", "reír", 2],
    ["wave", "wave", "", "לנופף לשלום", "saludar", 2],
    ["hug", "hug", "", "לחבק", "abrazar", 2],
    ["write", "write your name", "write", "לכתוב את השם", "escribir tu nombre", 2],
    ["yawn", "yawn", "", "לפהק", "bostezar", 3],
    ["wink", "wink", "", "לקרוץ", "guiñar", 3],
    ["sneeze", "sneeze", "", "להתעטש", "estornudar", 3]
  ].map(function(r){ return {id:'act-'+r[0],en:r[1],short:r[2]||r[1],he:r[3],es:r[4],lv:r[5],t:'actions',drawn:true,
    src:'/games/simon-says/img/'+r[0]+'.webp',clip:r[6]||'/games/simon-says/audio/'+r[1].replace(/ /g,'-')+'.mp3'}; });
  [['run','walk'],['laugh','cry'],['yawn','sleep']].forEach(function(p){ bad['act-'+p[0]+' act-'+p[1]]=bad['act-'+p[1]+' act-'+p[0]]=1; });   // as in Simon Says (SIMILAR)
  /* Numbers that sound alike. Only pairs whose two recordings a listener can tell apart (12-25: whisper base.en and
     small.en, clean and with noise at 20 and 10 dB, never took one for the other) */
  var SOUND_ALIKE=[['thirteen','thirty'],['fourteen','forty'],['fifteen','fifty'],['sixteen','sixty'],['seventeen','seventy'],['eighteen','eighty'],['nineteen','ninety']], twin={};
  SOUND_ALIKE.forEach(function(p){ twin[p[0]]=p[1]; twin[p[1]]=p[0]; });
  function byEar(a,b){ return twin[a]===b; }
  function clash(a,b){ return !!bad[a+' '+b]; }
  function shuffle(a){ var b=a.slice(); for(var i=b.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=b[i]; b[i]=b[j]; b[j]=t; } return b; }
  function of(topic){ return ALL.filter(function(w){ return !topic||w.t===topic; }); }
  function pictures(topic){
    var ws=of(topic).filter(function(w){ return !w.skip; }), p=ws.filter(function(w){ return !w.drawn; }), d=ws.filter(function(w){ return w.drawn; });
    return p.length>=d.length?p:d;
  }
  // list = words or ids; order: the words of `first` (used for "not seen yet") lead. A few tries: a random greedy pick can get stuck.
  function apart(list,n,first){
    var best=[], id=function(w){ return w.id||w; };
    for(var k=0;k<12&&best.length<n;k++){
      var out=[], order=shuffle(list); if(first) order=order.filter(first).concat(order.filter(function(w){ return !first(w); }));
      for(var i=0;i<order.length&&out.length<n;i++) if(!out.some(function(x){ return id(x)===id(order[i])||clash(id(x),id(order[i])); })) out.push(order[i]);
      if(out.length>best.length) best=out;
    }
    return best;
  }
  function later(list,n,seen){
    var id=function(w){ return w.id||w; }, at=function(w){ return seen[id(w)]||0; }, steps=[], best=[];
    list.forEach(function(w){ if(steps.indexOf(at(w))<0) steps.push(at(w)); }); steps.sort(function(a,b){ return a-b; });
    for(var i=0;i<steps.length&&best.length<n;i++) best=apart(list.filter(function(w){ return at(w)<=steps[i]; }),n,i?function(w){ return at(w)<steps[i]; }:null);
    return best;
  }
  // how many words of the list can stand together at least: 60 picks in fixed different orders, the worst one counts
  function together(list){ var low=1e9; for(var k=0;k<60;k++){ var out=[], q=k*7919+1; list.map(function(w){ q=(q*16807)%2147483647; return [q,w]; }).sort(function(a,b){ return a[0]-b[0]; }).map(function(x){ return x[1]; }).forEach(function(w){ if(!out.some(function(x){ return clash(x.id,w.id); })) out.push(w); }); low=Math.min(low,out.length); } return low; }

  /* sorting: the topics each topic is clearly told apart from, the far ones first */
  var PARTNERS={
    animals:['food','transport','clothing','school','sports','home'], food:['animals','transport','clothing','sports','school','home'],   // no two that share a border (nature / animals, home / school)
    transport:['animals','food','clothing','school','home','nature'], clothing:['animals','food','transport','sports','home','school'],
    home:['animals','transport','clothing','sports','food'], school:['animals','food','transport','clothing','sports'],
    toys:['food','transport','clothing','sports','nature'], sports:['food','animals','clothing','school','home'],
    nature:['transport','clothing','sports','toys','school'], colors:['numbers','feelings','animals','transport'],
    numbers:['colors','feelings','animals','transport'], feelings:['numbers','colors','transport','food']
  };
  function partners(topic){ return PARTNERS[topic]||[]; }
  function sort(topic){ return of(topic).filter(function(w){ return !w.mixed&&!w.skip; }); }
  function spell(topic,a,b){ return of(topic).filter(function(w){ return !w.skip&&/^[a-z]+$/.test(w.en)&&w.en.length>=a&&w.en.length<=b; }); }

  /* first sounds: the letter is also the sound (no ch sh th wh ph kn wr qu, no soft c / g, no vowels), and no picture that a
     child may name with another word that starts differently (see beginning-sounds/words.js), and no word longer than "watermelon": the three cards are narrow on a phone */
  var OTHER_NAME=(' parrot goose koala panda gorilla jeep taxi van cab muffin sofa noodles rooster rabbit boat cup kettle jacket computer notebook burger gate fence '+
    'kayak canoe wagon flamingo hen quail peacock spaghetti pasta pie jelly lemonade polar-bear donkey llama yak caterpillar jet motorcycle sailboat staircase stairs '+
    'raincoat hoodie sweater mittens sandals boot meatballs sausage cereal fries hot-dog living-room dining-room bedroom bathroom street city bookstore library ').split(' ');
  function firstSound(w){
    var e=w.en, l=e.charAt(0);
    if(w.drawn||w.skip||e.length>10||OTHER_NAME.indexOf(w.id)>=0||/^(ch|sh|th|wh|ph|kn|wr|qu|ps|ce|ci|cy|ge|gi|gy|[aeiouxyq])/.test(e)) return '';
    return l;
  }
  function sounds(topic){ var L={}; of(topic).forEach(function(w){ var l=firstSound(w); if(l) (L[l]=L[l]||[]).push(w.id); }); return L; }

  /* Missing Letter: gaps per level. 1 = the vowel of a short word, 2 = the first or last letter, 3 = inside a longer word */
  function gaps(topic){
    var L=[[],[],[]];
    (window.ML_ITEMS||[]).forEach(function(it){
      var w=by[it[0]], n=it[0].length, edge=it[1]===0||it[1]===n-1; if(!w||(topic&&w.t!==topic)) return;
      var longA=it[1]===n-3&&it[0].charAt(n-1)==='e';   // cake, nine: the e changes the vowel, so not in level 1
      if(edge) L[1].push(it); else if(it[2]==='V'&&n<=6&&!longA) L[0].push(it); else if(n>=5||longA) L[2].push(it);
    });
    return L;
  }
  function wordsIn(items){ var s={}; items.forEach(function(it){ s[it[0]]=1; }); return Object.keys(s).length; }

  /* True or False / Sentence Builder: their sentences are recorded for a fixed set of words */
  function sentences(topic,kinds){
    var W=window.TF_WORDS, out=[]; if(!W) return out;
    (kinds||Object.keys(W.GROUPS)).forEach(function(g){ W.GROUPS[g].forEach(function(w){ if(by[w]&&(!topic||by[w].t===topic)) out.push(w); }); }); return out;
  }

  var fit={
    'word-zapper':function(t){ if(t==='actions') return ACTIONS.length>=12&&together(ACTIONS)>=6; return pictures(t).length>=18&&together(pictures(t))>=6; },
    'word-memory':function(t){ return pictures(t).length>=13&&together(pictures(t))>=6; },
    'picture-bingo':function(t){ return pictures(t).length>=18&&together(pictures(t))>=9; },
    'category-conveyor':function(t){ return sort(t).length>=8&&partners(t).filter(function(p){ return sort(p).length>=8; }).length>=4; },
    'odd-one-out':function(t){   // photos only (owner 12-24): enough photos of the topic and of at least two topics it is told apart from
      var n=function(x){ return sort(x).filter(function(w){ return !w.drawn; }).length; };
      return n(t)>=8&&partners(t).filter(function(p){ return n(p)>=8; }).length>=2;
    },
    'spelling-forge':function(t){ return spell(t,3,8).length>=20; },
    'beginning-sounds':function(t){ return Object.keys(sounds(t)).length>=8; },
    'missing-letter':function(t){ return gaps(t).every(function(l){ return wordsIn(l)>=8; }); },
    'letter-drop':function(t){ return spell(t,3,6).filter(function(w){ return w.id===w.en; }).length>=15; },
    'shopping-list':function(t){ return t==='food'&&together(sort(t).filter(function(w){ return !w.drawn; }))>=12; },
    'true-or-false':function(t){ return sentences(t).length>=12; },
    'sentence-builder':function(t){ return sentences(t,window.TF_WORDS&&window.TF_WORDS.KINDS).length>=12; },
    'feelings':function(t){ return t==='feelings'; },   // the whole game is this topic
    'simon-says':function(t){ return t==='actions'; }
  };

  /* the topic this page plays: ?topic= when the game has it */
  function asked(game){ return window.CDE_WAY?window.CDE_WAY.topicNow(game):''; }
  var CAP={en:'Pick a topic',he:'בוחרים נושא',es:'Elige un tema'}, ANY={en:'All topics',he:'כל הנושאים',es:'Todos los temas'};
  var ICON={animals:'paw-print',food:'apple',home:'house',transport:'car',nature:'trees',colors:'palette',numbers:'hash',clothing:'shirt',school:'backpack',sports:'volleyball',feelings:'smile',everyday:'package',toys:'puzzle',actions:'hand'};
  function chips(game,o){
    var L=window.CDE_LANG==='he'||window.CDE_LANG==='es'?window.CDE_LANG:'en', W=window.CDE_WAY; if(!W||!o.after) return null;
    // the row stands in the page (scripts/gen-word-bank.mjs writes it), so nothing jumps when the scripts arrive
    var box=document.querySelector('.cde-topics')||document.createElement('div'); box.className='cde-topics'; box.setAttribute('role','group'); box.setAttribute('aria-label',CAP[L]); if(L==='he') box.setAttribute('dir','rtl');
    box.textContent='';
    var now=o.now||'';
    [''].concat(W.topicsOf(game)).forEach(function(t){
      var b=document.createElement('button'), n=t?W.topicName(t):ANY[L]; b.type='button'; b.setAttribute('data-topic',t||'mixed'); b.setAttribute('aria-pressed',String(t===now));
      b.innerHTML=t&&window.CDE_IC?window.CDE_IC(ICON[t]):''; b.appendChild(document.createTextNode(n.charAt(0).toUpperCase()+n.slice(1)));
      b.addEventListener('click',function(){ now=t; [].forEach.call(box.children,function(c){ c.setAttribute('aria-pressed',String(c===b)); }); o.pick(t); });
      box.appendChild(b);
    });
    if(!box.parentNode) o.after.parentNode.insertBefore(box,o.after.nextSibling);
    return box;
  }
  window.CDE_TOPICS={actions:ACTIONS,byEar:byEar,twin:function(id){ return twin[id]||''; },all:ALL,small:B.small,get:function(id){ return by[id]; },of:of,pictures:pictures,clash:clash,apart:apart,later:later,together:together,sort:sort,partners:partners,spell:spell,
    sounds:sounds,gaps:gaps,sentences:sentences,fit:fit,asked:asked,chips:chips,shuffle:shuffle,ICON:ICON};
})();

/* The way on from every game (12-25): what comes next, the pause card and the quiet offer. One file; the games only call it.
 *   CDE_WAY.topic(id)          the game says which topic it plays now ('' = mixed); it travels to the next game as ?topic=
 *   CDE_LEVEL({game,stars,at}) a level ended. at = the level card, where the quiet offer goes (after two finished levels, or an
 *                              easier game after the same level went badly twice). Without `at` (Word Zapper, Category Conveyor
 *                              and Spelling Forge never stop between levels) the offer is a small button beside the pause button,
 *                              outside the play area; it opens the pause card and never leaves the game by itself.
 *   CDE_WAY.next(game,opts)    the next game: never this one, never one played in this visit while another is left, the same topic
 *                              when a topic is on, near the child's level (fit.js: grade and language first, then how the levels went).
 *                              A child of grade 3, 4 or 5-6 gets only games with a level for that grade (grade-start.js).
 *                              end-card.js uses it for the end card.
 *   CDE_WAY.classroom()        a teacher's one-tap 'Share to Google Classroom' link for the pause and end cards, as on KidsDoMath: a plain
 *                              link to Google's share page (no Google script) that carries this game, its topic and language. Only on a
 *                              computer that did not come from a class link: children do not see it (null otherwise)
 *   CDE_NOW()                  a clock that stands still during a pause (for reaction times)
 * PAUSE: this file loads before the game and wraps setTimeout / setInterval / requestAnimationFrame, <audio> and the sound
 * effects' AudioContext, so a pause holds every timer and sound of every game the same way and Continue picks up where it was.
 * What was played is kept in sessionStorage (this tab, this device) and is never sent.
 * COUNTS (owner OK 12-25): daily totals on the existing `ge` event, <game>_<item>, no person and no device number. The closed list of
 * items is GE_ITEMS in api/land.js: pause (the card opened), pause-on (Continue), pause-other, pause-day (game of the day),
 * offer-view / offer-tap (the quiet offer shown / its game opened), easier-view / easier-tap (the same for an easier game, in the
 * quiet offer or on the end card), more (Keep playing), classroom (the Classroom link). The buttons carry data-cde-quiet, so
 * game-clicks.js does not count them a second time.
 * Topics per game: game-topics.js (generated from src/data/gameTopics.js).  The look of all of it: sticker.css. Tests:
 * src/__tests__/nextGame.test.js. */
(function(){
  'use strict';
  if(window.CDE_WAY) return;
  var LANG=window.CDE_LANG==='he'||window.CDE_LANG==='es'?window.CDE_LANG:'en';
  var ID=(location.pathname.match(/^\/games\/([a-z0-9-]+)/)||[])[1]||'';

  /* ---------- the games: p = a picture (.webp), s = skill, e = how hard (1 easiest .. 5): both as in src/data/gameHub.js;
     top = the most stars a level gives (3 when not said), run = plays until it is lost; en, he, es = one true line about what you do there ---------- */
  var GAMES={
    'word-zapper':{p:'/images/rocket',n:'Word Zapper',s:'listening',e:3,run:1,en:'Hear the word and zap its picture.',he:'שומעים מילה ולוחצים על התמונה שלה.',es:'Escucha la palabra y toca su imagen.'},
    'category-conveyor':{p:'/images/penguin',n:'Category Conveyor',s:'meaning',e:3,run:1,en:'Sort the pictures before they slip past.',he:'ממיינים את התמונות לפני שהן בורחות.',es:'Clasifica las imágenes antes de que se vayan.'},
    'word-memory':{p:'/images/cat',n:'Word Memory',s:'reading',e:2,en:'Find the picture and its word.',he:'מוצאים את התמונה ואת המילה שלה.',es:'Encuentra la imagen y su palabra.'},
    'picture-bingo':{p:'/images/pizza',n:'Picture Bingo',s:'listening',e:1,en:'Listen and fill your bingo card.',he:'מקשיבים וממלאים את כרטיס הבינגו.',es:'Escucha y llena tu cartón de bingo.'},
    'odd-one-out':{p:'/images/banana',n:'Odd One Out',s:'meaning',e:2,en:'Find the one that does not belong.',he:'מוצאים את התמונה שלא שייכת.',es:'Encuentra la que no va con las otras.'},
    'spelling-forge':{p:'/images/duck',n:'Spelling Forge',s:'spelling',e:5,en:'Build the word letter by letter.',he:'בונים את המילה אות אחר אות.',es:'Forma la palabra letra por letra.'},
    'beginning-sounds':{p:'/images/bus',n:'Beginning Sounds',s:'letters',e:2,en:'Find the picture that starts with the letter.',he:'מוצאים את התמונה שמתחילה באות.',es:'Encuentra la imagen que empieza con la letra.'},
    'missing-letter':{p:'/images/zebra',n:'Missing Letter',s:'spelling',e:3,top:2,en:'Put back the letter that is missing.',he:'מחזירים את האות החסרה.',es:'Pon la letra que falta.'},
    'letter-drop':{p:'/images/fish',n:'Letter Drop',s:'spelling',e:3,top:2,en:'Catch the letters in the right order.',he:'תופסים את האותיות לפי הסדר.',es:'Atrapa las letras en orden.'},
    'simon-says':{p:'/games/simon-says/img/dance',n:'Simon Says',s:'listening',e:2,en:'Listen: do it only when Simon says.',he:'מקשיבים, ועושים רק כשסיימון אומר.',es:'Escucha: hazlo solo si Simón lo dice.'},
    'opposites':{p:'/games/opposites/img/big',n:'Opposites',s:'meaning',e:2,en:'Hot or cold? Find the opposite.',he:'חם או קר? מוצאים את ההפך.',es:'¿Frío o caliente? Encuentra el contrario.'},
    'feelings':{p:'/games/feelings/img/happy',n:'Feelings',s:'meaning',e:3,en:'Find the face that fits the feeling.',he:'מוצאים את הפנים שמתאימות לרגש.',es:'Encuentra la cara que corresponde a la emoción.'},
    'rhyme-time':{p:'/images/hat',n:'Rhyme Time',s:'letters',e:3,en:'Find the word that rhymes.',he:'מוצאים את המילה שמתחרזת.',es:'Encuentra la palabra que rima.'},
    'letter-twins':{p:'/images/dog',n:'Letter Twins',s:'letters',e:3,en:'Letters that look alike: pick the right one.',he:'אותיות דומות: בוחרים את הנכונה.',es:'Letras parecidas: elige la correcta.'},
    'sound-pairs':{p:'/images/sheep',n:'Sound Pairs',s:'listening',e:4,en:'Two words sound almost the same. Which one was it?',he:'שתי מילים נשמעות כמעט אותו דבר. איזו שמעתם?',es:'Dos palabras suenan casi igual. ¿Cuál fue?'},
    'read-it':{p:'/images/pig',n:'Read It!',s:'reading',e:2,en:'Read the short word and find its picture.',he:'קוראים מילה קצרה ומוצאים את התמונה.',es:'Lee la palabra corta y encuentra su imagen.'},
    'true-or-false':{p:'/images/lion',n:'True or False',s:'reading',e:2,en:'Is the sentence true for the picture?',he:'המשפט מתאים לתמונה או לא?',es:'¿La frase es verdad para la imagen?'},
    'shopping-list':{p:'/images/bread',n:'Shopping List',s:'listening',e:4,top:2,en:'Hear the list and find everything.',he:'שומעים את הרשימה ומוצאים הכול.',es:'Escucha la lista y encuentra todo.'},
    'three-blue-cats':{p:'/games/three-blue-cats/shot',n:'Three Blue Cats',s:'sentences',e:3,en:'Tap English words and the world does what they say.',he:'לוחצים על מילים באנגלית והעולם עושה מה שאמרתם.',es:'Toca palabras en inglés y el mundo hace lo que dicen.'},
    'robot-chef':{p:'/games/robot-chef/shot',n:'Robot Chef',s:'sentences',e:4,en:'Tell the robot what to cook, in English.',he:'אומרים לרובוט באנגלית מה לבשל.',es:'Dile al robot en inglés qué cocinar.'},
    'treasure-map':{p:'/games/treasure-map/shot',n:'Treasure Map',s:'listening',e:3,en:'Hear the way in English and find the treasure.',he:'שומעים את הדרך באנגלית ומוצאים את האוצר.',es:'Escucha el camino en inglés y encuentra el tesoro.'},
    'who-is-it':{p:'/games/who-is-it/shot',n:'Who Is It?',s:'sentences',e:4,en:'Ask in English and find the secret child.',he:'שואלים באנגלית ומגלים מי זה.',es:'Pregunta en inglés y descubre quién es.'},
    'word-in-the-wall':{p:'/games/word-in-the-wall/shot',n:'Word in the Wall',s:'letters',e:3,en:'Hear the wall, change one letter, run through.',he:'שומעים מה הקיר אומר, מחליפים אות אחת ועוברים.',es:'Escucha el muro, cambia una letra y pasa.'},
    'where-is-it':{p:'/games/where-is-it/shot',n:'Where Is It?',s:'sentences',e:3,en:'In, on or under? Find where the cat is.',he:'in, on או under? מוצאים איפה החתול.',es:'¿In, on o under? Encuentra dónde está el gato.'},
    'pronoun-swap':{p:'/games/pronoun-swap/shot',n:'Pronoun Swap',s:'sentences',e:4,en:'Swap the names for he, she, it or they.',he:'מחליפים את השמות ב-he, she, it או they.',es:'Cambia los nombres por he, she, it o they.'},
    'yesterday-i':{p:'/games/yesterday-i/shot',n:'Yesterday I',s:'sentences',e:5,en:'Yesterday or now? Pick the right verb.',he:'אתמול או עכשיו? בוחרים את הפועל הנכון.',es:'¿Ayer o ahora? Elige el verbo correcto.'},
    'letter-trail':{p:'/games/letter-trail/shot',n:'Letter Trail',s:'letters',e:1,en:'Trace a letter with the snail, then write it alone.',he:'עוברים על האות עם החילזון ואז כותבים לבד.',es:'Repasa la letra con el caracol y luego escríbela.'},
    'sentence-builder':{p:'/images/book',n:'Sentence Builder',s:'sentences',e:3,en:'Put the words in order.',he:'מסדרים את המילים למשפט.',es:'Pon las palabras en orden.'}
  };
  var TOPIC={
    animals:['animals','חיות','animales'],food:['food','אוכל','comida'],home:['home','בית','casa'],transport:['transport','תחבורה','transporte'],
    nature:['nature','טבע','naturaleza'],colors:['colors','צבעים','colores'],numbers:['numbers','מספרים','números'],clothing:['clothing','בגדים','ropa'],
    school:['school','בית ספר','escuela'],sports:['sports','ספורט','deportes'],feelings:['feelings','רגשות','emociones'],
    everyday:['everyday things','דברים של יום יום','cosas de cada día'],toys:['toys','צעצועים','juguetes']
  };
  var STR={
    en:{pause:'Pause',paused:'Paused',go:'Continue',nextT:'Next: the same topic, a new game',nextN:'Next: a new game',nextE:'Next: an easier game',
      otherT:'Another game with the same topic',otherN:'Another game',otherE:'An easier game',play:'Play next',playIt:'Play this game',
      day:'Game of the day: ',all:'All games',more:'More: {t}',chip:'Another game?',chipE:'An easier game?',quiet:'Want another game?',quietE:'Want an easier game?',words:'Back to my words',gc:'Teacher? Share this game to {g}'},
    he:{pause:'הפסקה',paused:'הפסקה',go:'ממשיכים',nextT:'הבא בתור: אותו נושא, משחק חדש',nextN:'הבא בתור: משחק חדש',nextE:'הבא בתור: משחק קל יותר',
      otherT:'משחק אחר באותו נושא',otherN:'משחק אחר',otherE:'משחק קל יותר',play:'למשחק הבא',playIt:'למשחק הזה',
      day:'המשחק של היום: ',all:'כל המשחקים',more:'עוד: {t}',chip:'משחק אחר?',chipE:'משחק קל יותר?',quiet:'רוצים משחק אחר?',quietE:'רוצים משחק קל יותר?',words:'חזרה למילים שלי',gc:'מורים? שתפו את המשחק ב-{g}'},
    es:{pause:'Pausa',paused:'En pausa',go:'Continuar',nextT:'Siguiente: el mismo tema, otro juego',nextN:'Siguiente: otro juego',nextE:'Siguiente: un juego más fácil',
      otherT:'Otro juego con el mismo tema',otherN:'Otro juego',otherE:'Un juego más fácil',play:'Jugar al siguiente',playIt:'Jugar a este',
      day:'Juego del día: ',all:'Todos los juegos',more:'Más: {t}',chip:'¿Otro juego?',chipE:'¿Uno más fácil?',quiet:'¿Quieres otro juego?',quietE:'¿Quieres un juego más fácil?',words:'Volver a mis palabras',gc:'¿Docente? Comparte este juego en {g}'}
  };
  var L=STR[LANG];

  /* ---------- counts: one per tap, as daily totals; never for our own browsers or automation ---------- */
  function ge(item,game){
    try{
      if(navigator.webdriver||localStorage.getItem('cde_internal')==='1'||!navigator.sendBeacon) return;
      navigator.sendBeacon('/api/land',JSON.stringify({batch:[{e:'ge',i:(game||ID)+'_'+item}],l:LANG}));
    }catch(e){}
  }
  function counted(n,item){ n.addEventListener('click',function(){ ge(item); }); return n; }

  /* ---------- the clock: every timer of the page can be held ---------- */
  var R={st:window.setTimeout.bind(window),ct:window.clearTimeout.bind(window),raf:window.requestAnimationFrame.bind(window),
    caf:window.cancelAnimationFrame.bind(window),now:function(){ return performance.now(); }};
  var on=false, since=0, lost=0;             // paused now / since when / time lost to pauses so far
  var jobs={}, frames={}, seq=1000000000;    // our own ids, far above the browser's
  function arm(id){ var j=jobs[id]; j.due=R.now()+j.left; j.rid=R.st(function(){ fire(id); },j.left); }
  function fire(id){
    var j=jobs[id]; if(!j) return;
    if(on){ j.left=0; j.rid=null; return; }
    if(j.every!=null){ j.left=j.every; arm(id); } else delete jobs[id];
    if(typeof j.fn==='function') j.fn.apply(window,j.args);
  }
  function add(fn,ms,args,every){ var id=++seq; ms=Math.max(0,+ms||0); jobs[id]={fn:fn,args:args,left:ms,every:every?Math.max(4,ms):null,rid:null}; if(!on) arm(id); return id; }
  var clearIv=window.clearInterval.bind(window);
  function clear(id){ if(jobs[id]){ if(jobs[id].rid!=null) R.ct(jobs[id].rid); delete jobs[id]; } else { R.ct(id); clearIv(id); } }
  window.setTimeout=function(fn,ms){ return add(fn,ms,[].slice.call(arguments,2),false); };
  window.setInterval=function(fn,ms){ return add(fn,ms,[].slice.call(arguments,2),true); };
  window.clearTimeout=window.clearInterval=clear;
  function frame(id){ frames[id].rid=R.raf(function(ts){ var f=frames[id]; if(!f) return; if(on){ f.rid=null; return; } delete frames[id]; f.fn(ts); }); }
  window.requestAnimationFrame=function(fn){ var id=++seq; frames[id]={fn:fn,rid:null}; if(!on) frame(id); return id; };
  window.cancelAnimationFrame=function(id){ if(frames[id]){ if(frames[id].rid!=null) R.caf(frames[id].rid); delete frames[id]; } else R.caf(id); };
  window.CDE_NOW=function(){ return (on?since:R.now())-lost; };

  /* ---------- sound: clips and effects stop with the clock ---------- */
  var clips=[], held=[], fx=[];
  try{
    var MP=window.HTMLMediaElement.prototype, play=MP.play;
    MP.play=function(){
      if(on){ if(held.indexOf(this)<0) held.push(this); return Promise.resolve(); }
      clips=clips.filter(function(c){ return !c.paused&&!c.ended; });
      if(clips.indexOf(this)<0) clips.push(this);
      return play.apply(this,arguments);
    };
  }catch(e){}
  ['AudioContext','webkitAudioContext'].forEach(function(k){
    try{ var C=window[k]; if(!C) return; window[k]=function(){ var c=new C(); fx.push(c); return c; }; window[k].prototype=C.prototype; }catch(e){}
  });

  function hold(){
    if(on) return; on=true; since=R.now();
    Object.keys(jobs).forEach(function(id){ var j=jobs[id]; if(j.rid!=null){ R.ct(j.rid); j.rid=null; j.left=Math.max(0,j.due-since); } });
    held=clips.filter(function(c){ return !c.paused&&!c.ended; });
    held.forEach(function(c){ try{ c.pause(); }catch(e){} });
    fx.forEach(function(c){ try{ c.suspend(); }catch(e){} });
    try{ if(window.speechSynthesis) window.speechSynthesis.cancel(); }catch(e){}
    document.documentElement.classList.add('cde-paused');
  }
  function release(){
    if(!on) return; lost+=R.now()-since; on=false;
    document.documentElement.classList.remove('cde-paused');
    fx.forEach(function(c){ try{ c.resume(); }catch(e){} });
    // sound first: a round waiting for its word (cdeSayDone) must find the word playing again, not stopped
    held.forEach(function(c){ try{ var p=c.play(); if(p&&p.catch) p.catch(function(){}); }catch(e){} }); held=[];
    Object.keys(jobs).forEach(function(id){ if(jobs[id].rid==null) arm(id); });
    Object.keys(frames).forEach(function(id){ if(frames[id].rid==null) frame(id); });
  }

  /* ---------- what was played in this visit, and what comes next ---------- */
  var VKEY='cde_visit_games';
  function visit(){ try{ var a=JSON.parse(sessionStorage.getItem(VKEY)||'[]'); return Array.isArray(a)?a:[]; }catch(e){ return seen; } }
  var seen=[];
  function played(id){ seen=visit().filter(function(x){ return x!==id; }).concat(id).slice(-40); try{ sessionStorage.setItem(VKEY,JSON.stringify(seen)); }catch(e){} }
  function topicsOf(id){ return (window.CDE_GAME_TOPICS||{})[id]||[]; }
  var topic=null;
  function topicNow(id){
    if(topic!==null) return topic;
    var q=''; try{ q=new URLSearchParams(location.search).get('topic')||''; }catch(e){}
    return topicsOf(id||ID).indexOf(q)>=0?q:'';
  }
  /* ---------- how the levels go here → which game fits (fit.js; an old page without it goes by the game's own difficulty) ---------- */
  var F=window.CDE_FIT||null, me=null, kept=false, touched=-Infinity;
  var UI=(function(){ var l=''; try{ l=new URLSearchParams(location.search).get('lang')||localStorage.getItem('cde_lang')||''; }catch(e){} return l==='es'||l==='ar'?l:LANG; })();
  // from the note; what this page saw itself counts only where no note can be kept (a cleared note stays cleared)
  function child(){ return !kept&&me||F.now(UI); }
  function judge(id,r){
    var g=GAMES[id]; if(!F||!g||!r) return;
    if(r<0&&window.CDE_NOW()-touched>30000) return;   // nobody was playing: left, not lost
    me=F.adjust(child(),g,r); kept=F.keeps(UI)&&F.save(me);
  }
  ['pointerdown','keydown'].forEach(function(t){ window.addEventListener(t,function(){ touched=window.CDE_NOW(); },true); });
  // → {id,topic,easier}: always a game, never `from`
  function next(from,o){
    o=o||{};
    var t=o.topic!=null?o.topic:topicNow(from), cur=GAMES[from]||{e:3,s:''}, done=o.visit||visit(), ids=Object.keys(GAMES).filter(function(x){ return x!==from; });
    // a child of grade 3, 4 or 5-6 (chosen on the home page): only games with a level for that grade (grade-start.js), as on the home page.
    // An easier game, asked for after a level went badly twice, may be any game.
    var GS=window.CDE_GRADE_START, band=GS&&!o.easier?GS.grade():'', mine=band?ids.filter(function(x){ return GS.has(x,band); }):[];
    if(mine.length) ids=mine;
    var same=t?ids.filter(function(x){ return topicsOf(x).indexOf(t)>=0; }):[];
    if(same.length) ids=same; else t='';
    var easy=!!o.easier&&ids.filter(function(x){ return GAMES[x].e<cur.e; }), easier=!!(easy&&easy.length);
    // stuck, and every game of this topic is as hard as this one: help comes before the topic
    if(o.easier&&!easier&&t){ easy=Object.keys(GAMES).filter(function(x){ return GAMES[x].e<cur.e; }); if(easy.length){ easier=true; t=''; } }
    if(easier) ids=easy;
    var fresh=ids.filter(function(x){ return done.indexOf(x)<0; });
    if(!fresh.length) return {id:ids.slice().sort(function(a,b){ return done.indexOf(a)-done.indexOf(b); })[0],topic:t,easier:easier};
    var best=fresh.slice().sort(function(a,b){ return Math.abs(GAMES[a].e-cur.e)-Math.abs(GAMES[b].e-cur.e); })[0];
    if(F) best=F.pick(fresh.map(function(x){ return {id:x,s:GAMES[x].s,e:GAMES[x].e}; }),child(),{cur:cur,last:GAMES[done[done.length-2]],topic:t}).id;
    return {id:best,topic:t,easier:easier};
  }
  function href(id,t){
    var q=[]; if(t&&topicsOf(id).indexOf(t)>=0) q.push('topic='+t); if(LANG!=='en') q.push('lang='+LANG);
    return '/games/'+id+'/'+(q.length?'?'+q.join('&'):'');
  }
  function topicName(t){ var n=TOPIC[t]; return n?n[LANG==='he'?1:LANG==='es'?2:0]:''; }
  function moreHref(t){ return LANG==='he'?'/he/english-games/'+t+'/':LANG==='es'?'/vocabulary/'+t+'/spanish/':'/games/'+(t==='feelings'?'feelings-words':t)+'/'; } // the topic pages of the hub (src/data/topicPages.js)
  function allHref(){ return LANG==='he'?'/he/english-games/':'/games/'; }

  /* ---------- parts of the cards ---------- */
  function el(tag,cls,text){ var n=document.createElement(tag); if(cls) n.className=cls; if(text!=null) n.textContent=text; return n; }
  function quiet(n){ n.setAttribute('data-cde-quiet',''); return n; }
  // a card that has just appeared under a tapping finger must not take that tap (0.7 s)
  function calm(n){ n.style.pointerEvents='none'; R.st(function(){ n.style.pointerEvents=''; },700); return n; }
  function onLadder(){ try{ return new URLSearchParams(location.search).get('from')==='ladder'; }catch(e){ return false; } }
  function icon(name){ return window.CDE_IC?window.CDE_IC(name):''; }
  function link(cls,to,ic,text){ var a=el('a',cls); a.href=to; a.innerHTML=ic?icon(ic):''; a.appendChild(document.createTextNode(text)); return a; }
  function dir(n){ if(LANG==='he') n.setAttribute('dir','rtl'); return n; }
  // the line about a game; the English words in a Hebrew line (in, on · he, she) are marked and keep their own direction
  function whyLine(text){
    var w=el('span','cde-why'); if(LANG!=='he'){ w.textContent=text; return w; }
    text.split(/([A-Za-z]+(?:,? [A-Za-z]+)*)/).forEach(function(p,i){ if(!p) return; if(i%2){ var b=el('bdi','',p); b.setAttribute('lang','en'); b.setAttribute('dir','ltr'); w.appendChild(b); } else w.appendChild(document.createTextNode(p)); });
    return w;
  }
  // the card for one game: picture, one line why, name, button. kind = 'next' (end card) or 'other' (pause, offer)
  function gameCard(p,kind){
    var g=GAMES[p.id], main=kind==='next', box=dir(el('div','cde-nx')), im=el('img'); im.src=g.p+'.webp'; im.alt=''; im.width=88; im.height=88; im.decoding='async';
    box.appendChild(im);
    box.appendChild(el('span','cde-lead',L[kind+(p.easier?'E':p.topic?'T':'N')]));
    var nm=el('bdi','cde-name',g.n+(p.topic&&LANG==='en'?': '+topicName(p.topic):'')); nm.setAttribute('lang','en'); nm.setAttribute('dir','ltr'); box.appendChild(nm);
    box.appendChild(whyLine(g[LANG]));
    var a=link('cde-btn'+(main?' go':''),href(p.id,p.topic),'play',kind==='next'?L.play:L.playIt); quiet(a); box.appendChild(a);   // the end card's tap is counted there (ge _next)
    return {box:box,go:a};
  }
  function wayOut(t,noMore){   // more of this topic / all games
    var out=[]; if(t&&!noMore) out.push(quiet(link('cde-btn',moreHref(t),'',L.more.replace('{t}',topicName(t)))));
    out.push(quiet(link('cde-btn',allHref(),'gamepad-2',L.all))); return out;
  }

  /* ---------- Google Classroom ---------- */
  // this tab came from a class (our own ?via=cls link, an LMS frame, or a Google product page): a pupil. Kept for the tab only.
  var PUPIL=(function(){
    var p=false;
    try{ if(window.top!==window.self) p=true; }catch(e){ p=true; }
    try{ if(/[?&]via=cls(&|#|$)/.test(location.search)) p=true; }catch(e){}
    try{ if(/^(classroom|mail|drive|docs|sites|meet|calendar|groups|forms)\.google\./.test(document.referrer?new URL(document.referrer).hostname:'')) p=true; }catch(e){}
    try{ if(p) sessionStorage.setItem('cde_pupil','1'); else p=sessionStorage.getItem('cde_pupil')==='1'; }catch(e){}
    return p;
  })();
  function classroom(){
    try{
      if(PUPIL||!GAMES[ID]||!window.matchMedia||matchMedia('(pointer: coarse)').matches||!matchMedia('(pointer: fine)').matches) return null;
    }catch(e){ return null; }
    var t=topicNow(ID), to='https://childrendoenglish.com'+href(ID,t); to+=(to.indexOf('?')<0?'?':'&')+'via=cls';
    var title=GAMES[ID].n+(t?': '+TOPIC[t][0]:'')+', free English game, no sign-up';
    var a=quiet(dir(el('a','cde-gc'))); a.href='https://classroom.google.com/share?url='+encodeURIComponent(to)+'&title='+encodeURIComponent(title);
    counted(a,'classroom'); a.target='_blank'; a.rel='noopener noreferrer'; a.setAttribute('data-kdm-audience','teacher'); a.innerHTML=icon('users');
    var p=L.gc.split('{g}'), sp=el('span','',p[0]), g=el('bdi','','Google Classroom'); g.setAttribute('dir','ltr'); sp.appendChild(g); a.appendChild(sp);
    return a;
  }

  /* ---------- the pause card ---------- */
  var card=null, band=null, chip=null, back=null, fails={}, levels=0, easier=false;
  // offered = opened from the quiet offer's small button: its game then counts as the offer taken, not as another game from the pause
  function pause(offered){
    if(on||!playing()) return;
    ge('pause'); hold(); back=document.activeElement;
    card=el('div'); card.id='cdeCard'; card.setAttribute('role','dialog'); card.setAttribute('aria-modal','true'); card.setAttribute('aria-label',L.paused);
    var box=dir(el('div')); card.appendChild(box);
    box.appendChild(el('h2','',L.paused));
    var go=quiet(el('button','cde-btn go cde-on')); go.type='button'; go.innerHTML=icon('play'); go.appendChild(document.createTextNode(L.go)); counted(go,'pause-on').addEventListener('click',resume); box.appendChild(go);
    var t=topicNow(ID), p=next(ID,{easier:easier}), row=el('div','cde-row');
    if(onLadder()) row.appendChild(quiet(link('cde-btn','/app','house',L.words)));   // a child on the app's word path goes back to the words
    else { var gc=gameCard(p,'other'); counted(gc.go,offered===true?(p.easier?'easier-tap':'offer-tap'):'pause-other'); box.appendChild(gc.box); wayOut(t).forEach(function(a){ row.appendChild(a); }); }
    box.appendChild(row);
    if(!onLadder()) today(function(id){ if(card&&GAMES[id]&&id!==ID&&id!==p.id){ var a=counted(quiet(link('cde-btn',href(id,''),'calendar-days',L.day)),'pause-day'); var b=el('bdi','',GAMES[id].n); a.appendChild(b); row.insertBefore(a,row.firstChild); } });
    var gcl=classroom(); if(gcl) box.appendChild(gcl);
    card.addEventListener('click',function(e){ if(e.target===card) resume(); });
    others(true); document.body.appendChild(card); go.focus();
  }
  function resume(){ if(!on) return; if(card&&card.parentNode) card.parentNode.removeChild(card); card=null; others(false); release(); try{ if(back&&back.isConnected) back.focus(); }catch(e){} }
  function others(off){ [].forEach.call(document.body.children,function(c){ if(c!==card&&c.tagName!=='SCRIPT'){ if(off) c.setAttribute('inert',''); else c.removeAttribute('inert'); } }); }
  // the game of the day, written into /games/today.json at build time from src/data/spotlight.json
  var day;
  function today(cb){
    if(day!==undefined) return cb(day);
    try{ fetch('/games/today.json').then(function(r){ return r.ok?r.json():null; }).then(function(j){ day=j&&j.id||''; cb(day); }).catch(function(){}); }catch(e){}
  }

  /* ---------- playing or not: the pause button shows only during play ---------- */
  function $(i){ return document.getElementById(i); }
  function playing(){
    var m=$('menu'), o=$('over')||$('win');
    if(!m) return !!window.CDE_PLAYING&&window.CDE_PLAYING();     // Three Blue Cats, Robot Chef, Treasure Map: no start screen
    if(o) return !m.classList.contains('show')&&!o.classList.contains('show');
    var a=$('app'); return !!m.hidden&&!!a&&!!a.firstChild&&!a.querySelector('.card');
  }
  function onMenu(){ var m=$('menu'); return !!m&&($('over')||$('win')?m.classList.contains('show'):!m.hidden); }
  function sync(){ var p=playing(); document.documentElement.classList.toggle('cde-play',p); document.documentElement.classList.toggle('cde-in',!onMenu()); if(p&&seen[seen.length-1]!==ID) played(ID); if(!p) hideChip(); }

  /* ---------- the quiet offer ---------- */
  function hideChip(){ if(chip){ chip.parentNode.removeChild(chip); chip=null; } document.documentElement.classList.remove('cde-chip'); }
  function showChip(){
    if(!band) return; hideChip();
    var e=next(ID,{easier:easier}).easier; ge(e?'easier-view':'offer-view');
    chip=quiet(dir(el('button','',e?L.chipE:L.chip))); chip.id='cdeChip'; chip.type='button';
    chip.addEventListener('click',function(){ hideChip(); pause(true); });
    band.insertBefore(chip,band.firstChild); document.documentElement.classList.add('cde-chip');
  }
  window.CDE_LEVEL=function(o){
    if(!o) return;
    judge(o.game||ID,F&&F.result(o,(GAMES[o.game||ID]||{}).top));
    var k=o.level!=null?o.level:'', bad=o.fail||o.stars===1;
    if(bad) fails[k]=(fails[k]||0)+1; else if(!o.fail) fails[k]=0;
    if(!o.fail) levels++;
    var stuck=fails[k]>=2; easier=stuck;
    if(onLadder()||!(stuck||(levels>=2&&(levels-2)%3===0))) return;   // after 2 levels, then every third: an offer, not a nag
    if(!o.at){ if(stuck||levels===2) showChip(); return; }
    var p=next(o.game||ID,{easier:stuck}), box=dir(el('div','cde-offer'));
    box.appendChild(el('p','',p.easier?L.quietE:L.quiet));
    var a=quiet(link('cde-btn',href(p.id,p.topic),'gamepad-2','')); var b=el('bdi','',GAMES[p.id].n); b.setAttribute('lang','en'); a.appendChild(b); box.appendChild(calm(a));
    ge(p.easier?'easier-view':'offer-view'); counted(a,p.easier?'easier-tap':'offer-tap');
    o.at.appendChild(box);
  };

  function boot(){
    band=el('div'); band.id='cdeBand';
    var b=quiet(el('button')); b.id='cdePause'; b.type='button'; b.setAttribute('aria-label',L.pause);
    b.innerHTML='<svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24"><path fill="currentColor" d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>';
    b.addEventListener('click',function(){ pause(); }); band.appendChild(b); document.body.appendChild(band);
    document.addEventListener('keydown',function(e){ if(e.key!=='Escape') return; if(on){ e.preventDefault(); resume(); } else if(playing()){ e.preventDefault(); pause(); } });
    var mo=new MutationObserver(sync);
    ['menu','over','win'].forEach(function(i){ if($(i)) mo.observe($(i),{attributes:true,attributeFilter:['class','hidden']}); });
    if($('app')) mo.observe($('app'),{childList:true});
    if($('card')) mo.observe($('card'),{attributes:true,attributeFilter:['hidden']});
    sync();
  }
  // the end screen: twice in a row not a good run → the next game offered is an easier one
  var low=0;
  function ended(good,game){
    if(!good&&(GAMES[game||ID]||{}).run) judge(game||ID,-1);   // these two never report a failed level: a run that ends early is one
    low=good?0:low+1; easier=low>=2; return easier;
  }
  window.CDE_WAY={ge:ge,ended:ended,calm:calm,quiet:quiet,GAMES:GAMES,topic:function(t){ topic=t||''; },topicNow:topicNow,topicName:topicName,topicsOf:topicsOf,next:next,href:href,gameCard:gameCard,wayOut:wayOut,classroom:classroom,
    pause:pause,resume:resume,visit:visit,played:played,playing:playing,sync:sync,get paused(){ return on; }};
  if(!ID) return;
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})();

/* Letter Trail: the letters, the words and the levels. Plain data, no page code.
   ONE GRID for every letter: x to the right, y down; top line 0, midline 100, baseline 200, tail line 300.
   A letter = its strokes in the order they are written, each from its start to its end:
     M x,y  start here            L x,y  straight line to
     A cx,cy,rx,ry,from,to        part of an oval round cx,cy; angles in degrees, 0 = right, 90 = down, 270 = up
                                  (from > to = against the clock, the way c goes)
     Q cx,cy,x,y  a soft bend     D x,y  a dot
   One common school print form per letter (single-storey a and g). ALSO = other school forms that count as right and are
   never shown. scripts/letter-trail-sheet.mjs draws all of them to one picture; src/__tests__/letterTrail.test.js keeps the
   lines, starts and directions true. */
window.CDE_DATA = (function(){
  'use strict';
  // the "c" that a, d, g and q begin with: it comes round to where the stem stands (96), so the stem is one upright line
  var BOWL = 'M87,122 A48,150,48,50,-35,-360', ROUND = 'M48,100 A48,150,48,50,-90,-450';
  var LETTERS = {
    a: [BOWL + ' L96,100 L96,200'],
    b: ['M10,0 L10,200 L10,150 A55,150,45,50,180,540'],
    c: ['M88,118 A50,150,50,50,-40,-320'],
    d: [BOWL + ' L96,0 L96,200'],
    e: ['M10,150 L90,150 A50,150,40,50,0,-305'],
    f: ['M82,26 A57,40,27,40,-20,-180 L30,200', 'M2,100 L70,100'],
    g: [BOWL + ' L96,100 L96,250 A51,250,45,45,0,150'],
    h: ['M10,0 L10,200 L10,145 A50,145,40,45,180,360 L90,200'],
    i: ['M20,100 L20,200', 'D20,52'],
    j: ['M60,100 L60,255 A25,255,35,42,0,140', 'D60,52'],
    k: ['M10,0 L10,200', 'M80,100 L12,152 L85,200'],
    l: ['M20,0 L20,200'],
    m: ['M10,100 L10,200 L10,140 A42,140,32,40,180,360 L74,200 L74,140 A106,140,32,40,180,360 L138,200'],
    n: ['M10,100 L10,200 L10,145 A50,145,40,45,180,360 L90,200'],
    o: ['M50,100 A50,150,50,50,-90,-450'],
    p: ['M10,100 L10,300 L10,150 A55,150,45,50,180,540'],
    q: [BOWL + ' L96,100 L96,294 L120,268'],
    r: ['M10,100 L10,200 L10,138 Q20,100,50,100 Q68,100,76,117'],
    s: ['M78,113 A50,126,32,26,-30,-270 A50,176,34,24,-90,150'],
    t: ['M40,30 L40,200', 'M5,100 L78,100'],
    u: ['M10,100 L10,160 A50,160,40,40,180,0 L90,100 L90,200'],
    v: ['M10,100 L50,200 L90,100'],
    w: ['M10,100 L40,200 L70,100 L100,200 L130,100'],
    x: ['M10,100 L90,200', 'M90,100 L10,200'],
    y: ['M10,100 L50,200', 'M90,100 L10,300'],
    z: ['M10,100 L90,100 L10,200 L90,200'],
    A: ['M60,0 L5,200', 'M60,0 L115,200', 'M25,130 L95,130'],
    B: ['M10,0 L10,200', 'M10,0 L50,0 A50,48,45,48,-90,90 L10,96 L55,96 A55,148,50,52,-90,90 L10,200'],
    C: ['M116,29 A70,100,65,100,-45,-315'],
    D: ['M10,0 L10,200', 'M10,0 L40,0 A40,100,80,100,-90,90 L10,200'],
    E: ['M10,0 L10,200', 'M10,0 L95,0', 'M10,100 L80,100', 'M10,200 L95,200'],
    F: ['M10,0 L10,200', 'M10,0 L95,0', 'M10,100 L80,100'],
    G: ['M116,29 A70,100,65,100,-45,-350 L134,105 L78,105'],
    H: ['M10,0 L10,200', 'M110,0 L110,200', 'M10,100 L110,100'],
    I: ['M45,0 L45,200', 'M10,0 L80,0', 'M10,200 L80,200'],
    J: ['M80,0 L80,150 A40,150,40,50,0,170'],
    K: ['M10,0 L10,200', 'M105,0 L12,105 L110,200'],
    L: ['M10,0 L10,200 L95,200'],
    M: ['M10,0 L10,200', 'M10,0 L75,200 L140,0 L140,200'],
    N: ['M10,0 L10,200', 'M10,0 L110,200 L110,0'],
    O: ['M75,0 A75,100,70,100,-90,-450'],
    P: ['M10,0 L10,200', 'M10,0 L50,0 A50,50,50,50,-90,90 L10,100'],
    Q: ['M75,0 A75,100,70,100,-90,-450', 'M95,150 L150,210'],
    R: ['M10,0 L10,200', 'M10,0 L50,0 A50,50,50,50,-90,90 L10,100 L105,200'],
    S: ['M99,26 A60,52,45,52,-30,-270 A60,152,50,48,-90,150'],
    T: ['M60,0 L60,200', 'M5,0 L115,0'],
    U: ['M10,0 L10,135 A65,135,55,65,180,0 L120,0'],
    V: ['M10,0 L65,200 L120,0'],
    W: ['M10,0 L45,200 L80,0 L115,200 L150,0'],
    X: ['M10,0 L110,200', 'M110,0 L10,200'],
    Y: ['M10,0 L60,100', 'M110,0 L60,100 L60,200'],
    Z: ['M10,0 L110,0 L10,200 L110,200']
  };
  var ALSO = {
    // in two parts, as many schools teach them: the round part from the top, a lift, the stem
    a: [[ROUND, 'M96,100 L96,200']], d: [[ROUND, 'M96,0 L96,200']], g: [[ROUND, 'M96,100 L96,250 A51,250,45,45,0,150']],
    q: [[BOWL + ' L96,100 L96,300'], [ROUND, 'M96,100 L96,294 L120,268'], [ROUND, 'M96,100 L96,300']],   // no flick · in two parts

    y: [['M10,100 L10,160 A50,160,40,40,180,0 L90,100 L90,255 A50,255,40,42,0,150']],   // round, with a hook
    k: [['M10,0 L10,200', 'M80,100 L12,152', 'M12,152 L85,200']],                       // three strokes
    u: [['M10,100 L10,160 A50,160,40,40,180,0 L90,100']],                               // no last line down
    I: [['M45,0 L45,200']],                                                             // one line
    J: [['M80,0 L80,150 A40,150,40,50,0,170', 'M40,0 L120,0']]                          // with a bar
  };
  // A round letter may begin anywhere, as long as it goes the right way round. Taken when o is asked; never the reason to call
  // somebody's c an o (a c is nearly an o begun at three o'clock).
  var ANY = {
    o: [['M100,150 A50,150,50,50,0,-360'], ['M50,200 A50,150,50,50,90,-270'], ['M0,150 A50,150,50,50,180,-180']],
    O: [['M145,100 A75,100,70,100,0,-360'], ['M75,200 A75,100,70,100,90,-270'], ['M5,100 A75,100,70,100,180,-180']]
  };
  // word: [Hebrew, Spanish, clip]; taken from src/data (word-bank.js), every one has a picture in /images/
  var WORDS = {
    apple: ['תפוח', 'manzana', '/audio/apple.mp3'], ball: ['כדור', 'pelota', '/audio/ball.mp3'], cat: ['חתול', 'gato', '/audio/cat.mp3'], dog: ['כלב', 'perro', '/audio/dog.mp3'],
    egg: ['ביצה', 'huevo', '/audio/egg.mp3'], fish: ['דג', 'pez', '/audio/fish.mp3'], goat: ['עז', 'cabra', '/audio/goat.mp3'], hat: ['כובע', 'sombrero', '/audio/hat.mp3'],
    igloo: ['איגלו', 'iglú', '/audio/igloo.mp3?v=2'], juice: ['מיץ', 'jugo', '/audio/juice.mp3'], kite: ['עפיפון', 'cometa', '/audio/kite.mp3?v=2'], lion: ['אריה', 'león', '/audio/lion.mp3'],
    moon: ['ירח', 'luna', '/audio/moon.mp3'], nest: ['קן', 'nido', '/audio/nest.mp3'], orange: ['תפוז', 'naranja', '/audio/orange.mp3'], pig: ['חזיר', 'cerdo', '/audio/pig.mp3?v=2'],
    queen: ['מלכה', 'reina', '/audio/queen.mp3'], rabbit: ['ארנב', 'conejo', '/audio/rabbit.mp3?v=2'], sun: ['שמש', 'sol', '/audio/sun.mp3'], tiger: ['טיגריס', 'tigre', '/audio/tiger.mp3'],
    umbrella: ['מטריה', 'paraguas', '/audio/umbrella.mp3'], van: ['ואן', 'camioneta', '/audio/van.mp3?v=2'], wolf: ['זאב', 'lobo', '/audio/wolf.mp3'], box: ['קופסה', 'caja', '/audio/box.mp3'],
    yogurt: ['יוגורט', 'yogur', '/audio/yogurt.mp3'], zebra: ['זברה', 'cebra', '/audio/zebra.mp3'], dad: ['אבא', 'papá', '/audio/dad.mp3'], hippo: ['היפופוטם', 'hipopótamo', '/audio/hippo.mp3'],
    yawn: ['פיהוק', 'bostezo', '/audio/yawn.mp3'], jacket: ['ז\'קט', 'chaqueta', '/audio/jacket.mp3'], tie: ['עניבה', 'corbata', '/audio/tie.mp3'], bird: ['ציפור', 'pájaro', '/audio/bird.mp3?v=2'],
    bus: ['אוטובוס', 'autobús', '/audio/bus.mp3?v=2'], milk: ['חלב', 'leche', '/audio/milk.mp3'], taxi: ['מונית', 'taxi', '/audio/taxi.mp3']
  };
  // the word a letter is asked by: its picture, its clip, and the letter missing from it (x: the last letter of box)
  var KEY = { a: 'apple', b: 'ball', c: 'cat', d: 'dog', e: 'egg', f: 'fish', g: 'goat', h: 'hat', i: 'igloo', j: 'juice', k: 'kite', l: 'lion', m: 'moon',
    n: 'nest', o: 'orange', p: 'pig', q: 'queen', r: 'rabbit', s: 'sun', t: 'tiger', u: 'umbrella', v: 'van', w: 'wolf', x: 'box', y: 'yogurt', z: 'zebra' };
  // id = the text key of the level's name; letters = new in this level, by the movement of the hand; word = written at its end.
  // b comes four levels after d. The capitals' words are written like signs.
  var LEVELS = [
    { id: 'lv1', letters: 'cad', word: 'dad' },
    { id: 'lv2', letters: 'ogq', word: 'dog' },
    { id: 'lv3', letters: 'lit', word: 'igloo' },
    { id: 'lv4', letters: 'rnm', word: 'moon' },
    { id: 'lv5', letters: 'hbp', word: 'hippo' },
    { id: 'lv6', letters: 'uyvw', word: 'yawn' },
    { id: 'lv7', letters: 'esf', word: 'fish' },
    { id: 'lv8', letters: 'jkxz', word: 'jacket' },
    { id: 'lv9', letters: 'LTIHEF', word: 'TIE' },
    { id: 'lv10', letters: 'DPBR', word: 'BIRD' },
    { id: 'lv11', letters: 'COGQSJU', word: 'BUS' },
    { id: 'lv12', letters: 'AMNK', word: 'MILK' },
    { id: 'lv13', letters: 'VWXYZ', word: 'TAXI' }
  ];
  /* The tasks of a level, one leaf of the path each:
       learn  a new small letter: watch, trace, then only the start dot      alone  the same letter: copy, then from memory
       quick  a new capital: watch, trace, from memory                       review two older letters from memory
       word   the level's word, letter by letter from memory
     An older letter comes back after every second new one and once more before the word. */
  LEVELS.forEach(function(L){
    var plan = [], small = L.letters === L.letters.toLowerCase();
    L.letters.split('').forEach(function(ch, i){
      if(small){ plan.push({ kind: 'learn', letter: ch }); plan.push({ kind: 'alone', letter: ch }); }
      else plan.push({ kind: 'quick', letter: ch });
      if(i % 2 === 1) plan.push({ kind: 'review' });
    });
    if(plan[plan.length - 1].kind !== 'review') plan.push({ kind: 'review' });
    plan.push({ kind: 'word', word: L.word });
    L.plan = plan; L.rounds = plan.length; L.pick = 'trace';
  });
  return { LETTERS: LETTERS, ALSO: ALSO, ANY: ANY, WORDS: WORDS, KEY: KEY, LEVELS: LEVELS };
})();

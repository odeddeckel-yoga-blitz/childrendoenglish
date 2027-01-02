/* Word in the Wall: the words, the levels, and the letter strings a wrong choice may make. Hebrew and Spanish are machine-made.
   WORDS: word: [Hebrew, Spanish]. Every word is recorded in one voice (scripts/word-in-the-wall-audio.py) and was heard apart from every
   other word that is one letter away; pairs the ear cannot keep apart stand in CLOSE and never meet.
   PLAIN: harmless strings that are not words of the list. Nothing outside WORDS and PLAIN can ever be made by a child: a string is on
   this list because somebody read it, never because a rule allowed it. */
window.WITW_DATA = {
  WORDS: {
    bag: ["תיק", "bolsa"], bat: ["עטלף", "murciélago"], bad: ["רע", "malo"], bed: ["מיטה", "cama"],
    big: ["גדול", "grande"], bit: ["חתיכה קטנה", "pedacito"], bug: ["חרק", "bicho"], bun: ["לחמנייה", "panecillo"],
    bus: ["אוטובוס", "autobús"], but: ["אבל", "pero"], can: ["יכול", "poder"], cap: ["כובע מצחייה", "gorra"],
    cat: ["חתול", "gato"], cup: ["כוס", "taza"], cut: ["לחתוך", "cortar"], dad: ["אבא", "papá"],
    did: ["עשה", "hizo"], dig: ["לחפור", "cavar"], dip: ["לטבול", "mojar"], dog: ["כלב", "perro"],
    dot: ["נקודה", "punto"], fan: ["מאוורר", "ventilador"], fin: ["סנפיר", "aleta"], fit: ["להתאים", "quedar bien"],
    fix: ["לתקן", "arreglar"], fun: ["כיף", "diversión"], get: ["לקבל", "recibir"], got: ["קיבל", "recibió"],
    had: ["היה לו", "tenía"], hat: ["כובע", "sombrero"], hen: ["תרנגולת", "gallina"], him: ["אותו", "a él"],
    hit: ["לחבוט", "golpear"], hop: ["לקפוץ", "saltar"], hot: ["חם", "caliente"], hug: ["חיבוק", "abrazo"],
    hum: ["לזמזם", "tararear"], hut: ["בקתה", "cabaña"], jet: ["מטוס סילון", "avión a reacción"], jog: ["לרוץ לאט", "trotar"],
    jug: ["קנקן", "jarra"], kid: ["ילד", "niño"], kit: ["ערכה", "kit"], let: ["להרשות", "dejar"],
    lid: ["מכסה", "tapa"], log: ["בול עץ", "tronco"], lot: ["המון", "montón"], mad: ["כועס", "enojado"],
    man: ["איש", "hombre"], map: ["מפה", "mapa"], mat: ["שטיחון", "alfombrilla"], men: ["גברים", "hombres"],
    met: ["פגש", "conoció"], mix: ["לערבב", "mezclar"], mop: ["מגב", "trapeador"], mud: ["בוץ", "barro"],
    nap: ["תנומה", "siesta"], net: ["רשת", "red"], nod: ["להנהן", "asentir"], not: ["לא", "no"],
    pat: ["ללטף", "acariciar"], peg: ["אטב", "pinza"], pen: ["עט", "bolígrafo"], pet: ["חיית מחמד", "mascota"],
    pig: ["חזיר", "cerdo"], pin: ["סיכה", "alfiler"], pit: ["בור", "hoyo"], ran: ["רץ (אתמול)", "corrió"],
    rat: ["עכברוש", "rata"], red: ["אדום", "rojo"], rip: ["לקרוע", "rasgar"], rod: ["מוט", "vara"],
    run: ["לרוץ", "correr"], sad: ["עצוב", "triste"], sat: ["ישב", "se sentó"], set: ["סט", "juego"],
    sip: ["לגימה", "sorbo"], sit: ["לשבת", "sentarse"], six: ["שש", "seis"], sun: ["שמש", "sol"],
    tag: ["תגית", "etiqueta"], tap: ["ברז", "grifo"], ten: ["עשר", "diez"], tip: ["קצה", "punta"],
    top: ["החלק העליון", "parte de arriba"], tug: ["למשוך", "tirar"], vet: ["וטרינר", "veterinario"], wag: ["לכשכש", "menear"],
    wet: ["רטוב", "mojado"], win: ["לנצח", "ganar"], ship: ["ספינה", "barco"], chip: ["צ'יפס", "papa frita"],
    sheep: ["כבשה", "oveja"], cheap: ["זול", "barato"], shop: ["חנות", "tienda"], chop: ["לקצוץ", "picar"],
    shut: ["לסגור", "cerrar"], chat: ["לפטפט", "charlar"], that: ["ההוא", "ese"], thin: ["דק", "delgado"],
    dish: ["צלחת", "plato"], fish: ["דג", "pez"], wish: ["משאלה", "deseo"], rich: ["עשיר", "rico"],
    with: ["עם", "con"], cash: ["כסף מזומן", "dinero en efectivo"], path: ["שביל", "sendero"], math: ["חשבון", "matemáticas"],
    moth: ["עש", "polilla"], bath: ["אמבטיה", "baño"], jeep: ["ג'יפ", "jeep"], keep: ["לשמור", "guardar"],
    deep: ["עמוק", "profundo"], seed: ["זרע", "semilla"], feed: ["להאכיל", "alimentar"], need: ["צריך", "necesitar"],
    bean: ["שעועית", "frijol"], read: ["לקרוא", "leer"], bead: ["חרוז", "cuenta de collar"], meat: ["בשר", "carne"],
    heat: ["חום (כשחם)", "calor"], neat: ["מסודר", "ordenado"], seat: ["מושב", "asiento"], beach: ["חוף ים", "playa"],
    peach: ["אפרסק", "durazno"], teach: ["ללמד", "enseñar"], reach: ["להגיע", "alcanzar"], then: ["אז", "entonces"],
    such: ["כזה", "tal"], much: ["הרבה", "mucho"], shed: ["מחסן", "cobertizo"]
  },
  PLAIN: 'den pot mit mot bin cab cub fig mug nut pan pup rub tan tin van web wig zip jam box job tub them fox ' +
    'ban beam beep beet beg bem bep bet bib bid bim bix bud buth cam chab chap cheed cheem chep chim chot chum chun cob cod cot dab dash deem deen deet dem det dib dim din dox ' +
    'dub dud dug dut fad feach feat fed feep fen fet fib fim fip fob fot fum gab gad gan gap gath geed geep gem gen gep gid gig gix gub gum hap heam heap heath heed heep hem ' +
    'hesh het hib hid hin hix hox hub hush jab jean jed jeed jeet jem jig jix jom jop jot jun jup jut lab lag lan lat lath leach lead leam lean leap led leed leep lem lep ' +
    'lish lit lix lob lom lug lup mash meach meed meem mep mesh mib mid mim mip mob mod mog mom mox mum mun mup mush nab nag nam neap neash neem nen nep nib nid nim nish ' +
    'nom nop nug nup pab pead peam peap peet pem pex pib pim pog pom pon pug pum pun rag ram rap ream reap reash reen reet rem ren rig rim rin rish rith rix rob rog ron rox rug ' +
    'rup rush san sash seach seam seem seen seep sem sen sep sham shan sheed sheem sheen shen shep shim shom shum sim sith som sug sum tab tam tash tath team teash ' +
    'tech ted teed teem teen teep tem tep thad than theem theen thib thim thip thon thop thud thum thun thus tib tich tid tix tob tog tot tox vab vam vap vat veam ' +
    'veep veet ven vib vim vip vit vix vob vog vot vun wab wam wan wat wath wax wed weem weep wem wen wep wex wib wid wit wix wob wod wot wug wum wup yab yag yam yan yap yat ' +
    'yeam yeep yem yen yep yet yib yig yim yit yix yop yot yub yug yum yun yup yut zab zag zam zan zap zat zeam zed zeed zeep zem zen zep zet zib zid zig zim zix zop zot zum ' +
    'zun',
  // REAL: everyday words from our own word lists that have no recording here. On a wall that changes the vowel every vowel on offer
  // makes a word of WORDS or REAL, so knowing the words is not enough.
  REAL: 'bet bud ham lit nut pan pot pug than wit',
  // CLOSE: these never meet. "read" is here because it can be said just like "red": a child who hears "red" may write either.
  CLOSE: 'sat/set pan/pen read/red',
  // LOOK: when nothing can be heard and only a picture is shown, these two words fit the same picture: never both within reach
  LOOK: 'cap/hat dad/man mad/bad hot/heat',
  VOWELS: ['a', 'e', 'i', 'o', 'u', 'ee', 'ea'],
  CONS: [['b', 'c', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v', 'w', 'y', 'z', 'sh', 'ch', 'th'], [], ['b', 'd', 'g', 'm', 'n', 'p', 's', 't', 'x', 'sh', 'ch', 'th']],
  ROUNDS: 8,
  // slots = how many letters stand under each block (0 = the block rests) · small = single letters only · pair = the two vowels to
  // hear apart · half = every second wall changes the vowel · wait = the wall stands still until the child has chosen · mem = how many
  // walls a word rests before it may come again (7) · like, often = words the level is about, and how often one is asked for
  LEVELS: [
    { id: 'first', from: 'cat pen bug hot pig', slots: [3, 0, 0], small: 1, wait: 1 },
    { id: 'ends', from: 'cat pen pin bug hot', slots: [3, 0, 3], small: 1, wait: 1 },
    { id: 'roll', from: 'cat pen pin bug hot', slots: [4, 0, 4], small: 1 },
    { id: 'ai', ex: 'hat, hit', from: 'hot hut not', slots: [3, 3, 3], small: 1, half: 1, pair: ['a', 'i'], mem: 5 },
    { id: 'au', ex: 'hat, hut', from: 'hit big pin', slots: [3, 3, 3], small: 1, half: 1, pair: ['a', 'u'], mem: 5 },
    { id: 'ei', ex: 'pen, pin', from: 'not hot pat', slots: [3, 3, 3], small: 1, half: 1, pair: ['e', 'i'], mem: 5 },
    { id: 'ae', ex: 'bad, bed', from: 'pin hot bit', slots: [3, 3, 3], small: 1, half: 1, pair: ['a', 'e'], mem: 5 },
    { id: 'all', from: 'cat dog pen', slots: [4, 3, 4], small: 1, half: 1 },
    { id: 'sh', ex: 'ship, chip', from: 'ship chop fish', slots: [4, 3, 4], half: 1, mem: 3, like: /sh|ch|th/, often: .5, v: ['a', 'e', 'i', 'o', 'u'] },
    { id: 'ee', ex: 'chip, cheap', from: 'shop chop hat', slots: [3, 3, 3], half: 1, pair: ['i', 'ee'], mem: 4, like: /ee|ea|sh|ch|th/, often: .4 },
    { id: 'mix', from: 'chip ship cat', slots: [4, 3, 4], half: 1, mem: 4, like: /ee|ea|sh|ch|th/, often: .4 }
  ],
  RUN: { id: 'run', from: 'cat dog pen ship chip', slots: [4, 3, 4], half: 1 }
};

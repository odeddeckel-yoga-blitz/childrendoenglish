/* Treasure Map: the places, the words, the levels and the treasures. The English is the game; Hebrew (h) and Spanish (s) are
   machine-made and show only after a tap on the translate button. No page code here (src/__tests__/treasureMap.test.js). */
window.TM_DATA = {
  // solid: it has a back and a front, so something can be behind it or in front of it (a park or a beach has not)
  PLACES: {
    'school': { solid: 1, h: 'בית הספר', s: 'la escuela' },
    'house': { solid: 1, h: 'הבית', s: 'la casa' },
    'tree': { solid: 1, h: 'העץ', s: 'el árbol' },
    'shop': { solid: 1, h: 'החנות', s: 'la tienda' },
    'bus stop': { solid: 1, h: 'תחנת האוטובוס', s: 'la parada de autobús' },
    'bank': { solid: 1, h: 'הבנק', s: 'el banco' },
    'hospital': { solid: 1, h: 'בית החולים', s: 'el hospital' },
    'library': { solid: 1, h: 'הספרייה', s: 'la biblioteca' },
    'police station': { solid: 1, h: 'תחנת המשטרה', s: 'la comisaría' },
    'cinema': { solid: 1, h: 'הקולנוע', s: 'el cine' },
    'castle': { solid: 1, h: 'הטירה', s: 'el castillo' },
    'park': { h: 'הפארק', s: 'el parque' },
    'beach': { h: 'החוף', s: 'la playa' }
  },
  EASY: ['tree', 'house', 'school', 'park', 'shop', 'beach'],   // the first two maps ask for one of these
  TWICE: ['tree', 'house', 'shop', 'bus stop'],                  // a town can have two of these: the goal on both sides of the last turn, and one more pair
  PREPS: ['next to', 'behind', 'in front of', 'between'],
  // who stands beside whom in the close-up; every "between the … and the …" is one of these, in this order
  PAIRS: [['tree', 'house'], ['bank', 'shop'], ['school', 'library'], ['hospital', 'police station'], ['cinema', 'bus stop'], ['castle', 'tree'],
    ['shop', 'house'], ['bank', 'bus stop'], ['school', 'tree'], ['library', 'cinema'], ['hospital', 'shop'], ['castle', 'house']],
  // One new kind of language per level. m: 'a' = the child hears the way and walks it, 'b' = the child gives the directions.
  LEVELS: [
    { id: 'places', rounds: [{ m: 'a', k: 'goto', easy: 1 }, { m: 'a', k: 'goto', easy: 1 }, { m: 'a', k: 'stopat' }, { m: 'a', k: 'goto2' }, { m: 'a', k: 'stopnext' }, { m: 'a', k: 'goto2' }] },
    { id: 'where', rounds: [{ m: 'a', k: 'goto', look: 'behind' }, { m: 'b', k: 'look', look: 'behind' }, { m: 'a', k: 'goto', look: 'in front of' }, { m: 'b', k: 'look', look: 'next to' }, { m: 'a', k: 'goto', look: 'between' }, { m: 'b', k: 'look', look: 'between' }] },
    { id: 'straight', rounds: [{ m: 'a', k: 'straight' }, { m: 'b', k: 'straight' }, { m: 'a', k: 'bridge' }, { m: 'b', k: 'bridge' }, { m: 'a', k: 'hill' }, { m: 'b', k: 'bridgehill' }] },
    { id: 'turns', rounds: [{ m: 'a', k: 'turn', side: 'left' }, { m: 'b', k: 'turn', side: 'left' }, { m: 'a', k: 'turn', side: 'right' }, { m: 'b', k: 'turn', side: 'right' }, { m: 'a', k: 'turn' }, { m: 'b', k: 'turn' }] },
    { id: 'two', rounds: [{ m: 'a', k: 'side' }, { m: 'b', k: 'side' }, { m: 'a', k: 'turn2' }, { m: 'b', k: 'turn2' }, { m: 'a', k: 'turn2' }, { m: 'b', k: 'turn2' }] },
    { id: 'down', rounds: [{ m: 'a', k: 'down' }, { m: 'b', k: 'down' }, { m: 'a', k: 'down' }, { m: 'b', k: 'down2' }, { m: 'a', k: 'down2' }, { m: 'b', k: 'down2' }] },
    { id: 'all', rounds: [{ m: 'a', k: 'turn', look: '*' }, { m: 'b', k: 'turnbridge' }, { m: 'a', k: 'turnbridge' }, { m: 'b', k: 'turn2', look: '*' }, { m: 'a', k: 'down2', look: '*' }, { m: 'b', k: 'bridgehill' }] }
  ],
  // the maps without end, after the last level (or any time from the level list)
  FREE: [{ m: 'a', k: 'turn', look: '*' }, { m: 'b', k: 'turn2' }, { m: 'a', k: 'turn2' }, { m: 'b', k: 'turnbridge' }, { m: 'a', k: 'down' }, { m: 'b', k: 'down2' }, { m: 'a', k: 'down2', look: '*' },
    { m: 'b', k: 'look', look: '*' }, { m: 'a', k: 'turnbridge' }, { m: 'b', k: 'side' }, { m: 'a', k: 'side', look: '*' }, { m: 'b', k: 'turn', look: '*' }, { m: 'a', k: 'bridge' }, { m: 'b', k: 'bridgehill' }],
  // what the chest can hold: t = drawn here (art.js), the others are drawn by Three Blue Cats's art and come back in other colours
  TREASURES: ['ball', 'crown', 'robot', 'kite', 'hat', 'shell', 'rocket', 'teddy bear', 'ice cream', 'drum', 'star', 'umbrella', 'balloon', 'key', 'cake', 'trumpet', 'car', 'train',
    'book', 'butterfly', 'dinosaur', 'pizza', 'unicorn', 'guitar', 'penguin', 'dragon', 'turtle', 'owl', 'duck', 'flower', 'rabbit', 'fish'],
  OWN_ART: ['crown', 'kite', 'shell', 'teddy bear', 'drum', 'umbrella', 'key', 'trumpet', 'train', 'guitar'],
  COLORS: ['red', 'blue', 'green', 'yellow', 'orange', 'purple', 'pink'],
  // short spoken answers
  SAY: {
    left: 'You turned left.', right: 'You turned right.', straight: 'You went straight.', back: 'You went back.', splash: 'You are in the water!', noStreet: 'There is no street here.',
    noBridge: 'There is no bridge here.', noHill: 'There is no hill here.', nothing: 'There is no treasure here.', tellWay: 'Tell the pirate the way to the treasure.', tellLook: 'Tell the pirate where to look.'
  },
  TILES: ['go straight', 'turn left', 'turn right', 'cross the bridge', 'go up the hill', 'stop'],
  HANDS: ['left', 'right']
};

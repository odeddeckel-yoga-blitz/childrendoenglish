/* Starter Game: the words. Plain data, no page code. REPLACE: all of it.
   A word = [Hebrew, Spanish, clip]. Take words and translations from src/data (word-bank.js shows them together) and existing
   clips from /audio/; a clip that was recorded again needs its number (src/data/clipVersions.js), the check says so. */
window.CDE_DATA = {
  WORDS: {
    apple: ['תפוח', 'manzana', '/audio/apple.mp3'], banana: ['בננה', 'banana', '/audio/banana.mp3'], cake: ['עוגה', 'pastel', '/audio/cake.mp3'], tomato: ['עגבנייה', 'tomate', '/audio/tomato.mp3'],
    carrot: ['גזר', 'zanahoria', '/audio/carrot.mp3'], egg: ['ביצה', 'huevo', '/audio/egg.mp3'], lemon: ['לימון', 'limón', '/audio/lemon.mp3'],
    car: ['מכונית', 'carro', '/audio/car.mp3'], tree: ['עץ', 'árbol', '/audio/tree.mp3'], house: ['בית', 'casa', '/audio/house.mp3'], boat: ['סירה', 'bote', '/audio/boat.mp3'],
    book: ['ספר', 'libro', '/audio/book.mp3'], umbrella: ['מטריה', 'paraguas', '/audio/umbrella.mp3'], train: ['רכבת', 'tren', '/audio/train.mp3']
  },
  // id = the text key of the level's name, pick = the text key of what to do, from = the words it deals, show = pictures on
  // the tray, hear = how many of them are said. Each level adds one thing.
  LEVELS: [
    { id: 'food', rounds: 6, pick: 'pick2', from: ['apple', 'banana', 'cake', 'tomato', 'carrot', 'egg', 'lemon'], show: 6, hear: 2 },
    { id: 'things', rounds: 6, pick: 'pick3', from: ['car', 'tree', 'house', 'boat', 'book', 'umbrella', 'train'], show: 6, hear: 3 },
    { id: 'mix', rounds: 6, pick: 'pick3', from: null, show: 8, hear: 3 }
  ]
};

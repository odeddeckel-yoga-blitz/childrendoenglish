// Which game can be opened on which topic. ONE table: the hub, the topic pages and "Try next" link only to what is here.
// Topic = a category id of src/data/words.js.
//
//   true          the game takes ?topic=<category id> itself (the agreed way for every game)
//   'all'         the whole game is about this topic; it needs no parameter
//   'words'       the game takes ?words=<ids>; the ids are worked out at build time from the words it knows
//
// A plain list, { game: ['animals', …] }, means true for each topic: then every game takes ?topic=. The addresses are made in
// src/data/topicPages.js. src/__tests__/hub.test.js opens each game's own word list and fails when an entry here does not hold.
export const GAME_TOPICS = {
  'word-zapper': { animals: true, food: true, transport: true, nature: true, colors: 'words', clothing: 'words', home: 'words' },
  'word-memory': { animals: true, food: true, toys: true, home: true, clothing: true, transport: true },
  'spelling-forge': { animals: 'words', transport: 'words', nature: 'words', colors: 'words', numbers: 'words', clothing: 'words', feelings: 'words', everyday: 'words' },
  'shopping-list': { food: 'all' },
  feelings: { feelings: 'all' },
};

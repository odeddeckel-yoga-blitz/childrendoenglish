// The standalone vocabulary arcade (static pages under /games/<id>/, outside
// the SPA). One registry for every in-app door: Menu card, ResultScreen CTA,
// the build-time spotlight picker (scripts/pick-spotlight.mjs).
// `icon` = Lucide name the UI draws (components/ArcadeIcon.jsx); `emoji` is kept only for
// build scripts (SEO pages, spotlight.json) that still read it.
export const ARCADE = [
  { id: 'word-zapper', name: 'Word Zapper', icon: 'zap', emoji: '⚡' },
  { id: 'spelling-forge', name: 'Spelling Forge', icon: 'hammer', emoji: '🔨' },
  { id: 'category-conveyor', name: 'Category Conveyor', icon: 'package', emoji: '📦' },
];

// Home spotlight candidates (owner 11-07): every game on /games/, not only the three with in-app doors. With just
// ARCADE the picker had one candidate left (one current, one on cooldown) and spotlighted the most-played game.
export const SPOTLIGHT_GAMES = [
  ...ARCADE,
  { id: 'letter-twins', name: 'Letter Twins', icon: 'type', emoji: '🔤' },
  { id: 'sound-pairs', name: 'Sound Pairs', icon: 'ear', emoji: '👂' },
  { id: 'read-it', name: 'Read It!', icon: 'book-open', emoji: '📖' },
  // games wave 1 (owner 11-07)
  { id: 'rhyme-time', name: 'Rhyme Time', icon: 'music', emoji: '🎵' },
  { id: 'odd-one-out', name: 'Odd One Out', icon: 'search', emoji: '🔍' },
  { id: 'word-memory', name: 'Word Memory', icon: 'layers', emoji: '🃏' },
  { id: 'missing-letter', name: 'Missing Letter', icon: 'pencil', emoji: '✏️' },
  { id: 'picture-bingo', name: 'Picture Bingo', icon: 'image', emoji: '🖼️' },
  // Three Blue Cats (12-25). No emoji field: nothing draws it any more and this game has none anywhere.
  { id: 'three-blue-cats', name: 'Three Blue Cats', icon: 'wand-sparkles' },
  { id: 'robot-chef', name: 'Robot Chef', icon: 'chef-hat' },
  { id: 'treasure-map', name: 'Treasure Map', icon: 'map' },
  { id: 'who-is-it', name: 'Who Is It?', icon: 'search' },
  { id: 'word-in-the-wall', name: 'Word in the Wall', icon: 'brick-wall' },
  // the three grammar games
  { id: 'where-is-it', name: 'Where Is It?', icon: 'pin' },
  { id: 'pronoun-swap', name: 'Pronoun Swap', icon: 'users' },
  { id: 'yesterday-i', name: 'Yesterday I', icon: 'calendar-days' },
  // grammar for grades 4-5: the verb "be"
  { id: 'am-is-are', name: 'Am, Is or Are?', icon: 'smile' },
  { id: 'have-or-has', name: 'Have or Has?', icon: 'gift' },
];

// Games wave 2 (owner 11-07, live 11-08): on /games/ and last in the end card's next-game order, but NOT home
// spotlight candidates until the wave1-judge read (11-28), so wave 1's spotlight clicks are judged on their own.
export const HUB_ONLY_GAMES = [
  { id: 'opposites', name: 'Opposites', icon: 'repeat', emoji: '🔁' },
  { id: 'true-or-false', name: 'True or False', icon: 'circle-check', emoji: '✅' },
  { id: 'feelings', name: 'Feelings', icon: 'smile', emoji: '😊' },
  { id: 'sentence-builder', name: 'Sentence Builder', icon: 'blocks', emoji: '🧱' },
  { id: 'beginning-sounds', name: 'Beginning Sounds', icon: 'type', emoji: '🔤' },
  { id: 'simon-says', name: 'Simon Says', icon: 'hand', emoji: '✋' },
  // Games wave 3 (owner OK 11-12): listening + spelling, hub-only the same way and with their own end-card loop
  // (src/__tests__/wave3Hold.test.js), so no unit under an open read changes.
  { id: 'letter-drop', name: 'Letter Drop', icon: 'target', emoji: '🎯' },
  { id: 'shopping-list', name: 'Shopping List', icon: 'clipboard-list', emoji: '📋' },
];

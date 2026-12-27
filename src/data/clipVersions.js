// Word clips that were recorded again. Browsers keep a clip for a week whatever the service worker does, so a clip that was
// replaced needs a new address, or a child who heard the old one keeps it. Raise the number when a clip is recorded again and copy
// the list into public/games/word-audio.js, letter-twins/game.js (/audio/) and read-it/game.js (/audio/cvc/), which cannot import
// it. src/__tests__/clipHeard.test.js fails when a place is forgotten. Sentences are 's/<key>' (scripts/sentence-audio.mjs).
export const CLIP_V = { socks: 2, panda: 2, pizza: 2, 'a-hundred': 2, bake: 2, bear: 2, cannon: 2, cereal: 2, drawer: 2, fat: 2, igloo: 2, kite: 2, pasta: 2, pig: 2, pink: 2, scarf: 2, scissors: 2, xylophone: 2, yarn: 2, zoo: 2,
  'cvc/sock': 2, 's/ab81086bc1': 2 };

/** 'dog' → 'dog.mp3', 'socks' → 'socks.mp3?v=2' (put /audio/ in front) */
export const clipFile = (name) => `${name}.mp3${CLIP_V[name] ? `?v=${CLIP_V[name]}` : ''}`;

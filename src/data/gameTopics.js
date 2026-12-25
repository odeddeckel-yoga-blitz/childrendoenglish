// Which game can be opened on which topic. ONE table: the hub, the topic pages and "Try next" link only to what is here.
// Topic = a category id of src/data/words.js.
//
//   true          the game takes ?topic=<category id> itself (the agreed way for every game)
//   'all'         the whole game is about this topic; it needs no parameter
//   'words'       the game takes ?words=<ids>; the ids are worked out at build time from the words it knows
//
// src/__tests__/hub.test.js opens each game's own word list and fails when an entry here does not hold.
export const GAME_TOPICS = {
  'word-zapper': { animals: true, food: true, transport: true, nature: true, colors: 'words', clothing: 'words', home: 'words' },
  'word-memory': { animals: true, food: true, toys: true, home: true, clothing: true, transport: true },
  'spelling-forge': { animals: 'words', transport: 'words', nature: 'words', colors: 'words', numbers: 'words', clothing: 'words', feelings: 'words', everyday: 'words' },
  'shopping-list': { food: 'all' },
  feelings: { feelings: 'all' },
};

/** A game opened on fewer words than this repeats itself: the pair is not offered. */
export const MIN_TOPIC_WORDS = 6;

/** The page about a topic's games. /games/feelings/ is the Feelings game, so that topic has its own address. */
export const TOPIC_SLUG = { feelings: 'feelings-words' };
export const topicSlug = (c) => TOPIC_SLUG[c] || c;
export const topicPath = (c, lang = 'en') => (lang === 'he' ? `/he/english-games/${c}/` : `/games/${topicSlug(c)}/`);

/** The address of a game on a topic, or null when the game does not support it. idsOf(game, topic) → the word ids it knows. */
export function gameOnTopic(game, topic, { lang = 'en', idsOf } = {}) {
  const how = GAME_TOPICS[game]?.[topic];
  if (!how) return null;
  let q = '';
  if (how === true) q = `topic=${topic}`;
  if (how === 'words') {
    const ids = idsOf ? idsOf(game, topic) : [];
    if (ids.length < MIN_TOPIC_WORDS) return null;
    q = `words=${ids.join(',')}`;
  }
  q = [q, lang === 'en' ? '' : `lang=${lang}`].filter(Boolean).join('&');
  return `/games/${game}/${q ? `?${q}` : ''}`;
}

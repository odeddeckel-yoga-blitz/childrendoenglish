// Addresses for topics: the page about a topic's games, and a game opened on a topic (from the table in gameTopics.js).
import { GAME_TOPICS } from './gameTopics.js';

/** A game opened on fewer words than this repeats itself: the pair is not offered. */
export const MIN_TOPIC_WORDS = 6;

/** The page about a topic's games. /games/feelings/ is the Feelings game, so that topic has its own address. */
export const TOPIC_SLUG = { feelings: 'feelings-words' };
export const topicSlug = (c) => TOPIC_SLUG[c] || c;
export const topicPath = (c, lang = 'en') => (lang === 'he' ? `/he/english-games/${c}/` : `/games/${topicSlug(c)}/`);

/** One line of the table: how a game takes a topic. Both shapes of the table are read. */
export const howTopic = (line, topic) => (Array.isArray(line) ? line.includes(topic) : line?.[topic] || false);
/** The topics a game can be opened on. */
export const topicsOfGame = (game) => (Array.isArray(GAME_TOPICS[game]) ? GAME_TOPICS[game] : Object.keys(GAME_TOPICS[game] || {}));

/** The address of a game on a topic, or null when the game does not support it. idsOf(game, topic) → the word ids it knows. */
export function gameOnTopic(game, topic, { lang = 'en', idsOf } = {}) {
  const how = howTopic(GAME_TOPICS[game], topic);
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

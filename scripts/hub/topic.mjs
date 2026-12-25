// A topic's page: its games first, then the words with their voice, practice, print, the whole class, other topics.
// English /games/<topic>/, Hebrew /he/english-games/<topic>/ (address, title, heading and texts there stay).
// Not the same search as /vocabulary/<topic>/ (word list with meanings): this page is about playing, and links to that one.
import { pic, ART } from './art.mjs';
import { TOPICS } from './text.mjs';
import { say, heb, esc, gameCard, topicTiles, practiceHref, classroomLink, pan, topicName, crumbs, stickers } from './shell.mjs';
import { GAME_HUB } from '../../src/data/gameHub.js';
import { gameOnTopic } from '../../src/data/topicPages.js';
import { byPlays, isNew } from './rank.mjs';

/** The games that open on this topic, most played first. */
export const topicGames = (topic, games, snap, idsOf) => byPlays(games, snap).filter((g) => gameOnTopic(g.id, topic, { idsOf }));

/** Three pictures of the topic for a card: the words the game knows when we know them, else the topic's own. */
function picsFor(i, photos) {
  if (photos.length < 3) return null;
  const at = (i * 3) % Math.max(3, photos.length - 2);
  return photos.slice(at, at + 3).length === 3 ? photos.slice(at, at + 3) : photos.slice(0, 3);
}

/** words: [{ id, word, he, audio, photo }] of the topic; photo false = no picture we may show here (an emoji drawing). */
export function topicBody({ topic, lang = 'en', h1, lead, games, snap, words, counts, idsOf, path, shareTitle, intro = '', wordsHeading, wordsMore, prints, battleHref, below = '' }) {
  const own = topicGames(topic, games, snap, idsOf);
  const ownIds = new Set(own.map((g) => g.id));
  const mixed = byPlays(games, snap).filter((g) => !ownIds.has(g.id) && GAME_HUB[g.id].skill !== 'letters').slice(0, own.length > 3 ? 3 : 4);
  const photos = words.filter((w) => w.photo && w.level === 'beginner').concat(words.filter((w) => w.photo && w.level !== 'beginner')).map((w) => w.id);
  const face = ['happy', 'sad', 'surprised', 'angry', 'tired', 'scared'];
  const pics = (i) => picsFor(i, photos) || (topic === 'feelings' ? [0, 1, 2].map((k) => `@${face[(i * 2 + k) % face.length]}`) : [`@${TOPICS[topic].art}`]);
  const w = lang === 'he' ? heb : esc;
  const quiz = `<a class="g" style="--c:#ffe9a3" href="${esc(practiceHref(topic, lang))}">${stickers(pics(own.length))}<h3>${say(lang, 'quizName')}</h3><p>${say(lang, 'quizLine')}</p></a>`;
  const word = (x) => `<button type="button" class="w" data-a="${x.audio}">${x.photo ? `<img src="/thumbs/${x.id}.webp" alt="" width="256" height="256" loading="lazy" decoding="async">` : topic === 'feelings' && ART[x.id] ? `<span style="width:78%">${pic(x.id)}</span>` : `<span class="s">${pic('sound')}</span>`}<b lang="en" dir="ltr">${esc(x.word)}</b>${lang === 'he' ? `<small>${esc(x.he)}</small>` : ''}</button>`;
  const idx = lang === 'he' ? '/he/english-games/' : '/games/';
  return `${crumbs(lang, [[idx, say(lang, 'crumbGames')], [null, w(topicName(topic, lang))]])}
<h1>${h1}</h1>
<p class="lead">${lead}</p>
<div class="games">${own.map((g, i) => gameCard(g, { lang, topic, isNew: isNew(g.id, snap), idsOf, pics: pics(i), lazy: i > 1 })).join('\n')}
${quiz}</div>
${intro}
<h2 id="words">${wordsHeading}</h2><p>${say(lang, 'wordsP')}</p>
<div class="words">${words.map(word).join('')}</div>
<p class="shr">${wordsMore}</p>
<div class="two">${pan('#ffe9a3', say(lang, 'tLearnH'), say(lang, 'tLearnP'), [[practiceHref(topic, lang), say(lang, 'tLearnBtn', { topic: topicName(topic, lang), words: TOPICS[topic].words })]])}
${pan('#ffc9b8', say(lang, 'printH'), say(lang, 'printP'), prints)}
${pan('#c9efb8', say(lang, 'battleH'), say(lang, 'tBattleP'), [[battleHref, say(lang, 'battleBtn')]])}</div>
${classroomLink(path, shareTitle, lang)}
<h2>${say(lang, 'mixH')}</h2><p>${say(lang, 'mixP')}</p>
<div class="games">${mixed.map((g) => gameCard(g, { lang })).join('\n')}</div>
<h2>${say(lang, 'moreTopicsH')}</h2><p>${say(lang, 'moreTopicsP')}</p>
${topicTiles(counts, { lang, except: topic })}
${below}`;
}

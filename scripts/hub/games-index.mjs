// /games/: every game with one line, by skill, and the way to the topics. Title, heading, description of each game and the
// questions are the ones the page already had (it is found with them).
import { say, esc, gameCard, topicTiles } from './shell.mjs';
import { SKILLS, GAME_HUB } from '../../src/data/gameHub.js';
import { byPlays, isNew } from './rank.mjs';

export function gamesIndexBody({ lang = 'en', games, snap, counts, h1, lead, today = '', about = '', below = '', h = 2 }) {
  const ranked = byPlays(games, snap);
  const w = (s) => (lang === 'he' ? s.he : s.en);
  const skills = SKILLS.map((s) => ({ ...s, list: ranked.filter((g) => GAME_HUB[g.id].skill === s.key) })).filter((s) => s.list.length);
  return `${h1 ? `<h1>${h1}</h1>\n<p class="lead">${lead}</p>` : ''}
<nav class="chips" id="skillbar" aria-label="${say(lang, 'skillLabel')}"><a class="chip" href="#games" aria-current="true">${say(lang, 'all')}</a>${skills.map((s) => `<a class="chip" href="#${s.key}">${esc(w(s))}</a>`).join('')}</nav>
${today}
<div id="games">${skills.map((s) => `<section id="${s.key}" data-sec><h${h}>${esc(w(s))}</h${h}><div class="games" style="margin-top:12px">${s.list.map((g) => gameCard(g, { lang, isNew: isNew(g.id, snap) })).join('\n')}</div></section>`).join('\n')}</div>
<h2 id="topics">${say(lang, 'topicRow')}</h2><p>${say(lang, 'topicsP')}</p>
${topicTiles(counts, { lang })}
${about}
${below}`;
}

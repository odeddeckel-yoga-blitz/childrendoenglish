// The hub at / and at /he/ (owner 12-25): grade, played on this device, game of the day, start here, topics, skills,
// learn words, school book, Class Battle, grown-ups. Hebrew keeps its address, title, heading and texts below the hub part.
import { pic } from './art.mjs';
import { TOPICS } from './text.mjs';
import { say, heb, esc, gameCard, stickers, gameHref, topicTiles, practiceHref, classroomLink, pan, faqHtml, gradeName, topicName, groupsOf } from './shell.mjs';
import { byPlays, startHere, dayTurns, isNew } from './rank.mjs';
import { GAME_HUB, GRADE_GROUPS, SKILLS, START_KEYS } from '../../src/data/gameHub.js';
import { gameOnTopic, topicsOfGame } from '../../src/data/topicPages.js';

/** What hub-first.js needs to draw the row: every game in play order with its topics. */
export function hubData(ranked, { snap, lang, idsOf }) {
  return {
    lang,
    games: ranked.map((g) => ({
      i: g.id, n: g.name, s: GAME_HUB[g.id].skill, e: GAME_HUB[g.id].hard, c: GAME_HUB[g.id].color, p: GAME_HUB[g.id].pics.find((k) => k[0] !== '@') || '', g: groupsOf(g.id),
      t: Object.fromEntries(topicsOfGame(g.id).map((c) => [c, gameOnTopic(g.id, c, { lang, idsOf })]).filter(([, h]) => h)),
    })),
    topics: Object.fromEntries(Object.keys(TOPICS).map((c) => [c, topicName(c, lang)])),
    day: dayTurns(ranked, snap),
    txt: Object.fromEntries(['cont', 'tryNext', 'myWords', 'myWordsP', 'due', 'level'].map((k) => [k, say(lang, k)])),
  };
}

const dayCard = (g, lang, main) => {
  const h = GAME_HUB[g.id];
  return `<section class="day${main ? ' main' : ''}" data-id="${g.id}" data-h="day" style="--c:${h.color}"><div><span class="tag">${say(lang, 'dayTag')}</span><h2>${lang === 'he' ? `<bdi lang="en" dir="ltr">${esc(g.name)}</bdi>` : esc(g.name)}</h2><p>${lang === 'he' ? heb(h.he) : esc(h.en)}</p><a class="btn" href="${gameHref(g.id, lang)}" aria-label="${say(lang, 'play').replace(/<[^>]+>/g, '')}: ${esc(g.name)}">${say(lang, 'play')}</a></div>${stickers(h.pics, !main)}</section>`;
};

/** games: the registry (arcadeGames.js), in its order. dayId: the daily job's pick. counts: words per topic. */
export function homeBody({ lang = 'en', h1, games, snap, dayId, counts, idsOf, sharePath, shareTitle, wordCount, faq, below = '', teachersNav = '' }) {
  const ranked = byPlays(games, snap);
  const byId = Object.fromEntries(ranked.map((g) => [g.id, g]));
  const main = byId[dayId] || ranked[0];
  const turns = dayTurns(ranked, snap);
  const others = [...new Set(Object.values(turns).flat())];
  const starts = startHere(ranked, 6, snap, lang);
  // Grade 3 and up (owner 01-02: "good fits first, the rest below"): under Start here a second list with every other game, so a grade
  // changes the order of the page and never which games are on it. First the other games that fit the grade, then the rest (n-<key>);
  // those open at level 1. No grade and grades 1-2: the page as it was.
  const six = Object.fromEntries(START_KEYS.map((k) => [k, new Set(starts.filter((x) => x.groups.includes(k)).map((x) => x.game.id))]));
  const more = [...ranked.filter((g) => isNew(g.id, snap)), ...ranked.filter((g) => !isNew(g.id, snap))]
    .map((game) => ({ game, cls: START_KEYS.filter((k) => !six[k].has(game.id)).flatMap((k) => (groupsOf(game.id).includes(k) ? [`m-${k}`] : [`m-${k}`, `n-${k}`])) })).filter((x) => x.cls.length);
  const moreCss = `.more-h,.more .g{display:none}${START_KEYS.map((k) => `[data-grade="${k}"] .more-h{display:block}[data-grade="${k}"] .more .m-${k}{display:flex}[data-grade="${k}"] .more .n-${k}{order:1}`).join('')}`;
  const css = `${moreCss}.start .g{display:none}html:not([data-grade]) .start .s-all,${GRADE_GROUPS.map(({ key }) => `[data-grade="${key}"] .start .s-${key}`).join(',')}{display:flex}html:not([data-grade]) .start .f-all,${GRADE_GROUPS.map(({ key }) => `[data-grade="${key}"] .start .f-${key}`).join(',')}{order:-1}`;
  const skillCount = (k) => ranked.filter((g) => GAME_HUB[g.id].skill === k).length;
  const idx = lang === 'he' ? '/he/english-games/' : '/games/';
  return `<style>${css}</style>
<h1>${h1}</h1>
<p class="lead">${say(lang, 'lead')}</p>
<div class="chips" id="grades" data-h="grade" role="group" aria-label="${say(lang, 'gradeLabel').replace(/<[^>]+>/g, '')}"><button type="button" class="chip" data-g="" aria-pressed="true">${say(lang, 'gradeAll')}</button>${GRADE_GROUPS.map((g) => `<button type="button" class="chip" data-g="${g.key}" aria-pressed="false">${gradeName(g, lang)}</button>`).join('')}</div>
<section class="back" id="back" aria-label="${say(lang, 'back').replace(/<[^>]+>/g, '')}" data-hub='${JSON.stringify(hubData(ranked, { snap, lang, idsOf })).replace(/&/g, '&amp;').replace(/'/g, '&#39;')}'><div class="back-h"><p>${say(lang, 'back')}</p><button type="button" id="fresh" data-h="fresh">${say(lang, 'fresh')}</button></div><div class="back-r" id="back-r" data-h="back"></div></section>
<template id="days">${others.map((id) => dayCard(byId[id], lang, false)).join('')}</template><div id="day"></div>
<script src="/games/fit.js"></script>
<script src="/games/go-on.js"></script>
<script src="/word-mem.js"></script>
<script src="/hub-first.js"></script>
${dayCard(main, lang, true)}
<h2 id="start">${say(lang, 'startH')}</h2><p>${say(lang, 'startP')}</p>
<div class="games start" data-h="start">${starts.map(({ game, groups, first }) => gameCard(game, { lang, isNew: isNew(game.id, snap), cls: [...groups.map((k) => `s-${k}`), ...first.map((k) => `f-${k}`)].join(' ') })).join('\n')}</div>
<h2 class="more-h">${say(lang, 'mixH')}</h2>
<div class="games more" data-h="start">${more.map(({ game, cls }) => gameCard(game, { lang, isNew: isNew(game.id, snap), cls: cls.join(' ') })).join('\n')}</div>
<p class="shr"><a class="share" href="${idx}"><span>${say(lang, 'allGames', { n: ranked.length })}</span></a></p>
<h2 id="topics">${say(lang, 'topicsH')}</h2><p>${say(lang, 'topicsP')}</p>
<div data-h="topic">${topicTiles(counts, { lang })}</div>
<h2 id="skills">${say(lang, 'skillsH')}</h2><p>${say(lang, 'skillsP')}</p>
<div class="topics" data-h="skill">${SKILLS.filter((s) => skillCount(s.key)).map((s) => `<a class="t" href="${idx}#${s.key}"><span class="p">${pic(s.art)}</span><span><b>${lang === 'he' ? heb(s.he) : esc(s.en)}</b><small>${skillCount(s.key) === 1 ? say(lang, 'oneGame') : say(lang, 'nGames', { n: skillCount(s.key) })}</small></span></a>`).join('')}</div>
<div class="two">${pan('#ffe9a3', say(lang, 'learnH'), say(lang, 'learnP'), [[practiceHref('mix', lang), say(lang, 'learnBtn')]], `<div class="mini" style="margin:0 0 14px"><span>${say(lang, 'learnPick')}</span>${Object.keys(TOPICS).filter((c) => counts[c]).map((c) => `<a href="${esc(practiceHref(c, lang))}">${lang === 'he' ? heb(TOPICS[c].he) : esc(TOPICS[c].en)}</a>`).join('')}</div>`, 'learn')}
${pan('#d6ccff', say(lang, 'bookH'), say(lang, 'bookP'), [['/units/', say(lang, 'bookBtn')]], '', 'book')}
${pan('#c9efb8', say(lang, 'battleH'), say(lang, 'battleP'), [[`/battle/${lang === 'he' ? '?lang=he' : ''}`, say(lang, 'battleBtn')]], '', 'battle')}</div>
${classroomLink(sharePath, shareTitle, lang)}
<h2 id="adults">${say(lang, 'adultsH')}</h2>${teachersNav}
<div class="links">${say.adults(lang, `${wordCount}+`)}</div>
${below}
<h2 id="faq">${say(lang, 'faqH')}</h2>
${faqHtml(faq)}`;
}

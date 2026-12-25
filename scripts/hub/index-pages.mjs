// The full index of the games: /games/ and /he/english-games/ (called by scripts/generate-seo-pages.js).
import { hubPage, esc, heb, say, faqLd, faqHtml } from './shell.mjs';
import { gamesIndexBody } from './games-index.mjs';

// ---- /games/ ----
/** cards: the page's own entry per game (name, skill, description, who it is for), kept as text under the index. */
export function gamesIndexPage(ctx, { title, description, h1, lead, cards, faq, more, ogImage }) {
  const day = ctx.games.find((g) => g.id === ctx.dayId);
  return hubPage({
    lang: 'en', path: '/games/', title, description, image: ogImage, altPath: '/he/english-games/',
    alternates: [['en', '/games/'], ['he', '/he/english-games/'], ['x-default', '/games/']],
    schemas: [
      { '@context': 'https://schema.org', '@type': 'ItemList', name: 'English vocabulary games for kids', itemListElement: cards.map((g, i) => ({ '@type': 'ListItem', position: i + 1, name: g.name, url: `https://childrendoenglish.com/games/${g.id}/` })) },
      faqLd(faq),
    ],
    body: gamesIndexBody({
      ...ctx, h1, lead,
      today: day ? `<p class="shr"><a class="share" href="/games/${day.id}/">${say('en', 'dayTag')}: ${esc(day.name)}</a></p>` : '',
      about: `<h2 id="about">${say('en', 'aboutH')}</h2>\n<div class="prose">${cards.map((g) => `<h3><a href="/games/${g.id}/">${esc(g.name)}</a></h3><p>${esc(g.desc)} ${esc(g.skill)}. ${esc(g.who.replace(' · ', ', '))}.</p>`).join('\n')}</div>`,
      below: `<div class="prose">${more}</div>\n<h2>Questions parents and teachers ask</h2>\n${faqHtml(faq.map((f) => ({ q: esc(f.q), a: esc(f.a) })))}`,
    }),
  });
}

// ---- /he/english-games/ ----
export function heGamesIndexPage(ctx, { path, title, description, h1, lead, cite, below, faq, breadcrumbSchema, faqSchema }) {
  const day = ctx.games.find((g) => g.id === ctx.dayId);
  return hubPage({
    lang: 'he', path, title, description, altPath: '/games/',
    alternates: [['en', '/games/'], ['he', path], ['x-default', '/games/']],
    schemas: [JSON.parse(breadcrumbSchema), JSON.parse(faqSchema)],
    body: gamesIndexBody({
      ...ctx, lang: 'he', h1, lead: heb(lead),
      today: day ? `<p class="shr"><a class="share" href="/games/${day.id}/?lang=he"><span>${say('he', 'dayTag')}: <bdi lang="en" dir="ltr">${esc(day.name)}</bdi></span></a></p>` : '',
      about: `<div class="prose"><p style="margin-top:22px">${heb(cite)}</p></div>`,
      below: `${below}\n<h2 id="faq">${say('he', 'faqH')}</h2>\n${faqHtml(faq.map((f) => ({ q: heb(f.q), a: heb(f.a) })))}`,
    }),
  });
}

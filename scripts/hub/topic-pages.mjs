// The topic pages of the games: /games/<topic>/ and /he/english-games/<topic>/ (called by scripts/generate-seo-pages.js).
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { CATEGORIES } from '../../src/data/words.js';
import { topicPath } from '../../src/data/topicPages.js';
import { TOPICS } from './text.mjs';
import { hubPage, esc, say, breadcrumbLd, faqLd, faqHtml } from './shell.mjs';
import { topicBody } from './topic.mjs';

export const topicTitle = (t) => `${TOPICS[t].games} in English for Kids: Play Free, No Sign-Up | Children Do English`;
export function topicPage(ctx, topic) {
  const words = ctx.byTopic[topic];
  const T = TOPICS[topic];
  const path = topicPath(topic);
  const own = words.filter((w) => w.photo).length === words.length;
  const list = (l) => words.filter((w) => w.level === l).slice(0, 6).map((w) => w.word).join(', ');
  const faq = [
    { q: `Which ${T.words} are easy to start with?`, a: `${esc(list('beginner') || list('intermediate'))}. Tap them on this page to hear them, then play.` },
    { q: 'Does my child need to read?', a: 'Not for Listen and tap: the word is spoken and the child taps a picture. Some other games show the written word too.' },
    { q: 'Can I use this with a class?', a: 'Yes. The games run in the browser on a projector or on each child’s device, and Class Battle lets the whole class play one quiz together.' },
  ];
  return hubPage({
    lang: 'en', path, title: topicTitle(topic),
    description: `Play ${T.games.toLowerCase()} in English: ${words.length} ${T.words} with a voice for every word. Listen, match, spell and practice. Free, no ads, no sign-up. For kids 6-12.`,
    alternates: [['en', path], ['he', topicPath(topic, 'he')], ['x-default', path]],
    altPath: topicPath(topic, 'he'),
    schemas: [breadcrumbLd([['Home', '/'], ['Games', '/games/'], [T.en, path]]), faqLd(faq)],
    body: topicBody({
      ...ctx, topic, lang: 'en', words, path, h1: esc(`${T.games} in English`), shareTitle: `${T.games} in English`,
      lead: say('en', own ? 'tLeadAll' : 'tLead', { n: words.length, words: T.words }),
      wordsHeading: say('en', 'wordsH'),
      wordsMore: `<a class="share" href="/vocabulary/${topic}/">${say('en', 'listLink')}</a>`,
      prints: [[`/printable-flashcards/${topic}/`, say('en', 'printBtn'), true]],
      battleHref: `/battle/?topic=${topic}`,
      below: `<h2>Questions parents ask</h2>\n${faqHtml(faq)}`,
    }),
  });
}

export function writeTopicPages(ctx, { distDir, writePage }) {
  for (const c of CATEGORIES) {
    const dir = join(distDir, topicPath(c));
    if (existsSync(join(ctx.root, 'public', topicPath(c)))) throw new Error(`hub: ${topicPath(c)} is a game's address (TOPIC_SLUG in src/data/topicPages.js)`);
    mkdirSync(dir, { recursive: true });
    writePage(join(dir, 'index.html'), topicPage(ctx, c));
  }
  return CATEGORIES.length;
}

// ---- /he/english-games/<topic>/ ---- (its texts come from generate-seo-pages.js, unchanged)
export function heTopicPage(ctx, topic, { title, description, breadcrumbSchema, faq, h1, lead, intro, wordsHeading, listLabel, pack }) {
  const path = topicPath(topic, 'he');
  return hubPage({
    lang: 'he', path, title, description, altPath: topicPath(topic),
    alternates: [['en', topicPath(topic)], ['he', path], ['x-default', topicPath(topic)]],
    schemas: [JSON.parse(breadcrumbSchema), JSON.parse(faq.schema)],
    body: topicBody({
      ...ctx, topic, lang: 'he', words: ctx.byTopic[topic], path, h1, lead, shareTitle: h1, wordsHeading,
      intro: `<div class="prose" style="margin-top:22px"><p>${intro}</p></div>`,
      wordsMore: `<a class="share" href="/vocabulary/${topic}/hebrew/"><span>${listLabel}</span></a>`,
      prints: [[`/printable-flashcards/${topic}/hebrew/`, say('he', 'printBtn'), true], ...(pack ? [[pack, say('he', 'packBtn'), true]] : [])],
      battleHref: `/battle/?topic=${topic}&lang=he`,
      below: `<div class="prose">${faq.html}</div>`,
    }),
  });
}

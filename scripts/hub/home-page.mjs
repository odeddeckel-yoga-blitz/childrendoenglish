// "/": the hub in English (called by scripts/generate-seo-pages.js). /he/ is in he-home.mjs.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { WORD_COUNT } from '../../src/data/wordCount.js';
import { hubPage, esc, faqLd } from './shell.mjs';
import { homeBody } from './home.mjs';

const HOME_TITLE = 'Children Do English: Fun English Games and Vocabulary for Kids';
const HOME_DESC = `Free English games for kids ages 6-12: listening, spelling, reading and word games by topic, with ${WORD_COUNT} words, pictures and sound. No ads, no account needed, with Hebrew support.`;
export const HOME_FAQ = [
  { q: 'What age is Children Do English for?', a: 'Children ages 6 to 12 who are learning English. The grade buttons at the top show the games that fit.' },
  { q: 'Is it free?', a: 'Yes. There are no ads, no purchases and no account.' },
  { q: 'What does the site keep about my child?', a: 'The games played and the words learned are saved on your device only. We keep daily totals without names. More on the <a href="/privacy/">privacy page</a>.' },
  { q: 'How does Learn words work?', a: 'The child hears a word and taps its picture, five questions at a time. Words answered wrong come back first in the next practice, and words that were right come back after some days. The full <a href="/app">practice app</a> adds flashcards, spelling and sentences.' },
  { q: 'Which words are here?', a: `${WORD_COUNT} everyday words in 13 topics, from animals and food to school and feelings, each with a spoken example of how to say it. The voice is computer-generated. See <a href="/vocabulary/">all the words</a>.` },
  { q: 'Is there Hebrew?', a: 'Yes. The <a href="/he/">Hebrew site</a> has the games, the words with their translation and the textbook units.' },
  { q: 'Does it work offline?', a: 'Partly. After you have used the practice app once, it opens without internet with the words already played on this device. The games and most other pages need a connection.' },
];

/** The site-owner tags and the data about the site that index.html already carries: they must stay on "/". */
export function fromAppShell(root) {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const metas = [...html.matchAll(/<meta name="(?:msvalidate\.01|google-site-verification)"[^>]*>/g)].map((m) => `  ${m[0]}\n`).join('');
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1].replaceAll('%WORD_COUNT%', String(WORD_COUNT))));
  return { metas, ld: ld.filter((x) => ['WebApplication', 'Organization', 'WebSite'].includes(x['@type'])) };
}

export function homePage(ctx) {
  const shell = fromAppShell(ctx.root);
  return hubPage({
    lang: 'en', path: '/', title: HOME_TITLE, description: HOME_DESC, first: 'row',
    alternates: [['en', '/'], ['he', '/he/'], ['es', '/es/'], ['x-default', '/']],
    head: `${shell.metas}  <link rel="manifest" href="/manifest.webmanifest" />\n`,
    schemas: [...shell.ld, faqLd(HOME_FAQ)],
    body: homeBody({ ...ctx, lang: 'en', h1: esc('English games for kids'), sharePath: '/', shareTitle: 'English games for kids', wordCount: WORD_COUNT, faq: HOME_FAQ }),
  });
}

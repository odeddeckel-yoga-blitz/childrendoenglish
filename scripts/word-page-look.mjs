// The word page in the look of the hub (scripts/hub/) and the games: the same header with the logo, the same colors, type,
// buttons and picture cards. The texts, links, clips and counting names are those of the plain page (word-page-a.mjs).
// Order for a child on a phone: picture and "Hear", what the word means, the quick check, and after them the one big link.
// WORD_PAGE_LOOK is the one switch: a list of word ids, or 'all' for every word page.
// Tests: src/__tests__/wordPageLook.test.js (the page as built), e2e/word-page-look.spec.js (phone and laptop).
import { CSS, header, crumbs, say } from './hub/shell.mjs';
import { pic as drawing } from './hub/art.mjs';
import { preloads } from './hub/fonts.mjs';
import { TOPICS } from './hub/text.mjs';
import { thumbSet } from './build-thumbs.mjs';
import { boldWord, categoryNoun, categoryPhrase, categoryShort, creditHtml, definitionLine, esc, ICON, pickQuizRound } from './word-page-a.mjs';

export const WORD_PAGE_LOOK = 'all';
export const hasNewLook = (id, look = WORD_PAGE_LOOK) => look === 'all' || look.includes(id);

const F = 'Fredoka,"Fredoka F","Trebuchet MS",Arial,sans-serif';
// Only what the hub has no rule for. The marks for a right and a wrong tap have the colors of the games (public/games/sticker.css).
const LOOK_CSS = `
.wl{--ok:#17693a;--no:#a33a12;display:grid;gap:12px;margin-top:10px}
.wl .day{margin:0;background:var(--sky);grid-template-columns:minmax(0,230px) minmax(0,1fr)}
.wa-fig{margin:0}.wa-fig img{width:100%;height:auto;aspect-ratio:1;object-fit:cover;background:#fff;border:7px solid #fff;border-radius:24px;box-shadow:0 5px 12px rgba(24,32,58,.2);transform:rotate(-2deg)}
.wa-credit{font-size:14px;line-height:1.3;margin-top:10px;overflow-wrap:anywhere}
.wa-say{min-width:0}.wa-hear{gap:10px;width:100%;max-width:340px;min-height:66px;font-size:24px;padding:8px 16px;overflow-wrap:anywhere}.wa-hear.say-active{background:var(--sun);color:var(--ink)}
.wa-voice{display:block;max-width:340px;text-align:center;font-size:15px;margin:8px 0 0}
.wa-ipa{margin:10px 0 0}.wa-def{margin:2px 0 0;font-size:20px;line-height:1.35;font-weight:500}
.wa-gloss{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.wa-gloss.one{grid-template-columns:minmax(0,1fr)}
.wa-gl,.wa-ex,.wl-card{background:var(--card);border-radius:18px;padding:10px 16px;box-shadow:0 2px 0 var(--line);min-width:0}
.wa-gl b,.wa-ex b{display:block;font-weight:400;font-size:15px;color:var(--soft)}.wa-gl span{display:block;font:600 24px/1.2 ${F};overflow-wrap:anywhere}
.wa-ipa span,.wa-faq bdi{white-space:nowrap}
.wa-ex p{margin:0;font-size:19px}.wa-ex p strong{font-weight:600;font-family:${F}}
.mini-quiz{background:#ffe9a3;border-radius:24px;padding:16px}.mini-quiz h2{margin:0 0 12px;font-size:22px;text-align:center}
.mq-options{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.mq-opt{position:relative;border:5px solid #fff;border-radius:20px;padding:0;background:#fff;cursor:pointer;box-shadow:0 4px 0 rgba(24,32,58,.18)}.mq-opt img{width:100%;height:auto;aspect-ratio:1;object-fit:cover;border-radius:14px}
.mq-opt.mq-dim{opacity:.45}.mq-opt.mq-right{border-color:var(--ok)}.mq-opt.mq-no{border-color:var(--no)}.mq-opt.mq-no img{opacity:.45}.mq-opt.mq-wrong{animation:wl-shake .5s}
.mq-right::before,.mq-no::before{content:"";position:absolute;top:-10px;inset-inline-end:-8px;width:36px;height:36px;border-radius:50%;border:3px solid #fff;background:var(--ok);z-index:1}.mq-no::before{background:var(--no)}
.mq-right::after{content:"";position:absolute;top:-2px;inset-inline-end:4px;width:11px;height:18px;border:solid #fff;border-width:0 4px 4px 0;transform:rotate(45deg);z-index:2}
.mq-no::after{content:"\\00d7";position:absolute;top:-10px;inset-inline-end:-8px;width:36px;color:#fff;font:600 30px/35px ${F};text-align:center;z-index:2}
@keyframes wl-shake{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
.mq-note,.mq-yay{margin:12px 0 0;text-align:center;font:600 22px/1.2 ${F}}.mq-note{color:var(--no)}.mq-yay{color:var(--ok)}
.mq-cta,.wa-cta .btn{width:100%;min-height:66px;margin-top:12px}.wa-cta{text-align:center}.wa-cta .btn{gap:10px;margin:0}.wa-cta p{margin:10px 0 0;color:var(--soft)}
.wl:has(.mq-right) .wa-cta{display:none}
.wl-row{display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;margin:16px 0}
.w{text-decoration:none}.t b{overflow-wrap:anywhere}
.wl-more{display:grid;gap:12px}.wl-more>*{margin:0}.wl-more p{margin:0;overflow-wrap:anywhere}.wl-more h2{font-size:21px;margin:0 0 6px}.wl-more h3{font-size:18px;margin:12px 0 2px}.wl-more a{text-underline-offset:3px}
.about-word,.enrich-section{background:var(--card);border-radius:18px;padding:14px 16px;box-shadow:0 2px 0 var(--line)}.enrich-section ul{margin:0;padding-inline-start:22px}
.fun-fact{background:#c9efb8;border-radius:18px;padding:14px 16px}
.enrich-section .chip{border:0;background:var(--bg);min-height:0;padding:6px 14px;font-size:17px;cursor:auto}
.wl-foot{text-align:center;color:var(--soft);font-size:15px;padding:0 16px}.wl-foot a{display:inline-flex;align-items:center;min-height:44px;padding:0 4px}
@media(min-width:900px){.wl{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);grid-template-areas:"hero quiz" "gloss cta" "ex cta";gap:16px;align-items:start}.wl .day{grid-area:hero}.wa-gloss{grid-area:gloss}.wa-ex{grid-area:ex}.mini-quiz{grid-area:quiz}.wa-cta{grid-area:cta}.wl-more{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}}
@media(min-width:621px){.words{grid-template-columns:repeat(auto-fill,minmax(120px,1fr))}}
@media(max-width:620px){.wa-gl{padding:10px}.wa-gl span{font-size:clamp(17px,5.4vw,24px)}.wl .day{grid-template-columns:minmax(0,1fr);gap:6px;padding:14px}.wa-fig img{width:min(100%,180px);margin:auto}.wa-credit{text-align:center;margin-top:8px}.wa-ipa,.wa-def{text-align:center}.wa-hear,.wa-voice{max-width:none}.wa-voice{margin-top:6px}.wa-ipa{margin-top:4px}.mini-quiz{padding:12px}.mini-quiz h2{font-size:20px}}
@media(max-width:359px){.w{font-size:13.5px;padding-inline:2px}.wa-gl{padding:10px 6px}.wa-gl span{font-size:16px}}
@media(prefers-reduced-motion:reduce){.mq-opt.mq-wrong{animation:none}}
@media print{.mini-quiz,.wa-cta,.wa-hear,.wa-voice{display:none!important}}
`.trim();

// The hub's own parts that no word page has (cards of games, panels, "play on" row): their rules stay out of the 563 word pages.
const NOT_HERE = /\.(stk|games|g|new|two|pan|mini|six|shr|q|prose|back|back-h|back-r|b|lead|tag|alt|main)(?![\w-])|\[aria-(pressed|current)/;
export const hubCssFor = (css, notHere = NOT_HERE) => css.replace(/([^{}]+)\{([^{}]*)\}/g, (rule, sel, body) => {
  if (sel.trim().startsWith('@')) return rule;
  const keep = sel.split(',').filter((s) => !notHere.test(s));
  return keep.length ? `${keep.join(',')}{${body}}` : (sel.match(/^\s*/)[0]);
});
const HEAD = `
  <meta name="theme-color" content="#fff8e8" />
${preloads('en')}
  <style>
  ${hubCssFor(CSS).replace(/\n\s*(?=\n)/g, '')}
  ${LOOK_CSS.replace(/\n/g, '\n  ')}
  </style>`;

/** What the <head> gets after the title, description and structured data, which stay as they are. */
export const lookHead = () => HEAD;

const photo = (id, size, rest) => `<img src="/images/${id}.webp" ${thumbSet(id)} alt="" width="${size}" height="${size}" loading="lazy" ${rest}decoding="async">`;

/** The <body>. enrichment and faq are the blocks of the plain page; prev / next are neighbors in the category. */
export function buildWordPageLookBody({ word, categorySlug, categoryDisplayName, categoryNames, categoryWords, allWords, esGloss, audioFile, pic, prev, next, enrichment, faq }) {
  const noun = categoryNoun(categorySlug, categoryDisplayName);
  const phrase = categoryPhrase(categorySlug);
  const Phrase = phrase[0].toUpperCase() + phrase.slice(1);
  const list = `/vocabulary/${categorySlug}/`;
  const playHref = `/new-player?topic=${categorySlug}&utm_source=seo`;
  const name = (w) => esc(w.word[0].toUpperCase() + w.word.slice(1));
  const options = pickQuizRound(word, categoryWords, allWords).map((w) => `<button type="button" class="mq-opt" data-k="${w.id}" aria-label="picture option">${photo(w.id, 120, 'fetchpriority="low" ')}</button>`).join('\n');
  const more = categoryWords.filter((w) => w.id !== word.id).slice(0, 6);
  return `<body data-wv="a" data-pic="${pic}">
<a class="skip" href="#main">${say('en', 'skip')}</a>
<div class="wrap">
${header('en')}
<main id="main">
${crumbs('en', [['/', 'Home'], ['/vocabulary/', 'Vocabulary'], [list, esc(categoryDisplayName)], [null, esc(word.word)]])}
<h1>${esc(word.word)}</h1>
<div class="wl">
<section class="day"><figure class="wa-fig"><img src="/images/${word.id}.webp" alt="${esc(word.word)}" width="300" height="300" fetchpriority="high"><figcaption class="wa-credit">${creditHtml(word.id)}</figcaption></figure>
<div class="wa-say"><button type="button" class="btn wa-hear" data-say="/audio/${audioFile}">${ICON('volume-2')} Hear &ldquo;${esc(word.word)}&rdquo;</button>
<span class="wa-voice">computer voice</span>
<p class="wa-ipa"><span dir="ltr">${esc(word.phonetic)}</span> &middot; ${esc(word.partOfSpeech)}</p>
<p class="wa-def answer-first">${esc(definitionLine(word))}</p></div></section>
<div class="wa-gloss${esGloss ? '' : ' one'}"><div class="wa-gl"><b>Hebrew</b><span lang="he" dir="rtl">${esc(word.hebrewTranslation)}</span></div>${esGloss ? `<div class="wa-gl"><b>Spanish</b><span lang="es">${esc(esGloss)}</span></div>` : ''}</div>
<section class="mini-quiz" data-answer="${word.id}"><h2>Quick check: tap the picture of &ldquo;${esc(word.word)}&rdquo;</h2>
<div class="mq-options">
${options}
</div>
<div aria-live="polite"><p class="mq-note" hidden>Not this one. Try again.</p>
<div class="mq-result" hidden><p class="mq-yay">That&rsquo;s right!</p><a class="btn mq-cta" href="${playHref}&utm_medium=miniquiz&utm_content=vocab_word_a">Play more ${esc(noun)} words &rarr;</a></div></div></section>
<div class="wa-ex"><b>Example</b><p>${boldWord(word.exampleSentence, word.word)}</p></div>
<div class="wa-cta"><a class="btn" href="${playHref}&utm_medium=cta&utm_content=vocab_word_a">Practice ${esc(categoryShort(categoryDisplayName))} ${ICON('arrow-right')}</a><p>${categoryWords.length} ${esc(noun)} words &middot; free &middot; no sign-up</p></div>
</div>
<h2>More ${esc(noun)} words</h2>
<div class="words">${more.map((w) => `<a class="w" href="${list}${w.id}/">${photo(w.id, 128, '')}<b>${esc(w.word)}</b></a>`).join('\n')}</div>
<nav class="wl-row" aria-label="Browse ${esc(phrase)} words">${prev ? `<a class="share" href="${list}${prev.id}/">&larr; ${name(prev)}</a>` : ''}<a class="share" href="${list}">All ${esc(phrase)} words</a>${next ? `<a class="share" href="${list}${next.id}/">${name(next)} &rarr;</a>` : ''}</nav>
<div class="wl-more">
${enrichment.replace(/ style="[^"]*"/g, '').trim()}
${faq.replace('class="wa-faq"', 'class="wa-faq wl-card"').trim()}
</div>
<div class="links wl-row"><a href="/printable-flashcards/${categorySlug}/"><b>Printable ${esc(phrase)} flashcards</b></a><a href="${list}hebrew/"><b>${esc(Phrase)} words with Hebrew translations</b></a><a href="${list}spanish/"><b>${esc(Phrase)} words with Spanish translations</b></a></div>
<h2>Explore More Categories</h2>
<div class="topics">${Object.keys(TOPICS).filter((c) => c !== categorySlug).map((c) => `<a class="t" href="/vocabulary/${c}/"><span class="p">${drawing(TOPICS[c].art)}</span><span><b>${esc(categoryNames[c])}</b></span></a>`).join('\n')}</div>
</main>
</div>
<div class="wl-foot"><span dir="ltr">&copy; ${new Date().getFullYear()} Children Do English</span> &middot; <a href="/about/">About</a> &middot; <a href="/privacy/">Privacy</a> &middot; <a href="/terms/">Terms</a> &middot; <a href="/image-credits/">Image credits</a></div>
<script defer src="/vocab-quiz.js"></script>
</body>`;
}

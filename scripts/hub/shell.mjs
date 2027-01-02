// The look and the shared parts of the hub pages: home, /he/, /games/, the topic pages (owner's sample of 12-25).
// Plain HTML: everything is there in the first response; public/hub-first.js and public/hub.js add the grade, the row of
// games played on this device, the sounds and the filter. No emojis on these pages (src/__tests__/hub.test.js).
import { pic } from './art.mjs';
import { FACES, preloads } from './fonts.mjs';
import { T, TOPICS } from './text.mjs';
import { GAME_HUB, GRADE_GROUPS } from '../../src/data/gameHub.js';
import { gameOnTopic, topicPath } from '../../src/data/topicPages.js';
import { NAV } from '../../src/data/siteNav.js';

export const SITE = 'https://childrendoenglish.com';
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Hebrew text: every English or number run gets its own direction, so the line keeps its order. */
export const heb = (s) => esc(s).replace(/[A-Za-z0-9][A-Za-z0-9'!+.-]*(?: [A-Za-z0-9][A-Za-z0-9'!+.-]*)*/g, (m, at, all) => (/&[a-z]*$/.test(all.slice(0, at)) ? m : `<bdi dir="ltr">${m}</bdi>`));
export const say = (lang, key, vars = {}) => {
  const raw = T[lang][key];
  if (raw === undefined) throw new Error(`hub text: no "${key}" in ${lang}`);
  const out = Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), raw);
  return lang === 'he' ? heb(out) : esc(out);
};
/** The links for grown-ups: [address, name, one line]. */
say.adults = (lang, n) => T[lang].adults.map(([href, name, line]) => { const w = lang === 'he' ? heb : esc; return `<a href="${href}"><b>${w(name)}</b><small>${w(line.replace('{n}', n))}</small></a>`; }).join('');
export const topicName = (c, lang) => TOPICS[c][lang];

export const CSS = `${FACES}
:root{--ink:#18203a;--soft:#4a5270;--bg:#fff8e8;--card:#fff;--sun:#ffd23f;--sky:#bfe6ff;--line:#e6dcc4;color-scheme:light}
*{box-sizing:border-box}
.prose h3 a{display:inline-flex;align-items:center;min-height:44px}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font-family:Rubik,"Rubik F","Segoe UI",Arial,sans-serif;font-size:17px;line-height:1.45}
h1,h2,h3,.f,button,.btn{font-family:Fredoka,"Fredoka F","Trebuchet MS",Arial,sans-serif;font-weight:600}
a{color:inherit}svg{display:block;overflow:visible}img{display:block}
.wrap{max-width:1112px;margin:auto;padding:10px max(16px,env(safe-area-inset-right,0px)) 32px max(16px,env(safe-area-inset-left,0px))}
.skip{position:absolute;top:0;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.skip:focus{width:auto;height:auto;clip-path:none;background:var(--ink);color:#fff;padding:12px 18px;border-radius:0 0 12px 12px;z-index:9}
.hh{display:flex;align-items:center;gap:6px 18px;flex-wrap:wrap;min-height:56px}
.logo{font:600 22px Fredoka,"Fredoka F","Trebuchet MS",sans-serif;text-decoration:none;display:flex;align-items:center;gap:8px;margin-inline-end:auto;min-height:44px}.logo svg{width:34px;flex:none}
.site-head{display:flex;gap:4px;flex-wrap:wrap}.site-head a{font:600 17px Fredoka,"Fredoka F","Trebuchet MS",sans-serif;text-decoration:none;min-height:44px;min-width:44px;justify-content:center;padding:0 12px;border-radius:12px;display:inline-flex;align-items:center}.site-head a:hover{background:#ffefc2}
.lng{font:600 17px Fredoka,"Fredoka F",sans-serif;text-decoration:none;border:2px solid var(--ink);border-radius:99px;min-height:44px;padding:0 14px;display:inline-flex;align-items:center}
h1{font-size:clamp(32px,7vw,54px);line-height:1.05;margin:14px 0 6px;text-wrap:balance}
.lead{margin:0 0 16px;color:var(--soft);font-size:18px}
h2{font-size:28px;margin:34px 0 4px;line-height:1.15}h2+p{margin:0 0 14px;color:var(--soft)}
.chips{display:flex;gap:8px;flex-wrap:wrap}
.chip{border:2px solid var(--ink);background:var(--card);border-radius:99px;min-height:46px;padding:0 18px;font-size:18px;cursor:pointer;color:var(--ink);text-decoration:none;display:inline-flex;align-items:center;font-family:Fredoka,"Fredoka F","Trebuchet MS",Arial,sans-serif;font-weight:600}.chip[aria-pressed=true],.chip[aria-current=true]{background:var(--ink);color:#fff}
.day{margin-top:18px;background:var(--c);border-radius:26px;padding:20px;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:18px;align-items:center}
.day h2{margin:0;font-size:clamp(28px,5vw,42px)}.day h2+p{margin:6px 0 14px;font-size:19px;color:var(--ink)}
.tag{display:inline-block;background:var(--ink);color:#fff;border-radius:8px;padding:3px 10px;font:600 15px Fredoka,"Fredoka F","Trebuchet MS",sans-serif;margin-bottom:8px}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:56px;padding:6px 30px;border-radius:16px;background:var(--ink);color:#fff;text-decoration:none;text-align:center;line-height:1.15;font-size:22px;border:0;cursor:pointer;box-shadow:0 4px 0 rgba(24,32,58,.28)}.btn:active{transform:translateY(3px);box-shadow:none}
.btn.alt{background:var(--card);color:var(--ink)}
.stk{display:flex;justify-content:center;direction:ltr;width:100%}.stk img,.stk .d{width:34%;max-width:150px;height:auto;aspect-ratio:1;object-fit:cover;border:6px solid #fff;border-radius:20px;box-shadow:0 5px 12px rgba(24,32,58,.2);margin:0 -2.5%;background:var(--sky)}
.stk>:nth-child(1){transform:rotate(-8deg)}.stk>:nth-child(2){transform:translateY(-8px) rotate(3deg);z-index:1}.stk>:nth-child(3){transform:rotate(9deg)}.stk .d{padding:8px}
.games{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,236px),1fr));gap:14px}
.g{background:var(--c);border-radius:22px;text-decoration:none;padding:18px 14px 16px;display:flex;flex-direction:column;min-width:0;transition:transform .15s;color:var(--ink)}.g:hover{transform:translateY(-3px)}
.g .stk{height:104px;align-items:center;margin-bottom:8px}.g .stk img,.g .stk .d{width:37%;max-width:86px;border-width:5px;border-radius:16px;margin:0 -3.5%}
.new{align-self:flex-start;background:var(--sun);border-radius:8px;font:600 15px Fredoka,"Fredoka F","Trebuchet MS",sans-serif;padding:2px 9px;margin-bottom:-26px;z-index:2}.g h3{margin:0;font-size:23px;line-height:1.15;overflow-wrap:anywhere}.g p{margin:3px 0 0;font-size:16px}
.topics{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,190px),1fr));gap:12px}
.t{background:var(--card);border-radius:18px;text-decoration:none;padding:10px;display:flex;align-items:center;gap:10px;box-shadow:0 2px 0 var(--line);min-height:76px;min-width:0;color:var(--ink)}.t:hover{background:#fff3cf}
.t .p{width:54px;height:54px;flex:none;border-radius:14px;background:var(--sky);padding:5px}.t b{font:600 18px/1.1 Fredoka,"Fredoka F","Trebuchet MS",sans-serif;display:block}.t small{color:var(--soft);font-size:14px;display:block;line-height:1.3}.t>span:last-child{min-width:0}
.two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:14px;margin-top:34px}
.pan{background:var(--c);border-radius:24px;padding:20px;display:flex;flex-direction:column;align-items:flex-start}.pan h2{margin:0 0 4px}.pan h2+p{margin:0 0 14px;color:var(--ink)}.pan .btns{margin-top:auto;display:flex;gap:10px;flex-wrap:wrap}
.mini{display:flex;flex-wrap:wrap;gap:0 6px;margin:12px 0 0;font-size:16px}.mini a,.mini>span{min-height:44px;min-width:44px;justify-content:center;display:inline-flex;align-items:center;padding:0 5px}@media(max-width:480px){.six>span{flex-basis:100%;justify-content:flex-start}.six{column-gap:0}}
.words{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px}
.w{background:var(--card);border:0;border-radius:16px;padding:6px 6px 8px;font-size:18px;line-height:1.15;color:var(--ink);box-shadow:0 2px 0 var(--line);cursor:pointer;display:flex;flex-direction:column;align-items:center;min-width:0;min-height:44px}.w img{width:100%;height:auto;aspect-ratio:1;object-fit:cover;border-radius:11px;margin-bottom:4px}.w .s{width:30px;margin:auto}.w:hover{background:#fff3cf}.w.on{outline:4px solid var(--sun)}
.w b{font-weight:600;max-width:100%;overflow-wrap:anywhere}.w small{font:400 15px Rubik,"Rubik F",Arial,sans-serif;color:var(--soft)}
.crumb{font-size:16px;margin:8px 0 0}.crumb a{display:inline-flex;min-height:44px;min-width:44px;align-items:center}
.share{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:4px 18px;border:2px solid var(--ink);border-radius:14px;background:var(--card);text-decoration:none;font:600 17px Fredoka,"Fredoka F","Trebuchet MS",sans-serif}.share:hover{background:#fff3cf}.shr{margin:22px 0 0}
.links{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr));gap:4px 18px}.links a{padding:8px 0;min-height:44px;text-decoration:none;display:block}.links b{text-decoration:underline;text-underline-offset:3px;font-weight:500}.links small{display:block;font-size:15px;color:var(--soft)}
details.q{background:var(--card);border-radius:14px;margin:8px 0;padding:0 16px}details.q summary{cursor:pointer;min-height:48px;display:flex;align-items:center;font-weight:500}details.q summary::before{content:"+";font:600 24px Fredoka,"Fredoka F",Arial,sans-serif;margin-inline-end:12px}details.q[open] summary::before{content:"\\2013"}details.q p{margin:0 0 14px;color:var(--soft)}
.prose{max-width:720px}.prose p{margin:0 0 12px;color:var(--soft)}.prose h2,.prose h3{margin-top:26px}
.back{background:var(--card);border-radius:24px;padding:14px;margin:12px 0 4px;display:none}
[data-back] .back{display:block}[data-day] .day.main{display:none}
.back-h{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0 12px;margin:0 0 6px}.back-h p{margin:0;font-weight:500}.back-h button{border:0;background:none;color:var(--soft);font:400 16px Rubik,"Rubik F",Arial,sans-serif;text-decoration:underline;min-height:44px;padding:0 4px;cursor:pointer}
.back-r{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:10px}
.b{background:var(--c);border-radius:18px;padding:10px 14px;text-decoration:none;display:flex;align-items:center;gap:12px;min-height:72px;min-width:0}.b img,.b .d{width:52px;height:52px;flex:none;border-radius:12px;border:3px solid #fff;object-fit:cover;background:var(--sky)}.b small{display:block;font-size:15px;line-height:1.2}.b b{font:600 20px/1.1 Fredoka,"Fredoka F","Trebuchet MS",sans-serif}.b>span:last-child{min-width:0}
a:focus-visible,button:focus-visible,summary:focus-visible{outline:4px solid #1c6fb8;outline-offset:3px}
[hidden]{display:none!important}
@media(max-width:620px){.day{grid-template-columns:minmax(0,1fr);padding:16px;gap:12px}.day .stk{order:-1;max-width:300px;margin:auto;width:100%}.topics{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.t{padding:8px;gap:8px}.t .p{width:46px;height:46px}.t b{font-size:17px;overflow-wrap:anywhere}.games{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.g{padding:12px 10px}.g .stk{height:76px}.g .stk img,.g .stk .d{max-width:58px;border-width:4px;border-radius:12px}.g h3{font-size:19px}.g p{font-size:15px}.site-head{margin:0 -8px;order:3;width:calc(100% + 16px);justify-content:space-between;flex-wrap:nowrap}.site-head a{padding:0 8px;font-size:16px;white-space:nowrap}.words{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.w{font-size:clamp(14px,4.3vw,17px);padding:5px 4px 8px}.chips{gap:7px}.chip{padding:0 13px;font-size:16px}.logo{font-size:20px}h2{font-size:25px}}
@media(max-width:359px){.hh{gap:4px 6px}.logo{font-size:17px;gap:6px}.logo svg{width:28px}.lng{padding:0 10px;font-size:16px}.site-head a{padding:0 5px;font-size:15px}.t .p{width:36px;height:36px;padding:3px}.t b{font-size:15px}.t small{font-size:13px}.g h3{font-size:18px}.btn{padding:6px 20px;font-size:20px}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
@media print{.hh,.crawl-mesh,.back,.btn,.share{display:none!important}}
`.trim().replace(/\n/g, '\n  ');

const ui = (lang) => (lang === 'he' ? 'he' : 'en');
// the words and links of the header: one table with the app (src/data/siteNav.js). The Spanish pages in the look of the hub
// have no hub of their own: their games are on /es/primaria/ (used by the grammar pages), so they keep this header; the app's
// Spanish header (siteNav's es, the one of the Spanish pages) stays as it is.
const HUB_NAV = {
  ...NAV,
  es: { home: '/es/', links: [['/es/primaria/#games-h', 'navGames'], ['/es/fichas/', 'navSheets'], ['/printable-flashcards/spanish/', 'navCards'], ['/app?practice=mix&lang=es', 'navLearn']], other: ['/', 'en', 'English'] },
};
export function header(lang, alt) {
  const n = HUB_NAV[lang];
  const [href, l, name] = [alt || n.other[0], n.other[1], n.other[2]];
  return `<header class="hh"><a class="logo" href="${n.home}">${pic('talk')}<span lang="en" dir="ltr">Children Do English</span></a>`
    + `<nav class="site-head" aria-label="${say(lang, 'navLabel')}">${n.links.map(([h, k]) => `<a href="${esc(h)}">${say(lang, k)}</a>`).join('')}</nav>`
    + `<a class="lng" href="${href}" lang="${l}" hreflang="${l}">${name}</a></header>`;
}

/** One sticker: a small copy of our word photo, or one of our drawings. */
export const sticker = (k, lazy = true) => (k[0] === '@'
  ? `<span class="d">${pic(k.slice(1))}</span>`
  : `<img src="/thumbs/${k}.webp" alt="" width="256" height="256"${lazy ? ' loading="lazy"' : ''} decoding="async">`);
export const stickers = (pics, lazy) => `<div class="stk" aria-hidden="true">${pics.map((k) => sticker(k, lazy)).join('')}</div>`;

/** The address of a game in a language. */
export const gameHref = (id, lang) => `/games/${id}/${lang === 'he' ? '?lang=he' : ''}`;
const nameOf = (name, lang) => (lang === 'he' ? `<bdi lang="en" dir="ltr">${esc(name)}</bdi>` : esc(name));

/** A game card. topic: the game opened on that topic (gameTopics.js must allow it). */
export function gameCard(game, { lang = 'en', topic = null, pics, idsOf, cls = '', lazy = true, isNew = false } = {}) {
  const h = GAME_HUB[game.id];
  const href = topic ? gameOnTopic(game.id, topic, { lang, idsOf }) : gameHref(game.id, lang);
  if (!href) throw new Error(`hub: ${game.id} does not take the topic ${topic} (src/data/gameTopics.js)`);
  const title = topic ? `${nameOf(game.name, lang)}: ${ui(lang) === 'he' ? heb(topicName(topic, 'he')) : esc(topicName(topic, 'en'))}` : nameOf(game.name, lang);
  return `<a class="g${cls ? ` ${cls}` : ''}" style="--c:${h.color}" href="${esc(href)}" data-id="${game.id}" data-skill="${h.skill}">${isNew ? `<span class="new">${say(lang, 'isNew')}</span>` : ''}${stickers(pics || h.pics, lazy)}<h3>${title}</h3><p>${lang === 'he' ? heb(h.he) : esc(h.en)}</p></a>`;
}

/** The grade buttons a game is shown under: its true span (gameHub.js). For grade 3 and up that is the same as having a first level for that button. */
export const groupsOf = (id) => GRADE_GROUPS.filter(({ grades: [a, b = a] }) => { const [lo, hi] = GAME_HUB[id].grades; return a <= hi && b >= lo; }).map((g) => g.key);
export const gradeName = (g, lang) => (lang === 'he' ? `${g.he[0]} ${g.he[1]}` : esc(g.en));

export function topicTiles(counts, { lang = 'en', except = null } = {}) {
  return `<div class="topics">${Object.keys(TOPICS).filter((c) => c !== except && counts[c]).map((c) => `<a class="t" href="${topicPath(c, lang)}"><span class="p">${pic(TOPICS[c].art)}</span><span><b>${lang === 'he' ? heb(TOPICS[c].he) : esc(TOPICS[c].en)}</b><small>${say(lang, 'nWords', { n: counts[c] })}</small></span></a>`).join('')}</div>`;
}

export const practiceHref = (topic, lang = 'en') => `/app?practice=${topic}${lang === 'en' ? '' : `&lang=${lang}`}`;
/** Google's own share address: a plain link, no script of theirs. Counted under the share name the unit pages already use. */
export const classroomLink = (path, title, lang = 'en') => `<p class="shr"><a class="share" data-share="gc" href="https://classroom.google.com/share?url=${encodeURIComponent(SITE + path)}&amp;title=${encodeURIComponent(title)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(T[lang].classroom)} ${esc(T[lang].newTab)}">${say(lang, 'classroom')}</a></p>`;
export const pan = (color, h, p, btns, more = '', count = '') => `<section class="pan"${count ? ` data-h="${count}"` : ''} style="--c:${color}"><h2>${h}</h2><p>${p}</p>${more}<div class="btns">${btns.map(([href, text, alt]) => `<a class="btn${alt ? ' alt' : ''}" href="${esc(href)}">${text}</a>`).join('')}</div></section>`;
export const faqHtml = (pairs) => pairs.map((f) => `<details class="q"><summary>${f.q}</summary><p>${f.a}</p></details>`).join('\n');

/** A page of the site in the look of the hub. css: more styles for this page. writePage() in generate-seo-pages.js adds the counting script, the links row and the legal row. */
export function hubPage({ lang = 'en', path, title, description, alternates = [], schemas = [], head = '', body, altPath, first = '', image = '/og-image.png', css = '' }) {
  const url = SITE + path;
  return `<!DOCTYPE html>
<html lang="${lang}"${lang === 'he' ? ' dir="rtl"' : ''} data-hub="1">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="${url}" />
${alternates.map(([l, p]) => `  <link rel="alternate" hreflang="${l}" href="${SITE}${p}" />`).join('\n')}
  <link rel="icon" type="image/png" href="/favicon.png" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  <meta name="theme-color" content="#fff8e8" />
  <meta property="og:locale" content="${{ he: 'he_IL', es: 'es_ES' }[lang] || 'en_US'}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Children Do English" />
  <meta property="og:url" content="${url}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:image" content="${SITE}${image}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${SITE}${image}" />
${head}${preloads(lang)}
${first ? ['games/fit', 'games/go-on', 'word-mem', 'hub-first'].map((f) => `  <link rel="preload" as="script" href="/${f}.js" />\n`).join('') : ''}${schemas.map((s) => `  <script type="application/ld+json">${JSON.stringify(s).replace(/</g, '\\u003c')}</script>`).join('\n')}
  <style>
  ${CSS}${css}
  </style>
  <script defer src="/hub.js"></script>
</head>
<body>
<a class="skip" href="#main">${say(lang, 'skip')}</a>
<div class="wrap">
${header(lang, altPath)}
<main id="main" data-c-ignore>
${body}
</main>
</div>
</body>
</html>`;
}
export const crumbs = (lang, items) => `<nav class="crumb" aria-label="${say(lang, 'crumbLabel')}">${items.map(([href, text]) => (href ? `<a href="${href}">${text}</a> / ` : `<span aria-current="page">${text}</span>`)).join('')}</nav>`;
export const breadcrumbLd = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + p })) });
export const faqLd = (pairs) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: pairs.map((f) => ({ '@type': 'Question', name: f.q.replace(/<[^>]+>/g, ''), acceptedAnswer: { '@type': 'Answer', text: f.a.replace(/<[^>]+>/g, '') } })) });

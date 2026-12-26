// The two typefaces of the hub and of the practice screens (src/practice.css carries the same text; hub.test.js compares).
// swap: the first visit gets the real faces as soon as they are here. No jump: until then the phone's own Arial or Roboto is
// drawn at the width of our face (size-adjust, measured from the font files on 12-25), so lines break in the same places.
const LATIN = 'U+0000-00FF,U+2000-206F', HEBREW = 'U+0590-05FF,U+FB1D-FB4F';
const face = (family, weight, file, range) => `@font-face{font-family:${family};font-weight:${weight};font-display:swap;src:url(/fonts/${file}.woff2) format("woff2");unicode-range:${range}}`;
const stand = (family, local, range, size, up, down) => `@font-face{font-family:"${family} F";src:${local.map((l) => `local("${l}")`).join(',')};unicode-range:${range};size-adjust:${size}%;ascent-override:${(up / size * 1e4).toFixed(1)}%;descent-override:${(down / size * 1e4).toFixed(1)}%;line-gap-override:0%}`;
const BOLD = ['Arial Bold', 'Arial-BoldMT', 'Roboto Bold', 'Roboto-Bold'], PLAIN = ['Arial', 'ArialMT', 'Roboto', 'Roboto-Regular'];
export const FACES = [
  face('Fredoka', '500 600', 'fredoka-latin', LATIN), face('Fredoka', '500 600', 'fredoka-hebrew', HEBREW),
  face('Rubik', '400 500', 'rubik-latin', LATIN), face('Rubik', '400 500', 'rubik-hebrew', HEBREW),
  stand('Fredoka', BOLD, LATIN, 94.1, 0.974, 0.236), stand('Fredoka', BOLD, HEBREW, 100.6, 0.974, 0.236),
  stand('Rubik', PLAIN, LATIN, 103.8, 0.935, 0.25), stand('Rubik', PLAIN, HEBREW, 103.2, 0.935, 0.25),
].join('\n');
/** What the first screen shows: a Hebrew page has Hebrew text, and the site's and the games' names in Latin Fredoka. */
export const PRELOAD = { en: ['fredoka-latin', 'rubik-latin'], es: ['fredoka-latin', 'rubik-latin'], he: ['fredoka-hebrew', 'rubik-hebrew', 'fredoka-latin'] };
export const preloads = (lang) => PRELOAD[lang].map((f) => `  <link rel="preload" as="font" type="font/woff2" href="/fonts/${f}.woff2" crossorigin />`).join('\n');

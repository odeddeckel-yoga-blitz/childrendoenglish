// The first picture of the app (index.html): the look of the home page, written into the page itself by vite.config.js.
//   %START_CSS%   the hub's faces (hub/fonts.mjs) and src/start.css without its comments and line ends
//   %PIC:name%    one of our drawings (hub/art.mjs); %PLAY% and %GLOBE%: the two small signs of the start page
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FACES } from './hub/fonts.mjs';
import { pic } from './hub/art.mjs';

const sign = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const PLAY = sign('<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>');
const GLOBE = sign('<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>');

export const startCss = () => `${FACES}\n${readFileSync(join(import.meta.dirname, '../src/start.css'), 'utf8')}`.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, '');
export const startHtml = (html) => html.replace('%START_CSS%', startCss).replace(/%PIC:(\w+)%/g, (m, k) => pic(k)).replace('%PLAY%', PLAY).replace('%GLOBE%', GLOBE);

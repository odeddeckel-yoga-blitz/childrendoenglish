// /he/first-reading/: ten sound-it-out stories on one page (scripts/build-first-reading-page.mjs, public/first-reading.js).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { DECODABLE_READERS } from '../data/decodableReaders';
import { FIRST_READING_HOLD, FIRST_READING_PATH } from '../data/firstReadingUi';

const FILE = 'dist/he/first-reading/index.html';
const JS = readFileSync('public/first-reading.js', 'utf8');

describe('the runtime', () => {
  let played, doc;
  class FakeAudio { constructor(s) { this.src = s; played.push(this); } play() { return Promise.resolve(); } pause() { this.paused = true; } }
  const snt = (src, words) => `<span class="snt" data-src="${src}">${words}</span>`;
  const story = (id, body) => `<article class="fr" id="${id}">${body}<button data-play><span>listen</span></button></article>`;
  beforeEach(() => {
    played = [];
    document.body.innerHTML = `<section id="first-reading" data-t-play="listen" data-t-stop="stop"><button data-slow></button>
      ${story('one', snt('/s1', '<button class="w" data-w="/w1">cat</button><button class="w">the</button>') + snt('', 'no clip') + snt('/s2', ''))}${story('two', snt('/s3', ''))}</section>`;
    doc = document; vi.stubGlobal('Audio', FakeAudio); localStorage.clear();
    new Function(JS)();
  });
  afterEach(() => vi.unstubAllGlobals());
  const srcs = () => played.map((p) => p.src);

  it('a word plays its own clip; a word without one plays its sentence', () => {
    const [cat, the] = doc.querySelectorAll('.w');
    cat.click(); expect(cat.classList.contains('sel')).toBe(true);
    the.click(); expect(srcs()).toEqual(['/w1', '/s1']);
    expect(cat.classList.contains('sel')).toBe(false);
    expect(played[0].paused).toBe(true); // never two voices at once
  });

  it('a story plays line by line, skips a line without a clip, then the button is back to "listen"', () => {
    const b = doc.querySelector('#one [data-play]');
    b.click(); expect(b.textContent).toBe('stop');
    played[0].onended(); expect(srcs()).toEqual(['/s1', '/s2']);
    played[1].onended(); expect(b.textContent).toBe('listen');
    expect(doc.querySelector('.on')).toBeNull();
  });

  it('starting another story stops the first; a second tap stops', () => {
    const [a, b] = doc.querySelectorAll('[data-play]');
    a.click(); b.click();
    expect(a.textContent).toBe('listen'); expect(b.textContent).toBe('stop'); expect(played[0].paused).toBe(true);
    b.click(); expect(b.textContent).toBe('listen'); expect(played).toHaveLength(2);
  });

  it('slow is kept and used', () => {
    doc.querySelector('[data-slow]').click(); doc.querySelector('.w').click();
    expect(localStorage.getItem('cde_slow')).toBe('1'); expect(played[0].playbackRate).toBe(0.75);
  });
});

describe.runIf(existsSync(FILE))('the built page', () => {
  const d = existsSync(FILE) ? new JSDOM(readFileSync(FILE, 'utf8')).window.document : null;
  it('has every story once, every sentence with sound, and every sound file exists', () => {
    expect([...d.querySelectorAll('.fr')].map((x) => x.id).sort()).toEqual(DECODABLE_READERS.map((r) => r.slug).sort());
    const srcs = [...d.querySelectorAll('.snt')].map((s) => [s.textContent, s.getAttribute('data-src')]);
    expect(srcs.filter(([, s]) => !s)).toEqual([]);
    for (const s of [...srcs.map((x) => x[1]), ...[...d.querySelectorAll('[data-w]')].map((w) => w.getAttribute('data-w'))]) expect(existsSync(`public${s}`), s).toBe(true);
    for (const a of d.querySelectorAll('.levels a')) expect(d.querySelector(a.getAttribute('href'))).not.toBeNull();
  });
  it('is hidden from search and linked from nowhere while held', () => {
    expect(/noindex/.test(d.querySelector('meta[name="robots"]')?.content || '')).toBe(FIRST_READING_HOLD);
    for (const p of ['he', 'band-1/reading']) expect(readFileSync(`dist/${p}/index.html`, 'utf8').includes(`href="${FIRST_READING_PATH}"`)).toBe(!FIRST_READING_HOLD);
  });
});

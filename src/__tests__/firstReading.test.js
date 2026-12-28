// /he/first-reading/: ten sound-it-out stories on one page (scripts/build-first-reading-page.mjs, public/first-reading.js).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { DECODABLE_READERS, SIGHT_WORDS } from '../data/decodableReaders';
import { clipFile } from '../data/clipVersions.js';
import { buildFirstReadingPage } from '../../scripts/build-first-reading-page.mjs';
import { loadPhonicsUnits } from '../../scripts/verify-decodable.mjs';
import { sentenceAudio } from '../../scripts/sentence-audio.mjs';

const JS = readFileSync('public/first-reading.js', 'utf8');

describe('the runtime', () => {
  let played, doc;
  class FakeAudio { constructor(s) { this.src = s; played.push(this); } play() { return Promise.resolve(); } pause() { this.paused = true; } }
  const snt = (src, words) => `<span class="snt" data-src="${src}">${words}</span>`;
  const story = (id, body) => `<article class="fr" id="${id}">${body}<button data-play><span>listen</span></button></article>`;
  beforeEach(() => {
    played = [];
    document.body.innerHTML = `<section id="first-reading" data-t-play="listen" data-t-stop="stop"><button data-slow></button>
      ${story('one', snt('/s1', '<button class="fw" data-w="/w1">cat</button><button class="fw">the</button>') + snt('', 'no clip') + snt('/s2', ''))}${story('two', snt('/s3', ''))}</section>`;
    doc = document; vi.stubGlobal('Audio', FakeAudio); localStorage.clear();
    new Function(JS)();
  });
  afterEach(() => vi.unstubAllGlobals());
  const srcs = () => played.map((p) => p.src);

  it('a word plays its own clip; a word without one plays its sentence', () => {
    const [cat, the] = doc.querySelectorAll('.fw');
    cat.click(); expect(cat.classList.contains('sel')).toBe(true);
    the.click(); expect(srcs()).toEqual(['/w1', '/s1']);
    expect(cat.classList.contains('sel')).toBe(false);
    expect(played[0].paused).toBe(true); // never two voices at once
  });

  it('a story plays line by line, skips a line without a clip, then the button is back to "listen"', () => {
    const b = doc.querySelector('#one [data-play]');
    b.click(); expect(b.textContent).toBe('stop'); expect(b.className).toBe('playing');
    played[0].onended(); expect(srcs()).toEqual(['/s1', '/s2']);
    played[1].onended(); expect(b.textContent).toBe('listen'); expect(b.className).toBe('');
    expect(doc.querySelector('.on')).toBeNull();
  });

  it('starting another story stops the first; a second tap stops', () => {
    const [a, b] = doc.querySelectorAll('[data-play]');
    a.click(); b.click();
    expect(a.textContent).toBe('listen'); expect(b.textContent).toBe('stop'); expect(played[0].paused).toBe(true);
    b.click(); expect(b.textContent).toBe('listen'); expect(played).toHaveLength(2);
  });

  it('slow is kept and used, also in the middle of a story', () => {
    doc.querySelector('[data-slow]').click(); doc.querySelector('.fw').click();
    expect(localStorage.getItem('cde_slow')).toBe('1'); expect(played[0].playbackRate).toBe(0.75);
    doc.querySelector('[data-play]').click(); doc.querySelector('[data-slow]').click();
    expect(played[1].playbackRate).toBe(1); expect(localStorage.getItem('cde_slow')).toBe('0');
  });

  it('a recording that does not load ends the reading; one that was left does not end the next', () => {
    const [a, b] = doc.querySelectorAll('[data-play]');
    a.click(); const old = played[0].onerror; b.click(); old();
    expect(b.textContent).toBe('stop');
    played[1].onerror(); expect(b.textContent).toBe('listen'); expect(doc.querySelector('.on')).toBeNull();
  });
});

describe('the page as it is built', () => {
  let html = '', d;
  const dir = mkdtempSync(join(tmpdir(), 'cde-fr-'));
  const n = buildFirstReadingPage({ distDir: dir, writePage: (f, h) => { html = h; } });
  beforeEach(() => { d = new JSDOM(html).window.document; });

  it('has every story once, in the order of the Read It! sounds, and a way to each from the top', () => {
    expect(n).toBe(DECODABLE_READERS.length);
    const ids = [...d.querySelectorAll('.fr')].map((x) => x.id);
    expect([...ids].sort()).toEqual(DECODABLE_READERS.map((r) => r.slug).sort());
    const order = loadPhonicsUnits().map((u) => u.id);
    expect(ids.map((id) => DECODABLE_READERS.find((r) => r.slug === id).upTo)).toEqual(order);
    expect([...d.querySelectorAll('.chips a')].map((a) => a.getAttribute('href').slice(1))).toEqual(ids);
  });

  it('every sentence has its own recording; a word of the sound has one too, at the address of its last version', () => {
    const file = (s) => `public${s.split('?')[0]}`;
    const lines = [...d.querySelectorAll('.snt')];
    expect(lines.map((s) => s.textContent)).toEqual([...d.querySelectorAll('.fr')].flatMap((f) => DECODABLE_READERS.find((r) => r.slug === f.id).text));
    for (const s of lines) expect(s.getAttribute('data-src'), s.textContent).toBe(sentenceAudio(s.textContent));
    const words = [...d.querySelectorAll('[data-w]')];
    expect(words.length).toBeGreaterThan(100);
    for (const w of words) expect(w.getAttribute('data-w')).toBe(`/audio/${clipFile(`cvc/${w.textContent.toLowerCase().replace(/[^a-z]/g, '')}`)}`);
    expect([...lines.map((s) => s.getAttribute('data-src')), ...words.map((w) => w.getAttribute('data-w'))].filter((s) => !existsSync(file(s)))).toEqual([]);
    // a word without a recording is one of the few to know by heart, never a word the story is about
    const silent = new Set([...d.querySelectorAll('.fw:not([data-w])')].map((w) => w.textContent.toLowerCase().replace(/[^a-z]/g, '')));
    expect([...silent].filter((w) => !SIGHT_WORDS.some((s) => s.toLowerCase() === w))).toEqual([]);
  });

  it('says it is a computer voice, and the sheet to print has every story', () => {
    expect(html).toContain('קול ממוחשב'); expect(html).not.toMatch(/native|שפת אם/i);
    expect(d.querySelector('[data-print]')).not.toBeNull();
    expect([...d.querySelectorAll('.fr-print h2')].map((h) => h.textContent)).toEqual([...d.querySelectorAll('.fr h2')].map((h) => h.textContent));
  });

  it('every English run stands in its own left-to-right element', () => {
    const walk = d.createTreeWalker(d.querySelector('main'), 4), bad = [];
    while (walk.nextNode()) if (/[A-Za-z]/.test(walk.currentNode.data) && walk.currentNode.parentElement.closest('[dir]').dir !== 'ltr' && !walk.currentNode.parentElement.closest('style')) bad.push(walk.currentNode.data);
    expect(bad).toEqual([]);
  });
});

// 12-22: what may compete with the first view. The home page preloaded the 512 px favicon (24 KB) that nothing on it
// shows; the word page's quiz photos downloaded alongside the main photo.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { WORDS } from '../data/words.js';
import { buildWordPageABody } from '../../scripts/word-page-a.mjs';

describe('first load', () => {
  it('home page preloads no image that the page does not show', () => {
    const html = readFileSync(join(process.cwd(), 'index.html'), 'utf8');
    const preloads = [...html.matchAll(/<link rel="preload"[^>]*as="image"[^>]*>/g)].map((m) => m[0].match(/href="([^"]+)"/)[1]);
    expect(preloads.filter((u) => !html.includes(`<img src="${u}"`))).toEqual([]);
  });

  it('word page: the main photo is the only one that asks for priority; the quiz photos are lazy and low', () => {
    const word = WORDS.find((w) => w.id === 'ant');
    const animals = WORDS.filter((w) => w.category === 'animals');
    const html = buildWordPageABody({ word, categorySlug: 'animals', categoryDisplayName: 'Animals', categoryWords: animals, allWords: WORDS, esGloss: 'hormiga', audioFile: 'ant.mp3', pic: 'photo', below: {} });
    const imgs = [...html.matchAll(/<img [^>]*>/g)].map((m) => m[0]);
    expect(imgs.filter((i) => i.includes('fetchpriority="high"'))).toHaveLength(1);
    const quiz = [...html.matchAll(/class="mq-opt"[^>]*>(<img [^>]*>)/g)].map((m) => m[1]);
    expect(quiz).toHaveLength(3);
    for (const i of quiz) { expect(i).toContain('loading="lazy"'); expect(i).toContain('fetchpriority="low"'); }
  });
});

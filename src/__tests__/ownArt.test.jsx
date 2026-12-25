// No emoji pictures (owner 12-25): every word picture is a photo or our own drawing, and so are the player pictures.
// Feelings are answers in the same question, so any two of them must differ clearly at the size a phone shows (90 px).
import { describe, it, expect, vi, beforeAll } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Buffer } from 'node:buffer';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { WORDS } from '../data/words';
import { AVATARS, avatarOf, avatarSrc, avatarName } from '../utils/avatars';
import { WORD_ART, GAME_EXTRA, FEELINGS as FACES, SECOND } from '../../scripts/art/words.mjs';
import { AVATARS as AVATAR_ART } from '../../scripts/art/avatars.mjs';
import { svg } from '../../scripts/draw-own-art.mjs';
import PlayerCreate from '../components/PlayerCreate';
import PlayerManage from '../components/PlayerManage';
import PlayerSelect from '../components/PlayerSelect';

const SRC = JSON.parse(readFileSync('scripts/IMAGE_SOURCES.json', 'utf8'));
const FEELINGS = { ...FACES, quiet: SECOND.quiet };
const EMOJI = /\p{Extended_Pictographic}/u;

/** Small pictures as numbers, compared by colour and by light and dark: 0 = the same picture. */
let small;
const SIDE = 24;
const apart = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };
beforeAll(async () => {
  const { default: sharp } = await import('sharp');
  const px = async (body) => sharp(Buffer.from(svg(body, 90))).resize(SIDE, SIDE).removeAlpha().raw().toBuffer();
  small = Object.fromEntries(await Promise.all(Object.entries({ ...FEELINGS, ...GAME_EXTRA }).map(async ([k, v]) => [k, await px(v)])));
  small.happyAgain = await px(FEELINGS.happy.replaceAll('#ec4a48', '#e84a50'));
}, 30000);

describe('word pictures', () => {
  it('none comes from an emoji set, and each of our drawings is on file as "own"', async () => {
    expect(WORDS.filter((w) => /emoji/.test(SRC[w.id]?.source || '')).map((w) => w.id)).toEqual([]);
    const { default: sharp } = await import('sharp');
    for (const id of Object.keys(WORD_ART)) {
      expect(SRC[id], id).toEqual({ source: 'own', licence: 'own work' });
      expect(WORDS.some((w) => w.id === id), id).toBe(true);
      expect(await sharp(`public/images/${id}.webp`).metadata(), id).toMatchObject({ width: 512, height: 512 });
    }
  });
  it('the files are the drawings (run node scripts/draw-own-art.mjs after a change)', async () => {
    const { default: sharp } = await import('sharp');
    const px = (x) => sharp(x).resize(32, 32).removeAlpha().raw().toBuffer();
    for (const [id, body] of Object.entries(WORD_ART)) expect(apart(await px(`public/images/${id}.webp`), await px(Buffer.from(svg(body)))), id).toBeLessThan(4);
    for (const [id, body] of Object.entries(AVATAR_ART)) expect(readFileSync(`public/images/avatars/${id}.svg`, 'utf8').trim(), id).toBe(svg(body, 100));
  });
  it('any two feelings differ clearly at 90 px', () => {
    const ids = Object.keys({ ...FEELINGS, ...GAME_EXTRA });
    const close = ids.flatMap((a, i) => ids.slice(i + 1).map((b) => [a, b, Math.round(apart(small[a], small[b]))])).filter(([, , d]) => d < 25);
    expect(close).toEqual([]);
    expect(apart(small.happy, small.happyAgain)).toBeLessThan(25); // two nearly equal pictures would be caught
  });
});

describe('player pictures', () => {
  it('twelve drawings, one for each sign a saved player can have', () => {
    expect(AVATARS.map((a) => a.id).sort()).toEqual(Object.keys(AVATAR_ART).sort());
    for (const a of AVATARS) { expect(existsSync(`public${avatarSrc(a.was)}`), a.id).toBe(true); expect(avatarOf(a.was).id).toBe(a.id); expect(a.en && a.he && a.es).toBeTruthy(); }
    expect(avatarOf('\u{1F98A}').id).toBe('fox'); expect(avatarOf('\u{1F3B5}').id).toBe('note'); // written out: the old signs must never move
    for (const odd of ['⭐', '', undefined, null, 'x']) expect(avatarOf(odd).id, String(odd)).toBe('star');
    expect(avatarName('\u{1F98A}', 'he')).toBe('שועל');
  });
  it('the screens show drawings and no emoji; a tap saves the choice', () => {
    const create = vi.fn();
    const { container, unmount } = render(<PlayerCreate onCreatePlayer={create} onBack={() => {}} first />);
    expect(container.textContent).not.toMatch(EMOJI);
    expect(container.querySelectorAll('img[src^="/images/avatars/"]')).toHaveLength(12);
    fireEvent.click(screen.getByLabelText('Select panda avatar'));
    fireEvent.click(screen.getByText('Start playing'));
    expect(create.mock.calls[0][1]).toBe('\u{1F43C}');
    unmount();
    const players = [{ id: 'a', name: 'Dana', avatar: '\u{1F438}', canRead: true }, { id: 'b', name: 'Noa', avatar: '⭐', canRead: true }];
    for (const el of [<PlayerSelect key="s" players={players} activePlayerId="a" onSelectPlayer={() => {}} onManage={() => {}} onAddPlayer={() => {}} />, <PlayerManage key="m" players={players} onUpdatePlayer={() => {}} onBack={() => {}} />]) {
      const r = render(el);
      expect(r.container.textContent).not.toMatch(EMOJI);
      expect([...r.container.querySelectorAll('img')].map((i) => i.getAttribute('src')).slice(0, 2)).toEqual(['/images/avatars/frog.svg', '/images/avatars/star.svg']);
      r.unmount();
    }
  });
  it('no component draws an emoji', () => {
    const code = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '').replace(/['"]⭐['"]/g, '');
    const bad = readdirSync('src/components').filter((f) => EMOJI.test(code(readFileSync(`src/components/${f}`, 'utf8'))));
    expect(bad).toEqual([]);
  });
});

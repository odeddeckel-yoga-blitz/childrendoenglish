// llms.txt is what answer engines quote. It once described an older site for weeks: another number of steps, the practice app
// at the home address. Every step count, game count, topic count and address in it must be the one in the data.
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { llmsFacts, llmsTxt, llmsFullHead, llmsProblems, llmsMissing } from '../../scripts/build-llms.mjs';
import { SPOTLIGHT_GAMES, HUB_ONLY_GAMES } from '../data/arcadeGames';
import { CATEGORIES } from '../data/words';
import { LADDER, BONUS } from '../utils/learningCycle';

const f = llmsFacts(), txt = llmsTxt(f), head = llmsFullHead(f).join('\n');
const GAMES = [...SPOTLIGHT_GAMES, ...HUB_ONLY_GAMES];

describe('llms.txt and llms-full.txt', () => {
  it('say what the data says: steps, games, topics, addresses', () => {
    expect(llmsProblems(txt, f)).toEqual([]); expect(llmsMissing(txt, f)).toEqual([]); expect(llmsProblems(head, f)).toEqual([]);
    expect(txt).toContain(`${LADDER.length} steps`); expect(txt).toContain(`${BONUS.length} optional bonus steps`);
    expect(txt).toContain(`The site has ${GAMES.length} games.`); expect(head).toContain(`${GAMES.length} English games`);
    expect(f.topics).toHaveLength(CATEGORIES.length);
    expect(txt).toMatch(/\[Practice app\]\(https:\/\/childrendoenglish\.com\/app\)/);
  });
  it('one line for each game: what it practises, for which ages, free and without sign-up; each address is a game', () => {
    for (const { id, name } of GAMES) {
      const line = txt.split('\n').filter((l) => l.startsWith(`- [${name}](https://childrendoenglish.com/games/${id}/): practises `));
      expect(line, name).toHaveLength(1);
      expect(line[0]).toMatch(/\. Ages \d+-\d+, .+\. Free, no sign-up\.$/);
      expect(existsSync(`public/games/${id}/index.html`), id).toBe(true);
    }
  });
  it('plain words: a computer voice, no praise, no old terms', () => {
    expect(txt).toContain('a computer voice'); expect(head).toContain('a computer voice');
    for (const t of [txt, head]) expect(t).not.toMatch(/arcade|ladder|native|best|amazing|fun\b|award|proven|loved|!(?!\])/i);
  });
  it('a wrong count or address is found', () => {
    const wrong = (a, b) => { const t = txt.replace(a, b); expect(t, String(a)).not.toBe(txt); return llmsProblems(t, f).join(' | '); };
    expect(wrong(`${LADDER.length} steps`, 'an 11-step ladder')).toContain('11-step');
    expect(wrong(`${LADDER.length} steps`, 'eleven steps')).toContain('eleven steps');
    expect(wrong(`${BONUS.length} optional bonus steps`, '9 optional bonus steps')).toContain('9 optional bonus steps');
    expect(wrong(`The site has ${GAMES.length} games`, 'The site has 19 free arcade games')).toContain('19 free arcade games');
    const [an] = f.topics;
    expect(wrong(`${an.path}): ${an.words} words, ${an.games} games`, `${an.path}): ${an.words} words, ${an.games + 1} games`)).toContain(`(${an.name})`);
    expect(wrong('(https://childrendoenglish.com/app)', '(https://childrendoenglish.com/)')).toContain('not at /app');
    expect(wrong('/games/word-zapper/', '/games/zapper/')).toContain('/games/zapper/');
    expect(llmsMissing(txt.replace(/^- \[Word Memory\].*\n/m, ''), f)).toEqual(['Word Memory: not listed at /games/word-memory/']);
    expect(llmsProblems(txt, f, (p) => p !== '/teachers/')).toEqual(['/teachers/: no such page']);
  });
  it('the end of the build checks the finished files, with every address', () => {
    expect(JSON.parse(readFileSync('package.json', 'utf8')).scripts.postbuild).toContain('node scripts/build-llms.mjs --check=dist && ');
  });
});

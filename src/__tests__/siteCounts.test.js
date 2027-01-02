// The practice app went from 11 steps to 5 and the pages, the guides and the app went on saying 11. No text may name another
// number of practice steps or of games than the data; the build runs the same check on every built page.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { countProblems, pageText, appProblems, verdict, WAITING, DATA } from '../../scripts/validate-counts.mjs';
import { STEP_COUNT } from '../data/stepCount';
import { LADDER } from '../utils/learningCycle';
import { t } from '../utils/i18n';

const ok = (s) => expect(countProblems(s), s).toEqual([]);
const no = (s) => expect(countProblems(s).length, s).toBeGreaterThan(0);

describe('numbers of steps and games in the texts', () => {
  it('STEP_COUNT is the ladder, and the first page and the landing screen are filled from it', () => {
    expect(STEP_COUNT).toBe(LADDER.length); expect(DATA.steps).toBe(STEP_COUNT);
    const html = readFileSync('index.html', 'utf8');
    expect(html.match(/%STEP_COUNT%-step/gi)).toHaveLength(2);
    expect(readFileSync('vite.config.js', 'utf8')).toContain("replaceAll('%STEP_COUNT%', String(STEP_COUNT))");
    expect(t('landingStatsModes', 'en', { steps: STEP_COUNT })).toBe(`${STEP_COUNT}-Step Ladder`);
  });
  it('the texts of the app and its first page say what the data says', () => {
    expect(verdict(appProblems(), WAITING, (p) => p.startsWith('app texts'))).toEqual([]);
    ok(pageText(readFileSync('index.html', 'utf8')));
  });
  it('only Spanish places may still wait', () => { expect(WAITING.filter((p) => !/^es\/|^app texts es$/.test(p))).toEqual([]); });
  it('finds a wrong number of steps in English, Hebrew and Spanish', () => {
    no('Every group of 10 words climbs an 11-step practice ladder.'); no('560+ Words 13 Categories 11-Step Ladder'); no('A ladder of eleven steps.');
    no('כל קבוצה של 10 מילים עוברת סולם תרגול בן 11 שלבים.'); no('כל מילה עוברת שישה שלבים של תרגול.'); no('סולם 11 שלבים'); no('מה שמייחד את האתר הוא סולם התרגול בן 11 השלבים.');
    no('Una escalera de 11 pasos.'); no('Cada grupo de 10 palabras tiene once pasos.'); no(`The practice has ${DATA.bonus + 1} bonus steps.`);
  });
  it('finds a wrong number in a figure with its label below it', () => {
    const figure = (n) => pageText(`<div class="stat"><div class="stat-num">${n}</div><div class="stat-label">pasos de práctica</div></div>`);
    no(figure(11)); ok(figure(DATA.steps));
  });
  it('finds a wrong number of games', () => {
    no('There are 19 free arcade games and a live Class Battle.'); no('All 18 games are free.'); no('Five quick games with pictures.');
    no('יש 19 משחקי ארקייד בחינם.'); no('Hay 19 juegos gratis.');
  });
  it('accepts the right numbers, and numbers that count something else', () => {
    ok(`Each group of 10 words climbs a ${DATA.steps}-step practice ladder. ${DATA.bonus} optional bonus steps for more practice.`); ok(`There are ${DATA.games} free games.`); ok(`יש ${DATA.games} משחקים בחינם.`);
    ok('How the five steps work: a ladder'); ok('Phonics for new readers in three steps.'); ok('It has 11,674 steps! Every year there is a race.');
    ok('23 קטעי קריאה קצרים, ב-5 שלבים'); ok('73 words, 11 games.'); ok('Listening\n5 games'); ok('הבנת הנשמע\n5 משחקים'); ok('It became a sport at the Tokyo 2020 Games.'); ok('He won three marbles in the game.');
  });
  it('a wrong page is reported, a waiting page only for its 11 steps, and a waiting page that is right by now too', () => {
    const eleven = '"11 pasos" of practice, the data has 5: …';
    expect(verdict([['about/index.html', 'x']], [])).toEqual(['about/index.html: x']);
    expect(verdict([['es/index.html', eleven]], ['es/index.html'])).toEqual([]);
    expect(verdict([['es/index.html', eleven], ['es/index.html', '"19 juegos", the data has 20']], ['es/index.html'])).toEqual(['es/index.html: "19 juegos", the data has 20']);
    expect(verdict([], ['es/index.html'])[0]).toContain('take it off the waiting list');
  });
  it('is part of the build', () => { expect(JSON.parse(readFileSync('package.json', 'utf8')).scripts.postbuild).toContain('node scripts/validate-counts.mjs dist && '); });
});

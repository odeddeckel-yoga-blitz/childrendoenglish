// Full review 11-26 (audit-cde): 7 fun facts were health claims or myths and went into llms-full.txt.
// Owner rule: no health claims. This guards the data against those and similar patterns.
import { describe, it, expect } from 'vitest';
import { ENRICHMENTS } from '../data/word-enrichments.js';
import { getWordById } from '../data/words.js';

const BAD = [
  [/hours of sleep/i, 'sleep-need health claim'],
  [/your heart beats faster|heart is about the size of a small car/i, 'body-reaction claim / whale-heart myth'],
  [/before it needs to be washed/i, 'hygiene claim'],
  [/20% of the world.s oxygen/i, 'Amazon oxygen myth'],
  [/Marco Polo/i, 'spaghetti myth'],
  [/longer than the Great Wall/i, 'Dingo Fence vs Great Wall error'],
  [/brain (actually )?cleans itself/i, 'brain-cleaning health claim'],
  [/\b(cures?|treats?|prevents?) (a |the )?(disease|illness|cancer|cold|flu)\b/i, 'medical claim'],
];

const facts = Object.entries(ENRICHMENTS).map(([k, v]) => [k, v && v.funFact]).filter(([, f]) => typeof f === 'string');

describe('word fun facts', () => {
  it('has the expected number of facts', () => { expect(facts.length).toBeGreaterThan(300); });
  it.each(BAD)('no fact matches %s (%s)', (re) => {
    const hit = facts.filter(([, f]) => re.test(f)).map(([k]) => k);
    expect(hit).toEqual([]);
  });
});

// 12-22 review: all 339 facts and 563 definitions were read; 210 facts held a false, outdated or unsupported claim. These are the
// false ones a rewrite from memory (or an old copy) is most likely to bring back.
const FALSE_FACTS = [
  ['lion', /love the water/i], ['rocket', /Saturn V.*still the most powerful/i], ['airplane', /largest airplane ever built/i],
  ['goal', /referee accidentally scored/i], ['paint_verb', /Mona Lisa|lying on his back|sides of your brain/i], ['paintbrush', /lying on his back/i],
  ['orange_color', /only color/i], ['eight', /octopuses both have eight legs/i], ['duck', /does not echo/i], ['lemon', /more sugar than strawberries/i],
  ['shark', /vending machines/i], ['island', /most islands of any country/i], ['moon', /no water/i], ['magnet', /most powerful magnet/i],
  ['whistle', /mango/i], ['trophy', /taller than most 5-year-olds/i], ['fifty', /fiftieth birthday/i], ['million', /100 billion neurons|per cubic millimeter/i],
  ['cookie', /invented by accident/i], ['hundred', /organized into groups of 100/i], ['bowling', /In Japan/i], ['robot', /most of any country/i],
  ['eye', /36,000 pieces/i], ['worried', /85%/], ['tree', /oxygen for four people/i], ['sweater', /jump into/i], ['taxi', /electric sports cars/i],
  ['cucumber', /20 degrees cooler/i], ['bubbles', /food dye/i], ['fox', /only members of the dog family/i], ['tomato', /In 1978/],
];
describe('fun facts and definitions known to be false stay out', () => {
  it.each(FALSE_FACTS)('%s: %s', (id, re) => {
    expect(ENRICHMENTS[id].funFact).toBeTruthy();
    expect(ENRICHMENTS[id].funFact).not.toMatch(re);
  });
  it('no "most expensive … ever" or "world record" padding (it goes out of date and nobody can check it)', () => {
    const checked = ['paint_verb', 'sheep', 'bubbles', 'teddy']; // each looked up 12-22
    expect(facts.filter(([k, f]) => !checked.includes(k) && /most expensive|world record/i.test(f)).map(([k]) => k)).toEqual([]);
  });
  it('definitions agree with biology and with their own picture', () => {
    const def = (id) => getWordById(id).definition;
    expect(def('mushroom')).not.toMatch(/plant/i);            // a fungus
    expect(def('goose')).not.toMatch(/white/i);               // the photo is a grey goose
    expect(def('flamingo')).not.toMatch(/pink bird/i);        // the photo shows white birds with pink legs
    expect(def('paint_verb')).toMatch(/color on/i);           // לצבוע = to put colour on something, not only "make a picture"
    expect(getWordById('octopus').exampleSentence).toBe('An octopus has eight arms.'); // arms, not tentacles (this sentence has its audio clip)
  });
});

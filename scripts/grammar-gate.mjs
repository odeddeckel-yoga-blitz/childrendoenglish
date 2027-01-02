// One right answer in every round of the grammar games (public/games/<slug>/items.js) and in every item of their worksheets.
// Run by src/__tests__/grammarItems.test.js over thousands of dealt rounds.
//
// The sentences are hand-written. This gate does not trust their answers: it works out the right answer of every round from
// its OWN lexicons below (subjects with person / number / gender, verb forms, what our drawings show) and fails when
//   · the answer is not the one worked out, or another one on the screen is ALSO right in some reading (a dog can be "he" or
//     "it", "next to" is also true of "between", "in bed" and "on the bed", "sit in a chair");
//   · a present-simple habit ("every day") has no "now": "Every day I walked to school" is a past habit, right too;
//   · two answers are near-synonyms (next to / beside, under / below, on / at);
//   · the form gives it away (a capital on one answer only, the answer already in the sentence);
//   · the sentence shown after a wrong tap (why) is itself wrong, or does not have the tapped word.
// A subject, verb or piece of furniture missing from the lexicons is a FAIL, never a pass: add it here on purpose.

// ---------- lexicons ----------
// Noun phrases: p = person, n = sg | pl, g = m | f | n (thing) | amb (an animal or a job: "he", "she" or "it" all heard).
const NP = {
  i: { p: 1, n: 'sg' }, me: { p: 1, n: 'sg' }, you: { p: 2, n: 'any' },
  he: { p: 3, n: 'sg', g: 'm' }, she: { p: 3, n: 'sg', g: 'f' }, it: { p: 3, n: 'sg', g: 'n' },
  we: { p: 1, n: 'pl' }, they: { p: 3, n: 'pl' },
  tom: { p: 3, n: 'sg', g: 'm' }, dan: { p: 3, n: 'sg', g: 'm' }, sam: { p: 3, n: 'sg', g: 'amb' },
  anna: { p: 3, n: 'sg', g: 'f' }, lily: { p: 3, n: 'sg', g: 'f' },
  'my mom': { p: 3, n: 'sg', g: 'f' }, 'my dad': { p: 3, n: 'sg', g: 'm' },
  'my grandma': { p: 3, n: 'sg', g: 'f' }, 'my grandpa': { p: 3, n: 'sg', g: 'm' },
  'my brother': { p: 3, n: 'sg', g: 'm' }, 'my sister': { p: 3, n: 'sg', g: 'f' },
  'the boy': { p: 3, n: 'sg', g: 'm' }, 'the girl': { p: 3, n: 'sg', g: 'f' },
  'the teacher': { p: 3, n: 'sg', g: 'amb' }, 'my friend': { p: 3, n: 'sg', g: 'amb' },
  'the ball': { p: 3, n: 'sg', g: 'n' }, 'the book': { p: 3, n: 'sg', g: 'n' }, 'the kite': { p: 3, n: 'sg', g: 'n' },
  'the cake': { p: 3, n: 'sg', g: 'n' }, 'the bus': { p: 3, n: 'sg', g: 'n' }, 'the film': { p: 3, n: 'sg', g: 'n' },
  'the sky': { p: 3, n: 'sg', g: 'n' }, 'the box': { p: 3, n: 'sg', g: 'n' }, 'the window': { p: 3, n: 'sg', g: 'n' },
  'the bike': { p: 3, n: 'sg', g: 'n' }, 'the song': { p: 3, n: 'sg', g: 'n' }, 'the pizza': { p: 3, n: 'sg', g: 'n' },
  'the game': { p: 3, n: 'sg', g: 'n' }, 'the soup': { p: 3, n: 'sg', g: 'n' }, 'the door': { p: 3, n: 'sg', g: 'n' },
  'the cat': { p: 3, n: 'sg', g: 'amb' }, 'the dog': { p: 3, n: 'sg', g: 'amb' }, 'the frog': { p: 3, n: 'sg', g: 'amb' },
  'the horse': { p: 3, n: 'sg', g: 'amb' },
  'the apples': { p: 3, n: 'pl' }, 'the bananas': { p: 3, n: 'pl' }, 'the kids': { p: 3, n: 'pl' },
  'the children': { p: 3, n: 'pl' }, 'the girls': { p: 3, n: 'pl' }, 'the boys': { p: 3, n: 'pl' },
  'my friends': { p: 3, n: 'pl' }, 'the books': { p: 3, n: 'pl' }, 'the cats': { p: 3, n: 'pl' },
  'the dogs': { p: 3, n: 'pl' }, 'the shoes': { p: 3, n: 'pl' }, 'the flowers': { p: 3, n: 'pl' },
  'the balls': { p: 3, n: 'pl' }, 'my parents': { p: 3, n: 'pl' }, 'the birds': { p: 3, n: 'pl' },
  'tom and anna': { p: 3, n: 'pl' }, 'anna and lily': { p: 3, n: 'pl' }, 'tom and dan': { p: 3, n: 'pl' },
  'my mom and dad': { p: 3, n: 'pl' }, 'the cat and the dog': { p: 3, n: 'pl' },
  'tom and i': { p: 1, n: 'pl' }, 'anna and i': { p: 1, n: 'pl' }, 'my brother and i': { p: 1, n: 'pl' },
  'anna and me': { p: 1, n: 'pl' }, 'tom and me': { p: 1, n: 'pl' }, 'lily and me': { p: 1, n: 'pl' }, 'my brother and me': { p: 1, n: 'pl' },
  'lily and i': { p: 1, n: 'pl' }, 'my little sister': { p: 3, n: 'sg', g: 'f' },
  // Am, Is or Are? and Have or Has?
  'my mom and i': { p: 1, n: 'pl' }, 'you and tom': { p: 2, n: 'pl' }, 'you and anna': { p: 2, n: 'pl' },
  'my friend tom': { p: 3, n: 'sg', g: 'm' }, 'my friend anna': { p: 3, n: 'sg', g: 'f' },
  'the car': { p: 3, n: 'sg', g: 'n' },
  'my friends at school': { p: 3, n: 'pl' },
};
// ---------- be and have ----------
// Who can only be a person: "Tom is a kite" and "We are two cats" are wrong, whatever the grammar says. "He", "she", "they" and
// "it" are not on the list: "She is a cat" is a good sentence about a cat, and "They are two kites" about kites.
const HUMAN = new Set(['i', 'you', 'we', 'tom', 'dan', 'anna', 'lily', 'my mom', 'my dad', 'my grandma', 'my grandpa', 'my brother', 'my little sister',
  'my friend tom', 'my friend anna', 'the boys', 'the girls', 'my parents', 'tom and anna', 'tom and i', 'anna and i', 'lily and i', 'my brother and i', 'my mom and i', 'my friends at school']);
// What somebody has: [one or many, a thing or an animal]. Never a person ("Anna is a sister" is true) and never a part of the body.
const owned = (t) => { const m = /^(a|two|three) (?:(?:new|big|red|blue|hungry) ){0,2}(kite|ball|book|cake|balloon|car|dog|cat|candle)(s?)$/.exec(t); return m && (m[1] === 'a') === !m[3] ? [m[3] ? 'pl' : 'sg', /dog|cat/.test(m[2]) ? 'animal' : 'thing'] : null; };
// What somebody or something is: where, how, how old. Never a noun ("is a ..."), so "has" can never stand there too.
const IS_WHAT = /^(at the beach|at school|at home|at the zoo|hungry|happy|new|big|red|blue|fast|very high|very big|very fast|very hungry|red and white|new and blue|on the table|late|early|late for school|early for school|near home|near the zoo|near the beach|(six|nine|ten) years old)$/;
const WITH_WHOM = /( with (tom and anna|my parents|the girls|the boys|my mom|me)| now| today)$/;   // what may follow where somebody is
const SHORT_BE = { am: "'m", is: "'s", are: "'re" }, NOT_BE = { am: 'am not', is: "isn't", are: "aren't" };
const PRONOUN_SUBJECTS = ['i', 'you', 'he', 'she', 'it', 'we', 'they'];
const sameSet = (a, b) => a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|');
// the longest noun phrase of the lexicon that a text starts with
const npAtStart = (t) => Object.keys(NP).filter((k) => low(t) === k || low(t).startsWith(`${k} `)).sort((a, b) => b.length - a.length)[0];
/** The answer of a be / have item worked out from the lexicons alone, or { no: why } when it cannot be judged. it: { s, o }. */
export function ruleAnswer(kind, it) {
  const [before, after = ''] = it.s.split('___'), rest = low(after.replace(/[.?]$/, '').trim()), O = it.o.map(low);
  if (kind === 'be' || kind === 'be-not' || kind === 'be-short') {
    const sub = low(before).trim(), f = NP[sub];
    if (!f) return { no: `subject "${sub}" not in the lexicon` };
    if (kind === 'be-short' && (!PRONOUN_SUBJECTS.includes(sub) || / $/.test(before))) return { no: 'a short form is written onto a pronoun' };
    if (kind !== 'be-short' && !/ $/.test(before)) return { no: 'no space before the gap' };
    const what = kind === 'be-not' ? (rest.startsWith('not ') ? rest.slice(4) : null) : rest.replace(kind === 'be' ? WITH_WHOM : /$^/, '');
    if (what == null || !IS_WHAT.test(what)) return { no: `"${rest}" is not on the list of what somebody is` };
    if (!sameSet(O, kind === 'be-short' ? Object.values(SHORT_BE) : ['am', 'is', 'are'])) return { no: `buttons ${it.o.join(' / ')}` };
    return { a: kind === 'be-short' ? SHORT_BE[beFor(f)] : beFor(f) };
  }
  if (kind === 'be-q') {
    const np = before === '' && after.startsWith(' ') && /\?$/.test(after) ? npAtStart(after.trim()) : null;
    if (!np) return { no: 'a question starts with the gap, then who it is about' };
    if (!IS_WHAT.test(low(after.trim()).slice(np.length).replace(/\?$/, '').replace(/ today$/, '').trim())) return { no: `"${after}" is not on the list of what somebody is` };
    if (!sameSet(it.o, ['Am', 'Is', 'Are'])) return { no: `buttons ${it.o.join(' / ')}` };
    return { a: capFirst(beFor(NP[np])) };
  }
  if (kind === 'be-ans') {
    const m = /^(Am|Is|Are) (.+)\? (Yes|No), (I|you|he|she|it|we|they) ___\.$/.exec(it.s), np = m && npAtStart(m[2]);
    if (!np || !IS_WHAT.test(low(m[2]).slice(np.length).replace(/ today$/, '').trim())) return { no: 'a question with "be", then Yes or No, a pronoun and the gap' };
    const f = NP[np], p = low(m[4]);
    if (m[1] !== capFirst(beFor(f))) return { no: `the question needs "${capFirst(beFor(f))}"` };
    // who answers: you and I change places; an animal is "it" here (the buttons are only verbs)
    const fit = f.p === 1 ? ['you'] : f.p === 2 ? (f.n === 'pl' ? ['we'] : ['i']) : f.g === 'amb' ? ['it'] : [low(pronounFor(np, 'subj'))];
    if (!fit.includes(p)) return { no: `the answer needs "${fit[0]}", not "${m[4]}"` };
    if (O.some((o) => !['am', 'is', 'are', 'am not', "isn't", "aren't"].includes(o)) || O.length !== 4) return { no: `buttons ${it.o.join(' / ')}` };
    return { a: m[3] === 'Yes' ? beFor(NP[p]) : NOT_BE[beFor(NP[p])] };
  }
  if (kind === 'have') {
    const sub = low(before).trim(), f = NP[sub];
    if (!f || !/ $/.test(before)) return { no: `subject "${sub}" not in the lexicon` };
    if (!sameSet(O, ['have', 'has', 'is', 'are'])) return { no: `buttons ${it.o.join(' / ')}` };
    const own = owned(rest), be = beFor(f);
    // "The kite is a toy.", "The cats are my pets.": what a thing or an animal is. It cannot have a toy or a pet of its own here.
    const isA = /^(?:a|my)(?: (?:new|red|two))? (toy|pet)(s?)$/.exec(rest);
    if (isA) return ['the kite', 'the ball', 'the dog', 'the cats', 'the balls'].includes(sub) && (f.n === 'pl') === !!isA[2] && (isA[1] === 'pet') === /dog|cat/.test(sub) ? { a: be } : { no: `"${rest}" is not what ${sub} is` };
    if (IS_WHAT.test(rest)) return be === 'am' ? { no: '"am" is not a button: no sentence about what I am' } : { a: be };
    if (!own) return { no: `"${rest}" is neither on the list of what somebody has nor of what somebody is` };
    // "is" / "are" beside a have-sentence: wrong only when the numbers differ, or a person would be a thing or an animal
    const differ = f.n !== 'any' && f.n !== own[0], person = HUMAN.has(sub) || ((sub === 'he' || sub === 'she') && own[1] === 'thing');
    if (be !== 'am' && !differ && !person) return { no: `"${be}" is good English here too ("${capFirst(sub)} ${be} ${rest}.")` };
    return { a: f.p === 3 && f.n === 'sg' ? 'has' : 'have' };
  }
  return null;
}
const BE_HAVE = ['be', 'be-not', 'be-short', 'be-q', 'be-ans', 'have'];
// Subject / object pronoun for a noun phrase; null when the phrase has more than one (amb) or none.
export function pronounFor(np, role) {
  const f = NP[np.toLowerCase()];
  if (!f || f.g === 'amb') return null;
  const S = role === 'subj';
  if (f.p === 1) return f.n === 'sg' ? (S ? 'I' : 'me') : (S ? 'we' : 'us');
  if (f.p === 2) return 'you';
  if (f.n === 'pl') return S ? 'they' : 'them';
  return { m: S ? 'he' : 'him', f: S ? 'she' : 'her', n: 'it' }[f.g];
}
export const ALL_PRONOUNS = ['i', 'me', 'we', 'us', 'you', 'he', 'him', 'she', 'her', 'it', 'they', 'them'];
const beFor = (f) => (f.p === 1 && f.n === 'sg' ? 'am' : f.n === 'sg' && f.p === 3 ? 'is' : 'are');
const wasFor = (f) => (f.n === 'sg' && f.p !== 2 ? 'was' : 'were');

// Verbs: every form written out (no rules to get wrong in both the bank and the gate).
const V = (base, s3, past, ing) => ({ base, s3, past, ing });
export const VERBS = Object.fromEntries([
  V('play', 'plays', 'played', 'playing'), V('watch', 'watches', 'watched', 'watching'), V('walk', 'walks', 'walked', 'walking'),
  V('cook', 'cooks', 'cooked', 'cooking'), V('clean', 'cleans', 'cleaned', 'cleaning'), V('help', 'helps', 'helped', 'helping'),
  V('jump', 'jumps', 'jumped', 'jumping'), V('paint', 'paints', 'painted', 'painting'), V('open', 'opens', 'opened', 'opening'),
  V('visit', 'visits', 'visited', 'visiting'), V('listen', 'listens', 'listened', 'listening'), V('talk', 'talks', 'talked', 'talking'),
  V('wash', 'washes', 'washed', 'washing'), V('climb', 'climbs', 'climbed', 'climbing'), V('kick', 'kicks', 'kicked', 'kicking'),
  V('look', 'looks', 'looked', 'looking'), V('dance', 'dances', 'danced', 'dancing'), V('smile', 'smiles', 'smiled', 'smiling'),
  V('bake', 'bakes', 'baked', 'baking'), V('like', 'likes', 'liked', 'liking'), V('close', 'closes', 'closed', 'closing'),
  V('stop', 'stops', 'stopped', 'stopping'), V('hop', 'hops', 'hopped', 'hopping'), V('clap', 'claps', 'clapped', 'clapping'),
  V('drop', 'drops', 'dropped', 'dropping'), V('cry', 'cries', 'cried', 'crying'), V('carry', 'carries', 'carried', 'carrying'),
  V('study', 'studies', 'studied', 'studying'), V('tidy', 'tidies', 'tidied', 'tidying'), V('hurry', 'hurries', 'hurried', 'hurrying'),
  V('try', 'tries', 'tried', 'trying'), V('plant', 'plants', 'planted', 'planting'), V('want', 'wants', 'wanted', 'wanting'),
  V('swim', 'swims', 'swam', 'swimming'), V('run', 'runs', 'ran', 'running'), V('write', 'writes', 'wrote', 'writing'),
  V('sleep', 'sleeps', 'slept', 'sleeping'), V('ride', 'rides', 'rode', 'riding'), V('wave', 'waves', 'waved', 'waving'),
  V('laugh', 'laughs', 'laughed', 'laughing'), V('hug', 'hugs', 'hugged', 'hugging'), V('yawn', 'yawns', 'yawned', 'yawning'),
  V('sit', 'sits', 'sat', 'sitting'), V('stand', 'stands', 'stood', 'standing'), V('read', 'reads', 'read', 'reading'),
  V('eat', 'eats', 'ate', 'eating'), V('drink', 'drinks', 'drank', 'drinking'), V('sing', 'sings', 'sang', 'singing'),
  V('draw', 'draws', 'drew', 'drawing'), V('touch', 'touches', 'touched', 'touching'), V('shut', 'shuts', 'shut', 'shutting'),
  V('stay', 'stays', 'stayed', 'staying'), V('rain', 'rains', 'rained', 'raining'), V('fly', 'flies', 'flew', 'flying'),
].map((v) => [v.base, v]));
// past simple only "-ed" regulars count as the pilot's level-1/3 target (swam / ran are wave 2's irregulars)
const IRREGULAR_PAST = new Set(['swim', 'run', 'write', 'sleep', 'ride', 'sit', 'stand', 'read', 'eat', 'drink', 'sing', 'draw', 'shut', 'fly']);

// Prepositions of place, per scene reference: only the ones a child reads ONE way from our drawing.
// bed / chair / sofa: no "in" ("in bed", "sit in a chair" are fine English too); box: no "on" or "behind" (an open box:
// behind its rim looks like in it); table: no "in"; sofa: no "under" (too low to draw). "between" needs two references.
// NOT_WITH: words that are fine English for the drawn scene although the drawing is about another one: never beside it.
export const NOT_WITH = { bed: ['in'], chair: ['in'], sofa: ['in'], table: [], box: ['behind'] };
export const REF_OK = {
  box: ['in', 'next to'],
  table: ['on', 'under', 'next to'],
  chair: ['on', 'under', 'next to'],
  bed: ['on', 'under', 'next to'],
  sofa: ['on', 'behind', 'next to'],
};
export const OBJ_OK = { ball: ['in', 'on', 'under', 'next to', 'behind', 'between'], cat: ['in', 'on', 'under', 'next to', 'behind', 'between'], book: ['in', 'on', 'under', 'next to', 'between'] };
// also true of the drawn scene when the answer is true: never an option next to it
const CO_TRUE = { between: ['next to', 'near', 'beside', 'by'] };
// near-synonyms: never two in one item's options
export const CONFUSABLE = [
  ['next to', 'beside', 'near', 'by'], ['under', 'below', 'beneath', 'underneath'], ['in', 'inside', 'into'],
  ['on', 'at', 'onto', 'on top of'], ['behind', 'in back of'], ['between', 'among'], ['can', 'could', 'may'],
];
const PAST_MARKER = /\b(yesterday|last (night|week|sunday|monday|summer|year|weekend|month|saturday)|\w+ (days|weeks|years) ago)\b/i;
const PRESENT_MARKER = /\b(every (day|sunday|monday|morning|evening|week|night|year)|usually|often)\b/i;
// a present-simple habit needs "now" too: "Every day I walked to school" (a past habit) is right English as well
const PRESENT_ANCHOR = /\b(now|these days)\b/i;

// ---------- helpers ----------
const low = (s) => String(s).toLowerCase();
const capFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const isCap = (w) => /^[A-Z]/.test(w);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const has = (s, w) => new RegExp(`(^|[^a-z'])${esc(low(w))}([^a-z']|$)`).test(low(s));
// text before the gap without a leading time marker / interjection: "Yesterday Tom ___" → "tom"
function subjectBefore(s) {
  return low(s.split('___')[0]).replace(PAST_MARKER, '').replace(PRESENT_MARKER, '').replace(/^\s*(now|these days)\b\s*/, '').replace(/^\s*(look|listen|shh|oh)!\s*/, '').replace(/[,!.]/g, '').trim();
}
export function fullSentence(it, mode) {
  if (mode === 'gap') return it.s.replace('___', it.a);
  if (mode === 'swap') return it.s.replace(it.t, it.a);
  if (mode === 'find') { let k = 0; return it.s.replace(/\[([^\]]+)\]/g, (m, w) => { const first = k++ === 0; return w === it.a ? (first ? capFirst(it.p) : it.p) : w; }); }
  if (mode === 'say') return it.a;
  return it.s;
}
// "[Tom] gives [the ball] to [Anna]." → its three parts
export function parseChunks(s) {
  return [...s.matchAll(/\[([^\]]+)\]/g)].map((m) => ({ text: m[1] }));
}

// ---------- the gate ----------
/** Problems of one worksheet item or one dealt round, as text. it: {s, a, o, t, p, v, scene}. */
export function itemProblems(kind, mode, it) {
  const out = [], bad = (m) => out.push(`"${it.s}" (${it.a}): ${m}`);
  const opts = mode === 'find' ? parseChunks(it.s).map((c) => c.text) : it.o;
  if (!Array.isArray(opts) || opts.length < 2 || opts.length > 5) { bad(`needs 2-5 answers, has ${opts?.length}`); return out; }
  if (!opts.includes(it.a)) bad(`answer "${it.a}" is not offered`);
  if (new Set(opts.map(low)).size !== opts.length) bad('two answers are the same word');
  for (const g of CONFUSABLE) { const hit = opts.filter((o) => g.includes(low(o))); if (hit.length > 1) bad(`near-synonyms offered together: ${hit.join(' / ')}`); }
  const full = mode === 'swap' && it.s.startsWith(it.t) ? capFirst(fullSentence(it, mode)) : fullSentence(it, mode);
  if (!/^[A-Z]/.test(full) || !/[.!?]$/.test(full)) bad(`full sentence "${full}" needs a capital and an end mark`);
  if (it.full && it.full !== full) bad(`says "${it.full}", expected "${full}"`);
  if (mode === 'gap') {
    if (it.s.split('___').length !== 2) bad('needs exactly one ___');
    // a question of "be" starts with its gap, and then every answer has a capital
    if (kind === 'be-q') { if (!opts.every(isCap)) bad('a question starts with the gap: every answer needs a capital'); }
    else {
      if (it.s.startsWith('___')) bad('a gap at the start: a capital would mark the answer');
      if (opts.some((o) => low(o) !== 'i' && isCap(o))) bad('gap is mid-sentence: no answer may have a capital (it marks the answer)');
    }
    // a short answer repeats the verb of its question ("Is she ...? Yes, she is."): there the answer may stand in the sentence
    if (kind !== 'be-ans' && has(it.s.replace('___', ' '), it.a)) bad(`the answer "${it.a}" is already in the sentence`);
  }
  if (mode === 'swap') {
    if (!it.s.includes(it.t)) bad(`target "${it.t}" not in the sentence`);
    if (new Set(opts.filter((o) => low(o) !== 'i').map(isCap)).size > 1) bad('answers mix capitals and small letters');
  }
  check(kind, it, opts, bad, full);
  return out;
}
/** Problems of a dealt round (items.js deal()): the question itself, and the sentence shown after each wrong tap. */
export function roundProblems(r) {
  const out = itemProblems(r.kind, r.mode, { ...r, o: r.opts });
  for (const o of r.opts) {
    if (o === r.a) { if (r.why[o] && r.mode !== 'pick') out.push(`"${r.s}": a hint for the right answer`); continue; }
    const w = r.why[o], hint = (m) => out.push(`"${r.s}" → ${o}: ${m}`);
    if (!w?.say) { hint('no sentence after this wrong tap'); continue; }
    if (!/^[A-Z].*[.!?]$/.test(w.say)) hint(`"${w.say}" is not a sentence`);
    if (!has(w.say, w.hl)) hint(`"${w.say}" does not have "${w.hl}"`);
    if (['gap', 'swap'].includes(r.mode) && !w.say.toLowerCase().includes(low(w.hl))) hint(`"${w.say}" shows another word`);
    if (w.say === r.full) hint('gives the right sentence away');
  }
  return out;
}

function check(kind, it, opts, bad, full) {
  const O = opts.map(low);
  if (BE_HAVE.includes(kind)) {
    const r = ruleAnswer(kind, { s: it.s, o: opts });
    if (r.no) return bad(r.no);
    if (it.a !== r.a) bad(`answer "${it.a}", expected "${r.a}"`);
    return;
  }
  switch (kind) {
    case 'prep': {
      const sc = it.scene || {}, ok = REF_OK[sc.ref];
      if (!ok || (sc.rel === 'between' && !REF_OK[sc.ref2])) return bad(`no reference "${sc.ref}"/"${sc.ref2}"`);
      if (sc.rel !== 'between' && !ok.includes(sc.rel)) bad(`"${sc.rel}" is not drawn unambiguously for a ${sc.ref}`);
      if (opts.some((o) => /^The /.test(o))) {   // level 1: every picture shows its own sentence, and no two the same place
        for (const o of opts) { const c = it.scenes[o]; if (!REF_OK[c.ref]?.includes(c.rel) || !OBJ_OK[c.obj].includes(c.rel)) bad(`a picture we do not draw: ${o}`); if (o !== `The ${c.obj} is ${c.rel} the ${c.ref}.`) bad(`the picture is not "${o}"`); }
        return;
      }
      if (!(OBJ_OK[sc.obj] || []).includes(sc.rel)) bad(`a ${sc.obj} is not drawn "${sc.rel}"`);
      if (low(it.a) !== sc.rel) bad(`answer "${it.a}" but the scene shows "${sc.rel}"`);
      for (const o of O) if (o !== sc.rel && NOT_WITH[sc.ref].includes(o) && (sc.rel === 'on' || sc.rel === 'in')) bad(`"${o} the ${sc.ref}" can be said of this picture too`);
      if (sc.rel === 'between') {
        if (!has(full, `the ${sc.ref} and the ${sc.ref2}`)) bad(`sentence must name "the ${sc.ref} and the ${sc.ref2}"`);
      } else if (!has(full, `${sc.rel} the ${sc.ref}`)) bad(`sentence must say "${sc.rel} the ${sc.ref}"`);
      for (const o of CO_TRUE[sc.rel] || []) if (O.includes(o)) bad(`"${o}" is also true when the ${sc.obj} is ${sc.rel}`);
      if (!has(full, `the ${sc.obj}`)) bad(`sentence must name the ${sc.obj}`);
      return;
    }
    case 'place': {   // level 3: whole sentences about a room with two pieces; only one of them is true
      const sc = it.scene, at = sc[sc.at];
      if (!REF_OK[sc.ref] || !REF_OK[sc.ref2] || sc.ref === sc.ref2) return bad('two different pieces we draw');
      const truth = sc.rel === 'between' ? `It is between the ${sc.ref} and the ${sc.ref2}.` : `It is ${sc.rel} the ${at}.`;
      if (it.a !== truth) bad(`the picture shows "${truth}"`);
      if (it.s !== `Where is the ${sc.obj}?`) bad('asks about another thing');
      for (const o of opts) if (!/^It is (between the \w+ and the \w+|(on|under) the \w+)\.$/.test(o)) bad(`"${o}" is not one of the five places`);
      return;
    }
    case 'pron-subj': case 'pron-obj': {
      const role = kind === 'pron-subj' ? 'subj' : 'obj';
      if ((role === 'subj') !== it.s.startsWith(it.t)) bad(`${role === 'subj' ? 'subject' : 'object'} target must ${role === 'subj' ? '' : 'not '}start the sentence`);
      const want = pronounFor(it.t, role);
      if (!want) return bad(`"${it.t}" has no single ${role} pronoun (unknown, or he/she/it all fit)`);
      const exp = opts.some((o) => low(o) !== 'i' && isCap(o)) ? capFirst(want) : want;
      if (it.a !== exp) bad(`answer "${it.a}", expected "${exp}"`);
      for (const o of O) if (!ALL_PRONOUNS.includes(o)) bad(`option "${o}" is not a pronoun`);
      return;
    }
    case 'pron-find': {
      const chunks = parseChunks(it.s);
      const p = low(it.p || '');
      if (!ALL_PRONOUNS.includes(p)) return bad(`asked pronoun "${it.p}"`);
      const hits = chunks.filter((c, i) => {
        const f = pronounFor(c.text, i === 0 ? 'subj' : 'obj');
        return f && low(f) === p;
      });
      if (chunks.some((c, i) => NP[low(c.text)] && !pronounFor(c.text, i === 0 ? 'subj' : 'obj'))) bad('a chunk has no single pronoun (he/she/it all fit)');
      if (hits.length !== 1) return bad(`"${it.p}" can replace ${hits.length} chunks (needs exactly 1)`);
      if (hits[0].text !== it.a) bad(`answer "${it.a}", but "${it.p}" replaces "${hits[0].text}"`);
      return;
    }
    case 'tense': {
      // past (regular -ed) or present simple, decided by the time word; exactly one kind of time word
      const v = VERBS[it.v];
      if (!v) return bad(`verb "${it.v}" not in the lexicon`);
      const past = PAST_MARKER.test(it.s), pres = PRESENT_MARKER.test(it.s);
      if (past === pres) return bad('needs exactly one kind of time word (yesterday / last… / …ago, or every day / usually)');
      if (IRREGULAR_PAST.has(it.v)) bad(`"${it.v}" is irregular`);
      if (v.past !== v.base + 'ed') bad(`"${v.past}" changes spelling (level 3)`);
      let exp = v.past;
      if (pres && !PRESENT_ANCHOR.test(it.s)) bad('"every day" alone: the past is right too ("Every day I walked to school", a past habit); add "now"');
      if (past && PRESENT_ANCHOR.test(it.s)) bad('"now" in a past item');
      if (pres) {
        const f = NP[subjectBefore(it.s)];
        if (!f) return bad(`subject "${subjectBefore(it.s)}" not in the lexicon`);
        exp = f.p === 3 && f.n === 'sg' ? v.s3 : v.base;
      }
      if (low(it.a) !== exp) bad(`answer "${it.a}", expected "${exp}"`);
      for (const o of O) if (![v.past, v.base, v.s3].includes(o)) bad(`option "${o}" is not a form of ${it.v}`);
      return;
    }
    case 'two-verbs': {   // level 3: two verbs, each now and then
      const v = VERBS[it.v], f = NP[subjectBefore(it.s)];
      if (!v) return bad(`verb "${it.v}" not in the lexicon`);
      if (!f) return bad(`subject "${subjectBefore(it.s)}" not in the lexicon`);
      const past = PAST_MARKER.test(it.s), pres = PRESENT_MARKER.test(it.s), third = f.p === 3 && f.n === 'sg';
      if (past === pres) return bad('needs exactly one kind of time word');
      if (pres && !PRESENT_ANCHOR.test(it.s)) bad('"every day" alone: the past is right too; add "now"');
      if (v.past === v.base + 'ed') bad(`"${v.past}" has no change of spelling`);
      const exp = past ? v.past : third ? v.s3 : v.base;
      if (low(it.a) !== exp) bad(`answer "${it.a}", expected "${exp}"`);
      const verbs = Object.values(VERBS).filter((x) => O.includes(x.past));
      if (verbs.length !== 2 || O.length !== 4 || !verbs.every((x) => O.includes(third ? x.s3 : x.base))) bad(`answers must be two verbs, each now and then: ${O.join(' / ')}`);
      return;
    }
    case 'past-ed': case 'past-spell': {
      const v = VERBS[it.v];
      if (!v) return bad(`verb "${it.v}" not in the lexicon`);
      if (IRREGULAR_PAST.has(it.v)) bad(`"${it.v}" is irregular (not a -ed item)`);
      if (!PAST_MARKER.test(it.s)) bad('no past-time word (yesterday, last…, …ago): the present would be right too');
      if (low(it.a) !== v.past) bad(`answer "${it.a}", expected "${v.past}"`);
      for (const o of O) if (![v.past, v.base, v.s3, v.ing].includes(o)) bad(`option "${o}" is not a form of ${it.v}`);
      if (kind === 'past-spell' && v.past === v.base + 'ed') bad(`"${v.past}" has no spelling change`);
      if (kind === 'past-ed' && v.past !== v.base + 'ed' && v.past !== v.base + 'd') bad(`"${v.past}" changes spelling (level 3)`);
      return;
    }
    case 'was-were': {
      const sub = subjectBefore(it.s), f = NP[sub];
      if (!f) return bad(`subject "${sub}" not in the lexicon`);
      const past = PAST_MARKER.test(it.s), now = PRESENT_ANCHOR.test(it.s);
      if (past === now) return bad('needs exactly one time word: yesterday / last… / …ago, or now (without one both are right)');
      const exp = past ? wasFor(f) : beFor(f);
      if (low(it.a) !== exp) bad(`answer "${it.a}", expected "${exp}"`);
      for (const o of O) if (!['was', 'were', 'is', 'are', 'am'].includes(o)) bad(`option "${o}"`);
      return;
    }
    default: bad(`unknown kind "${kind}"`);
  }
}

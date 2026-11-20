// Ambiguity gate for the grammar pilot games (public/games/<slug>/items.js; plan briefs/grammar-learners-pilot-2026-11-17.md,
// kit gap "no item has two right answers"). Run by src/__tests__/grammarItems.test.js over EVERY item bank.
//
// The banks are hand-written. This gate does not trust their answers: it re-derives the right answer of every item from
// its OWN lexicons below (subjects with person / number / gender, verb forms, preposition rules per scene, animal facts)
// and fails when
//   · the bank's answer is not the derived one, or a decoy is ALSO right under any reading (a dog can be "he" or "it",
//     "next to" is also true of "between", "on/at the corner", a bed is "in" or "on");
//   · a present-simple habit ("every day") has no "now": "Every day I walked to school" is a past habit, right too;
//   · two options are near-synonyms (next to / beside, under / below, on / at);
//   · the form gives it away (a capital on one option only, the answer word already in the sentence);
//   · a level always has the same answer, or one answer is most of the level (kit PATTERNS §2).
// A subject, verb or fact missing from the lexicons is a FAIL, never a pass: add it here on purpose, with its forms.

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
  'anna and me': { p: 1, n: 'pl' }, 'tom and me': { p: 1, n: 'pl' },
};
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

// Can / can't: only facts nobody argues with ("a bird can fly" — not a penguin; "a dog can swim" — most, so left out).
export const FACTS = {
  'fish:swim': true, 'fish:walk': false, 'eagle:fly': true, 'cat:fly': false, 'horse:run': true, 'snake:walk': false,
  'dog:read': false, 'frog:jump': true, 'penguin:fly': false, 'penguin:swim': true, 'elephant:fly': false,
  'monkey:climb': true, 'turtle:fly': false, 'duck:swim': true, 'giraffe:fly': false, 'cow:talk': false,
  'bird:fly': true, 'kangaroo:jump': true, 'rabbit:jump': true, 'dolphin:swim': true, 'pig:fly': false, 'cow:read': false,
  'horse:fly': false, 'monkey:climb-tree': true, 'shark:walk': false, 'sheep:fly': false, 'duck:fly': true,
};
// argued about / depends on the animal: never an item
export const DISPUTED = new Set(['dog:swim', 'cat:swim', 'parrot:talk', 'bird:swim', 'chicken:fly', 'penguin:walk', 'snake:swim']);

// Prepositions of place, per scene reference: only the ones a child reads ONE way from our drawing.
// bed / chair / sofa: no "in" ("in bed", "sit in a chair" are fine English too); box: no "on" or "behind" (an open box:
// behind its rim looks like in it); table: no "in"; sofa: no "under" (too low to draw). "between" needs two references.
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
const PRESENT_MARKER = /\b(every (day|sunday|monday|morning|evening|week|night)|usually|often)\b/i;
const NOW_MARKER = /\b(look!|now|right now|listen!|shh!)\b/i;
// a present-simple habit needs "now" too: "Every day I walked to school" (a past habit) is right English as well
const PRESENT_ANCHOR = /\b(now|these days)\b/i;

// ---------- helpers ----------
const low = (s) => String(s).toLowerCase();
const capFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const isCap = (w) => /^[A-Z]/.test(w);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const has = (s, w) => new RegExp(`(^|[^a-z'])${esc(low(w))}([^a-z']|$)`).test(low(s));
// text before the gap without a leading time marker / interjection: "Yesterday Tom ___" → "tom"
function subjectBefore(s) {
  return low(s.split('___')[0]).replace(PAST_MARKER, '').replace(PRESENT_MARKER, '').replace(/^\s*(now|these days)\b\s*/, '').replace(/^\s*(look|listen|shh|oh)!\s*/, '').replace(/[,!.]/g, '').trim();
}
export function fullSentence(it, mode) {
  if (mode === 'gap') return it.s.replace('___', it.a);
  if (mode === 'swap') return it.s.replace(it.t, it.a);
  if (mode === 'find') {
    const chunks = parseChunks(it.s);
    const at = chunks.findIndex((c) => c.text === it.a);
    const out = chunks.map((c, i) => (i === at ? (i === 0 ? capFirst(it.p) : it.p) : c.text)).join(' ');
    return out + chunks.tail;
  }
  return it.s;
}
// "[Tom] [kicks] [the ball]." → chunks + tail punctuation
export function parseChunks(s) {
  const chunks = [...s.matchAll(/\[([^\]]+)\]/g)].map((m) => ({ text: m[1] }));
  chunks.tail = (s.match(/\]([.!?])\s*$/) || [null, '.'])[1];
  return chunks;
}

// ---------- the gate ----------
export function gateBank(bank) {
  const out = [];
  const where = (lv, i, it) => `${bank.game} L${lv + 1} #${i + 1} "${it.s}"`;
  bank.levels.forEach((L, lv) => {
    const seen = new Set();
    const answers = [];
    if (!L.items || L.items.length < 8) out.push(`${bank.game} L${lv + 1}: only ${L.items?.length || 0} items (≥ 8)`);
    L.items.forEach((it, i) => {
      const w = where(lv, i, it);
      const bad = (m) => out.push(`${w}: ${m}`);
      const opts = L.mode === 'find' ? parseChunks(it.s).map((c) => c.text) : it.o;
      const key = `${it.s}|${it.a}|${it.p || ''}`;
      if (seen.has(key)) bad('duplicate item'); seen.add(key);
      answers.push(low(it.a));
      if (!Array.isArray(opts) || opts.length < 2 || opts.length > 4) { bad(`needs 2-4 options, has ${opts?.length}`); return; }
      if (!opts.includes(it.a)) bad(`answer "${it.a}" is not an option`);
      if (new Set(opts.map(low)).size !== opts.length) bad('two options are the same word');
      for (const g of CONFUSABLE) { const hit = opts.filter((o) => g.includes(low(o))); if (hit.length > 1) bad(`near-synonyms offered together: ${hit.join(' / ')}`); }
      for (const a of it.also || []) if (opts.map(low).includes(low(a))) bad(`"${a}" is also right and is offered`);
      const full = fullSentence(it, L.mode);
      if (!/^[A-Z]/.test(full) || !/[.!?]$/.test(full)) bad(`full sentence "${full}" needs a capital and an end mark`);
      if (L.mode === 'gap') {
        if (it.s.split('___').length !== 2) bad('needs exactly one ___');
        const atStart = it.s.startsWith('___');
        const caps = opts.filter((o) => low(o) !== 'i').map(isCap);
        if (atStart && caps.some((c) => !c)) bad('gap starts the sentence: every option needs a capital');
        if (!atStart && caps.some((c) => c)) bad('gap is mid-sentence: no option may have a capital (a capital marks the answer)');
        if (has(it.s.replace('___', ' '), it.a) || (it.pre && has(it.pre, it.a))) bad(`the answer "${it.a}" is already in the sentence`);
      }
      if (L.mode === 'swap') {
        if (!it.s.includes(it.t)) bad(`target "${it.t}" not in the sentence`);
        const caps = opts.filter((o) => low(o) !== 'i').map(isCap);
        if (new Set(caps).size > 1) bad('options mix capitals and lowercase');
      }
      check(L.kind, it, opts, bad, full);
    });
    const counts = {}; answers.forEach((a) => { counts[a] = (counts[a] || 0) + 1; });
    const distinct = Object.keys(counts).length;
    if (L.mode !== 'find' && distinct < 2) out.push(`${bank.game} L${lv + 1}: every item has the same answer`);
    const top = Math.max(...Object.values(counts));
    if (distinct > 1 && top / answers.length > 0.7) out.push(`${bank.game} L${lv + 1}: one answer is ${Math.round(100 * top / answers.length)}% of the level`);
  });
  return out;
}

function check(kind, it, opts, bad, full) {
  const O = opts.map(low);
  switch (kind) {
    case 'prep': {
      const sc = it.scene || {};
      // between: a decoy must be drawable (and false) for BOTH references, and never "next to" (also true)
      const ok = sc.rel === 'between'
        ? ['between', ...(REF_OK[sc.ref] || []).filter((r) => r !== 'next to' && (REF_OK[sc.ref2] || []).includes(r))]
        : REF_OK[sc.ref];
      if (!ok || (sc.rel === 'between' && !REF_OK[sc.ref2])) return bad(`no reference "${sc.ref}"/"${sc.ref2}"`);
      if (sc.rel !== 'between' && !ok.includes(sc.rel)) bad(`"${sc.rel}" is not drawn unambiguously for a ${sc.ref}`);
      if (!(OBJ_OK[sc.obj] || []).includes(sc.rel)) bad(`a ${sc.obj} is not drawn "${sc.rel}"`);
      if (low(it.a) !== sc.rel) bad(`answer "${it.a}" but the scene shows "${sc.rel}"`);
      for (const o of O) if (!ok.includes(o) && o !== sc.rel) bad(`"${o}" is not a relation we draw for a ${sc.ref}`);
      if (sc.rel === 'between') {
        if (!has(full, `the ${sc.ref} and the ${sc.ref2}`)) bad(`sentence must name "the ${sc.ref} and the ${sc.ref2}"`);
      } else if (!has(full, `${sc.rel} the ${sc.ref}`)) bad(`sentence must say "${sc.rel} the ${sc.ref}"`);
      for (const o of CO_TRUE[sc.rel] || []) if (O.includes(o)) bad(`"${o}" is also true when the ${sc.obj} is ${sc.rel}`);
      if (!has(full, `the ${sc.obj}`)) bad(`sentence must name the ${sc.obj}`);
      return;
    }
    case 'pron-subj': case 'pron-obj': {
      const role = kind === 'pron-subj' ? 'subj' : 'obj';
      if ((role === 'subj') !== it.s.startsWith(it.t)) bad(`${role === 'subj' ? 'subject' : 'object'} target must ${role === 'subj' ? '' : 'not '}start the sentence`);
      const want = pronounFor(it.t, role);
      if (!want) return bad(`"${it.t}" has no single ${role} pronoun (unknown, or he/she/it all fit)`);
      const exp = role === 'subj' && want !== 'I' ? capFirst(want) : want;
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
      if (!PAST_MARKER.test(it.s)) bad('no past-time word: is / are would be right too');
      if (low(it.a) !== wasFor(f)) bad(`answer "${it.a}", expected "${wasFor(f)}"`);
      for (const o of O) if (!['was', 'were', 'is', 'are', 'am'].includes(o)) bad(`option "${o}"`);
      return;
    }
    case 'be': case 'prog-be': {
      const sub = subjectBefore(it.s), f = NP[sub];
      if (!f) return bad(`subject "${sub}" not in the lexicon`);
      if (PAST_MARKER.test(it.s)) bad('a past-time word makes was / were right');
      if (low(it.a) !== beFor(f)) bad(`answer "${it.a}", expected "${beFor(f)}"`);
      for (const o of O) if (!['am', 'is', 'are'].includes(o)) bad(`option "${o}"`);
      if (kind === 'prog-be') {
        const after = low(it.s.split('___')[1]).trim().split(/\s+/)[0].replace(/[.!?]/g, '');
        if (!/ing$/.test(after)) bad('present progressive needs the -ing verb after the gap');
      }
      return;
    }
    case 'there': {
      if (!/^There ___ /.test(it.s)) return bad('must start "There ___ "');
      if (/\band\b/i.test(it.s)) bad('a list after there is / are: both are heard (keep one noun phrase)');
      const np = low(it.s.split('___')[1]).replace(/[.!?]/g, '').trim().split(/\s+/);
      const NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
      const n = NUM[np[0]];
      if (!n) return bad(`count word "${np[0]}" not understood`);
      if (it.n !== n) bad(`picture shows ${it.n}, sentence says ${n}`);
      const plural = /s$/.test(np[1]);
      if ((n > 1) !== plural) bad(`"${np[1]}" does not agree with ${np[0]}`);
      if (low(it.a) !== (n > 1 ? 'are' : 'is')) bad(`answer "${it.a}"`);
      for (const o of O) if (!['is', 'are'].includes(o)) bad(`option "${o}"`);
      return;
    }
    case 'can': {
      if (DISPUTED.has(it.fact)) return bad(`"${it.fact}" is argued about`);
      if (!(it.fact in FACTS)) return bad(`fact "${it.fact}" not in the lexicon`);
      const [animal, verb] = it.fact.split(':');
      if (!has(it.s, animal) || !has(it.s, verb.split('-')[0])) bad(`sentence must name ${animal} and ${verb}`);
      const exp = FACTS[it.fact] ? 'can' : "can't";
      if (low(it.a) !== exp) bad(`answer "${it.a}", expected "${exp}"`);
      if (O.join() !== ['can', "can't"].join() && O.join() !== ["can't", 'can'].join()) bad("options must be can / can't");
      return;
    }
    case 'imper': {
      const v = VERBS[it.v];
      if (!v) return bad(`verb "${it.v}" not in the lexicon`);
      if (!/!$/.test(it.s)) bad('an instruction ends with !');
      const sub = subjectBefore(it.s).replace(/^(don't|please)\s*/, '');
      if (sub) bad(`"${sub}" before the verb: not an instruction`);
      const exp = it.s.startsWith('___') ? capFirst(v.base) : v.base;
      if (it.a !== exp) bad(`answer "${it.a}", expected "${exp}"`);
      for (const o of O) if (![v.base, v.s3, v.ing, v.past].includes(o)) bad(`option "${o}" is not a form of ${it.v}`);
      return;
    }
    case 'ing': {
      const v = VERBS[it.v];
      if (!v) return bad(`verb "${it.v}" not in the lexicon`);
      const before = low(it.s.split('___')[0]).trim().split(/\s+/).pop();
      if (!['am', 'is', 'are'].includes(before)) bad('the -ing form follows am / is / are');
      if (low(it.a) !== v.ing) bad(`answer "${it.a}", expected "${v.ing}"`);
      for (const o of O) if (![v.base, v.s3, v.ing, v.past].includes(o)) bad(`option "${o}" is not a form of ${it.v}`);
      if (!NOW_MARKER.test(it.s) && !/\b(am|is|are)\b/i.test(it.s)) bad('no now-word');
      return;
    }
    default: bad(`unknown kind "${kind}"`);
  }
}

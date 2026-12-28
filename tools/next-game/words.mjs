// Word lists for check.mjs: what sounds alike to a child who is learning English, and words for the body (they are not used in
// our games: many of them are on the list of words we never bring back).

// said the same, or so nearly the same that a clip alone cannot decide between them
const SAME = ('two too to|four for|eight ate|one won|sea see|sun son|flour flower|meat meet|pear pair bear|knight night|write right|blue blew|road rode|tail tale|whale wail|' +
  'read red reed|hair hare|wear where|bored board|plane plain|buy bye|deer dear|hear here|their there|sail sale|wait weight|week weak|hole whole|ant aunt|' +
  'mouth mouse|path pass|three tree free|think sink|they day|pen pin pan|pet pit pat|set sit|peg pig|dish ditch|cash catch|walk work|ball bowl|can can\'t').split('|').map((l) => l.split(' '));

// A rough key of how a word sounds with the differences taken out that Hebrew and Spanish speakers miss most: b/p, d/t/th, g/k,
// v/f/w, z/s, sh/ch/j, ship/sheep, cat/cut, -teen/-ty. The short e falls between two groups, so there are two keys.
function key(word, e) {
  let s = word.toLowerCase().replace(/[^a-z]/g, '');
  s = s.replace(/(teen|ty)$/, 'ti').replace(/^kn/, 'n').replace(/^wr/, 'r').replace(/^wh/, 'w').replace(/mb$/, 'm').replace(/ph/g, 'f').replace(/ck/g, 'k').replace(/igh/g, 'Y');
  s = s.replace(/tch|sh|ch|j|dge|g(?=e$)/g, 'S').replace(/th/g, 't').replace(/qu/g, 'kw').replace(/x/g, 'ks').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k');
  s = s.replace(/a([a-zS])e$/, 'E$1').replace(/i([a-zS])e$/, 'Y$1').replace(/o([a-zS])e$/, 'O$1').replace(/u([a-zS])e$/, 'U$1');
  s = s.replace(/ie$/, 'Y').replace(/ee|ea|ie/g, 'i').replace(/ai|ay|ei/g, 'E').replace(/oa|ow/g, 'O').replace(/oo/g, 'U').replace(/ou/g, 'W');
  s = s.replace(/(.)\1/g, '$1').replace(/[au]/g, 'a').replace(/e/g, e);
  return s.replace(/b/g, 'p').replace(/d/g, 't').replace(/g/g, 'k').replace(/[vw]/g, 'f').replace(/z/g, 's');
}
export function alike(a, b) {
  const [x, y] = [a, b].map((w) => w.toLowerCase().trim());
  if (x === y) return false;
  return SAME.some((l) => l.includes(x) && l.includes(y)) || key(x, 'a') === key(y, 'a') || key(x, 'i') === key(y, 'i');
}

const EN = 'head hair face forehead eye eyes ear ears nose mouth lip lips tooth teeth tongue chin cheek cheeks neck throat shoulder shoulders arm arms elbow elbows wrist wrists hand hands finger fingers thumb thumbs belly tummy stomach hip hips leg legs knee knees ankle ankles foot feet toe toes skin bone bones heart hearts body bodies';
const ES = 'cabeza pelo cabello cara frente ojo ojos oreja orejas oído oídos nariz boca labio labios diente dientes lengua barbilla mejilla mejillas cuello garganta hombro hombros brazo brazos codo codos muñeca muñecas mano manos dedo dedos pulgar pecho barriga panza estómago cadera pierna piernas rodilla rodillas tobillo pie pies piel hueso huesos corazón corazones cuerpo';
const HE = 'ראש ראשים שיער שערות פנים מצח עין עיניים אוזן אוזניים אף פה שפה שפתיים שן שיניים לשון סנטר לחי לחיים צוואר גרון כתף כתפיים זרוע זרועות מרפק יד ידיים כף אצבע אצבעות אגודל חזה בטן ירך רגל רגליים ברך ברכיים קרסול עור עצם עצמות לב לבבות גוף';
const SETS = { en: new Set(EN.split(' ')), es: new Set(ES.split(' ')), he: new Set(HE.split(' ')) };
// one "and / the / in the" in front; only what cannot be another word ("ליד" is next to, "מפה" is a map, "בפנים" is inside)
const FREE = new Set(['בפנים', 'הלב', 'הכף', 'ולב']);
export function bodyWords(text, lang) {
  return [...new Set((text.replace(/<[^>]*>/g, ' ').toLowerCase().match(/[\p{L}\p{M}]+/gu) || []).filter((w) => SETS[lang].has(w) || (lang === 'he' && !FREE.has(w) && /^(וה|[והב])/.test(w) && SETS.he.has(w.replace(/^(וה|[והב])/, '')))))];
}

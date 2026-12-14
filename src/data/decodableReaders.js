// Decodable mini-readers: tiny hand-written stories a child can sound out with the phonics
// already taught. DATA ONLY: not wired into any page, sitemap, nav or game yet.
// Checked at build/test time by scripts/verify-decodable.mjs (no AI, nothing generated).
//
// Pattern source = the Read It! phonics units (public/games/read-it/game.js, LEVELS), in the
// Building Blocks order: a, i, o, u, e (short-vowel CVC), a_e, i_e, o_e (magic e), sh_ch, th_ck
// (digraphs). A unit's words = its photo words + its "hear" targets (the first word of each
// triple; the two neighbours belong to other units and are not counted).
//
// Story shape: { slug, title, upTo, sight, text }
//   upTo  → the last Read It! unit the reader may use (units are cumulative: 'o' allows a, i, o).
//   sight → the SIGHT_WORDS this story uses, flagged one by one (a teacher sees them up front).
//   text  → sentences. Every word must be in a unit up to `upTo` or flagged in `sight`.
// The verifier gives each story a level badge = the highest unit it actually uses.

// Small explicit list of high-frequency "tricky" words a child learns whole. Keep it short:
// a word belongs here only if it is needed and not in a Read It! unit list.
export const SIGHT_WORDS = [
  'a', 'the', 'I', 'is', 'to', 'and', 'he', 'she', 'we', 'me', 'my', 'you', 'was', 'has',
  'his', 'of', 'on', 'in', 'it', 'at', 'up', 'no', 'go', 'see',
];

export const DECODABLE_READERS = [
  {
    slug: 'the-cat-in-the-bag', title: 'The Cat in the Bag', upTo: 'a',
    sight: ['a', 'the', 'has', 'and', 'is', 'in'],
    text: [
      'A man has a cat.',
      'The cat has a hat.',
      'The man has a fan and a map.',
      'The cat is in the bag!',
    ],
  },
  {
    slug: 'the-fox-in-the-box', title: 'The Fox in the Box', upTo: 'o',
    sight: ['the', 'is', 'a', 'in', 'and'],
    text: [
      'The pig is big.',
      'The dog is hot.',
      'A fox is in the box!',
      'The pig and the dog sit.',
      'The fox can hit the top.',
    ],
  },
  {
    slug: 'a-red-kite', title: 'A Red Kite', upTo: 'i_e',
    sight: ['I', 'see', 'a', 'the', 'is', 'it', 'and', 'on', 'has'],
    text: [
      'I see a kite.',
      'The kite is red.',
      'It is big and fine.',
      'A dog can ride on a bus!',
      'The dog has a smile.',
    ],
  },
];

// Decodable mini-readers: tiny hand-written stories a child can sound out with the phonics
// already taught. Shown on /he/first-reading/ (scripts/build-first-reading-page.mjs).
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
  {
    slug: 'a-big-fin', title: 'A Big Fin', upTo: 'i',
    sight: ['I', 'see', 'a', 'it', 'is', 'up', 'in', 'the', 'my', 'has'],
    text: [
      'I see a fin.',
      'It is a big fin.',
      'Zip! It is up.',
      'Zip! It is in the tin.',
      'My cat has a fin!',
    ],
  },
  {
    slug: 'fun-in-the-mud', title: 'Fun in the Mud', upTo: 'u',
    sight: ['the', 'is', 'up', 'in', 'it', 'no', 'go', 'to', 'and', 'my'],
    text: [
      'The sun is up.',
      'The dog can run in the mud.',
      'The pig can sit in the mud.',
      'It is fun!',
      'No, no! Go to the tub.',
      'The dog and the pig sit in the tub.',
      'And the bug? The bug is in my cup!',
    ],
  },
  {
    slug: 'the-wet-bed', title: 'The Wet Bed', upTo: 'e',
    sight: ['my', 'is', 'and', 'on', 'the', 'no'],
    text: [
      'My bed is big and red.',
      'My cat is on the bed.',
      'My dog is wet.',
      'No, dog! No!',
      'The dog is on the bed.',
      'And the bed is wet.',
    ],
  },
  {
    slug: 'cake-at-the-lake', title: 'Cake at the Lake', upTo: 'a_e',
    sight: ['I', 'a', 'we', 'go', 'to', 'the', 'is', 'on', 'at', 'up', 'see', 'no', 'and'],
    text: [
      'I bake a cake.',
      'We go to the lake.',
      'The cake is on a plate.',
      'A snake is at the gate.',
      'I go up to the gate to see the snake.',
      'I see the plate. No cake!',
      'And the snake is big, big, big.',
    ],
  },
  {
    slug: 'my-phone', title: 'My Phone', upTo: 'o_e',
    sight: ['I', 'to', 'see', 'my', 'is', 'it', 'on', 'the', 'no', 'in', 'at'],
    text: [
      'I hope to see my phone.',
      'Is it on the bed? No.',
      'Is it in the tub? No.',
      'Is it at the gate? No.',
      'Hum, hum, hum!',
      'The hum is in my robe.',
      'It is my phone!',
    ],
  },
  {
    slug: 'the-shark-and-the-ship', title: 'The Shark and the Ship', upTo: 'sh_ch',
    sight: ['a', 'has', 'the', 'and', 'on', 'is', 'at', 'it'],
    text: [
      'A sheep has a big ship.',
      'The sheep and a fish sit on the ship.',
      'A shark! A shark is at the ship!',
      'The shark has a dish.',
      'The sheep has cheese.',
      'The shark, the fish and the sheep chat.',
      'It is fun on the ship!',
    ],
  },
  {
    slug: 'the-duck-and-the-truck', title: 'The Duck and the Truck', upTo: 'th_ck',
    sight: ['the', 'has', 'a', 'and', 'in', 'go', 'no', 'is', 'to', 'it'],
    text: [
      'The duck has a red truck.',
      'The dog and the pig sit in the truck.',
      'Go, truck, go!',
      'No! The truck is in the mud.',
      'The dog and the pig run to the bath.',
      'And the duck?',
      'The duck is in the mud. It is fun!',
    ],
  },
];

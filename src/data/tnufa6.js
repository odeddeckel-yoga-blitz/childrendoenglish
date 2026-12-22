// Practice for the grade 6 national English test ("Tnufa", RAMA), I482. Built by scripts/build-tnufa6-pages.mjs
// into /he/tnufa-6-english/ (a Hebrew landing) + 8 word checks + 8 readings + 3 phrase sets.
// Everything here is OUR practice, written for CDE from the PUBLIC test specification
// (TNUFA_SPEC_URL, checked 2026-11-27): about 30 questions; vocabulary ~15% (picture-word, sentence
// completion, lexical chunks; Pre-Band I + Band I); reading ~65% (texts of 150-180 and 200-230 words,
// many text types, literal + inference + integrating questions); writing ~20% (one short task per reading,
// with ONE short model answer after it: owner 12-02).
// No test items are copied, and nothing claims RAMA / Ministry affiliation or a human review.
// Word checks use OUR words (src/data/words.js) and their Band I level from the mapping (band1.js);
// the Ministry list itself is never reproduced.

export const TNUFA_SPEC_URL = 'https://meyda.education.gov.il/files/Rama/Mifrat_Eng_LangH_6_2027.pdf';
export const TNUFA_PATH = '/he/tnufa-6-english/';
// DARK until the owner has read the Hebrew AND given his per-push OK: while true every page is built
// noindex,nofollow (generate-sitemap.js skips noindex pages) and nothing links in (the /he/ home card is off).
// /he/ pages are read-locked to 12-12 (he-headterms). Flip to false only in the ship commit.
export const TNUFA6_HOLD = true;

// --- 8 word checks: 8 "which word is this picture?" items + 2 sentence completions each ---
// pics: word ids from words.js (Band I, with a clear picture; the 3 options come from the same check).
// gaps: our own sentences; '___' is the gap, opts[0] is the answer (shown in a fixed shuffled order).
// band1: the /band-1/<topic>/ page with the full practice for the topic.
export const TNUFA_WORD_CHECKS = [
  {
    slug: 'words-animals', he: 'חיות', band1: 'animals',
    pics: ['cat', 'dog', 'fish', 'bird', 'rabbit', 'horse', 'cow', 'elephant'],
    gaps: [
      { id: 'monkey', s: 'A ___ lives in the trees and loves bananas.', opts: ['monkey', 'cow', 'fish'] },
      { id: 'mouse', s: 'The little ___ is afraid of the cat. It likes cheese.', opts: ['mouse', 'horse', 'elephant'] },
    ],
  },
  {
    slug: 'words-food', he: 'אוכל', band1: 'food',
    pics: ['apple', 'banana', 'bread', 'egg', 'pizza', 'cheese', 'tomato', 'cake'],
    gaps: [
      { id: 'juice', s: "I'm thirsty. Can I have a glass of orange ___, please?", opts: ['juice', 'bread', 'egg'] },
      { id: 'soup', s: "It's cold today. Let's eat some hot ___ from a bowl with a spoon.", opts: ['soup', 'banana', 'cake'] },
    ],
  },
  {
    slug: 'words-home', he: 'בבית', band1: 'home',
    pics: ['house', 'bed', 'chair', 'table', 'door', 'window', 'clock', 'kitchen'],
    gaps: [
      { id: 'stairs', s: 'Our flat is on the third floor, so we walk up the ___ every day.', opts: ['stairs', 'window', 'bed'] },
      { id: 'garden', s: 'There are flowers and a big tree in our ___.', opts: ['garden', 'kitchen', 'clock'] },
    ],
  },
  {
    slug: 'words-school', he: 'בבית הספר', band1: 'school',
    pics: ['book', 'pen', 'pencil', 'ruler', 'notebook', 'classroom', 'computer', 'bag'],
    gaps: [
      { id: 'teacher', s: 'Mr. Cohen is our English ___. He gives us homework every week.', opts: ['teacher', 'ruler', 'notebook'] },
      { id: 'question', s: "I don't understand the homework. Can I ask a ___?", opts: ['question', 'pencil', 'computer'] },
    ],
  },
  {
    slug: 'words-body-clothes', he: 'גוף ובגדים', band1: 'clothing',
    pics: ['hand', 'foot', 'eye', 'ear', 'nose', 'hat', 'dress', 'umbrella'],
    gaps: [
      { id: 'jacket', s: "It's cold and windy outside. Put on your ___.", opts: ['jacket', 'ear', 'foot'] },
      { id: 'tooth', s: 'Mom, my ___ hurts when I eat something cold.', opts: ['tooth', 'hat', 'dress'] },
    ],
  },
  {
    slug: 'words-transport', he: 'תחבורה ומקומות', band1: 'transport',
    pics: ['car', 'bus', 'bicycle', 'airplane', 'train', 'boat', 'taxi', 'helicopter'],
    gaps: [
      { id: 'beach', s: "It's very hot. Let's go to the ___ and swim in the sea.", opts: ['beach', 'bus', 'train'] },
      { id: 'street', s: 'We live on a quiet ___ with a lot of trees and small houses.', opts: ['street', 'airplane', 'boat'] },
    ],
  },
  {
    slug: 'words-nature', he: 'טבע ומזג אוויר', band1: 'nature',
    pics: ['sun', 'tree', 'flower', 'rain', 'mountain', 'star', 'island', 'fire'],
    gaps: [
      { id: 'river', s: 'The ___ is very long, and its water goes all the way to the sea.', opts: ['river', 'star', 'fire'] },
      { id: 'grass', s: 'The ___ in the park is green and soft, so we sit on it.', opts: ['grass', 'sun', 'rain'] },
    ],
  },
  {
    slug: 'words-people-things', he: 'אנשים וחפצים', band1: 'everyday',
    pics: ['baby', 'doctor', 'farmer', 'king', 'cup', 'phone', 'key', 'camera'],
    gaps: [
      { id: 'watch', s: 'Look at my new ___! I wear it on my arm, and it tells me the time.', opts: ['watch', 'key', 'baby'] },
      { id: 'guitar', s: 'My brother plays the ___ and sings in a band.', opts: ['guitar', 'cup', 'phone'] },
    ],
  },
];

// --- 8 readings, 150-180 or 200-230 words (as in the spec), 5 questions each, 4 options, answer = index 0 ---
// Every question asks for inference or for putting two facts together: the right option is never a phrase
// copied from the text (src/__tests__/tnufa6.test.js checks this).
// text: one string per paragraph or line. type/typeHe: the text type (from the spec's list).
// write: one short writing task (the spec's writing part: words and sentences) + ONE short model answer.
export const TNUFA_READINGS = [
  {
    slug: 'reading-email-new-school', title: 'A New School', he: 'בית ספר חדש', type: 'email', typeHe: 'מייל',
    text: [
      'Hi Grandpa,',
      "How are you? I'm writing to you from our new apartment in Haifa. We moved here two weeks ago, and I started at my new school last Sunday.",
      "On the first day, I was very nervous. I didn't know anyone, and I sat alone at lunch. But on Tuesday, a girl named Shira asked me to play basketball with her friends at the break. Now we sit together in every lesson. She lives on our street, so we walk to school together every morning.",
      "My new teacher, Mr. Levi, is funny and kind. He gives us a lot of homework, but he always helps us when we don't understand something.",
      'The only bad thing is that the school is very big. Yesterday I went into the wrong classroom, and everybody laughed! I laughed too.',
      'Mom says you are coming to visit us next month. I want to show you my school and the beach near our home.',
      'Love,',
      'Noa',
    ],
    write: { task: 'Write to Noa: what can she show Grandpa when he visits? Write one or two sentences.', model: 'Noa can show Grandpa her new school and her friend Shira. They can also go to the beach together.' },
    questions: [
      { q: 'How did Noa feel at the end of her first week?', options: ['happier than on the first day', 'more nervous than on the first day', 'angry with Shira', 'sad about the homework'], answer: 0 },
      { q: 'Why do Noa and Shira walk to school together?', options: ['They live near each other.', 'Their mothers are friends.', 'Mr. Levi asked them to.', 'Shira is afraid to walk alone.'], answer: 0 },
      { q: 'What does Noa think about Mr. Levi?', options: ['He is a good teacher, even with all the homework.', 'He is too serious, and the class is afraid of him.', 'He never helps the students when they have a question.', 'He is not as nice as her old teacher.'], answer: 0 },
      { q: 'Why did everybody laugh yesterday?', options: ['Noa made a mistake about where to go.', 'Mr. Levi told a funny joke in the lesson.', 'Shira fell at the break.', 'Noa sang at lunch.'], answer: 0 },
      { q: 'What can we learn about Grandpa?', options: ["He doesn't live in Haifa.", "He is Noa's teacher.", "He lives on Noa's street.", 'He moved two weeks ago.'], answer: 0 },
    ],
  },
  {
    slug: 'reading-diary-zoo-trip', title: 'The Class Trip', he: 'הטיול של הכיתה', type: 'diary entry', typeHe: 'יומן',
    text: [
      'Thursday',
      'Dear Diary,',
      'Today was our class trip to the zoo in Jerusalem. We left school at eight o\'clock in the morning. The bus ride was two hours long, so I read my book and ate my sandwich on the bus. Bad idea! At ten o\'clock, when we arrived, I was already hungry again.',
      'First we saw the elephants. A baby elephant was playing with water, and it got all of us wet! Then our guide took us to see the lions, but they were sleeping under a tree the whole time. My friend Omer wanted to see them run, so he wasn\'t happy.',
      'After that, it started to rain. We ran into the bird house and stayed there for an hour. It was the best part of the day, because a big green bird said "Hello!" to our teacher.',
      'We came back to school at five. My legs hurt, but I want to go again next year.',
      'Ben',
    ],
    write: { task: 'What was the best part of a trip you went on with your class? Write one or two sentences.', model: 'The best part was the boat on the lake. We saw big fish under the water.' },
    questions: [
      { q: 'Why was Ben hungry at ten o\'clock?', options: ['He finished his food before they got to the zoo.', 'He forgot his sandwich and his book at home that day.', 'The zoo had no food.', 'He gave his sandwich to Omer.'], answer: 0 },
      { q: "Why wasn't Omer happy?", options: ["The lions didn't do anything interesting.", 'The baby elephant got him and his friends wet.', 'He was hungry.', 'He was afraid of the birds.'], answer: 0 },
      { q: 'Why did the class stay in the bird house for an hour?', options: ["They didn't want to get wet.", 'The guide was tired.', 'The birds were sleeping.', 'It was time to eat their lunch.'], answer: 0 },
      { q: 'How long was the whole day, from the time they left school until they came back?', options: ['nine hours', 'two hours', 'five hours', 'ten hours'], answer: 0 },
      { q: 'How does Ben feel about the trip?', options: ['It was tiring but fun.', 'It was boring.', 'It was too short.', 'He never wants to go to the zoo again.'], answer: 0 },
    ],
  },
  {
    slug: 'reading-notice-science-camp', title: 'Summer Science Camp', he: 'קייטנת מדע בקיץ', type: 'notice', typeHe: 'מודעה',
    text: [
      'SUMMER SCIENCE CAMP at the Green Park Library',
      'For children aged 9 to 12',
      'Do you like to ask questions? Do you want to build a robot, grow your own plants or learn about the stars? Come to our Science Camp this summer!',
      'When: Sunday to Thursday, 1-12 August, from 8:30 to 1:00',
      'Where: Room 4, on the second floor of the library',
      'What to bring: a hat, a bottle of water and something to eat. There is a kitchen, but we do not sell food.',
      'Every Thursday we go out to the park for a "science walk". On the last day, families can come to see the robots.',
      'Price: The first child in a family pays 400 shekels. A brother or sister pays only 300 shekels.',
      "There are only 20 places in each group, so don't wait! To join, write your name on the list at the library desk before 15 July.",
    ],
    write: { task: 'Do you want to go to the Science Camp? Write one or two sentences and say why.', model: 'Yes, I want to go to the camp, because I want to build a robot with other kids.' },
    questions: [
      { q: 'Which child can join the camp?', options: ['Yael, who is 10 and loves robots', 'Tom, who is 7 and likes plants', 'Rina, who is 14 and likes the stars', 'Avi, who is 6 and likes games'], answer: 0 },
      { q: 'Why do children need to bring something to eat?', options: ["They can't buy food at the camp.", 'The kitchen at the library is closed in the summer.', 'They eat in the park every day.', 'The library sells only drinks.'], answer: 0 },
      { q: 'Two sisters are going to the camp. How much will their family pay?', options: ['700 shekels', '600 shekels', '800 shekels', '300 shekels'], answer: 0 },
      { q: 'What will the children do on the first Thursday of the camp?', options: ['They will learn outside the library.', 'Their families will come to see the robots.', 'They will stay at home.', 'They will build a kitchen.'], answer: 0 },
      { q: 'Why does the notice say "don\'t wait"?', options: ['The camp may become full.', 'The camp starts in July.', 'The library closes early.', 'The price is going up.'], answer: 0 },
    ],
  },
  {
    slug: 'reading-info-night-animals', title: 'Animals of the Night', he: 'חיות הלילה', type: 'informative text', typeHe: 'טקסט מידע',
    text: [
      'When we go to sleep, many animals wake up. These animals sleep during the day and look for food at night.',
      'Why do they do this? In some places, the days are very hot. At night it is cooler, so it is easier to move around. The dark also helps small animals to hide from big animals that want to eat them.',
      'Owls are birds that hunt at night. They have very big eyes, so they can see well when there is not much light. They can also hear very well. An owl can hear a mouse walking on the grass from far away. When an owl flies, it makes almost no noise.',
      'Bats are not birds, but they can fly. Most bats eat insects. A bat makes high sounds and listens to them when they come back. This way, it can find its food even in the dark.',
      'In the desert in Israel, there are many animals of the night, like the fox and the hedgehog. People who go camping in the desert don\'t often see these animals. But in the morning, they can sometimes see where the animals walked in the sand.',
      'So the next time you go to bed, remember: for some animals, the day is just starting!',
    ],
    write: { task: 'Choose one animal from the text. Write two things that it can do at night.', model: 'A bat can fly in the dark. It can find insects with sound.' },
    questions: [
      { q: 'What is the text mostly about?', options: ['animals that are busy when it is dark', 'the best birds in Israel', 'how to go camping in the desert with your family', 'why bats and birds are the same'], answer: 0 },
      { q: 'Why do some small animals look for food at night?', options: ['It is harder for other animals to see them.', "They can't see anything when there is a lot of light.", 'They like to be cold.', 'There is more food at night.'], answer: 0 },
      { q: 'How does an owl find a mouse in the dark?', options: ['It uses its eyes and its ears.', 'It makes a loud noise.', 'It waits for the morning.', 'It listens to its own sounds.'], answer: 0 },
      { q: 'Which sentence about bats is true?', options: ['They use sound to find food.', 'They are a kind of bird.', 'They hunt mice on the grass.', 'They look for food only in the day.'], answer: 0 },
      { q: "Why don't campers often see the fox and the hedgehog?", options: ['The animals come out while the campers are sleeping.', 'There are no animals in the desert.', 'The animals in the desert are too big and too fast to see.', 'The animals live only in the north.'], answer: 0 },
    ],
  },
  {
    slug: 'reading-story-lost-key', title: 'The Lost Key', he: 'המפתח שהלך לאיבוד', type: 'story', typeHe: 'סיפור',
    text: [
      'Every day after school, Yoni goes home alone. His parents work until five, so he has a key to the front door. He always keeps it in the small pocket of his school bag.',
      "One Monday, Yoni came home and opened his bag. The key wasn't there! He looked in every pocket. He looked in his books and in his lunch box. Nothing.",
      'It was cold outside, and it was starting to get dark. Yoni sat on the stairs and thought, "What did I do today?" In the morning he had math. Then he had sports, and he put his bag on the grass near the basketball court. Maybe the key fell out there?',
      'He didn\'t want to call his mother at work. She always says, "Don\'t lose your key!" So he walked next door to Mrs. Cohen. She is old, and she lives alone with her big gray cat.',
      '"Come in, Yoni," she said with a smile. "Your mom gave me a key to your home last year, just in case." She made him hot chocolate, and they played cards until his mother came home.',
      'The next morning, Yoni ran to the basketball court before school. His key was there, on the grass. That afternoon, he bought a long red string and tied the key to his bag.',
    ],
    write: { task: 'Write one more idea for Yoni: how can he keep his key safe?', model: 'Yoni can put the key in his shoe. He can also check his bag before he goes home.' },
    questions: [
      { q: 'Why does Yoni need a key?', options: ['Nobody is at home when he comes back from school.', 'He wants to open his school bag.', 'His door is always open.', 'Mrs. Cohen asks him to come in and feed her big gray cat.'], answer: 0 },
      { q: "Why didn't Yoni call his mother?", options: ['He thought she would be angry.', 'She was sitting next to him.', 'She told him to go to Mrs. Cohen.', 'She was already at home.'], answer: 0 },
      { q: "Why did Mrs. Cohen have a key to Yoni's home?", options: ["Yoni's mother wanted help if there was a problem.", 'She found it on the grass near the basketball court.', "She is Yoni's grandmother.", "She lives in Yoni's home."], answer: 0 },
      { q: 'Where was the key all night?', options: ['outside, at school', "in Mrs. Cohen's home", "in Yoni's lunch box", 'on the stairs'], answer: 0 },
      { q: 'Why did Yoni tie the key to his bag?', options: ["so that he won't lose it again", 'because red is his favorite color', 'because Mrs. Cohen asked him to', 'so that his mother can find it'], answer: 0 },
    ],
  },
  {
    slug: 'reading-interview-young-cook', title: 'Meet a Young Cook', he: 'ראיון עם בשלנית צעירה', type: 'interview', typeHe: 'ראיון',
    text: [
      'This week, our school newspaper talked to Lia Mor from class 6B. Lia came second in a cooking competition for children on TV.',
      'Q: Lia, when did you start cooking?',
      'Lia: When I was seven. My grandmother is from Morocco, and every Friday I helped her in the kitchen. At first I only washed the vegetables. Later she let me cut them and make the salads.',
      'Q: What do you like to cook most?',
      "Lia: Soups! In the winter I make a soup with carrots and sweet potatoes. My little brother doesn't like vegetables, but he eats two bowls of my soup.",
      'Q: Was it hard to cook on TV?',
      'Lia: Yes! There were cameras everywhere, and we had only thirty minutes for each dish. In the last round, my cake was in the oven for too long, and the top was black. I was sure I lost. But the judges liked the taste.',
      'Q: What do you want to do in the future?',
      "Lia: I want to open a small restaurant with my grandmother's food. But first I need to finish school!",
      'Q: Do you have any advice for kids who want to cook?',
      'Lia: Start with something easy, like a sandwich or a salad. And always ask an adult before you use a knife or the oven.',
    ],
    write: { task: 'Write one more question for Lia.', model: 'What is your favorite dish from your grandmother?' },
    questions: [
      { q: 'Who taught Lia to cook?', options: ['her grandmother', 'her mother', 'a famous cook on TV', 'her teacher'], answer: 0 },
      { q: "What does the story about Lia's brother tell us?", options: ["Even people who don't like vegetables enjoy her soup.", 'Her brother cooks better than Lia.', 'Lia makes soup only in the summer.', 'Her brother helps her to cut the vegetables in the kitchen.'], answer: 0 },
      { q: 'Why did Lia think she lost?', options: ["Her cake didn't look good.", 'She was late.', "The judges didn't taste her food.", 'She forgot to make a salad.'], answer: 0 },
      { q: 'Why does Lia tell kids to ask an adult?', options: ['Some things in the kitchen can be dangerous.', 'Adults always cook better.', "Kids can't make a sandwich or a salad without help.", 'The oven is always broken.'], answer: 0 },
      { q: 'What is the best title for this interview?', options: ["From Grandma's Kitchen to TV", 'How to Make a Chocolate Cake at Home', 'My Brother Hates Vegetables', 'A Restaurant in Morocco'], answer: 0 },
    ],
  },
  {
    slug: 'reading-web-book-page', title: 'The Secret Island', he: 'האי הסודי', type: 'web page', typeHe: 'עמוד באתר של ספרייה',
    text: [
      'NEW AT THE LIBRARY: The Secret Island',
      'A story for readers aged 9 to 12 · 120 pages',
      'Max and his sister Ella are spending the summer with their uncle, who has a small boat. One morning, they find an old map in the boat. On the map there is an island that is not on any other map. The children decide to look for it, but they don\'t tell their uncle. Soon a storm begins, and the boat is far from the beach...',
      'Will they find the island? And how will they get home?',
      'What readers say:',
      "★★★★★ Gal, 11: I read this book in two days! I couldn't stop. The part with the storm was scary but exciting. I hope there will be a second book.",
      '★★☆☆☆ Ron, 12: The story was OK, but it was too easy for me. I knew the end from the middle of the book. Maybe it is better for younger kids.',
      'You can borrow it from your school library.',
    ],
    write: { task: 'Write about a book that you like, like Gal and Ron did. Write one or two sentences.', model: 'I like a book about a girl and her dog. It is funny, and the end is a little sad.' },
    questions: [
      { q: 'What is the problem in the story?', options: ['The children are in danger at sea.', 'Their uncle loses his boat and his old map.', 'Ella is sick.', 'The map is in a museum.'], answer: 0 },
      { q: 'Why is the island special?', options: ['Nobody knows about it.', 'It has a big library.', 'Their uncle lives there.', 'It is near the beach.'], answer: 0 },
      { q: 'What did Gal think of the book?', options: ['Gal enjoyed it a lot.', 'Gal thought it was boring.', "Gal didn't finish it.", 'Gal thought it was too easy.'], answer: 0 },
      { q: "Why didn't Ron like the book very much?", options: ["The story wasn't surprising for him.", 'It was too scary.', 'It was too long.', "He didn't understand the old map in the story."], answer: 0 },
      { q: 'Who will probably enjoy this book most?', options: ['Noa, 9, who loves adventure stories', 'Tom, 14, who likes hard books about science', 'Dan, 5, who likes picture books', "Rina, 12, who doesn't like stories about the sea"], answer: 0 },
    ],
  },
  {
    slug: 'reading-letter-sports-day', title: 'Sports Day', he: 'יום ספורט', type: 'letter and schedule', typeHe: 'מכתב ולוח זמנים',
    text: [
      'Dear parents,',
      'Next Friday is our school Sports Day. All the classes will spend the day at the sports field next to the school, not in the classrooms.',
      'Here is the plan for class 6:',
      '8:00 Meet in the classroom and get your team shirt',
      '8:30 Running races',
      '9:30 Break: water and fruit',
      '10:00 Basketball and football games',
      '11:30 Swimming at the town pool (bring a swimsuit and a towel)',
      '12:30 Lunch together on the grass',
      '1:00 Prizes and photos, then home',
      'Please make sure your child has a hat, sun cream and a big bottle of water. It is going to be a hot day. Children who don\'t want to swim can help the sports teacher at the pool.',
      'The school will give every child lunch, but you can send a snack too. Please don\'t send glass bottles.',
      'If it rains, we will move the games into the school gym and stay at school until 1:00.',
      'Parents are welcome to come and watch the running races in the morning. Please stand behind the white line and do not walk on the track. We will put the photos from Sports Day on the class website next week.',
      'Thank you,',
      'Ms. Avraham, class 6 teacher',
    ],
    write: { task: 'Write a short message to Ms. Avraham: you can\'t come to Sports Day. Say why.', model: 'Dear Ms. Avraham, I can\'t come to Sports Day on Friday because I am sick. Sorry! Dana' },
    questions: [
      { q: 'Why did Ms. Avraham write this letter?', options: ['to tell parents about a special day and what to send', 'to ask parents to come to the town pool and swim with the class', 'to ask parents for money', 'to tell parents that the school is closed'], answer: 0 },
      { q: 'Dana does not want to swim. What will she probably do at 11:30?', options: ['She will help a teacher next to the water.', 'She will go home.', 'She will eat lunch.', 'She will play basketball with the other children.'], answer: 0 },
      { q: 'How long will the children play basketball and football?', options: ['an hour and a half', 'half an hour', 'one hour', 'two hours'], answer: 0 },
      { q: 'Why does the teacher ask for hats and water?', options: ['The children will be in the sun for many hours.', 'The gym is cold.', 'They need them for the photos at the end of the day.', 'The children will sell them.'], answer: 0 },
      { q: 'What will be different if it rains?', options: ["The children won't leave the school.", 'The children will go home at 8:30.', 'There will be no lunch.', 'The children will swim in the school gym instead of the pool.'], answer: 0 },
    ],
  },
];

// --- 3 phrase sets (the spec's "lexical chunks"): a short line with a gap, pick the phrase; answer = index 0 ---
export const TNUFA_PHRASE_SETS = [
  {
    slug: 'phrases-meeting-people', he: 'פוגשים אנשים ומדברים בנימוס',
    items: [
      { s: 'A: Hi, I\'m Dana.\nB: Hi, Dana. ___ I\'m Ron.', opts: ['Nice to meet you.', 'See you later.', "You're welcome."] },
      { s: 'A: Thank you for your help!\nB: ___', opts: ["You're welcome.", 'Excuse me.', 'Good night.'] },
      { s: 'A: ___ Where is the library?\nB: It\'s on the second floor.', opts: ['Excuse me.', 'Happy birthday!', 'Never mind.'] },
      { s: 'A: How are you today?\nB: ___', opts: ["I'm fine, thanks.", "I'm ten years old.", "It's Monday."] },
      { s: "A: Oh no, I broke your pencil. I'm sorry!\nB: ___ I have another one.", opts: ['Never mind.', 'Well done!', 'Nice to meet you.'] },
      { s: "A: I'm going home now. Bye!\nB: Bye! ___", opts: ['See you tomorrow.', 'Come in.', 'How old are you?'] },
      { s: 'A: Today is my birthday!\nB: ___', opts: ['Happy birthday!', 'Good luck!', "I'm sorry."] },
      { s: 'A: I have a big test tomorrow.\nB: ___', opts: ['Good luck!', 'Happy birthday!', 'Thank you.'] },
      { s: 'A: ___\nB: Yes, of course. Here you are.', opts: ['Can I have some water, please?', 'What time is it?', 'Where do you live?'] },
      { s: 'A: Knock, knock.\nB: ___ The door is open.', opts: ['Come in!', 'Goodbye!', 'Be careful!'] },
    ],
  },
  {
    slug: 'phrases-time-and-place', he: 'זמן ומקום',
    items: [
      { s: "The clock says 7:15. It's ___.", opts: ['a quarter past seven', 'a quarter to seven', 'half past seven'] },
      { s: "I don't take the bus. I walk to school. I go ___.", opts: ['on foot', 'by car', 'by plane'] },
      { s: "We don't have school on Saturday, so I stay ___ and read.", opts: ['at home', 'at school', 'on time'] },
      { s: "The film starts at 6:00. Please don't be late. Come ___!", opts: ['on time', 'last night', 'next year'] },
      { s: 'I play football on Tuesday and on Thursday. I play ___ a week.', opts: ['twice', 'once', 'three times'] },
      { s: '___ I went to the beach. Today I am at school.', opts: ['Yesterday', 'Tomorrow', 'Next week'] },
      { s: "My birthday is in March. Now it's January, so my birthday is ___.", opts: ['in two months', 'two months ago', 'today'] },
      { s: "The cat isn't in the box. It's sitting ___ the box, on the floor.", opts: ['next to', 'inside', 'on top of'] },
      { s: 'I get up early ___, at 6:30.', opts: ['in the morning', 'at night', 'in the evening'] },
      { s: 'We live ___ the school, so I go there by bus.', opts: ['far from', 'next to', 'in front of'] },
    ],
  },
  {
    slug: 'phrases-school-and-friends', he: 'בכיתה ועם חברים',
    items: [
      { s: 'A: What does "kitchen" mean?\nB: ___ Let\'s look in the dictionary.', opts: ["I don't know.", 'I agree.', 'Well done!'] },
      { s: 'Teacher: You got 100 on your test, Tom. ___', opts: ['Well done!', 'Never mind.', 'Excuse me.'] },
      { s: 'A: Can I use your eraser?\nB: ___ Here you are.', opts: ['Of course.', 'No, thanks.', 'Get well soon.'] },
      { s: "A: Let's play basketball after school!\nB: ___ I love basketball.", opts: ['Good idea!', 'Get well soon!', 'Excuse me.'] },
      { s: "A: Do you want some cake?\nB: ___ I'm not hungry.", opts: ['No, thank you.', 'Yes, please.', 'Happy birthday.'] },
      { s: "Student: ___ I didn't hear the question.", opts: ['Can you say it again, please?', 'Can I go home now?', 'Can you open the window?'] },
      { s: 'A: I think English is easy and fun.\nB: ___ I love English too!', opts: ['I agree.', "I don't agree.", 'I forgot.'] },
      { s: "A: I'm sick. I can't come to school today.\nB: Oh no! ___", opts: ['Get well soon!', 'Good luck!', 'Have fun!'] },
      { s: "A: We're going to the beach this weekend!\nB: ___", opts: ['Have fun!', 'Get well soon!', "I'm sorry to hear that."] },
      { s: 'A: Whose pencil is this?\nB: ___ My name is on it.', opts: ["It's mine.", "It's yours.", "It's Dana's."] },
    ],
  },
];

// --- Hebrew UI copy (the owner reads every line: briefs/tnufa6-hebrew-for-owner.md is generated from here) ---
// Gender-neutral plural forms. Facts about the test come only from the spec (TNUFA_SPEC_URL).
export const TNUFA_UI = {
  crumbHe: 'עברית',
  landingName: 'מבחן תנופה באנגלית לכיתה ו׳',
  landingTitle: 'מבחן תנופה באנגלית כיתה ו׳ 2027 — תרגול חינם: מילים, קטעי קריאה וביטויים',
  landingDesc: 'תרגול חינם למבחן תנופה באנגלית לכיתה ו׳ (5 במאי 2027): 8 בדיקות מילים עם תמונות, 8 קטעי קריאה באורך של המבחן עם שאלות הסקה, ו-3 סטים של ביטויים. בלי הרשמה.',
  landingH1: 'תרגול למבחן תנופה באנגלית לכיתה ו׳',
  landingAnswer: 'המבחן הארצי באנגלית לכיתה ו׳ (תנופה) מתוכנן ליום רביעי, 5 במאי 2027, בשעה 10:00. כאן יש תרגול חינם שכתבנו לפי המפרט הפומבי של המבחן: 8 בדיקות מילים עם תמונות, 8 קטעי קריאה באורך של המבחן ו-3 סטים של ביטויים. כל תרגול נמשך כ-10 דקות.',
  coverLine: 'התרגול כאן מכסה את רוב הנושאים של המבחן, לא את כולם. האתר אינו קשור לראמ״ה או למשרד החינוך.',
  verbsH: 'גם פעלים',
  verbsIntro: 'במבחן יש גם פעלים. אפשר לתרגל פעלים של תנועה, כמו run, clap ו-wave, במשחק Simon Says או בדף עבודה להדפסה.',
  verbsGame: 'למשחק Simon Says ←',
  verbsSheet: 'לדף העבודה עם הפעלים ←',
  homeCardSub: 'מילים, קטעי קריאה, ביטויים וכתיבה',
  writeH: 'כתיבה',
  writeIntro: 'משימה קצרה, כמו בחלק הכתיבה של המבחן. כתבו באנגלית משפט אחד או שניים, ואז פתחו את התשובה לדוגמה. מה שכותבים כאן לא נשמר ולא נשלח.',
  writeLabel: 'התשובה שלכם',
  modelBtn: 'תשובה לדוגמה',
  modelNote: 'זו רק דוגמה אחת. גם תשובה אחרת יכולה להיות נכונה, אם היא עונה על המשימה.',
  printWrite: 'כתבו באנגלית משפט אחד או שניים:',
  weakLine: 'כדאי לחזור על: {name}',
  doneLine: 'סיימתם {n} מתוך {total} תרגולים במכשיר הזה.',
  specH: 'מה יש במבחן?',
  specIntro: 'לפי המפרט שפרסמה ראמ״ה למבחן של 2027:',
  specItems: [
    'כ-30 שאלות: בערך חצי שאלות אמריקאיות וחצי שאלות פתוחות.',
    'אוצר מילים (כ-15%): 8 עד 10 שאלות, למשל מילה שמתאימה לתמונה או השלמת משפט, ממילים של Pre-Band I ושל Band I, כולל ביטויים קבועים.',
    'הבנת הנקרא (כ-65%): טקסטים מסוגים שונים, כמו מייל, יומן, מודעה, ראיון ולוח זמנים, באורך של משפט, פסקה, 150-180 מילים או 200-230 מילים. השאלות בודקות הבנה של מה שכתוב, הסקת מסקנות וחיבור בין חלקים בטקסט.',
    'כתיבה (כ-20%): כתיבת מילים ומשפטים. כאן יש משימת כתיבה קצרה בסוף כל קטע קריאה, עם תשובה לדוגמה.',
    'המבחן נמשך 90 דקות, ותלמידים שצריכים יכולים לקבל עוד 30 דקות.',
  ],
  specLink: 'המפרט המלא של ראמ״ה (PDF, באנגלית)',
  wordsH: 'בדיקות מילים',
  wordsIntro: 'בכל בדיקה 10 שאלות: 8 תמונות שבוחרים להן את המילה הנכונה באנגלית, ו-2 משפטים שמשלימים במילה החסרה. אחרי הבדיקה יש רשימה של כל המילים עם הגייה ותרגום.',
  readingH: 'קטעי קריאה',
  readingIntro: 'קטעים שכתבנו באורך של המבחן, מסוגים שונים. בכל קטע 5 שאלות, ורובן לא נענות במילים שמופיעות בקטע: צריך להבין, להסיק ולחבר בין פרטים.',
  phrasesH: 'ביטויים',
  phrasesIntro: 'ביטויים קבועים שמשתמשים בהם כל יום. בכל שאלה שורה קצרה עם מקום ריק, ובוחרים את הביטוי שמתאים.',
  planH: 'איך לתרגל?',
  planItems: [
    'תרגול אחד ביום, כעשר דקות. אפשר להתחיל מבדיקות המילים ולעבור לקטעי הקריאה.',
    'בקטעי הקריאה קוראים בשקט, כמו במבחן, ורק אחר כך עונים. אם התשובה לא נכונה, חוזרים לקטע ומחפשים את הרמז.',
    'בסוף כל תרגול רואים כמה תשובות היו נכונות בניסיון הראשון. בעמוד הזה מופיעה התוצאה של כל תרגול, ואיזה תרגול כדאי לעשות שוב.',
  ],
  wordsN: '{n} מילים',
  questionsN: '{n} שאלות',
  checkName: 'בדיקת מילים: {name}',
  checkTitle: 'מבחן תנופה באנגלית כיתה ו׳: בדיקת מילים — {name}',
  checkDesc: 'תרגול לחלק אוצר המילים במבחן תנופה באנגלית לכיתה ו׳: 10 שאלות בנושא {name}, תמונה ומילה והשלמת משפט, עם רשימת המילים, הגייה ותרגום. חינם, בלי הרשמה.',
  checkAnswer: '8 תמונות: בוחרים את המילה באנגלית שמתאימה לתמונה. אחר כך 2 משפטים: בוחרים את המילה החסרה. התשובה נבדקת מיד, ובסוף רואים כמה תשובות נכונות היו בניסיון הראשון.',
  picQ: 'איזו מילה מתאימה לתמונה?',
  picAlt: 'תמונה {n}',
  gapQ: 'השלימו את המשפט:',
  listH: 'המילים בבדיקה',
  listNote: 'ליד כל מילה מסומנת הרמה שלה לפי רשימת Band I של משרד החינוך. הרשימה עצמה אינה מועתקת לכאן.',
  moreWords: 'עוד תרגול על המילים בנושא הזה ←',
  readingName: 'קטע קריאה: {title}',
  readingTitle: 'מבחן תנופה באנגלית כיתה ו׳: קטע קריאה — {title} ({tr})',
  readingDesc: 'קטע קריאה באנגלית לתרגול למבחן תנופה בכיתה ו׳: {type} של {w} מילים ו-5 שאלות הבנה והסקה. חינם, בלי הרשמה.',
  readingAnswer: '{type} באנגלית, {w} מילים. קוראים את כל הקטע בשקט, כמו במבחן, ואז עונים על 5 שאלות. רוב התשובות לא כתובות בקטע באותן מילים: צריך להבין ולהסיק. בסוף יש משימת כתיבה קצרה.',
  phrasesName: 'ביטויים: {name}',
  phrasesTitle: 'מבחן תנופה באנגלית כיתה ו׳: ביטויים — {name}',
  phrasesDesc: 'תרגול ביטויים קבועים באנגלית למבחן תנופה בכיתה ו׳: 10 שיחות קצרות ומשפטים עם מקום ריק, {name}. חינם, בלי הרשמה.',
  phrasesAnswer: 'בכל שאלה שיחה קצרה או משפט עם מקום ריק. בוחרים את הביטוי שמתאים, והתשובה נבדקת מיד.',
  questionsH: 'שאלות',
  right: 'נכון!',
  tryWords: 'לא בדיוק. נסו שוב.',
  tryReading: 'לא בדיוק. חזרו לקטע, חפשו רמז ונסו שוב.',
  tryPhrases: 'לא בדיוק. קראו שוב את כל השורה ונסו שוב.',
  scoreAll: 'בניסיון הראשון — כל הכבוד!',
  scoreSome: 'בניסיון הראשון. כל השאלות נפתרו!',
  printBtn: 'הדפסה עם השאלות ודף תשובות',
  printName: 'שם:',
  printDate: 'תאריך:',
  printTask: 'קראו את הקטע, ואז הקיפו את התשובה הנכונה.',
  printQr: 'סרקו כדי לתרגל את הקטע באתר — חינם, בלי הרשמה.',
  answerKey: 'דף תשובות',
  next: 'לתרגול הבא: {name} ←',
  backToLanding: 'לכל התרגולים למבחן ←',
  faq: [
    ['מתי המבחן?', 'לפי המפרט של ראמ״ה, מבחן תנופה באנגלית לכיתה ו׳ מתוכנן ליום רביעי, 5 במאי 2027, בשעה 10:00. המבחן נמשך 90 דקות, ותלמידים שצריכים יכולים לקבל עוד 30 דקות.'],
    ['האם הילד מקבל ציון במבחן?', 'לפי המפרט, ראמ״ה לא מוסרת ציון לתלמיד, לכיתה או לבית הספר. בית הספר מקבל דוח על החוזקות והחולשות שלו. לכן אין סיבה ללחץ: התרגול כאן הוא כדי להכיר את סוגי השאלות ולהרגיש בטוחים.'],
    ['האם אלה שאלות מהמבחן?', 'לא. כתבנו את כל השאלות והקטעים בעצמנו, לפי המפרט הפומבי של המבחן. האתר אינו קשור לראמ״ה או למשרד החינוך.'],
    ['מה עם חלק הכתיבה?', 'חלק הכתיבה הוא כ-20% מהמבחן. בסוף כל קטע קריאה יש כאן משימת כתיבה קצרה ותשובה אחת לדוגמה. האתר לא בודק את מה שכותבים: משווים לבד לדוגמה.'],
    ['כמה זה עולה?', 'חינם. בלי הרשמה, בלי פרסומות ובלי להוריד אפליקציה. עובד בדפדפן בטלפון, בטאבלט ובמחשב.'],
  ],
  footerNote: 'התרגול נכתב על ידי Children Do English לפי המפרט הפומבי של המבחן. האתר אינו קשור לראמ״ה או למשרד החינוך ואינו מטעמם, והשאלות אינן שאלות מהמבחן.',
};

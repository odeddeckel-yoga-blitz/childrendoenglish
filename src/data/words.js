// 531 curated words across 13 categories, 3 difficulty levels

import { pictureStyle } from './imageStyle.js';

export const WORDS = [
  // === ANIMALS ===
  // Beginner
  { id: 'cat', word: 'cat', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A small furry pet that purrs', exampleSentence: 'The cat sat on the mat.', phonetic: '/kæt/', hebrewTranslation: 'חתול', imageUrl: '/images/cat.webp' },
  { id: 'dog', word: 'dog', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A friendly pet that barks', exampleSentence: 'The dog wagged its tail.', phonetic: '/dɒɡ/', hebrewTranslation: 'כלב', imageUrl: '/images/dog.webp' },
  { id: 'fish', word: 'fish', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'An animal that lives in water', exampleSentence: 'The fish swam in the pond.', phonetic: '/fɪʃ/', hebrewTranslation: 'דג', imageUrl: '/images/fish.webp' },
  { id: 'bird', word: 'bird', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'An animal with feathers that can fly', exampleSentence: 'A bird sang in the tree.', phonetic: '/bɜːrd/', hebrewTranslation: 'ציפור', imageUrl: '/images/bird.webp' },
  { id: 'rabbit', word: 'rabbit', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A small animal with long ears that hops', exampleSentence: 'The rabbit hopped across the garden.', phonetic: '/ˈræbɪt/', hebrewTranslation: 'ארנב', imageUrl: '/images/rabbit.webp' },
  { id: 'horse', word: 'horse', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A large animal that people ride', exampleSentence: 'The horse ran across the field.', phonetic: '/hɔːrs/', hebrewTranslation: 'סוס', imageUrl: '/images/horse.webp' },
  { id: 'cow', word: 'cow', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A farm animal that gives us milk', exampleSentence: 'The cow stood in the green field.', phonetic: '/kaʊ/', hebrewTranslation: 'פרה', imageUrl: '/images/cow.webp' },
  // Intermediate
  { id: 'elephant', word: 'elephant', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A very large animal with a long trunk', exampleSentence: 'The elephant sprayed water with its trunk.', phonetic: '/ˈɛlɪfənt/', hebrewTranslation: 'פיל', imageUrl: '/images/elephant.webp' },
  { id: 'dolphin', word: 'dolphin', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A smart sea animal that jumps out of water', exampleSentence: 'The dolphin jumped over the wave.', phonetic: '/ˈdɒlfɪn/', hebrewTranslation: 'דולפין', imageUrl: '/images/dolphin.webp' },
  { id: 'penguin', word: 'penguin', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A black and white bird that cannot fly but swims well', exampleSentence: 'The penguin waddled on the ice.', phonetic: '/ˈpɛŋɡwɪn/', hebrewTranslation: 'פינגווין', imageUrl: '/images/penguin.webp' },
  { id: 'giraffe', word: 'giraffe', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'The tallest animal with a very long neck', exampleSentence: 'The giraffe ate leaves from the tall tree.', phonetic: '/dʒɪˈræf/', hebrewTranslation: 'ג\'ירפה', imageUrl: '/images/giraffe.webp' },
  // Advanced
  { id: 'turtle', word: 'turtle', level: 'advanced', partOfSpeech: 'noun', category: 'animals', definition: 'A slow animal that carries a shell on its back', exampleSentence: 'The turtle walked slowly to the pond.', phonetic: '/ˈtɜːrtəl/', hebrewTranslation: 'צב', imageUrl: '/images/turtle.webp' },
  { id: 'parrot', word: 'parrot', level: 'advanced', partOfSpeech: 'noun', category: 'animals', definition: 'A colorful bird that can copy words people say', exampleSentence: 'The parrot said hello to everyone.', phonetic: '/ˈpærət/', hebrewTranslation: 'תוכי', imageUrl: '/images/parrot.webp' },
  { id: 'flamingo', word: 'flamingo', level: 'advanced', partOfSpeech: 'noun', category: 'animals', definition: 'A tall bird with a long neck and long pink legs', exampleSentence: 'The flamingo stood on one leg.', phonetic: '/fləˈmɪŋɡoʊ/', hebrewTranslation: 'פלמינגו', imageUrl: '/images/flamingo.webp' },
  { id: 'cheetah', word: 'cheetah', level: 'advanced', partOfSpeech: 'noun', category: 'animals', definition: 'The fastest animal on land with spotted fur', exampleSentence: 'The cheetah ran faster than any other animal.', phonetic: '/ˈtʃiːtə/', hebrewTranslation: 'צ\'יטה', imageUrl: '/images/cheetah.webp' },
  // Beginner (new)
  { id: 'duck', word: 'duck', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A bird that swims and says quack', exampleSentence: 'The duck swam across the pond.', phonetic: '/dʌk/', hebrewTranslation: 'ברווז', imageUrl: '/images/duck.webp' },
  { id: 'pig', word: 'pig', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A pink farm animal with a curly tail', exampleSentence: 'The pig rolled in the mud.', phonetic: '/pɪɡ/', hebrewTranslation: 'חזיר', imageUrl: '/images/pig.webp' },
  { id: 'hen', word: 'hen', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A farm bird that lays eggs', exampleSentence: 'The hen sat on her eggs.', phonetic: '/hɛn/', hebrewTranslation: 'תרנגולת', imageUrl: '/images/hen.webp' },
  { id: 'ant', word: 'ant', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A tiny insect that lives in big groups', exampleSentence: 'The ant carried a crumb of bread.', phonetic: '/ænt/', hebrewTranslation: 'נמלה', imageUrl: '/images/ant.webp' },
  { id: 'bee', word: 'bee', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A small flying insect that makes honey', exampleSentence: 'The bee flew from flower to flower.', phonetic: '/biː/', hebrewTranslation: 'דבורה', imageUrl: '/images/bee.webp' },
  { id: 'mouse', word: 'mouse', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A very small animal with a long tail', exampleSentence: 'A little mouse ran across the floor.', phonetic: '/maʊs/', hebrewTranslation: 'עכבר', imageUrl: '/images/mouse.webp' },
  // Intermediate (new)
  { id: 'snake', word: 'snake', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A long animal with no legs that slithers on the ground', exampleSentence: 'The snake slid through the grass.', phonetic: '/sneɪk/', hebrewTranslation: 'נחש', imageUrl: '/images/snake.webp' },
  { id: 'tiger', word: 'tiger', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A big wild cat with orange and black stripes', exampleSentence: 'The tiger rested under a tree.', phonetic: '/ˈtaɪɡər/', hebrewTranslation: 'טיגריס', imageUrl: '/images/tiger.webp' },
  { id: 'zebra', word: 'zebra', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A horse-like animal with black and white stripes', exampleSentence: 'The zebra ran across the savanna.', phonetic: '/ˈziːbrə/', hebrewTranslation: 'זברה', imageUrl: '/images/zebra.webp' },
  { id: 'deer', word: 'deer', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A gentle forest animal with big antlers', exampleSentence: 'A deer stood quietly in the woods.', phonetic: '/dɪr/', hebrewTranslation: 'אייל', imageUrl: '/images/deer.webp' },
  { id: 'goat', word: 'goat', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A farm animal with horns that climbs well', exampleSentence: 'The goat climbed up the rocky hill.', phonetic: '/ɡoʊt/', hebrewTranslation: 'עז', imageUrl: '/images/goat.webp' },
  { id: 'shark', word: 'shark', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A large fish with sharp teeth', exampleSentence: 'The shark swam near the coral reef.', phonetic: '/ʃɑːrk/', hebrewTranslation: 'כריש', imageUrl: '/images/shark.webp' },
  // Advanced (new)
  { id: 'crocodile', word: 'crocodile', level: 'advanced', partOfSpeech: 'noun', category: 'animals', definition: 'A large reptile with a long snout and strong jaws', exampleSentence: 'The crocodile lay still by the river.', phonetic: '/ˈkrɒkədaɪl/', hebrewTranslation: 'תנין', imageUrl: '/images/crocodile.webp' },
  { id: 'kangaroo', word: 'kangaroo', level: 'advanced', partOfSpeech: 'noun', category: 'animals', definition: 'An animal from Australia that hops and carries babies in a pouch', exampleSentence: 'The kangaroo hopped across the field.', phonetic: '/ˌkæŋɡəˈruː/', hebrewTranslation: 'קנגורו', imageUrl: '/images/kangaroo.webp' },
  { id: 'hippo', word: 'hippo', level: 'advanced', partOfSpeech: 'noun', category: 'animals', definition: 'A huge animal that spends most of its time in water', exampleSentence: 'The hippo opened its enormous mouth.', phonetic: '/ˈhɪpoʊ/', hebrewTranslation: 'היפופוטם', imageUrl: '/images/hippo.webp' },
  { id: 'butterfly', word: 'butterfly', level: 'advanced', partOfSpeech: 'noun', category: 'animals', definition: 'A beautiful insect with colorful wings', exampleSentence: 'The butterfly landed on a flower.', phonetic: '/ˈbʌtərflaɪ/', hebrewTranslation: 'פרפר', imageUrl: '/images/butterfly.webp' },
  { id: 'camel', word: 'camel', level: 'advanced', partOfSpeech: 'noun', category: 'animals', definition: 'A large desert animal with one or two humps', exampleSentence: 'The camel walked slowly through the desert.', phonetic: '/ˈkæməl/', hebrewTranslation: 'גמל', imageUrl: '/images/camel.webp' },
  { id: 'panda', word: 'panda', level: 'advanced', partOfSpeech: 'noun', category: 'animals', definition: 'A black and white bear that eats bamboo', exampleSentence: 'The panda chewed on a stick of bamboo.', phonetic: '/ˈpændə/', hebrewTranslation: 'פנדה', imageUrl: '/images/panda.webp' },

  // === FOOD ===
  // Beginner
  { id: 'apple', word: 'apple', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A round red or green fruit', exampleSentence: 'I ate a red apple for lunch.', phonetic: '/ˈæpəl/', hebrewTranslation: 'תפוח', imageUrl: '/images/apple.webp' },
  { id: 'banana', word: 'banana', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A long yellow fruit', exampleSentence: 'The monkey peeled a banana.', phonetic: '/bəˈnænə/', hebrewTranslation: 'בננה', imageUrl: '/images/banana.webp' },
  { id: 'bread', word: 'bread', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A food made from flour that you bake', exampleSentence: 'We had bread and butter for breakfast.', phonetic: '/brɛd/', hebrewTranslation: 'לחם', imageUrl: '/images/bread.webp' },
  { id: 'milk', word: 'milk', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A white drink that comes from cows', exampleSentence: 'She drank a glass of milk.', phonetic: '/mɪlk/', hebrewTranslation: 'חלב', imageUrl: '/images/milk.webp' },
  { id: 'egg', word: 'egg', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'An oval food that comes from chickens', exampleSentence: 'I had a boiled egg for breakfast.', phonetic: '/ɛɡ/', hebrewTranslation: 'ביצה', imageUrl: '/images/egg.webp' },
  { id: 'rice', word: 'rice', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'Small white grains that you cook and eat', exampleSentence: 'We eat rice with vegetables.', phonetic: '/raɪs/', hebrewTranslation: 'אורז', imageUrl: '/images/rice.webp' },
  // Intermediate
  { id: 'pizza', word: 'pizza', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'A flat round food with cheese and toppings', exampleSentence: 'We ordered pizza for dinner.', phonetic: '/ˈpiːtsə/', hebrewTranslation: 'פיצה', imageUrl: '/images/pizza.webp' },
  { id: 'sandwich', word: 'sandwich', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'Food made with two slices of bread and filling', exampleSentence: 'I made a cheese sandwich for lunch.', phonetic: '/ˈsænwɪtʃ/', hebrewTranslation: 'כריך', imageUrl: '/images/sandwich.webp' },
  { id: 'watermelon', word: 'watermelon', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'A large green fruit that is red inside', exampleSentence: 'We ate watermelon on a hot summer day.', phonetic: '/ˈwɔːtərˌmɛlən/', hebrewTranslation: 'אבטיח', imageUrl: '/images/watermelon.webp' },
  { id: 'carrot', word: 'carrot', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'A long orange vegetable that grows underground', exampleSentence: 'The rabbit ate a crunchy carrot.', phonetic: '/ˈkærət/', hebrewTranslation: 'גזר', imageUrl: '/images/carrot.webp' },
  // Advanced
  { id: 'avocado', word: 'avocado', level: 'advanced', partOfSpeech: 'noun', category: 'food', definition: 'A green fruit with a large seed inside', exampleSentence: 'She spread avocado on her toast.', phonetic: '/ˌævəˈkɑːdoʊ/', hebrewTranslation: 'אבוקדו', imageUrl: '/images/avocado.webp' },
  { id: 'broccoli', word: 'broccoli', level: 'advanced', partOfSpeech: 'noun', category: 'food', definition: 'A green vegetable that looks like a small tree', exampleSentence: 'Broccoli is very healthy to eat.', phonetic: '/ˈbrɒkəli/', hebrewTranslation: 'ברוקולי', imageUrl: '/images/broccoli.webp' },
  { id: 'pineapple', word: 'pineapple', level: 'advanced', partOfSpeech: 'noun', category: 'food', definition: 'A tropical fruit with spiky leaves on top', exampleSentence: 'The pineapple tasted sweet and juicy.', phonetic: '/ˈpaɪnˌæpəl/', hebrewTranslation: 'אננס', imageUrl: '/images/pineapple.webp' },
  { id: 'strawberry', word: 'strawberry', level: 'advanced', partOfSpeech: 'noun', category: 'food', definition: 'A small red fruit with tiny seeds on the outside', exampleSentence: 'I picked a ripe strawberry from the garden.', phonetic: '/ˈstrɔːˌbɛri/', hebrewTranslation: 'תות', imageUrl: '/images/strawberry.webp' },
  { id: 'chocolate', word: 'chocolate', level: 'advanced', partOfSpeech: 'noun', category: 'food', definition: 'A sweet brown food made from cocoa beans', exampleSentence: 'She loves eating chocolate cake.', phonetic: '/ˈtʃɒklət/', hebrewTranslation: 'שוקולד', imageUrl: '/images/chocolate.webp' },
  // Beginner (new)
  { id: 'orange', word: 'orange', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A round orange fruit full of juice', exampleSentence: 'I peeled an orange for a snack.', phonetic: '/ˈɒrɪndʒ/', hebrewTranslation: 'תפוז', imageUrl: '/images/orange.webp' },
  { id: 'cake', word: 'cake', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A sweet baked treat for celebrations', exampleSentence: 'We had cake at the birthday party.', phonetic: '/keɪk/', hebrewTranslation: 'עוגה', imageUrl: '/images/cake.webp' },
  { id: 'soup', word: 'soup', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A warm liquid food you eat with a spoon', exampleSentence: 'Mom made chicken soup for dinner.', phonetic: '/suːp/', hebrewTranslation: 'מרק', imageUrl: '/images/soup.webp' },
  { id: 'juice', word: 'juice', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A drink made from fruit', exampleSentence: 'I drank a glass of orange juice.', phonetic: '/dʒuːs/', hebrewTranslation: 'מיץ', imageUrl: '/images/juice.webp' },
  { id: 'potato', word: 'potato', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A brown vegetable that grows underground', exampleSentence: 'We had baked potato for dinner.', phonetic: '/pəˈteɪtoʊ/', hebrewTranslation: 'תפוח אדמה', imageUrl: '/images/potato.webp' },
  // Intermediate (new)
  { id: 'salad', word: 'salad', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'A dish of mixed raw vegetables', exampleSentence: 'She made a fresh salad for lunch.', phonetic: '/ˈsæləd/', hebrewTranslation: 'סלט', imageUrl: '/images/salad.webp' },
  { id: 'spaghetti', word: 'spaghetti', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'Long thin strings of pasta', exampleSentence: 'We had spaghetti with tomato sauce.', phonetic: '/spəˈɡɛti/', hebrewTranslation: 'ספגטי', imageUrl: '/images/spaghetti.webp' },
  { id: 'cucumber', word: 'cucumber', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'A long green vegetable that is crunchy and fresh', exampleSentence: 'She sliced a cucumber for the salad.', phonetic: '/ˈkjuːkʌmbər/', hebrewTranslation: 'מלפפון', imageUrl: '/images/cucumber.webp' },
  { id: 'icecream', word: 'ice cream', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'A cold sweet frozen treat', exampleSentence: 'We had ice cream on a hot day.', phonetic: '/ˌaɪs ˈkriːm/', hebrewTranslation: 'גלידה', imageUrl: '/images/icecream.webp' },
  { id: 'popcorn', word: 'popcorn', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'Corn seeds that pop into fluffy white snacks', exampleSentence: 'We ate popcorn while watching the movie.', phonetic: '/ˈpɒpkɔːrn/', hebrewTranslation: 'פופקורן', imageUrl: '/images/popcorn.webp' },
  // Advanced (new)
  { id: 'mushroom', word: 'mushroom', level: 'advanced', partOfSpeech: 'noun', category: 'food', definition: 'A living thing with a round cap that grows in damp, shady places', exampleSentence: 'We found a mushroom in the forest.', phonetic: '/ˈmʌʃruːm/', hebrewTranslation: 'פטריה', imageUrl: '/images/mushroom.webp' },
  { id: 'lemon', word: 'lemon', level: 'advanced', partOfSpeech: 'noun', category: 'food', definition: 'A sour yellow fruit', exampleSentence: 'She squeezed a lemon into her water.', phonetic: '/ˈlɛmən/', hebrewTranslation: 'לימון', imageUrl: '/images/lemon.webp' },
  { id: 'cherry', word: 'cherry', level: 'advanced', partOfSpeech: 'noun', category: 'food', definition: 'A small round red fruit with a pit inside', exampleSentence: 'The cherry was sweet and juicy.', phonetic: '/ˈtʃɛri/', hebrewTranslation: 'דובדבן', imageUrl: '/images/cherry.webp' },
  { id: 'pepper', word: 'pepper', level: 'advanced', partOfSpeech: 'noun', category: 'food', definition: 'A colorful vegetable that can be sweet or spicy', exampleSentence: 'She cut a red pepper for the stir-fry.', phonetic: '/ˈpɛpər/', hebrewTranslation: 'פלפל', imageUrl: '/images/pepper.webp' },
  { id: 'noodles', word: 'noodles', level: 'advanced', partOfSpeech: 'noun', category: 'food', definition: 'Long thin strips of food made from dough', exampleSentence: 'We slurped noodles from our bowls.', phonetic: '/ˈnuːdəlz/', hebrewTranslation: 'אטריות', imageUrl: '/images/noodles.webp' },

  // === HOME ===
  // Beginner
  { id: 'house', word: 'house', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'A building where people live', exampleSentence: 'We live in a big house.', phonetic: '/haʊs/', hebrewTranslation: 'בית', imageUrl: '/images/house.webp' },
  { id: 'bed', word: 'bed', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'Furniture for sleeping', exampleSentence: 'I go to bed at eight o\'clock.', phonetic: '/bɛd/', hebrewTranslation: 'מיטה', imageUrl: '/images/bed.webp' },
  { id: 'chair', word: 'chair', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'Furniture for sitting on', exampleSentence: 'Please sit on the chair.', phonetic: '/tʃɛər/', hebrewTranslation: 'כיסא', imageUrl: '/images/chair.webp' },
  { id: 'table', word: 'table', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'Furniture with a flat top for eating or working', exampleSentence: 'We eat dinner at the table.', phonetic: '/ˈteɪbəl/', hebrewTranslation: 'שולחן', imageUrl: '/images/table.webp' },
  { id: 'door', word: 'door', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'You open it to go into a room', exampleSentence: 'Please close the door behind you.', phonetic: '/dɔːr/', hebrewTranslation: 'דלת', imageUrl: '/images/door.webp' },
  // Intermediate
  { id: 'window', word: 'window', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'Glass in the wall that lets light in', exampleSentence: 'She looked out the window at the garden.', phonetic: '/ˈwɪndoʊ/', hebrewTranslation: 'חלון', imageUrl: '/images/window.webp' },
  { id: 'lamp', word: 'lamp', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'An object that makes light in a room', exampleSentence: 'Turn on the lamp so we can read.', phonetic: '/læmp/', hebrewTranslation: 'מנורה', imageUrl: '/images/lamp.webp' },
  { id: 'clock', word: 'clock', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'An object that shows you the time', exampleSentence: 'The clock on the wall says three o\'clock.', phonetic: '/klɒk/', hebrewTranslation: 'שעון', imageUrl: '/images/clock.webp' },
  { id: 'mirror', word: 'mirror', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'A glass surface that shows your reflection', exampleSentence: 'She looked at herself in the mirror.', phonetic: '/ˈmɪrər/', hebrewTranslation: 'מראה', imageUrl: '/images/mirror.webp' },
  // Advanced
  { id: 'bookshelf', word: 'bookshelf', level: 'advanced', partOfSpeech: 'noun', category: 'home', definition: 'A piece of furniture for storing books', exampleSentence: 'The bookshelf was full of stories.', phonetic: '/ˈbʊkˌʃɛlf/', hebrewTranslation: 'מדף ספרים', imageUrl: '/images/bookshelf.webp' },
  { id: 'fireplace', word: 'fireplace', level: 'advanced', partOfSpeech: 'noun', category: 'home', definition: 'A place in the wall where you make a fire', exampleSentence: 'We sat by the warm fireplace.', phonetic: '/ˈfaɪərˌpleɪs/', hebrewTranslation: 'אח', imageUrl: '/images/fireplace.webp' },
  { id: 'curtain', word: 'curtain', level: 'advanced', partOfSpeech: 'noun', category: 'home', definition: 'Fabric that hangs over a window', exampleSentence: 'She opened the curtain to let in sunlight.', phonetic: '/ˈkɜːrtən/', hebrewTranslation: 'וילון', imageUrl: '/images/curtain.webp' },
  { id: 'staircase', word: 'staircase', level: 'advanced', partOfSpeech: 'noun', category: 'home', definition: 'Steps that go up to the next floor', exampleSentence: 'He walked up the staircase to his room.', phonetic: '/ˈstɛərˌkeɪs/', hebrewTranslation: 'מדרגות', imageUrl: '/images/staircase.webp' },

  // === TRANSPORT ===
  // Beginner
  { id: 'car', word: 'car', level: 'beginner', partOfSpeech: 'noun', category: 'transport', definition: 'A vehicle with four wheels', exampleSentence: 'Dad drives the car to work.', phonetic: '/kɑːr/', hebrewTranslation: 'מכונית', imageUrl: '/images/car.webp' },
  { id: 'bus', word: 'bus', level: 'beginner', partOfSpeech: 'noun', category: 'transport', definition: 'A large vehicle that carries many people', exampleSentence: 'I take the bus to school.', phonetic: '/bʌs/', hebrewTranslation: 'אוטובוס', imageUrl: '/images/bus.webp' },
  { id: 'bicycle', word: 'bicycle', level: 'beginner', partOfSpeech: 'noun', category: 'transport', definition: 'A vehicle with two wheels that you pedal', exampleSentence: 'She rode her bicycle to the park.', phonetic: '/ˈbaɪsɪkəl/', hebrewTranslation: 'אופניים', imageUrl: '/images/bicycle.webp' },
  { id: 'airplane', word: 'airplane', level: 'beginner', partOfSpeech: 'noun', category: 'transport', definition: 'A vehicle that flies in the sky', exampleSentence: 'The airplane flew above the clouds.', phonetic: '/ˈɛərˌpleɪn/', hebrewTranslation: 'מטוס', imageUrl: '/images/airplane.webp' },
  { id: 'train', word: 'train', level: 'beginner', partOfSpeech: 'noun', category: 'transport', definition: 'A long vehicle that moves on tracks', exampleSentence: 'We took the train to the city.', phonetic: '/treɪn/', hebrewTranslation: 'רכבת', imageUrl: '/images/train.webp' },
  // Intermediate
  { id: 'boat', word: 'boat', level: 'intermediate', partOfSpeech: 'noun', category: 'transport', definition: 'A vehicle that moves on water', exampleSentence: 'We sailed the boat across the lake.', phonetic: '/boʊt/', hebrewTranslation: 'סירה', imageUrl: '/images/boat.webp' },
  { id: 'helicopter', word: 'helicopter', level: 'intermediate', partOfSpeech: 'noun', category: 'transport', definition: 'An aircraft with spinning blades on top', exampleSentence: 'The helicopter flew over the city.', phonetic: '/ˈhɛlɪˌkɒptər/', hebrewTranslation: 'מסוק', imageUrl: '/images/helicopter.webp' },
  { id: 'motorcycle', word: 'motorcycle', level: 'intermediate', partOfSpeech: 'noun', category: 'transport', definition: 'A fast two-wheeled vehicle with an engine', exampleSentence: 'He rode the motorcycle down the road.', phonetic: '/ˈmoʊtərˌsaɪkəl/', hebrewTranslation: 'אופנוע', imageUrl: '/images/motorcycle.webp' },
  { id: 'scooter', word: 'scooter', level: 'intermediate', partOfSpeech: 'noun', category: 'transport', definition: 'A small vehicle you stand on and push with one foot', exampleSentence: 'She rides her scooter to school.', phonetic: '/ˈskuːtər/', hebrewTranslation: 'קורקינט', imageUrl: '/images/scooter.webp' },
  // Advanced
  { id: 'submarine', word: 'submarine', level: 'advanced', partOfSpeech: 'noun', category: 'transport', definition: 'A vehicle that travels under water', exampleSentence: 'The submarine dove deep into the ocean.', phonetic: '/ˈsʌbməˌriːn/', hebrewTranslation: 'צוללת', imageUrl: '/images/submarine.webp' },
  { id: 'ambulance', word: 'ambulance', level: 'advanced', partOfSpeech: 'noun', category: 'transport', definition: 'A vehicle that takes sick people to the hospital', exampleSentence: 'The ambulance rushed to help the hurt man.', phonetic: '/ˈæmbjələns/', hebrewTranslation: 'אמבולנס', imageUrl: '/images/ambulance.webp' },
  { id: 'tractor', word: 'tractor', level: 'advanced', partOfSpeech: 'noun', category: 'transport', definition: 'A strong farm vehicle used to pull heavy things', exampleSentence: 'The farmer drove the tractor across the field.', phonetic: '/ˈtræktər/', hebrewTranslation: 'טרקטור', imageUrl: '/images/tractor.webp' },
  { id: 'rocket', word: 'rocket', level: 'advanced', partOfSpeech: 'noun', category: 'transport', definition: 'A vehicle that flies into space', exampleSentence: 'The rocket blasted off into space.', phonetic: '/ˈrɒkɪt/', hebrewTranslation: 'רקטה', imageUrl: '/images/rocket.webp' },
  { id: 'van', word: 'van', level: 'intermediate', partOfSpeech: 'noun', category: 'transport', definition: 'A big vehicle used to carry people or things', exampleSentence: 'The family drove to the beach in a van.', phonetic: '/væn/', hebrewTranslation: 'ואן', imageUrl: '/images/van.webp' },
  { id: 'kayak', word: 'kayak', level: 'advanced', partOfSpeech: 'noun', category: 'transport', definition: 'A small narrow boat you paddle with a double paddle', exampleSentence: 'She paddled the kayak down the river.', phonetic: '/ˈkaɪæk/', hebrewTranslation: 'קייאק', imageUrl: '/images/kayak.webp' },

  // === NATURE ===
  // Beginner
  { id: 'sun', word: 'sun', level: 'beginner', partOfSpeech: 'noun', category: 'nature', definition: 'The bright star that shines during the day', exampleSentence: 'The sun is shining today.', phonetic: '/sʌn/', hebrewTranslation: 'שמש', imageUrl: '/images/sun.webp' },
  { id: 'tree', word: 'tree', level: 'beginner', partOfSpeech: 'noun', category: 'nature', definition: 'A tall plant with a trunk and branches', exampleSentence: 'The tree has green leaves.', phonetic: '/triː/', hebrewTranslation: 'עץ', imageUrl: '/images/tree.webp' },
  { id: 'flower', word: 'flower', level: 'beginner', partOfSpeech: 'noun', category: 'nature', definition: 'The colorful part of a plant', exampleSentence: 'She picked a pretty flower.', phonetic: '/ˈflaʊər/', hebrewTranslation: 'פרח', imageUrl: '/images/flower.webp' },
  { id: 'rain', word: 'rain', level: 'beginner', partOfSpeech: 'noun', category: 'nature', definition: 'Water that falls from clouds', exampleSentence: 'The rain made puddles on the ground.', phonetic: '/reɪn/', hebrewTranslation: 'גשם', imageUrl: '/images/rain.webp' },
  { id: 'grass', word: 'grass', level: 'beginner', partOfSpeech: 'noun', category: 'nature', definition: 'The green plants that cover the ground', exampleSentence: 'We sat on the soft green grass.', phonetic: '/ɡræs/', hebrewTranslation: 'דשא', imageUrl: '/images/grass.webp' },
  // Intermediate
  { id: 'rainbow', word: 'rainbow', level: 'intermediate', partOfSpeech: 'noun', category: 'nature', definition: 'A colorful arc in the sky after rain', exampleSentence: 'We saw a beautiful rainbow after the storm.', phonetic: '/ˈreɪnˌboʊ/', hebrewTranslation: 'קשת בענן', imageUrl: '/images/rainbow.webp' },
  { id: 'mountain', word: 'mountain', level: 'intermediate', partOfSpeech: 'noun', category: 'nature', definition: 'A very high piece of land', exampleSentence: 'We climbed to the top of the mountain.', phonetic: '/ˈmaʊntən/', hebrewTranslation: 'הר', imageUrl: '/images/mountain.webp' },
  // Advanced
  { id: 'volcano', word: 'volcano', level: 'advanced', partOfSpeech: 'noun', category: 'nature', definition: 'A mountain that can erupt with hot lava', exampleSentence: 'The volcano erupted with fire and smoke.', phonetic: '/vɒlˈkeɪnoʊ/', hebrewTranslation: 'הר געש', imageUrl: '/images/volcano.webp' },
  { id: 'waterfall', word: 'waterfall', level: 'advanced', partOfSpeech: 'noun', category: 'nature', definition: 'Water that falls down from a high place', exampleSentence: 'The waterfall splashed into the river below.', phonetic: '/ˈwɔːtərˌfɔːl/', hebrewTranslation: 'מפל', imageUrl: '/images/waterfall.webp' },
  { id: 'desert', word: 'desert', level: 'advanced', partOfSpeech: 'noun', category: 'nature', definition: 'A very dry area with lots of sand', exampleSentence: 'It is very hot in the desert.', phonetic: '/ˈdɛzərt/', hebrewTranslation: 'מדבר', imageUrl: '/images/desert.webp' },
  { id: 'forest', word: 'forest', level: 'advanced', partOfSpeech: 'noun', category: 'nature', definition: 'A large area full of trees', exampleSentence: 'We went for a walk in the forest.', phonetic: '/ˈfɒrɪst/', hebrewTranslation: 'יער', imageUrl: '/images/forest.webp' },
  { id: 'meadow', word: 'meadow', level: 'advanced', partOfSpeech: 'noun', category: 'nature', definition: 'A field full of grass and wildflowers', exampleSentence: 'Butterflies flew across the green meadow.', phonetic: '/ˈmɛdoʊ/', hebrewTranslation: 'אחו', imageUrl: '/images/meadow.webp' },

  // === COLORS ===
  // Beginner
  { id: 'red', word: 'red', level: 'beginner', partOfSpeech: 'adjective', category: 'colors', definition: 'The color of strawberries and fire trucks', exampleSentence: 'She wore a red dress to the party.', phonetic: '/rɛd/', hebrewTranslation: 'אדום', imageUrl: '/images/red.webp' },
  { id: 'blue', word: 'blue', level: 'beginner', partOfSpeech: 'adjective', category: 'colors', definition: 'The color of the sky and the ocean', exampleSentence: 'The sky is blue today.', phonetic: '/bluː/', hebrewTranslation: 'כחול', imageUrl: '/images/blue.webp' },
  { id: 'green', word: 'green', level: 'beginner', partOfSpeech: 'adjective', category: 'colors', definition: 'The color of grass and leaves', exampleSentence: 'The frog is bright green.', phonetic: '/ɡriːn/', hebrewTranslation: 'ירוק', imageUrl: '/images/green.webp' },
  { id: 'yellow', word: 'yellow', level: 'beginner', partOfSpeech: 'adjective', category: 'colors', definition: 'The color of the sun and bananas', exampleSentence: 'The yellow duck floated in the bath.', phonetic: '/ˈjɛloʊ/', hebrewTranslation: 'צהוב', imageUrl: '/images/yellow.webp' },
  { id: 'black', word: 'black', level: 'beginner', partOfSpeech: 'adjective', category: 'colors', definition: 'The darkest color, like the night sky', exampleSentence: 'The cat has black fur.', phonetic: '/blæk/', hebrewTranslation: 'שחור', imageUrl: '/images/black.webp' },
  { id: 'white', word: 'white', level: 'beginner', partOfSpeech: 'adjective', category: 'colors', definition: 'The color of snow and milk', exampleSentence: 'The rabbit has soft white fur.', phonetic: '/waɪt/', hebrewTranslation: 'לבן', imageUrl: '/images/white.webp' },
  // Intermediate
  { id: 'orange_color', word: 'orange', level: 'intermediate', partOfSpeech: 'adjective', category: 'colors', definition: 'A warm color between red and yellow', exampleSentence: 'The leaves turned orange in autumn.', phonetic: '/ˈɒrɪndʒ/', hebrewTranslation: 'כתום', imageUrl: '/images/orange_color.webp' },
  { id: 'purple', word: 'purple', level: 'intermediate', partOfSpeech: 'adjective', category: 'colors', definition: 'A color made by mixing red and blue', exampleSentence: 'She painted the wall purple.', phonetic: '/ˈpɜːrpəl/', hebrewTranslation: 'סגול', imageUrl: '/images/purple.webp' },
  { id: 'pink', word: 'pink', level: 'intermediate', partOfSpeech: 'adjective', category: 'colors', definition: 'A light red color', exampleSentence: 'The flowers in the garden are pink.', phonetic: '/pɪŋk/', hebrewTranslation: 'ורוד', imageUrl: '/images/pink.webp' },
  { id: 'brown', word: 'brown', level: 'intermediate', partOfSpeech: 'adjective', category: 'colors', definition: 'The color of chocolate and tree bark', exampleSentence: 'The bear has brown fur.', phonetic: '/braʊn/', hebrewTranslation: 'חום', imageUrl: '/images/brown.webp' },
  // Advanced
  { id: 'gray', word: 'gray', level: 'advanced', partOfSpeech: 'adjective', category: 'colors', definition: 'A color between black and white', exampleSentence: 'The sky looked gray and cloudy.', phonetic: '/ɡreɪ/', hebrewTranslation: 'אפור', imageUrl: '/images/gray.webp' },
  { id: 'silver', word: 'silver', level: 'advanced', partOfSpeech: 'adjective', category: 'colors', definition: 'A shiny light gray color like metal', exampleSentence: 'She wore a silver necklace.', phonetic: '/ˈsɪlvər/', hebrewTranslation: 'כסוף', imageUrl: '/images/silver.webp' },
  { id: 'golden', word: 'golden', level: 'advanced', partOfSpeech: 'adjective', category: 'colors', definition: 'A shiny warm yellow color like gold', exampleSentence: 'The golden sunset was beautiful.', phonetic: '/ˈɡoʊldən/', hebrewTranslation: 'זהוב', imageUrl: '/images/golden.webp' },
  { id: 'lime', word: 'lime', level: 'intermediate', partOfSpeech: 'adjective', category: 'colors', definition: 'A bright yellow-green color like a lime fruit', exampleSentence: 'Her lime green shoes were very bright.', phonetic: '/laɪm/', hebrewTranslation: 'ירוק ליים', imageUrl: '/images/lime.webp' },
  { id: 'indigo', word: 'indigo', level: 'advanced', partOfSpeech: 'adjective', category: 'colors', definition: 'A deep blue-purple color', exampleSentence: 'The night sky turned a deep indigo.', phonetic: '/ˈɪndɪˌɡoʊ/', hebrewTranslation: 'אינדיגו', imageUrl: '/images/indigo.webp' },

  // === NUMBERS ===
  // Beginner
  { id: 'one', word: 'one', level: 'beginner', partOfSpeech: 'noun', category: 'numbers', definition: 'The first number, a single thing', exampleSentence: 'I have one brother.', phonetic: '/wʌn/', hebrewTranslation: 'אחת', imageUrl: '/images/one.webp' },
  { id: 'two', word: 'two', level: 'beginner', partOfSpeech: 'noun', category: 'numbers', definition: 'The number after one', exampleSentence: 'She has two cats at home.', phonetic: '/tuː/', hebrewTranslation: 'שתיים', imageUrl: '/images/two.webp' },
  { id: 'three', word: 'three', level: 'beginner', partOfSpeech: 'noun', category: 'numbers', definition: 'The number after two', exampleSentence: 'There are three birds on the tree.', phonetic: '/θriː/', hebrewTranslation: 'שלוש', imageUrl: '/images/three.webp' },
  { id: 'four', word: 'four', level: 'beginner', partOfSpeech: 'noun', category: 'numbers', definition: 'The number after three', exampleSentence: 'A dog has four legs.', phonetic: '/fɔːr/', hebrewTranslation: 'ארבע', imageUrl: '/images/four.webp' },
  { id: 'five', word: 'five', level: 'beginner', partOfSpeech: 'noun', category: 'numbers', definition: 'The number of fingers on one hand', exampleSentence: 'I have five fingers on each hand.', phonetic: '/faɪv/', hebrewTranslation: 'חמש', imageUrl: '/images/five.webp' },
  // Intermediate
  { id: 'six', word: 'six', level: 'intermediate', partOfSpeech: 'noun', category: 'numbers', definition: 'The number after five', exampleSentence: 'A cube has six sides.', phonetic: '/sɪks/', hebrewTranslation: 'שש', imageUrl: '/images/six.webp' },
  { id: 'seven', word: 'seven', level: 'intermediate', partOfSpeech: 'noun', category: 'numbers', definition: 'The number of days in a week', exampleSentence: 'There are seven days in a week.', phonetic: '/ˈsɛvən/', hebrewTranslation: 'שבע', imageUrl: '/images/seven.webp' },
  { id: 'eight', word: 'eight', level: 'intermediate', partOfSpeech: 'noun', category: 'numbers', definition: 'The number after seven', exampleSentence: 'An octopus has eight arms.', phonetic: '/eɪt/', hebrewTranslation: 'שמונה', imageUrl: '/images/eight.webp' },
  { id: 'nine', word: 'nine', level: 'intermediate', partOfSpeech: 'noun', category: 'numbers', definition: 'The number before ten', exampleSentence: 'Our team has nine players.', phonetic: '/naɪn/', hebrewTranslation: 'תשע', imageUrl: '/images/nine.webp' },
  // Advanced
  { id: 'ten', word: 'ten', level: 'advanced', partOfSpeech: 'noun', category: 'numbers', definition: 'The number of fingers on both hands', exampleSentence: 'I can count to ten.', phonetic: '/tɛn/', hebrewTranslation: 'עשר', imageUrl: '/images/ten.webp' },
  { id: 'twenty', word: 'twenty', level: 'advanced', partOfSpeech: 'noun', category: 'numbers', definition: 'Two groups of ten', exampleSentence: 'There are twenty students in our class.', phonetic: '/ˈtwɛnti/', hebrewTranslation: 'עשרים', imageUrl: '/images/twenty.webp' },
  { id: 'hundred', word: 'hundred', level: 'advanced', partOfSpeech: 'noun', category: 'numbers', definition: 'Ten groups of ten, written as 100', exampleSentence: 'There are a hundred pages in this book.', phonetic: '/ˈhʌndrəd/', hebrewTranslation: 'מאה', imageUrl: '/images/hundred.webp' },
  { id: 'forty', word: 'forty', level: 'advanced', partOfSpeech: 'noun', category: 'numbers', definition: 'Four groups of ten, written as 40', exampleSentence: 'There are forty chairs in the hall.', phonetic: '/ˈfɔːrti/', hebrewTranslation: 'ארבעים', imageUrl: '/images/forty.webp' },
  { id: 'ninety', word: 'ninety', level: 'advanced', partOfSpeech: 'noun', category: 'numbers', definition: 'Nine groups of ten, written as 90', exampleSentence: 'My grandpa is almost ninety years old.', phonetic: '/ˈnaɪnti/', hebrewTranslation: 'תשעים', imageUrl: '/images/ninety.webp' },

  // === BODY ===
  // Beginner
  { id: 'hand', word: 'hand', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'The part of your body at the end of your arm', exampleSentence: 'She waved her hand to say hello.', phonetic: '/hænd/', hebrewTranslation: 'יד', imageUrl: '/images/hand.webp' },
  { id: 'foot', word: 'foot', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'The part of your body you stand on', exampleSentence: 'He hurt his foot while running.', phonetic: '/fʊt/', hebrewTranslation: 'כף רגל', imageUrl: '/images/foot.webp' },
  { id: 'eye', word: 'eye', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'The part of your face you see with', exampleSentence: 'She has brown eyes.', phonetic: '/aɪ/', hebrewTranslation: 'עין', imageUrl: '/images/eye.webp' },
  { id: 'ear', word: 'ear', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'The part of your head you hear with', exampleSentence: 'The rabbit has long ears.', phonetic: '/ɪər/', hebrewTranslation: 'אוזן', imageUrl: '/images/ear.webp' },
  // Intermediate
  { id: 'finger', word: 'finger', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'One of the five thin parts at the end of your hand', exampleSentence: 'She pointed her finger at the map.', phonetic: '/ˈfɪŋɡər/', hebrewTranslation: 'אצבע', imageUrl: '/images/finger.webp' },
  { id: 'tooth', word: 'tooth', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A hard white thing in your mouth for chewing', exampleSentence: 'She lost her first baby tooth.', phonetic: '/tuːθ/', hebrewTranslation: 'שן', imageUrl: '/images/tooth.webp' },
  // Advanced

  // === CLOTHING ===
  // Beginner
  { id: 'hat', word: 'hat', level: 'beginner', partOfSpeech: 'noun', category: 'clothing', definition: 'Something you wear on your head', exampleSentence: 'He put on a hat to keep warm.', phonetic: '/hæt/', hebrewTranslation: 'כובע', imageUrl: '/images/hat.webp' },
  { id: 'shirt', word: 'shirt', level: 'beginner', partOfSpeech: 'noun', category: 'clothing', definition: 'Clothing you wear on the top part of your body', exampleSentence: 'He wore a blue shirt to school.', phonetic: '/ʃɜːrt/', hebrewTranslation: 'חולצה', imageUrl: '/images/shirt.webp' },
  { id: 'shoes', word: 'shoes', level: 'beginner', partOfSpeech: 'noun', category: 'clothing', definition: 'What you wear on your feet to walk outside', exampleSentence: 'Put on your shoes before going out.', phonetic: '/ʃuːz/', hebrewTranslation: 'נעליים', imageUrl: '/images/shoes.webp' },
  { id: 'dress', word: 'dress', level: 'beginner', partOfSpeech: 'noun', category: 'clothing', definition: 'Clothing for girls that covers the body and legs', exampleSentence: 'She wore a pretty dress to the party.', phonetic: '/drɛs/', hebrewTranslation: 'שמלה', imageUrl: '/images/dress.webp' },
  // Intermediate
  { id: 'jacket', word: 'jacket', level: 'intermediate', partOfSpeech: 'noun', category: 'clothing', definition: 'A short coat you wear over your clothes', exampleSentence: 'Bring your jacket, it might be cold.', phonetic: '/ˈdʒækɪt/', hebrewTranslation: 'ז\'קט', imageUrl: '/images/jacket.webp' },
  { id: 'gloves', word: 'gloves', level: 'intermediate', partOfSpeech: 'noun', category: 'clothing', definition: 'What you wear on your hands to keep them warm', exampleSentence: 'She wore gloves in the snow.', phonetic: '/ɡlʌvz/', hebrewTranslation: 'כפפות', imageUrl: '/images/gloves.webp' },
  { id: 'scarf', word: 'scarf', level: 'intermediate', partOfSpeech: 'noun', category: 'clothing', definition: 'A piece of fabric you wrap around your neck', exampleSentence: 'She tied a warm scarf around her neck.', phonetic: '/skɑːrf/', hebrewTranslation: 'צעיף', imageUrl: '/images/scarf.webp' },
  // Advanced
  { id: 'sweater', word: 'sweater', level: 'advanced', partOfSpeech: 'noun', category: 'clothing', definition: 'A warm knitted top with long sleeves', exampleSentence: 'She knitted a cozy sweater for winter.', phonetic: '/ˈswɛtər/', hebrewTranslation: 'סוודר', imageUrl: '/images/sweater.webp' },
  { id: 'umbrella', word: 'umbrella', level: 'advanced', partOfSpeech: 'noun', category: 'clothing', definition: 'Something you hold over your head when it rains', exampleSentence: 'Take an umbrella in case it rains.', phonetic: '/ʌmˈbrɛlə/', hebrewTranslation: 'מטריה', imageUrl: '/images/umbrella.webp' },
  { id: 'backpack', word: 'backpack', level: 'advanced', partOfSpeech: 'noun', category: 'clothing', definition: 'A bag you carry on your back', exampleSentence: 'She packed her lunch in her backpack.', phonetic: '/ˈbækˌpæk/', hebrewTranslation: 'תיק גב', imageUrl: '/images/backpack.webp' },
  { id: 'sunglasses', word: 'sunglasses', level: 'advanced', partOfSpeech: 'noun', category: 'clothing', definition: 'Dark glasses that protect your eyes from the sun', exampleSentence: 'He wore sunglasses at the beach.', phonetic: '/ˈsʌnˌɡlæsɪz/', hebrewTranslation: 'משקפי שמש', imageUrl: '/images/sunglasses.webp' },

  // === SCHOOL ===
  // Beginner
  { id: 'book', word: 'book', level: 'beginner', partOfSpeech: 'noun', category: 'school', definition: 'Pages with words and pictures bound together', exampleSentence: 'She read a book before bed.', phonetic: '/bʊk/', hebrewTranslation: 'ספר', imageUrl: '/images/book.webp' },
  { id: 'pen', word: 'pen', level: 'beginner', partOfSpeech: 'noun', category: 'school', definition: 'A tool for writing with ink', exampleSentence: 'Write your name with a pen.', phonetic: '/pɛn/', hebrewTranslation: 'עט', imageUrl: '/images/pen.webp' },
  { id: 'ruler', word: 'ruler', level: 'beginner', partOfSpeech: 'noun', category: 'school', definition: 'A straight tool for measuring and drawing lines', exampleSentence: 'Use a ruler to draw a straight line.', phonetic: '/ˈruːlər/', hebrewTranslation: 'סרגל', imageUrl: '/images/ruler.webp' },
  // Intermediate
  { id: 'pencil', word: 'pencil', level: 'intermediate', partOfSpeech: 'noun', category: 'school', definition: 'A writing tool made of wood with graphite inside', exampleSentence: 'Sharpen your pencil before the test.', phonetic: '/ˈpɛnsəl/', hebrewTranslation: 'עיפרון', imageUrl: '/images/pencil.webp' },
  { id: 'eraser', word: 'eraser', level: 'intermediate', partOfSpeech: 'noun', category: 'school', definition: 'A small rubber tool for removing pencil marks', exampleSentence: 'Use the eraser to fix your mistake.', phonetic: '/ɪˈreɪsər/', hebrewTranslation: 'מחק', imageUrl: '/images/eraser.webp' },
  { id: 'notebook', word: 'notebook', level: 'intermediate', partOfSpeech: 'noun', category: 'school', definition: 'A small book with blank pages for writing', exampleSentence: 'Write the homework in your notebook.', phonetic: '/ˈnoʊtˌbʊk/', hebrewTranslation: 'מחברת', imageUrl: '/images/notebook.webp' },
  // Advanced
  { id: 'scissors', word: 'scissors', level: 'advanced', partOfSpeech: 'noun', category: 'school', definition: 'A tool with two blades for cutting paper', exampleSentence: 'Cut along the line with scissors.', phonetic: '/ˈsɪzərz/', hebrewTranslation: 'מספריים', imageUrl: '/images/scissors.webp' },
  { id: 'calculator', word: 'calculator', level: 'advanced', partOfSpeech: 'noun', category: 'school', definition: 'A small machine that does math for you', exampleSentence: 'She used a calculator to add the numbers.', phonetic: '/ˈkælkjəˌleɪtər/', hebrewTranslation: 'מחשבון', imageUrl: '/images/calculator.webp' },
  { id: 'globe', word: 'globe', level: 'advanced', partOfSpeech: 'noun', category: 'school', definition: 'A round model of the Earth', exampleSentence: 'He spun the globe and pointed to a country.', phonetic: '/ɡloʊb/', hebrewTranslation: 'גלובוס', imageUrl: '/images/globe.webp' },
  { id: 'microscope', word: 'microscope', level: 'advanced', partOfSpeech: 'noun', category: 'school', definition: 'A tool that makes tiny things look bigger', exampleSentence: 'We looked at a leaf under the microscope.', phonetic: '/ˈmaɪkrəˌskoʊp/', hebrewTranslation: 'מיקרוסקופ', imageUrl: '/images/microscope.webp' },
  { id: 'stapler', word: 'stapler', level: 'advanced', partOfSpeech: 'noun', category: 'school', definition: 'A tool that pushes metal clips to hold papers together', exampleSentence: 'She used a stapler to attach the pages.', phonetic: '/ˈsteɪplər/', hebrewTranslation: 'מהדק', imageUrl: '/images/stapler.webp' },
  { id: 'paintbrush', word: 'paintbrush', level: 'intermediate', partOfSpeech: 'noun', category: 'school', definition: 'A brush used to paint pictures', exampleSentence: 'He dipped the paintbrush in red paint.', phonetic: '/ˈpeɪntˌbrʌʃ/', hebrewTranslation: 'מכחול', imageUrl: '/images/paintbrush.webp' },

  // === SPORTS ===
  // Beginner
  { id: 'ball', word: 'ball', level: 'beginner', partOfSpeech: 'noun', category: 'sports', definition: 'A round object you throw, kick, or bounce', exampleSentence: 'He kicked the ball into the goal.', phonetic: '/bɔːl/', hebrewTranslation: 'כדור', imageUrl: '/images/ball.webp' },
  { id: 'bat', word: 'bat', level: 'beginner', partOfSpeech: 'noun', category: 'sports', definition: 'A stick used to hit a ball in games', exampleSentence: 'She swung the bat and hit the ball.', phonetic: '/bæt/', hebrewTranslation: 'מחבט', imageUrl: '/images/bat.webp' },
  { id: 'rope', word: 'rope', level: 'beginner', partOfSpeech: 'noun', category: 'sports', definition: 'A thick string used for jumping or climbing', exampleSentence: 'The kids played jump rope at recess.', phonetic: '/roʊp/', hebrewTranslation: 'חבל', imageUrl: '/images/rope.webp' },
  { id: 'net', word: 'net', level: 'beginner', partOfSpeech: 'noun', category: 'sports', definition: 'A mesh used in games like tennis or soccer', exampleSentence: 'The ball flew over the net.', phonetic: '/nɛt/', hebrewTranslation: 'רשת', imageUrl: '/images/net.webp' },
  { id: 'goal', word: 'goal', level: 'beginner', partOfSpeech: 'noun', category: 'sports', definition: 'The area where you score in a game', exampleSentence: 'She scored a goal in the last minute.', phonetic: '/ɡoʊl/', hebrewTranslation: 'שער', imageUrl: '/images/goal.webp' },
  // Intermediate
  { id: 'soccer', word: 'soccer', level: 'intermediate', partOfSpeech: 'noun', category: 'sports', definition: 'A game where you kick a ball into a goal', exampleSentence: 'We play soccer every weekend.', phonetic: '/ˈsɒkər/', hebrewTranslation: 'כדורגל', imageUrl: '/images/soccer.webp' },
  { id: 'basketball', word: 'basketball', level: 'intermediate', partOfSpeech: 'noun', category: 'sports', definition: 'A game where you throw a ball through a hoop', exampleSentence: 'He is very tall and plays basketball.', phonetic: '/ˈbæskɪtˌbɔːl/', hebrewTranslation: 'כדורסל', imageUrl: '/images/basketball.webp' },
  { id: 'tennis', word: 'tennis', level: 'intermediate', partOfSpeech: 'noun', category: 'sports', definition: 'A game where you hit a ball over a net with a racket', exampleSentence: 'They played tennis at the park.', phonetic: '/ˈtɛnɪs/', hebrewTranslation: 'טניס', imageUrl: '/images/tennis.webp' },
  { id: 'swimming', word: 'swimming', level: 'intermediate', partOfSpeech: 'noun', category: 'sports', definition: 'Moving through water using your arms and legs', exampleSentence: 'She goes swimming every morning.', phonetic: '/ˈswɪmɪŋ/', hebrewTranslation: 'שחייה', imageUrl: '/images/swimming.webp' },
  // Advanced
  { id: 'volleyball', word: 'volleyball', level: 'advanced', partOfSpeech: 'noun', category: 'sports', definition: 'A game where teams hit a ball over a high net', exampleSentence: 'We played volleyball on the beach.', phonetic: '/ˈvɒliˌbɔːl/', hebrewTranslation: 'כדורעף', imageUrl: '/images/volleyball.webp' },
  { id: 'gymnastics', word: 'gymnastics', level: 'advanced', partOfSpeech: 'noun', category: 'sports', definition: 'A sport with jumping, flipping, and balancing', exampleSentence: 'She does gymnastics after school.', phonetic: '/dʒɪmˈnæstɪks/', hebrewTranslation: 'התעמלות', imageUrl: '/images/gymnastics.webp' },
  { id: 'surfing', word: 'surfing', level: 'advanced', partOfSpeech: 'noun', category: 'sports', definition: 'Riding waves in the ocean on a board', exampleSentence: 'He learned surfing on his vacation.', phonetic: '/ˈsɜːrfɪŋ/', hebrewTranslation: 'גלישה', imageUrl: '/images/surfing.webp' },
  { id: 'archery', word: 'archery', level: 'advanced', partOfSpeech: 'noun', category: 'sports', definition: 'A sport where you shoot arrows at a target', exampleSentence: 'She practiced archery every afternoon.', phonetic: '/ˈɑːrtʃəri/', hebrewTranslation: 'קליעה בקשת', imageUrl: '/images/archery.webp' },

  // === FEELINGS ===
  // Beginner
  { id: 'happy', word: 'happy', level: 'beginner', partOfSpeech: 'adjective', category: 'feelings', definition: 'Feeling good and full of joy', exampleSentence: 'She was happy to see her friends.', phonetic: '/ˈhæpi/', hebrewTranslation: 'שמח', imageUrl: '/images/happy.webp' },
  { id: 'sad', word: 'sad', level: 'beginner', partOfSpeech: 'adjective', category: 'feelings', definition: 'Feeling unhappy or wanting to cry', exampleSentence: 'He felt sad when his pet was sick.', phonetic: '/sæd/', hebrewTranslation: 'עצוב', imageUrl: '/images/sad.webp' },
  { id: 'angry', word: 'angry', level: 'beginner', partOfSpeech: 'adjective', category: 'feelings', definition: 'Feeling mad or upset about something', exampleSentence: 'She was angry when someone broke her toy.', phonetic: '/ˈæŋɡri/', hebrewTranslation: 'כועס', imageUrl: '/images/angry.webp' },
  // Intermediate
  { id: 'tired', word: 'tired', level: 'intermediate', partOfSpeech: 'adjective', category: 'feelings', definition: 'Feeling like you need to rest or sleep', exampleSentence: 'She was tired after a long day.', phonetic: '/taɪərd/', hebrewTranslation: 'עייף', imageUrl: '/images/tired.webp' },
  { id: 'hungry', word: 'hungry', level: 'intermediate', partOfSpeech: 'adjective', category: 'feelings', definition: 'Feeling like you need to eat', exampleSentence: 'I am so hungry I could eat a horse!', phonetic: '/ˈhʌŋɡri/', hebrewTranslation: 'רעב', imageUrl: '/images/hungry.webp' },
  { id: 'brave', word: 'brave', level: 'intermediate', partOfSpeech: 'adjective', category: 'feelings', definition: 'Not afraid to do something difficult', exampleSentence: 'The brave girl saved the kitten from the tree.', phonetic: '/breɪv/', hebrewTranslation: 'אמיץ', imageUrl: '/images/brave.webp' },
  { id: 'proud', word: 'proud', level: 'intermediate', partOfSpeech: 'adjective', category: 'feelings', definition: 'Feeling good about something you did', exampleSentence: 'She was proud of her painting.', phonetic: '/praʊd/', hebrewTranslation: 'גאה', imageUrl: '/images/proud.webp' },
  // Advanced
  { id: 'excited', word: 'excited', level: 'advanced', partOfSpeech: 'adjective', category: 'feelings', definition: 'Feeling very happy about something coming soon', exampleSentence: 'He was excited about his birthday party.', phonetic: '/ɪkˈsaɪtɪd/', hebrewTranslation: 'נרגש', imageUrl: '/images/excited.webp' },
  { id: 'nervous', word: 'nervous', level: 'advanced', partOfSpeech: 'adjective', category: 'feelings', definition: 'Feeling worried about something that might happen', exampleSentence: 'She felt nervous before the big test.', phonetic: '/ˈnɜːrvəs/', hebrewTranslation: 'לחוץ', imageUrl: '/images/nervous.webp' },
  { id: 'lonely', word: 'lonely', level: 'advanced', partOfSpeech: 'adjective', category: 'feelings', definition: 'Feeling sad because you are alone', exampleSentence: 'The new student felt lonely at first.', phonetic: '/ˈloʊnli/', hebrewTranslation: 'בודד', imageUrl: '/images/lonely.webp' },

  // === EVERYDAY ===
  // Beginner
  { id: 'cup', word: 'cup', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A small container for drinking', exampleSentence: 'She drank water from a cup.', phonetic: '/kʌp/', hebrewTranslation: 'כוס', imageUrl: '/images/cup.webp' },
  { id: 'plate', word: 'plate', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A flat dish for putting food on', exampleSentence: 'Put the food on your plate.', phonetic: '/pleɪt/', hebrewTranslation: 'צלחת', imageUrl: '/images/plate.webp' },
  { id: 'key', word: 'key', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A small metal thing used to open a lock', exampleSentence: 'She used the key to open the door.', phonetic: '/kiː/', hebrewTranslation: 'מפתח', imageUrl: '/images/key.webp' },
  { id: 'phone', word: 'phone', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A device used to call and talk to people', exampleSentence: 'Mom talked on the phone.', phonetic: '/foʊn/', hebrewTranslation: 'טלפון', imageUrl: '/images/phone.webp' },
  // Intermediate
  { id: 'fork', word: 'fork', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A tool with prongs used for eating food', exampleSentence: 'He ate his pasta with a fork.', phonetic: '/fɔːrk/', hebrewTranslation: 'מזלג', imageUrl: '/images/fork.webp' },
  { id: 'knife', word: 'knife', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A tool with a sharp blade for cutting', exampleSentence: 'Use a knife to cut the bread.', phonetic: '/naɪf/', hebrewTranslation: 'סכין', imageUrl: '/images/knife.webp' },
  { id: 'spoon', word: 'spoon', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A tool with a small bowl shape for eating soup', exampleSentence: 'She stirred her tea with a spoon.', phonetic: '/spuːn/', hebrewTranslation: 'כף', imageUrl: '/images/spoon.webp' },
  { id: 'towel', word: 'towel', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A piece of fabric for drying yourself', exampleSentence: 'Dry your hands with the towel.', phonetic: '/ˈtaʊəl/', hebrewTranslation: 'מגבת', imageUrl: '/images/towel.webp' },
  // Advanced
  { id: 'toothbrush', word: 'toothbrush', level: 'advanced', partOfSpeech: 'noun', category: 'everyday', definition: 'A small brush for cleaning your teeth', exampleSentence: 'Brush your teeth with your toothbrush twice a day.', phonetic: '/ˈtuːθˌbrʌʃ/', hebrewTranslation: 'מברשת שיניים', imageUrl: '/images/toothbrush.webp' },
  { id: 'envelope', word: 'envelope', level: 'advanced', partOfSpeech: 'noun', category: 'everyday', definition: 'A paper cover for a letter', exampleSentence: 'She put the letter in an envelope.', phonetic: '/ˈɛnvəˌloʊp/', hebrewTranslation: 'מעטפה', imageUrl: '/images/envelope.webp' },
  { id: 'candle', word: 'candle', level: 'advanced', partOfSpeech: 'noun', category: 'everyday', definition: 'A stick of wax with a string that burns to give light', exampleSentence: 'She blew out the candles on her birthday cake.', phonetic: '/ˈkændəl/', hebrewTranslation: 'נר', imageUrl: '/images/candle.webp' },
  { id: 'calendar', word: 'calendar', level: 'advanced', partOfSpeech: 'noun', category: 'everyday', definition: 'A chart that shows the days, weeks, and months', exampleSentence: 'She marked the date on the calendar.', phonetic: '/ˈkæləndər/', hebrewTranslation: 'לוח שנה', imageUrl: '/images/calendar.webp' },

  // === NEW WORDS (102) – bringing total to 300 ===

  // ANIMALS +6
  { id: 'nest', word: 'nest', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A home that a bird builds from twigs and grass', exampleSentence: 'The bird laid eggs in its nest.', phonetic: '/nɛst/', hebrewTranslation: 'קן', imageUrl: '/images/nest.webp' },
  { id: 'lion', word: 'lion', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A big wild cat known as the king of the jungle', exampleSentence: 'The lion roared loudly.', phonetic: '/ˈlaɪən/', hebrewTranslation: 'אריה', imageUrl: '/images/lion.webp' },
  { id: 'frog', word: 'frog', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A small green animal that jumps and lives near water', exampleSentence: 'The frog jumped into the pond.', phonetic: '/frɒɡ/', hebrewTranslation: 'צפרדע', imageUrl: '/images/frog.webp' },
  { id: 'bear', word: 'bear', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A large furry animal that lives in forests', exampleSentence: 'We saw a bear at the zoo.', phonetic: '/bɛr/', hebrewTranslation: 'דוב', imageUrl: '/images/bear.webp' },
  { id: 'whale', word: 'whale', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'The largest animal in the sea', exampleSentence: 'The whale swam deep in the ocean.', phonetic: '/weɪl/', hebrewTranslation: 'לוויתן', imageUrl: '/images/whale.webp' },
  { id: 'octopus', word: 'octopus', level: 'advanced', partOfSpeech: 'noun', category: 'animals', definition: 'A sea creature with eight arms', exampleSentence: 'An octopus has eight arms.', phonetic: '/ˈɒktəpəs/', hebrewTranslation: 'תמנון', imageUrl: '/images/octopus.webp' },

  // FOOD +5
  { id: 'cheese', word: 'cheese', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A food made from milk that can be soft or hard', exampleSentence: 'I put cheese on my sandwich.', phonetic: '/tʃiːz/', hebrewTranslation: 'גבינה', imageUrl: '/images/cheese.webp' },
  { id: 'cookie', word: 'cookie', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A small sweet baked treat', exampleSentence: 'She ate a chocolate chip cookie.', phonetic: '/ˈkʊki/', hebrewTranslation: 'עוגיה', imageUrl: '/images/cookie.webp' },
  { id: 'pasta', word: 'pasta', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'A food made from flour and water, like spaghetti', exampleSentence: 'We had pasta with tomato sauce.', phonetic: '/ˈpæstə/', hebrewTranslation: 'פסטה', imageUrl: '/images/pasta.webp' },
  { id: 'pancake', word: 'pancake', level: 'advanced', partOfSpeech: 'noun', category: 'food', definition: 'A thin flat cake cooked in a pan', exampleSentence: 'Dad made pancakes for breakfast.', phonetic: '/ˈpænkeɪk/', hebrewTranslation: 'פנקייק', imageUrl: '/images/pancake.webp' },

  // HOME +8
  { id: 'bucket', word: 'bucket', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'A round container with a handle for carrying water', exampleSentence: 'She filled the bucket with water.', phonetic: '/ˈbʌkɪt/', hebrewTranslation: 'דלי', imageUrl: '/images/bucket.webp' },
  { id: 'tent', word: 'tent', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'A shelter made of fabric used for camping', exampleSentence: 'We set up the tent at the campsite.', phonetic: '/tɛnt/', hebrewTranslation: 'אוהל', imageUrl: '/images/tent.webp' },
  { id: 'ladder', word: 'ladder', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'A tool with steps used to climb up high', exampleSentence: 'He climbed the ladder to fix the roof.', phonetic: '/ˈlædər/', hebrewTranslation: 'סולם', imageUrl: '/images/ladder.webp' },
  { id: 'wall', word: 'wall', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'A flat side of a room or building', exampleSentence: 'She painted the wall blue.', phonetic: '/wɔːl/', hebrewTranslation: 'קיר', imageUrl: '/images/wall.webp' },
  { id: 'garden', word: 'garden', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'An area where flowers and plants grow', exampleSentence: 'We played in the garden.', phonetic: '/ˈɡɑːrdən/', hebrewTranslation: 'גינה', imageUrl: '/images/garden.webp' },
  { id: 'pillow', word: 'pillow', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'A soft cushion you rest your head on in bed', exampleSentence: 'She put her head on the pillow.', phonetic: '/ˈpɪloʊ/', hebrewTranslation: 'כרית', imageUrl: '/images/pillow.webp' },
  { id: 'bathtub', word: 'bathtub', level: 'advanced', partOfSpeech: 'noun', category: 'home', definition: 'A large container you fill with water to take a bath', exampleSentence: 'The baby splashed in the bathtub.', phonetic: '/ˈbæθtʌb/', hebrewTranslation: 'אמבטיה', imageUrl: '/images/bathtub.webp' },
  { id: 'chimney', word: 'chimney', level: 'advanced', partOfSpeech: 'noun', category: 'home', definition: 'A pipe above a fireplace that lets smoke go outside', exampleSentence: 'Smoke came out of the chimney.', phonetic: '/ˈtʃɪmni/', hebrewTranslation: 'ארובה', imageUrl: '/images/chimney.webp' },

  // TRANSPORT +7
  { id: 'truck', word: 'truck', level: 'beginner', partOfSpeech: 'noun', category: 'transport', definition: 'A large vehicle used for carrying heavy things', exampleSentence: 'The truck delivered the packages.', phonetic: '/trʌk/', hebrewTranslation: 'משאית', imageUrl: '/images/truck.webp' },
  { id: 'ship', word: 'ship', level: 'beginner', partOfSpeech: 'noun', category: 'transport', definition: 'A large boat that travels on the sea', exampleSentence: 'The ship sailed across the ocean.', phonetic: '/ʃɪp/', hebrewTranslation: 'ספינה', imageUrl: '/images/ship.webp' },
  { id: 'taxi', word: 'taxi', level: 'beginner', partOfSpeech: 'noun', category: 'transport', definition: 'A car you pay to ride in', exampleSentence: 'We took a taxi to the airport.', phonetic: '/ˈtæksi/', hebrewTranslation: 'מונית', imageUrl: '/images/taxi.webp' },
  { id: 'skateboard', word: 'skateboard', level: 'intermediate', partOfSpeech: 'noun', category: 'toys', definition: 'A small board with wheels for riding on', exampleSentence: 'He rode his skateboard to the park.', phonetic: '/ˈskeɪtbɔːrd/', hebrewTranslation: 'סקייטבורד', imageUrl: '/images/skateboard.webp' },
  { id: 'canoe', word: 'canoe', level: 'intermediate', partOfSpeech: 'noun', category: 'transport', definition: 'A light narrow boat moved with paddles', exampleSentence: 'They paddled the canoe down the river.', phonetic: '/kəˈnuː/', hebrewTranslation: 'קאנו', imageUrl: '/images/canoe.webp' },
  { id: 'parachute', word: 'parachute', level: 'advanced', partOfSpeech: 'noun', category: 'transport', definition: 'A large fabric device used to fall slowly from the sky', exampleSentence: 'The skydiver opened her parachute.', phonetic: '/ˈpærəʃuːt/', hebrewTranslation: 'מצנח', imageUrl: '/images/parachute.webp' },
  { id: 'sailboat', word: 'sailboat', level: 'advanced', partOfSpeech: 'noun', category: 'transport', definition: 'A boat with sails that uses wind to move', exampleSentence: 'The sailboat glided across the lake.', phonetic: '/ˈseɪlboʊt/', hebrewTranslation: 'מפרשית', imageUrl: '/images/sailboat.webp' },

  // NATURE +9
  { id: 'feather', word: 'feather', level: 'beginner', partOfSpeech: 'noun', category: 'nature', definition: 'A light soft thing that covers a bird', exampleSentence: 'She found a colorful feather on the ground.', phonetic: '/ˈfɛðər/', hebrewTranslation: 'נוצה', imageUrl: '/images/feather.webp' },
  { id: 'seashell', word: 'seashell', level: 'intermediate', partOfSpeech: 'noun', category: 'nature', definition: 'A hard shell from a sea creature found on the beach', exampleSentence: 'She collected seashells by the shore.', phonetic: '/ˈsiːʃɛl/', hebrewTranslation: 'צדפה', imageUrl: '/images/seashell.webp' },
  { id: 'river', word: 'river', level: 'beginner', partOfSpeech: 'noun', category: 'nature', definition: 'A large stream of water that flows to the sea', exampleSentence: 'We swam in the river.', phonetic: '/ˈrɪvər/', hebrewTranslation: 'נהר', imageUrl: '/images/river.webp' },
  { id: 'moon', word: 'moon', level: 'beginner', partOfSpeech: 'noun', category: 'nature', definition: 'The bright round object you see in the night sky', exampleSentence: 'The moon was full and bright.', phonetic: '/muːn/', hebrewTranslation: 'ירח', imageUrl: '/images/moon.webp' },
  { id: 'star', word: 'star', level: 'beginner', partOfSpeech: 'noun', category: 'nature', definition: 'A tiny bright light in the night sky', exampleSentence: 'I can see many stars tonight.', phonetic: '/stɑːr/', hebrewTranslation: 'כוכב', imageUrl: '/images/star.webp' },
  { id: 'lake', word: 'lake', level: 'intermediate', partOfSpeech: 'noun', category: 'nature', definition: 'A large area of water surrounded by land', exampleSentence: 'We had a picnic by the lake.', phonetic: '/leɪk/', hebrewTranslation: 'אגם', imageUrl: '/images/lake.webp' },
  { id: 'island', word: 'island', level: 'intermediate', partOfSpeech: 'noun', category: 'nature', definition: 'A piece of land surrounded by water', exampleSentence: 'We took a boat to the small island.', phonetic: '/ˈaɪlənd/', hebrewTranslation: 'אי', imageUrl: '/images/island.webp' },
  { id: 'cliff', word: 'cliff', level: 'advanced', partOfSpeech: 'noun', category: 'nature', definition: 'A high steep face of rock', exampleSentence: 'We stood on the cliff and looked at the sea below.', phonetic: '/klɪf/', hebrewTranslation: 'צוק', imageUrl: '/images/cliff.webp' },
  { id: 'glacier', word: 'glacier', level: 'advanced', partOfSpeech: 'noun', category: 'nature', definition: 'A huge slow-moving mass of ice', exampleSentence: 'The glacier moved slowly down the mountain.', phonetic: '/ˈɡleɪʃər/', hebrewTranslation: 'קרחון', imageUrl: '/images/glacier.webp' },

  // COLORS +7
  { id: 'beige', word: 'beige', level: 'intermediate', partOfSpeech: 'adjective', category: 'colors', definition: 'A light sandy brown color', exampleSentence: 'She wore a beige sweater.', phonetic: '/beɪʒ/', hebrewTranslation: 'בז\'', imageUrl: '/images/beige.webp' },
  { id: 'turquoise', word: 'turquoise', level: 'advanced', partOfSpeech: 'adjective', category: 'colors', definition: 'A blue-green color like the sea', exampleSentence: 'The turquoise water was beautiful.', phonetic: '/ˈtɜːrkwɔɪz/', hebrewTranslation: 'טורקיז', imageUrl: '/images/turquoise.webp' },
  { id: 'maroon', word: 'maroon', level: 'advanced', partOfSpeech: 'adjective', category: 'colors', definition: 'A dark reddish-brown color', exampleSentence: 'He wore a maroon jacket.', phonetic: '/məˈruːn/', hebrewTranslation: 'חום-אדמדם', imageUrl: '/images/maroon.webp' },
  { id: 'cream', word: 'cream', level: 'intermediate', partOfSpeech: 'adjective', category: 'colors', definition: 'A pale yellowish-white color', exampleSentence: 'The walls are painted cream.', phonetic: '/kriːm/', hebrewTranslation: 'קרם', imageUrl: '/images/cream.webp' },
  { id: 'navy', word: 'navy', level: 'intermediate', partOfSpeech: 'adjective', category: 'colors', definition: 'A very dark blue color', exampleSentence: 'She wore a navy blue dress.', phonetic: '/ˈneɪvi/', hebrewTranslation: 'כחול כהה', imageUrl: '/images/navy.webp' },
  { id: 'peach', word: 'peach', level: 'beginner', partOfSpeech: 'adjective', category: 'colors', definition: 'A soft pinkish-orange color', exampleSentence: 'The sunset was a lovely peach color.', phonetic: '/piːtʃ/', hebrewTranslation: 'אפרסק', imageUrl: '/images/peach.webp' },
  { id: 'violet', word: 'violet', level: 'intermediate', partOfSpeech: 'adjective', category: 'colors', definition: 'A blue-purple color', exampleSentence: 'She picked a bunch of violet flowers.', phonetic: '/ˈvaɪələt/', hebrewTranslation: 'סגול', imageUrl: '/images/violet.webp' },

  // NUMBERS +8
  { id: 'zero', word: 'zero', level: 'beginner', partOfSpeech: 'noun', category: 'numbers', definition: 'The number 0, meaning nothing', exampleSentence: 'The score is zero to zero.', phonetic: '/ˈzɪroʊ/', hebrewTranslation: 'אפס', imageUrl: '/images/zero.webp' },
  { id: 'eleven', word: 'eleven', level: 'beginner', partOfSpeech: 'noun', category: 'numbers', definition: 'The number 11', exampleSentence: 'There are eleven players on a soccer team.', phonetic: '/ɪˈlɛvən/', hebrewTranslation: 'אחת עשרה', imageUrl: '/images/eleven.webp' },
  { id: 'twelve', word: 'twelve', level: 'beginner', partOfSpeech: 'noun', category: 'numbers', definition: 'The number 12', exampleSentence: 'There are twelve months in a year.', phonetic: '/twɛlv/', hebrewTranslation: 'שתים עשרה', imageUrl: '/images/twelve.webp' },
  { id: 'fifteen', word: 'fifteen', level: 'intermediate', partOfSpeech: 'noun', category: 'numbers', definition: 'The number 15', exampleSentence: 'She is fifteen years old.', phonetic: '/ˌfɪfˈtiːn/', hebrewTranslation: 'חמש עשרה', imageUrl: '/images/fifteen.webp' },
  { id: 'thirty', word: 'thirty', level: 'intermediate', partOfSpeech: 'noun', category: 'numbers', definition: 'The number 30', exampleSentence: 'There are thirty days in June.', phonetic: '/ˈθɜːrti/', hebrewTranslation: 'שלושים', imageUrl: '/images/thirty.webp' },
  { id: 'fifty', word: 'fifty', level: 'intermediate', partOfSpeech: 'noun', category: 'numbers', definition: 'The number 50', exampleSentence: 'He ran fifty meters.', phonetic: '/ˈfɪfti/', hebrewTranslation: 'חמישים', imageUrl: '/images/fifty.webp' },
  { id: 'thousand', word: 'thousand', level: 'advanced', partOfSpeech: 'noun', category: 'numbers', definition: 'The number 1000', exampleSentence: 'A thousand people came to the concert.', phonetic: '/ˈθaʊzənd/', hebrewTranslation: 'אלף', imageUrl: '/images/thousand.webp' },
  { id: 'million', word: 'million', level: 'advanced', partOfSpeech: 'noun', category: 'numbers', definition: 'The number 1,000,000', exampleSentence: 'There are millions of stars in the sky.', phonetic: '/ˈmɪljən/', hebrewTranslation: 'מיליון', imageUrl: '/images/million.webp' },

  // BODY +4
  { id: 'thumb', word: 'thumb', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'The short thick finger on the side of your hand', exampleSentence: 'She gave a thumbs up.', phonetic: '/θʌm/', hebrewTranslation: 'אגודל', imageUrl: '/images/thumb.webp' },

  // CLOTHING +8
  { id: 'helmet', word: 'helmet', level: 'intermediate', partOfSpeech: 'noun', category: 'clothing', definition: 'A hard hat that protects your head', exampleSentence: 'Always wear a helmet when you ride a bike.', phonetic: '/ˈhɛlmɪt/', hebrewTranslation: 'קסדה', imageUrl: '/images/helmet.webp' },
  { id: 'belt', word: 'belt', level: 'beginner', partOfSpeech: 'noun', category: 'clothing', definition: 'A strip worn around the waist to hold up pants', exampleSentence: 'He fastened his belt.', phonetic: '/bɛlt/', hebrewTranslation: 'חגורה', imageUrl: '/images/belt.webp' },

  { id: 'socks', word: 'socks', level: 'beginner', partOfSpeech: 'noun', category: 'clothing', definition: 'Soft coverings for your feet worn inside shoes', exampleSentence: 'Put on your socks before your shoes.', phonetic: '/sɒks/', hebrewTranslation: 'גרביים', imageUrl: '/images/socks.webp' },
  { id: 'tie', word: 'tie', level: 'intermediate', partOfSpeech: 'noun', category: 'clothing', definition: 'A long narrow piece of cloth worn around the neck', exampleSentence: 'Dad wore a blue tie to work.', phonetic: '/taɪ/', hebrewTranslation: 'עניבה', imageUrl: '/images/tie.webp' },
  { id: 'hoodie', word: 'hoodie', level: 'intermediate', partOfSpeech: 'noun', category: 'clothing', definition: 'A sweatshirt with a hood', exampleSentence: 'He pulled on his warm hoodie.', phonetic: '/ˈhʊdi/', hebrewTranslation: 'קפוצ\'ון', imageUrl: '/images/hoodie.webp' },
  { id: 'raincoat', word: 'raincoat', level: 'advanced', partOfSpeech: 'noun', category: 'clothing', definition: 'A waterproof coat worn in the rain', exampleSentence: 'Wear your raincoat — it is raining outside.', phonetic: '/ˈreɪnkoʊt/', hebrewTranslation: 'מעיל גשם', imageUrl: '/images/raincoat.webp' },

  // SCHOOL +8
  { id: 'compass', word: 'compass', level: 'advanced', partOfSpeech: 'noun', category: 'school', definition: 'A tool with a needle that always points north', exampleSentence: 'We used a compass to find our way.', phonetic: '/ˈkʌmpəs/', hebrewTranslation: 'מצפן', imageUrl: '/images/compass.webp' },
  { id: 'teacher', word: 'teacher', level: 'beginner', partOfSpeech: 'noun', category: 'school', definition: 'A person who teaches children at school', exampleSentence: 'The teacher wrote on the board.', phonetic: '/ˈtiːtʃər/', hebrewTranslation: 'מורה', imageUrl: '/images/teacher.webp' },
  { id: 'whiteboard', word: 'whiteboard', level: 'intermediate', partOfSpeech: 'noun', category: 'school', definition: 'A white board on the wall for writing with markers', exampleSentence: 'The teacher wrote the answer on the whiteboard.', phonetic: '/ˈwaɪtbɔːrd/', hebrewTranslation: 'לוח לבן', imageUrl: '/images/whiteboard.webp' },
  { id: 'library', word: 'library', level: 'intermediate', partOfSpeech: 'noun', category: 'school', definition: 'A place with many books you can read or borrow', exampleSentence: 'We go to the library every week.', phonetic: '/ˈlaɪbrɛri/', hebrewTranslation: 'ספרייה', imageUrl: '/images/library.webp' },

  // SPORTS +7
  { id: 'whistle', word: 'whistle', level: 'beginner', partOfSpeech: 'noun', category: 'sports', definition: 'A small tool you blow to make a loud sound', exampleSentence: 'The coach blew the whistle to start the game.', phonetic: '/ˈwɪsəl/', hebrewTranslation: 'משרוקית', imageUrl: '/images/whistle.webp' },
  { id: 'trophy', word: 'trophy', level: 'intermediate', partOfSpeech: 'noun', category: 'sports', definition: 'A shiny cup or prize you win in a contest', exampleSentence: 'The team won a gold trophy.', phonetic: '/ˈtroʊfi/', hebrewTranslation: 'גביע', imageUrl: '/images/trophy.webp' },
  { id: 'hockey', word: 'hockey', level: 'intermediate', partOfSpeech: 'noun', category: 'sports', definition: 'A game played on ice with sticks and a puck', exampleSentence: 'He plays hockey every winter.', phonetic: '/ˈhɒki/', hebrewTranslation: 'הוקי', imageUrl: '/images/hockey.webp' },
  { id: 'trampoline', word: 'trampoline', level: 'advanced', partOfSpeech: 'noun', category: 'toys', definition: 'A stretchy surface you jump and bounce on', exampleSentence: 'The kids bounced on the trampoline.', phonetic: '/ˈtræmpəliːn/', hebrewTranslation: 'טרמפולינה', imageUrl: '/images/trampoline.webp' },
  { id: 'badminton', word: 'badminton', level: 'advanced', partOfSpeech: 'noun', category: 'sports', definition: 'A sport where you hit a birdie over a net with a racket', exampleSentence: 'We played badminton in the backyard.', phonetic: '/ˈbædmɪntən/', hebrewTranslation: 'בדמינטון', imageUrl: '/images/badminton.webp' },
  { id: 'skiing', word: 'skiing', level: 'intermediate', partOfSpeech: 'noun', category: 'sports', definition: 'Sliding down snowy mountains on long boards', exampleSentence: 'We went skiing in the mountains.', phonetic: '/ˈskiːɪŋ/', hebrewTranslation: 'סקי', imageUrl: '/images/skiing.webp' },


  // FEELINGS +8
  { id: 'shy', word: 'shy', level: 'beginner', partOfSpeech: 'adjective', category: 'feelings', definition: 'Feeling nervous or afraid to talk to others', exampleSentence: 'He was shy on his first day at school.', phonetic: '/ʃaɪ/', hebrewTranslation: 'ביישן', imageUrl: '/images/shy.webp' },
  { id: 'surprised', word: 'surprised', level: 'beginner', partOfSpeech: 'adjective', category: 'feelings', definition: 'Feeling amazed because something unexpected happened', exampleSentence: 'She was surprised by the birthday party.', phonetic: '/sərˈpraɪzd/', hebrewTranslation: 'מופתע', imageUrl: '/images/surprised.webp' },
  { id: 'calm', word: 'calm', level: 'beginner', partOfSpeech: 'adjective', category: 'feelings', definition: 'Feeling peaceful and relaxed', exampleSentence: 'She felt calm after taking a deep breath.', phonetic: '/kɑːm/', hebrewTranslation: 'רגוע', imageUrl: '/images/calm.webp' },
  { id: 'bored', word: 'bored', level: 'intermediate', partOfSpeech: 'adjective', category: 'feelings', definition: 'Feeling tired because nothing interesting is happening', exampleSentence: 'He was bored on the rainy afternoon.', phonetic: '/bɔːrd/', hebrewTranslation: 'משועמם', imageUrl: '/images/bored.webp' },
  { id: 'jealous', word: 'jealous', level: 'intermediate', partOfSpeech: 'adjective', category: 'feelings', definition: 'Wanting what someone else has', exampleSentence: 'She felt jealous of her friend\'s new toy.', phonetic: '/ˈdʒɛləs/', hebrewTranslation: 'מקנא', imageUrl: '/images/jealous.webp' },
  { id: 'grateful', word: 'grateful', level: 'intermediate', partOfSpeech: 'adjective', category: 'feelings', definition: 'Feeling thankful for something', exampleSentence: 'I am grateful for my wonderful friends.', phonetic: '/ˈɡreɪtfʊl/', hebrewTranslation: 'אסיר תודה', imageUrl: '/images/grateful.webp' },
  { id: 'embarrassed', word: 'embarrassed', level: 'advanced', partOfSpeech: 'adjective', category: 'feelings', definition: 'Feeling awkward or ashamed in front of others', exampleSentence: 'He was embarrassed when he tripped.', phonetic: '/ɪmˈbærəst/', hebrewTranslation: 'נבוך', imageUrl: '/images/embarrassed.webp' },
  { id: 'frustrated', word: 'frustrated', level: 'advanced', partOfSpeech: 'adjective', category: 'feelings', definition: 'Feeling upset because you cannot do something', exampleSentence: 'She felt frustrated by the difficult puzzle.', phonetic: '/ˈfrʌstreɪtɪd/', hebrewTranslation: 'מתוסכל', imageUrl: '/images/frustrated.webp' },

  // EVERYDAY +13
  { id: 'comb', word: 'comb', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A tool with teeth for making your hair tidy', exampleSentence: 'She used a comb to brush her hair.', phonetic: '/koʊm/', hebrewTranslation: 'מסרק', imageUrl: '/images/comb.webp' },
  { id: 'wallet', word: 'wallet', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A small flat case for carrying money and cards', exampleSentence: 'He put his money in his wallet.', phonetic: '/ˈwɒlɪt/', hebrewTranslation: 'ארנק', imageUrl: '/images/wallet.webp' },
  { id: 'flashlight', word: 'flashlight', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A small light you hold in your hand', exampleSentence: 'He used a flashlight to see in the dark.', phonetic: '/ˈflæʃlaɪt/', hebrewTranslation: 'פנס', imageUrl: '/images/flashlight.webp' },
  { id: 'battery', word: 'battery', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A small object that stores power for devices', exampleSentence: 'The toy needs a new battery.', phonetic: '/ˈbætəri/', hebrewTranslation: 'סוללה', imageUrl: '/images/battery.webp' },
  { id: 'thermometer', word: 'thermometer', level: 'advanced', partOfSpeech: 'noun', category: 'everyday', definition: 'A device that measures temperature', exampleSentence: 'The thermometer showed it was very cold outside.', phonetic: '/θərˈmɒmɪtər/', hebrewTranslation: 'מדחום', imageUrl: '/images/thermometer.webp' },
  { id: 'magnifier', word: 'magnifying glass', level: 'advanced', partOfSpeech: 'noun', category: 'everyday', definition: 'A lens that makes small things look bigger', exampleSentence: 'He used a magnifying glass to read the tiny letters.', phonetic: '/ˈmæɡnɪfaɪɪŋ ɡlæs/', hebrewTranslation: 'זכוכית מגדלת', imageUrl: '/images/magnifier.webp' },
  { id: 'drum', word: 'drum', level: 'beginner', partOfSpeech: 'noun', category: 'toys', definition: 'A musical instrument you hit with sticks', exampleSentence: 'He played the drum in the school band.', phonetic: '/drʌm/', hebrewTranslation: 'תוף', imageUrl: '/images/drum.webp' },
  { id: 'crown', word: 'crown', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A golden circle worn on the head by a king or queen', exampleSentence: 'The queen wore a beautiful crown.', phonetic: '/kraʊn/', hebrewTranslation: 'כתר', imageUrl: '/images/crown.webp' },
  { id: 'guitar', word: 'guitar', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A musical instrument with strings that you strum', exampleSentence: 'She learned to play the guitar.', phonetic: '/ɡɪˈtɑːr/', hebrewTranslation: 'גיטרה', imageUrl: '/images/guitar.webp' },
  { id: 'piano', word: 'piano', level: 'advanced', partOfSpeech: 'noun', category: 'everyday', definition: 'A large musical instrument with black and white keys', exampleSentence: 'She practiced piano every afternoon.', phonetic: '/piˈænoʊ/', hebrewTranslation: 'פסנתר', imageUrl: '/images/piano.webp' },

  // === NEW WORDS ===

  // BODY +13

  // SCHOOL +5 (globe, notebook already exist)
  { id: 'classroom', word: 'classroom', level: 'beginner', partOfSpeech: 'noun', category: 'school', definition: 'A room in a school where lessons happen', exampleSentence: 'The classroom was full of students.', phonetic: '/ˈklæsruːm/', hebrewTranslation: 'כיתה', imageUrl: '/images/classroom.webp' },
  { id: 'crayons', word: 'crayons', level: 'beginner', partOfSpeech: 'noun', category: 'school', definition: 'Colored sticks of wax used for drawing', exampleSentence: 'She colored the picture with crayons.', phonetic: '/ˈkreɪɒnz/', hebrewTranslation: 'צבעי שעווה', imageUrl: '/images/crayons.webp' },

  // CLOTHING +5 (hoodie already exists)
  { id: 'vest', word: 'vest', level: 'intermediate', partOfSpeech: 'noun', category: 'clothing', definition: 'A sleeveless jacket worn over a shirt', exampleSentence: 'He wore a warm vest under his coat.', phonetic: '/vɛst/', hebrewTranslation: 'אפודה', imageUrl: '/images/vest.webp' },
  { id: 'mittens', word: 'mittens', level: 'beginner', partOfSpeech: 'noun', category: 'clothing', definition: 'Warm coverings for your hands with one space for the thumb', exampleSentence: 'She wore red mittens in the snow.', phonetic: '/ˈmɪtənz/', hebrewTranslation: 'כפפות', imageUrl: '/images/mittens.webp' },
  { id: 'sandals', word: 'sandals', level: 'beginner', partOfSpeech: 'noun', category: 'clothing', definition: 'Open shoes held on with straps worn in warm weather', exampleSentence: 'She wore sandals to the beach.', phonetic: '/ˈsændəlz/', hebrewTranslation: 'סנדלים', imageUrl: '/images/sandals.webp' },

  // FEELINGS +4
  { id: 'scared', word: 'scared', level: 'beginner', partOfSpeech: 'adjective', category: 'feelings', definition: 'Feeling afraid of something', exampleSentence: 'The puppy was scared of the thunder.', phonetic: '/skɛrd/', hebrewTranslation: 'מפוחד', imageUrl: '/images/scared.webp' },
  { id: 'confused', word: 'confused', level: 'intermediate', partOfSpeech: 'adjective', category: 'feelings', definition: 'Not understanding what is happening', exampleSentence: 'She looked confused by the directions.', phonetic: '/kənˈfjuːzd/', hebrewTranslation: 'מבולבל', imageUrl: '/images/confused.webp' },
  { id: 'curious', word: 'curious', level: 'intermediate', partOfSpeech: 'adjective', category: 'feelings', definition: 'Wanting to learn or know more about something', exampleSentence: 'The curious cat peeked inside the box.', phonetic: '/ˈkjʊriəs/', hebrewTranslation: 'סקרן', imageUrl: '/images/curious.webp' },
  { id: 'worried', word: 'worried', level: 'advanced', partOfSpeech: 'adjective', category: 'feelings', definition: 'Feeling anxious that something bad might happen', exampleSentence: 'He was worried about the exam.', phonetic: '/ˈwɜːrid/', hebrewTranslation: 'מודאג', imageUrl: '/images/worried.webp' },

  // SPORTS +4
  { id: 'running', word: 'running', level: 'beginner', partOfSpeech: 'noun', category: 'sports', definition: 'Moving your legs fast to go quickly', exampleSentence: 'She loves running in the park.', phonetic: '/ˈrʌnɪŋ/', hebrewTranslation: 'ריצה', imageUrl: '/images/running.webp' },
  { id: 'bowling', word: 'bowling', level: 'intermediate', partOfSpeech: 'noun', category: 'sports', definition: 'A game where you roll a heavy ball to knock down pins', exampleSentence: 'We went bowling on Saturday.', phonetic: '/ˈboʊlɪŋ/', hebrewTranslation: 'באולינג', imageUrl: '/images/bowling.webp' },

  // FOOD +3
  { id: 'corn', word: 'corn', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A tall plant with yellow seeds you can eat', exampleSentence: 'We ate corn on the cob for dinner.', phonetic: '/kɔːrn/', hebrewTranslation: 'תירס', imageUrl: '/images/corn.webp' },
  { id: 'tomato', word: 'tomato', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A round red fruit used in salads and sauces', exampleSentence: 'She sliced a tomato for the salad.', phonetic: '/təˈmeɪtoʊ/', hebrewTranslation: 'עגבנייה', imageUrl: '/images/tomato.webp' },
  { id: 'honey', word: 'honey', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'A sweet sticky food made by bees', exampleSentence: 'He put honey on his toast.', phonetic: '/ˈhʌni/', hebrewTranslation: 'דבש', imageUrl: '/images/honey.webp' },

  // TRANSPORT +3
  { id: 'wagon', word: 'wagon', level: 'beginner', partOfSpeech: 'noun', category: 'transport', definition: 'A small cart with four wheels that you pull', exampleSentence: 'She pulled her toys in a red wagon.', phonetic: '/ˈwæɡən/', hebrewTranslation: 'עגלה', imageUrl: '/images/wagon.webp' },
  { id: 'firetruck', word: 'firetruck', level: 'beginner', partOfSpeech: 'noun', category: 'transport', definition: 'A big red truck used by firefighters', exampleSentence: 'The firetruck raced down the street.', phonetic: '/ˈfaɪərtrʌk/', hebrewTranslation: 'כבאית', imageUrl: '/images/firetruck.webp' },

  // COLORS +3 (beige already exists)

  // NUMBERS +2 (million already exists)
  { id: 'dozen', word: 'dozen', level: 'intermediate', partOfSpeech: 'noun', category: 'numbers', definition: 'A group of twelve things', exampleSentence: 'We bought a dozen eggs.', phonetic: '/ˈdʌzən/', hebrewTranslation: 'תריסר', imageUrl: '/images/dozen.webp' },

  // ANIMALS +3
  { id: 'sheep', word: 'sheep', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A farm animal with fluffy wool', exampleSentence: 'The sheep grazed in the field.', phonetic: '/ʃiːp/', hebrewTranslation: 'כבשה', imageUrl: '/images/sheep.webp' },
  { id: 'monkey', word: 'monkey', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A playful animal that climbs trees', exampleSentence: 'The monkey swung from branch to branch.', phonetic: '/ˈmʌŋki/', hebrewTranslation: 'קוף', imageUrl: '/images/monkey.webp' },
  { id: 'eagle', word: 'eagle', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A large bird with sharp eyes that hunts from the sky', exampleSentence: 'The eagle soared high above the mountains.', phonetic: '/ˈiːɡəl/', hebrewTranslation: 'נשר', imageUrl: '/images/eagle.webp' },

  // NATURE +3
  { id: 'cave', word: 'cave', level: 'intermediate', partOfSpeech: 'noun', category: 'nature', definition: 'A large hole in the side of a mountain or underground', exampleSentence: 'The bear slept in the cave all winter.', phonetic: '/keɪv/', hebrewTranslation: 'מערה', imageUrl: '/images/cave.webp' },

  // HOME +3 (chimney already exists)
  { id: 'fence', word: 'fence', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'A barrier around a yard made of wood or metal', exampleSentence: 'The dog jumped over the fence.', phonetic: '/fɛns/', hebrewTranslation: 'גדר', imageUrl: '/images/fence.webp' },
  { id: 'drawer', word: 'drawer', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'A box-shaped part of furniture that slides in and out', exampleSentence: 'She put her socks in the drawer.', phonetic: '/drɔːr/', hebrewTranslation: 'מגירה', imageUrl: '/images/drawer.webp' },

  // EVERYDAY +5 (envelope, battery already exist)
  { id: 'magnet', word: 'magnet', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A piece of metal that pulls things made of iron or steel', exampleSentence: 'The magnet stuck to the fridge.', phonetic: '/ˈmæɡnɪt/', hebrewTranslation: 'מגנט', imageUrl: '/images/magnet.webp' },
  { id: 'broom', word: 'broom', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A long stick with bristles used for sweeping floors', exampleSentence: 'She swept the floor with a broom.', phonetic: '/bruːm/', hebrewTranslation: 'מטאטא', imageUrl: '/images/broom.webp' },
  { id: 'stamp', word: 'stamp', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A small sticker you put on a letter before mailing it', exampleSentence: 'He put a stamp on the envelope.', phonetic: '/stæmp/', hebrewTranslation: 'בול', imageUrl: '/images/stamp.webp' },
  // === TOYS ===
  // Beginner
  { id: 'kite', word: 'kite', level: 'beginner', partOfSpeech: 'noun', category: 'toys', definition: 'A toy that flies in the wind on a string', exampleSentence: 'We flew a kite at the beach.', phonetic: '/kaɪt/', hebrewTranslation: 'עפיפון', imageUrl: '/images/kite.webp' },
  { id: 'doll', word: 'doll', level: 'beginner', partOfSpeech: 'noun', category: 'toys', definition: 'A small toy that looks like a person', exampleSentence: 'She dressed up her doll.', phonetic: '/dɒl/', hebrewTranslation: 'בובה', imageUrl: '/images/doll.webp' },
  { id: 'teddy', word: 'teddy bear', level: 'beginner', partOfSpeech: 'noun', category: 'toys', definition: 'A soft stuffed toy bear you can hug', exampleSentence: 'He sleeps with his teddy bear.', phonetic: '/ˈtɛdi bɛər/', hebrewTranslation: 'דובי', imageUrl: '/images/teddy.webp' },
  { id: 'balloon', word: 'balloon', level: 'beginner', partOfSpeech: 'noun', category: 'toys', definition: 'A rubber bag you blow up with air', exampleSentence: 'The red balloon floated into the sky.', phonetic: '/bəˈluːn/', hebrewTranslation: 'בלון', imageUrl: '/images/balloon.webp' },
  { id: 'slide', word: 'slide', level: 'beginner', partOfSpeech: 'noun', category: 'toys', definition: 'A smooth slope you sit on and slide down', exampleSentence: 'He went down the slide at the park.', phonetic: '/slaɪd/', hebrewTranslation: 'מגלשה', imageUrl: '/images/slide.webp' },
  // Intermediate
  { id: 'puzzle', word: 'puzzle', level: 'intermediate', partOfSpeech: 'noun', category: 'toys', definition: 'A game where you fit pieces together to make a picture', exampleSentence: 'She finished the jigsaw puzzle.', phonetic: '/ˈpʌzəl/', hebrewTranslation: 'פאזל', imageUrl: '/images/puzzle.webp' },
  { id: 'robot', word: 'robot', level: 'intermediate', partOfSpeech: 'noun', category: 'toys', definition: 'A toy machine that can move and make sounds', exampleSentence: 'His toy robot walks and talks.', phonetic: '/ˈroʊbɒt/', hebrewTranslation: 'רובוט', imageUrl: '/images/robot.webp' },
  { id: 'yoyo', word: 'yo-yo', level: 'intermediate', partOfSpeech: 'noun', category: 'toys', definition: 'A round toy that goes up and down on a string', exampleSentence: 'She did tricks with her yo-yo.', phonetic: '/ˈjoʊjoʊ/', hebrewTranslation: 'יו-יו', imageUrl: '/images/yoyo.webp' },
  // Advanced
  { id: 'sandbox', word: 'sandbox', level: 'advanced', partOfSpeech: 'noun', category: 'toys', definition: 'A box filled with sand for kids to play in', exampleSentence: 'The children built castles in the sandbox.', phonetic: '/ˈsændbɒks/', hebrewTranslation: 'ארגז חול', imageUrl: '/images/sandbox.webp' },
  { id: 'dollhouse', word: 'dollhouse', level: 'advanced', partOfSpeech: 'noun', category: 'toys', definition: 'A tiny house with small furniture for dolls', exampleSentence: 'She arranged the rooms in her dollhouse.', phonetic: '/ˈdɒlhaʊs/', hebrewTranslation: 'בית בובות', imageUrl: '/images/dollhouse.webp' },
  { id: 'tricycle', word: 'tricycle', level: 'intermediate', partOfSpeech: 'noun', category: 'toys', definition: 'A small bike with three wheels for young children', exampleSentence: 'She rode her tricycle around the yard.', phonetic: '/ˈtraɪsɪkəl/', hebrewTranslation: 'תלת אופן', imageUrl: '/images/tricycle.webp' },
  { id: 'frisbee', word: 'frisbee', level: 'intermediate', partOfSpeech: 'noun', category: 'toys', definition: 'A flat round disc you throw and catch', exampleSentence: 'They played frisbee at the park.', phonetic: '/ˈfrɪzbiː/', hebrewTranslation: 'פריזבי', imageUrl: '/images/frisbee.webp' },
  { id: 'bubbles', word: 'bubbles', level: 'beginner', partOfSpeech: 'noun', category: 'toys', definition: 'Round balls of soap and air that float away', exampleSentence: 'She blew bubbles in the garden.', phonetic: '/ˈbʌbəlz/', hebrewTranslation: 'בועות', imageUrl: '/images/bubbles.webp' },
  { id: 'dice', word: 'dice', level: 'intermediate', partOfSpeech: 'noun', category: 'toys', definition: 'Small cubes with dots on each side used in games', exampleSentence: 'He rolled the dice and got a six.', phonetic: '/daɪs/', hebrewTranslation: 'קוביות משחק', imageUrl: '/images/dice.webp' },

  // +26 NEW WORDS
  // SCHOOL +3
  { id: 'folder', word: 'folder', level: 'intermediate', partOfSpeech: 'noun', category: 'school', definition: 'A cover used to keep papers organized', exampleSentence: 'She put her homework in a blue folder.', phonetic: '/ˈfoʊldər/', hebrewTranslation: 'תיקייה', imageUrl: '/images/folder.webp' },
  { id: 'locker', word: 'locker', level: 'intermediate', partOfSpeech: 'noun', category: 'school', definition: 'A small cupboard at school where you keep your things', exampleSentence: 'He put his bag in his locker.', phonetic: '/ˈlɒkər/', hebrewTranslation: 'לוקר', imageUrl: '/images/locker.webp' },

  // CLOTHING +3

  // SPORTS +3
  { id: 'climbing', word: 'climbing', level: 'intermediate', partOfSpeech: 'noun', category: 'sports', definition: 'Going up something high using your hands and feet', exampleSentence: 'He went rock climbing at the gym.', phonetic: '/ˈklaɪmɪŋ/', hebrewTranslation: 'טיפוס', imageUrl: '/images/climbing.webp' },

  // FEELINGS +2

  // FOOD +2
  { id: 'pretzel', word: 'pretzel', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'A salty baked snack twisted into a knot shape', exampleSentence: 'He ate a warm pretzel at the fair.', phonetic: '/ˈprɛtsəl/', hebrewTranslation: 'בייגלה', imageUrl: '/images/pretzel.webp' },
  { id: 'muffin', word: 'muffin', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'A small sweet cake baked in a cup shape', exampleSentence: 'She had a blueberry muffin for breakfast.', phonetic: '/ˈmʌfɪn/', hebrewTranslation: 'מאפין', imageUrl: '/images/muffin.webp' },

  // COLORS +2
  { id: 'scarlet', word: 'scarlet', level: 'advanced', partOfSpeech: 'adjective', category: 'colors', definition: 'A bright vivid red color', exampleSentence: 'The scarlet leaves fell from the tree.', phonetic: '/ˈskɑːrlɪt/', hebrewTranslation: 'אדום עז', imageUrl: '/images/scarlet.webp' },
  { id: 'magenta', word: 'magenta', level: 'advanced', partOfSpeech: 'adjective', category: 'colors', definition: 'A bright pinkish-purple color', exampleSentence: 'She colored the flower magenta.', phonetic: '/məˈdʒɛntə/', hebrewTranslation: 'מג\'נטה', imageUrl: '/images/magenta.webp' },

  // ANIMALS +2
  { id: 'fox', word: 'fox', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A clever wild animal with a bushy tail', exampleSentence: 'The fox ran through the forest.', phonetic: '/fɒks/', hebrewTranslation: 'שועל', imageUrl: '/images/fox.webp' },
  { id: 'owl', word: 'owl', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A bird with big eyes that comes out at night', exampleSentence: 'The owl hooted from the tree.', phonetic: '/aʊl/', hebrewTranslation: 'ינשוף', imageUrl: '/images/owl.webp' },

  // HOME +1

  // NATURE +1

  // NUMBERS +1
  { id: 'sixty', word: 'sixty', level: 'intermediate', partOfSpeech: 'noun', category: 'numbers', definition: 'Six groups of ten, written as 60', exampleSentence: 'There are sixty seconds in a minute.', phonetic: '/ˈsɪksti/', hebrewTranslation: 'שישים', imageUrl: '/images/sixty.webp' },

  // TRANSPORT +1

  // === ACTIONS (verbs) ===
  // Beginner
  { id: 'run', word: 'run', level: 'beginner', partOfSpeech: 'verb', category: 'everyday', definition: 'To move your legs fast to go quickly', exampleSentence: 'She likes to run in the park.', phonetic: '/rʌn/', hebrewTranslation: 'לרוץ', imageUrl: '/images/run.webp' },
  // Intermediate
  { id: 'read_verb', word: 'read', level: 'intermediate', partOfSpeech: 'verb', category: 'everyday', definition: 'To look at words and understand them', exampleSentence: 'She loves to read books.', phonetic: '/riːd/', hebrewTranslation: 'לקרוא', imageUrl: '/images/read_verb.webp' },
  { id: 'write', word: 'write', level: 'intermediate', partOfSpeech: 'verb', category: 'everyday', definition: 'To make words on paper with a pen or pencil', exampleSentence: 'He writes in his notebook every day.', phonetic: '/raɪt/', hebrewTranslation: 'לכתוב', imageUrl: '/images/write.webp' },
  { id: 'cook_verb', word: 'cook', level: 'intermediate', partOfSpeech: 'verb', category: 'everyday', definition: 'To make food by heating it', exampleSentence: 'Mom cooks dinner in the kitchen.', phonetic: '/kʊk/', hebrewTranslation: 'לבשל', imageUrl: '/images/cook_verb.webp' },
  { id: 'climb_verb', word: 'climb', level: 'intermediate', partOfSpeech: 'verb', category: 'everyday', definition: 'To go up something using your hands and feet', exampleSentence: 'He climbs the tall tree.', phonetic: '/klaɪm/', hebrewTranslation: 'לטפס', imageUrl: '/images/climb_verb.webp' },
  // Advanced
  { id: 'paint_verb', word: 'paint', level: 'advanced', partOfSpeech: 'verb', category: 'everyday', definition: 'To put color on a picture or a wall with a brush', exampleSentence: 'He paints a beautiful sunset.', phonetic: '/peɪnt/', hebrewTranslation: 'לצבוע', imageUrl: '/images/paint_verb.webp' },

  // CLOTHING (new)
  { id: 'zipper', word: 'zipper', level: 'beginner', partOfSpeech: 'noun', category: 'clothing', definition: 'A metal or plastic fastener that opens and closes', exampleSentence: 'He pulled up the zipper on his jacket.', phonetic: '/ˈzɪpər/', hebrewTranslation: 'רוכסן', imageUrl: '/images/zipper.webp' },

  // HOME (new)
  { id: 'stairs', word: 'stairs', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'Steps you walk up and down to change floors', exampleSentence: 'She ran up the stairs to her room.', phonetic: '/stɛrz/', hebrewTranslation: 'מדרגות', imageUrl: '/images/stairs.webp' },

  // === LETTER-PATH EXPANSION 2026-09 (thin letters Q/X/U/I/J/Y/Z/K/O + high-imageability) ===
  // Animals
  { id: 'alligator', word: 'alligator', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A large reptile with a long tail and strong jaws', exampleSentence: 'The alligator rested by the swamp.', phonetic: '/ˈælɪɡeɪtər/', hebrewTranslation: 'אליגטור', imageUrl: '/images/alligator.webp' },
  { id: 'koala', word: 'koala', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A furry gray animal from Australia that climbs trees', exampleSentence: 'The koala slept in the eucalyptus tree.', phonetic: '/koʊˈɑːlə/', hebrewTranslation: 'קואלה', imageUrl: '/images/koala.webp' },
  { id: 'ostrich', word: 'ostrich', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A very tall bird with long legs that cannot fly', exampleSentence: 'An ostrich can run very fast.', phonetic: '/ˈɒstrɪtʃ/', hebrewTranslation: 'יען', imageUrl: '/images/ostrich.webp' },
  { id: 'wolf', word: 'wolf', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A wild animal that looks like a big dog and howls', exampleSentence: 'The wolf howled at the moon.', phonetic: '/wʊlf/', hebrewTranslation: 'זאב', imageUrl: '/images/wolf.webp' },
  { id: 'jellyfish', word: 'jellyfish', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A soft sea animal with a body like jelly', exampleSentence: 'A jellyfish floated in the clear water.', phonetic: '/ˈdʒɛlifɪʃ/', hebrewTranslation: 'מדוזה', imageUrl: '/images/jellyfish.webp' },
  { id: 'insect', word: 'insect', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A small animal with six legs, like an ant or a bee', exampleSentence: 'A tiny insect landed on the flower.', phonetic: '/ˈɪnsɛkt/', hebrewTranslation: 'חרק', imageUrl: '/images/insect.webp' },
  { id: 'zoo', word: 'zoo', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A place where people can see many kinds of animals', exampleSentence: 'We saw lions and monkeys at the zoo.', phonetic: '/zuː/', hebrewTranslation: 'גן חיות', imageUrl: '/images/zoo.webp' },
  // Food
  { id: 'jam', word: 'jam', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A sweet spread made from cooked fruit', exampleSentence: 'She put strawberry jam on her bread.', phonetic: '/dʒæm/', hebrewTranslation: 'ריבה', imageUrl: '/images/jam.webp' },
  { id: 'yogurt', word: 'yogurt', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'A thick creamy food made from milk', exampleSentence: 'He ate yogurt with fruit for breakfast.', phonetic: '/ˈjoʊɡərt/', hebrewTranslation: 'יוגורט', imageUrl: '/images/yogurt.webp' },
  { id: 'onion', word: 'onion', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A round vegetable with many layers that can make you cry', exampleSentence: 'Mom chopped an onion for the soup.', phonetic: '/ˈʌnjən/', hebrewTranslation: 'בצל', imageUrl: '/images/onion.webp' },
  { id: 'grapes', word: 'grapes', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'Small round sweet fruits that grow in bunches', exampleSentence: 'She shared her grapes with a friend.', phonetic: '/ɡreɪps/', hebrewTranslation: 'ענבים', imageUrl: '/images/grapes.webp' },
  { id: 'nut', word: 'nut', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A dry fruit with a hard shell that you can eat', exampleSentence: 'The squirrel hid a nut under the tree.', phonetic: '/nʌt/', hebrewTranslation: 'אגוז', imageUrl: '/images/nut.webp' },
  { id: 'donut', word: 'donut', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A sweet fried cake shaped like a ring', exampleSentence: 'He picked a donut with pink icing.', phonetic: '/ˈdoʊnʌt/', hebrewTranslation: 'סופגנייה', imageUrl: '/images/donut.webp' },
  // Nature
  { id: 'ice', word: 'ice', level: 'beginner', partOfSpeech: 'noun', category: 'nature', definition: 'Frozen water that is cold and hard', exampleSentence: 'The lake was covered with ice in winter.', phonetic: '/aɪs/', hebrewTranslation: 'קרח', imageUrl: '/images/ice.webp' },
  { id: 'leaf', word: 'leaf', level: 'beginner', partOfSpeech: 'noun', category: 'nature', definition: 'A flat green part that grows on a tree or plant', exampleSentence: 'A red leaf fell from the tree.', phonetic: '/liːf/', hebrewTranslation: 'עלה', imageUrl: '/images/leaf.webp' },
  { id: 'jungle', word: 'jungle', level: 'intermediate', partOfSpeech: 'noun', category: 'nature', definition: 'A thick forest in a hot place with many plants and animals', exampleSentence: 'Monkeys swing through the jungle.', phonetic: '/ˈdʒʌŋɡəl/', hebrewTranslation: "ג'ונגל", imageUrl: '/images/jungle.webp' },
  { id: 'acorn', word: 'acorn', level: 'intermediate', partOfSpeech: 'noun', category: 'nature', definition: 'The small nut of an oak tree', exampleSentence: 'The squirrel collected an acorn.', phonetic: '/ˈeɪkɔːrn/', hebrewTranslation: 'בלוט', imageUrl: '/images/acorn.webp' },
  // Home
  { id: 'igloo', word: 'igloo', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'A round house built from blocks of snow', exampleSentence: 'They built an igloo from snow blocks.', phonetic: '/ˈɪɡluː/', hebrewTranslation: 'איגלו', imageUrl: '/images/igloo.webp' },
  { id: 'kettle', word: 'kettle', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'A pot used to boil water for tea', exampleSentence: 'The kettle whistled when the water boiled.', phonetic: '/ˈkɛtəl/', hebrewTranslation: 'קומקום', imageUrl: '/images/kettle.webp' },
  { id: 'toaster', word: 'toaster', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'A kitchen machine that makes bread hot and crispy', exampleSentence: 'Dad put two slices of bread in the toaster.', phonetic: '/ˈtoʊstər/', hebrewTranslation: 'טוסטר', imageUrl: '/images/toaster.webp' },
  { id: 'vase', word: 'vase', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'A container for holding flowers', exampleSentence: 'She put the flowers in a blue vase.', phonetic: '/veɪs/', hebrewTranslation: 'אגרטל', imageUrl: '/images/vase.webp' },
  { id: 'lock', word: 'lock', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'A metal object that keeps a door closed and needs a key', exampleSentence: 'Dad opened the lock with his key.', phonetic: '/lɒk/', hebrewTranslation: 'מנעול', imageUrl: '/images/lock.webp' },
  { id: 'quilt', word: 'quilt', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'A warm bed cover made from pieces of cloth sewn together', exampleSentence: 'Grandma made a colorful quilt for my bed.', phonetic: '/kwɪlt/', hebrewTranslation: 'שמיכת טלאים', imageUrl: '/images/quilt.webp' },
  { id: 'hammer', word: 'hammer', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'A tool used for hitting nails into wood', exampleSentence: 'He used a hammer to fix the shelf.', phonetic: '/ˈhæmər/', hebrewTranslation: 'פטיש', imageUrl: '/images/hammer.webp' },
  { id: 'lighthouse', word: 'lighthouse', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'A tall tower with a bright light that guides ships', exampleSentence: 'The lighthouse shone over the dark sea.', phonetic: '/ˈlaɪthaʊs/', hebrewTranslation: 'מגדלור', imageUrl: '/images/lighthouse.webp' },
  { id: 'windmill', word: 'windmill', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'A building with big blades that turn in the wind', exampleSentence: 'The old windmill turned slowly in the breeze.', phonetic: '/ˈwɪndmɪl/', hebrewTranslation: 'טחנת רוח', imageUrl: '/images/windmill.webp' },
  // Transport
  { id: 'jet', word: 'jet', level: 'beginner', partOfSpeech: 'noun', category: 'transport', definition: 'A very fast airplane', exampleSentence: 'The jet flew high above the clouds.', phonetic: '/dʒɛt/', hebrewTranslation: 'מטוס סילון', imageUrl: '/images/jet.webp' },
  { id: 'anchor', word: 'anchor', level: 'intermediate', partOfSpeech: 'noun', category: 'transport', definition: 'A heavy metal hook that keeps a boat from moving', exampleSentence: 'The sailor dropped the anchor into the sea.', phonetic: '/ˈæŋkər/', hebrewTranslation: 'עוגן', imageUrl: '/images/anchor.webp' },
  { id: 'wheel', word: 'wheel', level: 'beginner', partOfSpeech: 'noun', category: 'transport', definition: 'A round part that turns and helps things move', exampleSentence: 'The bike has a big front wheel.', phonetic: '/wiːl/', hebrewTranslation: 'גלגל', imageUrl: '/images/wheel.webp' },
  // School
  { id: 'violin', word: 'violin', level: 'intermediate', partOfSpeech: 'noun', category: 'school', definition: 'A musical instrument with strings that you play with a bow', exampleSentence: 'She practices the violin every day.', phonetic: '/ˌvaɪəˈlɪn/', hebrewTranslation: 'כינור', imageUrl: '/images/violin.webp' },
  { id: 'xylophone', word: 'xylophone', level: 'advanced', partOfSpeech: 'noun', category: 'school', definition: 'A musical instrument with bars you hit with small sticks', exampleSentence: 'He played a happy song on the xylophone.', phonetic: '/ˈzaɪləfoʊn/', hebrewTranslation: 'קסילופון', imageUrl: '/images/xylophone.webp' },
  { id: 'newspaper', word: 'newspaper', level: 'intermediate', partOfSpeech: 'noun', category: 'school', definition: 'Printed pages that tell people the news', exampleSentence: 'Grandpa reads the newspaper every morning.', phonetic: '/ˈnuːzpeɪpər/', hebrewTranslation: 'עיתון', imageUrl: '/images/newspaper.webp' },
  // Everyday
  { id: 'king', word: 'king', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A man who rules a country and wears a crown', exampleSentence: 'The king sat on his golden throne.', phonetic: '/kɪŋ/', hebrewTranslation: 'מלך', imageUrl: '/images/king.webp' },
  { id: 'queen', word: 'queen', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A woman who rules a country and wears a crown', exampleSentence: 'The queen waved from the palace.', phonetic: '/kwiːn/', hebrewTranslation: 'מלכה', imageUrl: '/images/queen.webp' },
  { id: 'astronaut', word: 'astronaut', level: 'advanced', partOfSpeech: 'noun', category: 'everyday', definition: 'A person who travels into space', exampleSentence: 'The astronaut floated inside the spaceship.', phonetic: '/ˈæstrənɔːt/', hebrewTranslation: 'אסטרונאוט', imageUrl: '/images/astronaut.webp' },
  { id: 'x-ray', word: 'x-ray', level: 'advanced', partOfSpeech: 'noun', category: 'everyday', definition: 'A special picture that shows the bones inside your body', exampleSentence: 'The doctor looked at the x-ray of my arm.', phonetic: '/ˈɛksreɪ/', hebrewTranslation: 'צילום רנטגן', imageUrl: '/images/x-ray.webp' },
  { id: 'heart', word: 'heart', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'The part of your body that pumps blood, or a shape that means love', exampleSentence: 'She drew a red heart on the card.', phonetic: '/hɑːrt/', hebrewTranslation: 'לב', imageUrl: '/images/heart.webp' },
  // Clothing
  { id: 'uniform', word: 'uniform', level: 'intermediate', partOfSpeech: 'noun', category: 'clothing', definition: 'Special clothes that show you belong to a school or team', exampleSentence: 'He wore his school uniform with pride.', phonetic: '/ˈjuːnɪfɔːrm/', hebrewTranslation: 'מדים', imageUrl: '/images/uniform.webp' },
  { id: 'ring', word: 'ring', level: 'beginner', partOfSpeech: 'noun', category: 'clothing', definition: 'A round piece of jewelry you wear on your finger', exampleSentence: 'Mom wears a gold ring.', phonetic: '/rɪŋ/', hebrewTranslation: 'טבעת', imageUrl: '/images/ring.webp' },
  // Toys
  { id: 'unicorn', word: 'unicorn', level: 'intermediate', partOfSpeech: 'noun', category: 'toys', definition: 'A magical horse with one horn on its head', exampleSentence: 'The story was about a white unicorn.', phonetic: '/ˈjuːnɪkɔːrn/', hebrewTranslation: 'חד-קרן', imageUrl: '/images/unicorn.webp' },
  { id: 'dragon', word: 'dragon', level: 'intermediate', partOfSpeech: 'noun', category: 'toys', definition: 'A magical creature in stories that can breathe fire', exampleSentence: 'The dragon guarded its shiny treasure.', phonetic: '/ˈdræɡən/', hebrewTranslation: 'דרקון', imageUrl: '/images/dragon.webp' },
  { id: 'arrow', word: 'arrow', level: 'beginner', partOfSpeech: 'noun', category: 'toys', definition: 'A thin stick with a point that flies from a bow', exampleSentence: 'The arrow hit the middle of the target.', phonetic: '/ˈæroʊ/', hebrewTranslation: 'חץ', imageUrl: '/images/arrow.webp' },

  // === THIN-LETTER BATCH 2 (Q/U/Y/Z) 2026-09-19 ===
  { id: 'quail', word: 'quail', level: 'advanced', partOfSpeech: 'noun', category: 'animals', definition: 'A small round bird with a short tail', exampleSentence: 'The quail hid in the tall grass.', phonetic: '/kweɪl/', hebrewTranslation: 'שליו', imageUrl: '/images/quail.webp' },
  { id: 'question', word: 'question', level: 'intermediate', partOfSpeech: 'noun', category: 'school', definition: 'Something you ask when you want to know more', exampleSentence: 'The teacher answered every question.', phonetic: '/ˈkwɛstʃən/', hebrewTranslation: 'שאלה', imageUrl: '/images/question.webp' },
  { id: 'yak', word: 'yak', level: 'advanced', partOfSpeech: 'noun', category: 'animals', definition: 'A big hairy ox that lives in cold mountains', exampleSentence: 'The yak has long shaggy fur.', phonetic: '/jæk/', hebrewTranslation: 'יאק', imageUrl: '/images/yak.webp' },
  { id: 'yarn', word: 'yarn', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'Soft thread used for knitting', exampleSentence: 'The cat played with a ball of yarn.', phonetic: '/jɑːrn/', hebrewTranslation: 'חוט סריגה', imageUrl: '/images/yarn.webp' },

  // Custom SVG illustrations (scripts/generate-illustrations.mjs) — photo search failed for these
  { id: 'unicycle', word: 'unicycle', level: 'advanced', partOfSpeech: 'noun', category: 'transport', definition: 'A cycle with only one wheel that circus riders balance on', exampleSentence: 'The clown rode a unicycle at the circus.', phonetic: '/ˈjuːnɪsaɪkəl/', hebrewTranslation: 'חד-אופן', imageUrl: '/images/unicycle.webp' },
  { id: 'zigzag', word: 'zigzag', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A line that goes sharply one way then the other', exampleSentence: 'She drew a zigzag across the page.', phonetic: '/ˈzɪɡzæɡ/', hebrewTranslation: 'זיגזג', imageUrl: '/images/zigzag.webp' },

  // === USER-REQUESTED C-WORDS (letter-C school list) 2026-09-20 ===
  { id: 'can', word: 'can', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A metal container for food or drink', exampleSentence: 'He opened a can of corn.', phonetic: '/kæn/', hebrewTranslation: 'פחית', imageUrl: '/images/can.webp' },
  { id: 'cap', word: 'cap', level: 'beginner', partOfSpeech: 'noun', category: 'clothing', definition: 'A soft hat with a flat curved part in front', exampleSentence: 'He wore a red cap to the game.', phonetic: '/kæp/', hebrewTranslation: 'כובע מצחייה', imageUrl: '/images/cap.webp' },
  { id: 'cab', word: 'cab', level: 'intermediate', partOfSpeech: 'noun', category: 'transport', definition: 'A car you pay to ride in, another word for taxi', exampleSentence: 'They took a cab to the airport.', phonetic: '/kæb/', hebrewTranslation: 'מונית', imageUrl: '/images/cab.webp' },
  { id: 'camera', word: 'camera', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A device for taking pictures', exampleSentence: 'She took a photo with her camera.', phonetic: '/ˈkæmərə/', hebrewTranslation: 'מצלמה', imageUrl: '/images/camera.webp' },
  { id: 'caterpillar', word: 'caterpillar', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A small crawling creature that turns into a butterfly or a moth', exampleSentence: 'The caterpillar ate a green leaf.', phonetic: '/ˈkætərpɪlər/', hebrewTranslation: 'זחל', imageUrl: '/images/caterpillar.webp' },
  { id: 'cartoon', word: 'cartoon', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A funny drawing or an animated show', exampleSentence: 'They watched a cartoon on Saturday morning.', phonetic: '/kɑːrˈtuːn/', hebrewTranslation: 'סרט מצויר', imageUrl: '/images/cartoon.webp' },
  { id: 'cart', word: 'cart', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A basket on wheels you push at the store', exampleSentence: 'Dad pushed the cart through the supermarket.', phonetic: '/kɑːrt/', hebrewTranslation: 'עגלת קניות', imageUrl: '/images/cart.webp' },
  { id: 'cannon', word: 'cannon', level: 'advanced', partOfSpeech: 'noun', category: 'toys', definition: 'A big old gun on wheels that shoots heavy balls', exampleSentence: 'An old cannon stood by the castle wall.', phonetic: '/ˈkænən/', hebrewTranslation: 'תותח', imageUrl: '/images/cannon.webp' },

  // === USER-REQUESTED B-WORDS (letter-B school list) 2026-09-20 ===
  { id: 'bag', word: 'bag', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A soft container for carrying things', exampleSentence: 'She put the apples in a bag.', phonetic: '/bæɡ/', hebrewTranslation: 'תיק', imageUrl: '/images/bag.webp' },
  { id: 'box', word: 'box', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'A container with straight sides, often made of cardboard', exampleSentence: 'The toys are in the big box.', phonetic: '/bɒks/', hebrewTranslation: 'קופסה', imageUrl: '/images/box.webp' },
  { id: 'boy', word: 'boy', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A male child', exampleSentence: 'The boy kicked the ball.', phonetic: '/bɔɪ/', hebrewTranslation: 'ילד', imageUrl: '/images/boy.webp' },
  { id: 'bell', word: 'bell', level: 'beginner', partOfSpeech: 'noun', category: 'school', definition: 'A metal object that rings when you shake or hit it', exampleSentence: 'The school bell rang at nine.', phonetic: '/bɛl/', hebrewTranslation: 'פעמון', imageUrl: '/images/bell.webp' },
  { id: 'bone', word: 'bone', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A hard white part inside the body; dogs love to chew them', exampleSentence: 'The dog buried a bone in the yard.', phonetic: '/boʊn/', hebrewTranslation: 'עצם', imageUrl: '/images/bone.webp' },
  { id: 'boot', word: 'boot', level: 'beginner', partOfSpeech: 'noun', category: 'clothing', definition: 'A tall shoe that covers part of your leg', exampleSentence: 'She wore a rubber boot in the rain.', phonetic: '/buːt/', hebrewTranslation: 'מגף', imageUrl: '/images/boot.webp' },
  { id: 'brush', word: 'brush', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'A tool with bristles for fixing your hair', exampleSentence: 'She fixed her hair with a brush.', phonetic: '/brʌʃ/', hebrewTranslation: 'מברשת', imageUrl: '/images/brush.webp' },
  { id: 'baby', word: 'baby', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A very young child', exampleSentence: 'The baby smiled at everyone.', phonetic: '/ˈbeɪbi/', hebrewTranslation: 'תינוק', imageUrl: '/images/baby.webp' },
  { id: 'button', word: 'button', level: 'beginner', partOfSpeech: 'noun', category: 'clothing', definition: 'A small round thing that closes your shirt', exampleSentence: 'One button fell off his shirt.', phonetic: '/ˈbʌtən/', hebrewTranslation: 'כפתור', imageUrl: '/images/button.webp' },
  { id: 'beach', word: 'beach', level: 'beginner', partOfSpeech: 'noun', category: 'nature', definition: 'The sandy place next to the sea', exampleSentence: 'We built a sandcastle at the beach.', phonetic: '/biːtʃ/', hebrewTranslation: 'חוף ים', imageUrl: '/images/beach.webp' },
  { id: 'bean', word: 'bean', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'A small seed that people cook and eat', exampleSentence: 'Mom cooked rice with beans.', phonetic: '/biːn/', hebrewTranslation: 'שעועית', imageUrl: '/images/bean.webp' },
  { id: 'beetle', word: 'beetle', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'An insect with a hard shiny shell', exampleSentence: 'A black beetle walked across the path.', phonetic: '/ˈbiːtəl/', hebrewTranslation: 'חיפושית', imageUrl: '/images/beetle.webp' },

  { id: 'carpet', word: 'carpet', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'A soft covering for the floor', exampleSentence: 'The cat slept on the carpet.', phonetic: '/ˈkɑːrpɪt/', hebrewTranslation: 'שטיח', imageUrl: '/images/carpet.webp' },

  // === USER-REQUESTED A+D WORDS (letter school lists) 2026-09-20 ===
  { id: 'axe', word: 'axe', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A tool with a heavy blade for chopping wood', exampleSentence: 'He chopped the log with an axe.', phonetic: '/æks/', hebrewTranslation: 'גרזן', imageUrl: '/images/axe.webp' },
  { id: 'angel', word: 'angel', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A kind figure with wings from stories', exampleSentence: 'The angel had big white wings.', phonetic: '/ˈeɪndʒəl/', hebrewTranslation: 'מלאך', imageUrl: '/images/angel.webp' },
  { id: 'aquarium', word: 'aquarium', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A glass tank where fish live', exampleSentence: 'Colorful fish swim in the aquarium.', phonetic: '/əˈkwɛriəm/', hebrewTranslation: 'אקווריום', imageUrl: '/images/aquarium.webp' },
  { id: 'dad', word: 'dad', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'Your father', exampleSentence: 'Dad read me a story at night.', phonetic: '/dæd/', hebrewTranslation: 'אבא', imageUrl: '/images/dad.webp' },
  { id: 'dinosaur', word: 'dinosaur', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A giant animal that lived long, long ago', exampleSentence: 'The dinosaur had sharp teeth.', phonetic: '/ˈdaɪnəsɔːr/', hebrewTranslation: 'דינוזאור', imageUrl: '/images/dinosaur.webp' },
  { id: 'doctor', word: 'doctor', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A person who helps sick people get better', exampleSentence: 'The doctor listened to my heart.', phonetic: '/ˈdɒktər/', hebrewTranslation: 'רופא', imageUrl: '/images/doctor.webp' },
  { id: 'diamond', word: 'diamond', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A shiny precious stone that sparkles', exampleSentence: 'The ring had a small diamond.', phonetic: '/ˈdaɪmənd/', hebrewTranslation: 'יהלום', imageUrl: '/images/diamond.webp' },
  { id: 'drone', word: 'drone', level: 'intermediate', partOfSpeech: 'noun', category: 'toys', definition: 'A small flying machine you control from the ground', exampleSentence: 'The drone flew high above the park.', phonetic: '/droʊn/', hebrewTranslation: 'רחפן', imageUrl: '/images/drone.webp' },

  // === USER-REQUESTED E+F WORDS (letter school lists) 2026-09-20 ===
  { id: 'earth', word: 'earth', level: 'intermediate', partOfSpeech: 'noun', category: 'nature', definition: 'The planet we all live on', exampleSentence: 'The earth looks blue from space.', phonetic: '/ɜːrθ/', hebrewTranslation: 'כדור הארץ', imageUrl: '/images/earth.webp' },
  { id: 'elevator', word: 'elevator', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'A machine that carries people up and down a building', exampleSentence: 'We took the elevator to the fifth floor.', phonetic: '/ˈɛlɪveɪtər/', hebrewTranslation: 'מעלית', imageUrl: '/images/elevator.webp' },
  { id: 'fan', word: 'fan', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'A machine with blades that blows cool air', exampleSentence: 'The fan cooled the hot room.', phonetic: '/fæn/', hebrewTranslation: 'מאוורר', imageUrl: '/images/fan.webp' },
  { id: 'fig', word: 'fig', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'A soft sweet fruit that grows on a tree', exampleSentence: 'She picked a ripe fig from the tree.', phonetic: '/fɪɡ/', hebrewTranslation: 'תאנה', imageUrl: '/images/fig.webp' },
  { id: 'fire', word: 'fire', level: 'beginner', partOfSpeech: 'noun', category: 'nature', definition: 'Hot bright flames that burn', exampleSentence: 'We sat around the fire and sang.', phonetic: '/ˈfaɪər/', hebrewTranslation: 'אש', imageUrl: '/images/fire.webp' },
  { id: 'flag', word: 'flag', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A piece of cloth with colors that waves on a pole', exampleSentence: 'The flag waved in the wind.', phonetic: '/flæɡ/', hebrewTranslation: 'דגל', imageUrl: '/images/flag.webp' },
  { id: 'farmer', word: 'farmer', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A person who grows food and takes care of farm animals', exampleSentence: 'The farmer fed the chickens.', phonetic: '/ˈfɑːrmər/', hebrewTranslation: 'חקלאי', imageUrl: '/images/farmer.webp' },
  { id: 'fairy', word: 'fairy', level: 'intermediate', partOfSpeech: 'noun', category: 'toys', definition: 'A tiny magical person with wings from stories', exampleSentence: 'The fairy waved her magic wand.', phonetic: '/ˈfɛri/', hebrewTranslation: 'פיה', imageUrl: '/images/fairy.webp' },
  { id: 'family', word: 'family', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'The people who live with you and love you', exampleSentence: 'My family eats dinner together.', phonetic: '/ˈfæməli/', hebrewTranslation: 'משפחה', imageUrl: '/images/family.webp' },
  { id: 'fountain', word: 'fountain', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A place where water shoots up into the air', exampleSentence: 'Coins sparkled in the fountain.', phonetic: '/ˈfaʊntən/', hebrewTranslation: 'מזרקה', imageUrl: '/images/fountain.webp' },
  { id: 'fridge', word: 'fridge', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'A cold cupboard that keeps food fresh', exampleSentence: 'The milk is in the fridge.', phonetic: '/frɪdʒ/', hebrewTranslation: 'מקרר', imageUrl: '/images/fridge.webp' },
  { id: 'fries', word: 'fries', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'Thin sticks of potato fried until crispy', exampleSentence: 'He shared his fries with his sister.', phonetic: '/fraɪz/', hebrewTranslation: "צ'יפס", imageUrl: '/images/fries.webp' },

  // === USER-REQUESTED G+H WORDS (letter school lists) 2026-09-20 ===
  { id: 'gate', word: 'gate', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'A door in a fence or wall outside', exampleSentence: 'Close the gate so the dog stays in.', phonetic: '/ɡeɪt/', hebrewTranslation: 'שער', imageUrl: '/images/gate.webp' },
  { id: 'gift', word: 'gift', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A present you give someone wrapped in nice paper', exampleSentence: 'She got a gift for her birthday.', phonetic: '/ɡɪft/', hebrewTranslation: 'מתנה', imageUrl: '/images/gift.webp' },
  { id: 'girl', word: 'girl', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A female child', exampleSentence: 'The girl drew a beautiful picture.', phonetic: '/ɡɜːrl/', hebrewTranslation: 'ילדה', imageUrl: '/images/girl.webp' },
  { id: 'glue', word: 'glue', level: 'beginner', partOfSpeech: 'noun', category: 'school', definition: 'Sticky stuff that makes things stay together', exampleSentence: 'Use glue to stick the paper shapes.', phonetic: '/ɡluː/', hebrewTranslation: 'דבק', imageUrl: '/images/glue.webp' },
  { id: 'goose', word: 'goose', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A big bird with a long neck that honks loudly', exampleSentence: 'The goose honked loudly at us.', phonetic: '/ɡuːs/', hebrewTranslation: 'אווז', imageUrl: '/images/goose.webp' },
  { id: 'ghost', word: 'ghost', level: 'intermediate', partOfSpeech: 'noun', category: 'toys', definition: 'A white floating spirit from spooky stories', exampleSentence: 'The friendly ghost said boo!', phonetic: '/ɡoʊst/', hebrewTranslation: 'רוח רפאים', imageUrl: '/images/ghost.webp' },
  { id: 'glasses', word: 'glasses', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'Round pieces of glass you wear to see better', exampleSentence: 'Grandpa reads with his glasses on.', phonetic: '/ˈɡlæsɪz/', hebrewTranslation: 'משקפיים', imageUrl: '/images/glasses.webp' },
  { id: 'gorilla', word: 'gorilla', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A very big strong ape with black fur', exampleSentence: 'The gorilla ate leaves quietly.', phonetic: '/ɡəˈrɪlə/', hebrewTranslation: 'גורילה', imageUrl: '/images/gorilla.webp' },
  { id: 'grandma', word: 'grandma', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'Your mother\'s or father\'s mother', exampleSentence: 'Grandma bakes the best cookies.', phonetic: '/ˈɡrænmɑː/', hebrewTranslation: 'סבתא', imageUrl: '/images/grandma.webp' },
  { id: 'grandpa', word: 'grandpa', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'Your mother\'s or father\'s father', exampleSentence: 'Grandpa tells wonderful stories.', phonetic: '/ˈɡrænpɑː/', hebrewTranslation: 'סבא', imageUrl: '/images/grandpa.webp' },
  { id: 'hose', word: 'hose', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'A long bendy tube that water flows through', exampleSentence: 'He watered the garden with a hose.', phonetic: '/hoʊz/', hebrewTranslation: 'צינור השקיה', imageUrl: '/images/hose.webp' },
  { id: 'hammock', word: 'hammock', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'A hanging bed made of cloth tied between two trees', exampleSentence: 'Dad napped in the hammock.', phonetic: '/ˈhæmək/', hebrewTranslation: 'ערסל', imageUrl: '/images/hammock.webp' },
  { id: 'hedgehog', word: 'hedgehog', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A small animal covered with sharp spines', exampleSentence: 'A hedgehog walked through our garden at night.', phonetic: '/ˈhɛdʒhɒɡ/', hebrewTranslation: 'קיפוד', imageUrl: '/images/hedgehog.webp' },
  { id: 'hanger', word: 'hanger', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'A curved piece you hang clothes on in the closet', exampleSentence: 'Put your shirt on a hanger.', phonetic: '/ˈhæŋər/', hebrewTranslation: 'קולב', imageUrl: '/images/hanger.webp' },
  { id: 'hot-dog', word: 'hot dog', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A warm sausage inside a long soft bun', exampleSentence: 'He ate a hot dog at the game.', phonetic: '/ˈhɒt dɒɡ/', hebrewTranslation: 'נקניקייה', imageUrl: '/images/hot-dog.webp' },

  // === USER-REQUESTED I+J WORDS (letter school lists) 2026-09-20 ===
  { id: 'iron', word: 'iron', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'A hot tool that makes clothes smooth and flat', exampleSentence: 'Mom pressed the shirt with an iron.', phonetic: '/ˈaɪərn/', hebrewTranslation: 'מגהץ', imageUrl: '/images/iron.webp' },
  { id: 'jar', word: 'jar', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'A glass container with a lid', exampleSentence: 'The cookies are in the glass jar.', phonetic: '/dʒɑːr/', hebrewTranslation: 'צנצנת', imageUrl: '/images/jar.webp' },
  { id: 'jeep', word: 'jeep', level: 'beginner', partOfSpeech: 'noun', category: 'transport', definition: 'A strong car that can drive on rocks and sand', exampleSentence: 'The jeep climbed the rocky hill.', phonetic: '/dʒiːp/', hebrewTranslation: "ג'יפ", imageUrl: '/images/jeep.webp' },
  { id: 'jeans', word: 'jeans', level: 'beginner', partOfSpeech: 'noun', category: 'clothing', definition: 'Strong blue cotton pants', exampleSentence: 'He wore jeans and a t-shirt.', phonetic: '/dʒiːnz/', hebrewTranslation: "ג'ינס", imageUrl: '/images/jeans.webp' },
  { id: 'jelly', word: 'jelly', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A sweet wobbly dessert', exampleSentence: 'The red jelly wobbled on the plate.', phonetic: '/ˈdʒɛli/', hebrewTranslation: "ג'לי", imageUrl: '/images/jelly.webp' },
  { id: 'jump-rope', word: 'jump rope', level: 'beginner', partOfSpeech: 'noun', category: 'toys', definition: 'A rope with handles that you jump over again and again', exampleSentence: 'She can do fifty jumps with her jump rope.', phonetic: '/ˈdʒʌmp roʊp/', hebrewTranslation: 'חבל קפיצה', imageUrl: '/images/jump-rope.webp' },

  // === USER-REQUESTED K+L WORDS (letter school lists) 2026-09-21 ===
  { id: 'kitchen', word: 'kitchen', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'The room where food is cooked', exampleSentence: 'Mom is making soup in the kitchen.', phonetic: '/ˈkɪtʃɪn/', hebrewTranslation: 'מטבח', imageUrl: '/images/kitchen.webp' },
  { id: 'knight', word: 'knight', level: 'intermediate', partOfSpeech: 'noun', category: 'toys', definition: 'A brave fighter in metal armor from castle times', exampleSentence: 'The knight rode a white horse.', phonetic: '/naɪt/', hebrewTranslation: 'אביר', imageUrl: '/images/knight.webp' },
  { id: 'ketchup', word: 'ketchup', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A red sauce made from tomatoes', exampleSentence: 'He put ketchup on his fries.', phonetic: '/ˈkɛtʃəp/', hebrewTranslation: 'קטשופ', imageUrl: '/images/ketchup.webp' },
  { id: 'kiwi', word: 'kiwi', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'A small fruit that is brown outside and green inside', exampleSentence: 'She cut the kiwi in half.', phonetic: '/ˈkiːwiː/', hebrewTranslation: 'קיווי', imageUrl: '/images/kiwi.webp' },
  { id: 'lollipop', word: 'lollipop', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A sweet candy on a stick', exampleSentence: 'The lollipop had rainbow swirls.', phonetic: '/ˈlɒlipɒp/', hebrewTranslation: 'סוכרייה על מקל', imageUrl: '/images/lollipop.webp' },
  { id: 'lizard', word: 'lizard', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A small animal with dry skin and a long tail', exampleSentence: 'A lizard ran up the warm wall.', phonetic: '/ˈlɪzərd/', hebrewTranslation: 'לטאה', imageUrl: '/images/lizard.webp' },
  { id: 'llama', word: 'llama', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A tall woolly animal with a long neck from the mountains', exampleSentence: 'The llama has soft brown wool.', phonetic: '/ˈlɑːmə/', hebrewTranslation: 'לאמה', imageUrl: '/images/llama.webp' },
  { id: 'ladybug', word: 'ladybug', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A small round red beetle with black dots', exampleSentence: 'A ladybug landed on her hand.', phonetic: '/ˈleɪdibʌɡ/', hebrewTranslation: 'פרת משה רבנו', imageUrl: '/images/ladybug.webp' },

  // === USER-REQUESTED M+N WORDS (letter school lists) 2026-09-21 ===
  { id: 'map', word: 'map', level: 'beginner', partOfSpeech: 'noun', category: 'school', definition: 'A drawing that shows where places are', exampleSentence: 'We found Israel on the map.', phonetic: '/mæp/', hebrewTranslation: 'מפה', imageUrl: '/images/map.webp' },
  { id: 'mask', word: 'mask', level: 'beginner', partOfSpeech: 'noun', category: 'toys', definition: 'Something you wear over your face to look different', exampleSentence: 'He wore a lion mask on Purim.', phonetic: '/mæsk/', hebrewTranslation: 'מסכה', imageUrl: '/images/mask.webp' },
  { id: 'mom', word: 'mom', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'Your mother', exampleSentence: 'Mom gave me a big hug.', phonetic: '/mɒm/', hebrewTranslation: 'אמא', imageUrl: '/images/mom.webp' },
  { id: 'marble', word: 'marble', level: 'intermediate', partOfSpeech: 'noun', category: 'toys', definition: 'A small shiny glass ball you play with', exampleSentence: 'He won three marbles in the game.', phonetic: '/ˈmɑːrbəl/', hebrewTranslation: 'גולה', imageUrl: '/images/marble.webp' },
  { id: 'mango', word: 'mango', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A sweet orange tropical fruit', exampleSentence: 'The mango juice ran down his chin.', phonetic: '/ˈmæŋɡoʊ/', hebrewTranslation: 'מנגו', imageUrl: '/images/mango.webp' },
  { id: 'mermaid', word: 'mermaid', level: 'intermediate', partOfSpeech: 'noun', category: 'toys', definition: 'A storybook girl with a fish tail instead of legs', exampleSentence: 'The mermaid swam deep under the sea.', phonetic: '/ˈmɜːrmeɪd/', hebrewTranslation: 'בת ים', imageUrl: '/images/mermaid.webp' },
  { id: 'microphone', word: 'microphone', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A device that makes your voice louder', exampleSentence: 'She sang into the microphone.', phonetic: '/ˈmaɪkrəfoʊn/', hebrewTranslation: 'מיקרופון', imageUrl: '/images/microphone.webp' },
  { id: 'nail', word: 'nail', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'A thin metal pin you hammer into wood', exampleSentence: 'He hit the nail with the hammer.', phonetic: '/neɪl/', hebrewTranslation: 'מסמר', imageUrl: '/images/nail.webp' },
  { id: 'nose', word: 'nose', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'The part of your face you smell with', exampleSentence: 'The clown had a red nose.', phonetic: '/noʊz/', hebrewTranslation: 'אף', imageUrl: '/images/nose.webp' },
  { id: 'nurse', word: 'nurse', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A person who takes care of sick people', exampleSentence: 'The nurse gave me a bandage.', phonetic: '/nɜːrs/', hebrewTranslation: 'אחות', imageUrl: '/images/nurse.webp' },
  { id: 'necklace', word: 'necklace', level: 'intermediate', partOfSpeech: 'noun', category: 'clothing', definition: 'A pretty chain you wear around your neck', exampleSentence: 'Grandma wore a pearl necklace.', phonetic: '/ˈnɛkləs/', hebrewTranslation: 'שרשרת', imageUrl: '/images/necklace.webp' },
  { id: 'ninja', word: 'ninja', level: 'intermediate', partOfSpeech: 'noun', category: 'toys', definition: 'A quick quiet fighter dressed in black from stories', exampleSentence: 'The ninja jumped over the wall.', phonetic: '/ˈnɪndʒə/', hebrewTranslation: "נינג'ה", imageUrl: '/images/ninja.webp' },

  // === FINAL ALPHABET BATCH O-W (2026-09-21) — completes school coverage A-Z ===
  { id: 'oven', word: 'oven', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'The hot box in the kitchen where food is baked', exampleSentence: 'The cake is baking in the oven.', phonetic: '/ˈʌvən/', hebrewTranslation: 'תנור', imageUrl: '/images/oven.webp' },
  { id: 'olive', word: 'olive', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A small green or black fruit that grows on a tree', exampleSentence: 'She put olives on the pizza.', phonetic: '/ˈɒlɪv/', hebrewTranslation: 'זית', imageUrl: '/images/olive.webp' },
  { id: 'ocean', word: 'ocean', level: 'intermediate', partOfSpeech: 'noun', category: 'nature', definition: 'The huge deep water that covers most of the world', exampleSentence: 'Whales live deep in the ocean.', phonetic: '/ˈoʊʃən/', hebrewTranslation: 'אוקיינוס', imageUrl: '/images/ocean.webp' },
  { id: 'peacock', word: 'peacock', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A bird that opens its tail like a giant colorful fan', exampleSentence: 'The peacock showed its beautiful tail.', phonetic: '/ˈpiːkɒk/', hebrewTranslation: 'טווס', imageUrl: '/images/peacock.webp' },
  { id: 'pirate', word: 'pirate', level: 'intermediate', partOfSpeech: 'noun', category: 'toys', definition: 'A sailor from stories who hunts for treasure', exampleSentence: 'The pirate found a treasure chest.', phonetic: '/ˈpaɪrət/', hebrewTranslation: 'שודד ים', imageUrl: '/images/pirate.webp' },
  { id: 'pumpkin', word: 'pumpkin', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A big round orange vegetable', exampleSentence: 'The pumpkin soup was warm and sweet.', phonetic: '/ˈpʌmpkɪn/', hebrewTranslation: 'דלעת', imageUrl: '/images/pumpkin.webp' },
  { id: 'rooster', word: 'rooster', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A male chicken that crows in the morning', exampleSentence: 'The rooster crowed at sunrise.', phonetic: '/ˈruːstər/', hebrewTranslation: 'תרנגול', imageUrl: '/images/rooster.webp' },
  { id: 'vet', word: 'vet', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A doctor who takes care of animals', exampleSentence: 'The vet checked the puppy\'s ears.', phonetic: '/vɛt/', hebrewTranslation: 'וטרינר', imageUrl: '/images/vet.webp' },
  { id: 'worm', word: 'worm', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A long soft tiny animal that lives in the soil', exampleSentence: 'The bird pulled a worm from the ground.', phonetic: '/wɜːrm/', hebrewTranslation: 'תולעת', imageUrl: '/images/worm.webp' },
  { id: 'snail', word: 'snail', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A small slow animal that carries a round shell on its back', exampleSentence: 'The snail moved slowly across the wet leaf.', phonetic: '/sneɪl/', hebrewTranslation: 'חילזון', imageUrl: '/images/snail.webp' },
  { id: 'wizard', word: 'wizard', level: 'intermediate', partOfSpeech: 'noun', category: 'toys', definition: 'A man with magic powers from stories', exampleSentence: 'The wizard waved his magic staff.', phonetic: '/ˈwɪzərd/', hebrewTranslation: 'קוסם', imageUrl: '/images/wizard.webp' },
  { id: 'quiet', word: 'quiet', level: 'beginner', partOfSpeech: 'adjective', category: 'feelings', definition: 'Making little or no sound', exampleSentence: 'Please be quiet in the library.', phonetic: '/ˈkwaɪət/', hebrewTranslation: 'שקט', imageUrl: '/images/quiet.webp' },
  { id: 'yawn', word: 'yawn', level: 'intermediate', partOfSpeech: 'noun', category: 'feelings', definition: 'Opening your mouth wide when you are tired or bored', exampleSentence: 'She gave a big yawn before bedtime.', phonetic: '/jɔːn/', hebrewTranslation: 'פיהוק', imageUrl: '/images/yawn.webp' },
  { id: 'ukulele', word: 'ukulele', level: 'intermediate', partOfSpeech: 'noun', category: 'toys', definition: 'A small guitar with four strings', exampleSentence: 'He played a happy song on his ukulele.', phonetic: '/ˌjuːkəˈleɪli/', hebrewTranslation: 'יוקוללה', imageUrl: '/images/ukulele.webp' },
  { id: 'underwear', word: 'underwear', level: 'beginner', partOfSpeech: 'noun', category: 'clothing', definition: 'Clothes you wear under your other clothes', exampleSentence: 'Pack clean underwear for the trip.', phonetic: '/ˈʌndərwer/', hebrewTranslation: 'תחתונים', imageUrl: '/images/underwear.webp' },
  { id: 'medal', word: 'medal', level: 'intermediate', partOfSpeech: 'noun', category: 'sports', definition: 'A metal prize on a ribbon for winning or doing something special', exampleSentence: 'She won a gold medal in the race.', phonetic: '/ˈmedl/', hebrewTranslation: 'מדליה', imageUrl: '/images/medal.webp' },
  { id: 'skates', word: 'skates', level: 'intermediate', partOfSpeech: 'noun', category: 'sports', definition: 'Shoes with wheels for rolling on the ground', exampleSentence: 'He rides his skates in the park.', phonetic: '/skeɪts/', hebrewTranslation: 'גלגיליות', imageUrl: '/images/skates.webp' },
  { id: 'yoga', word: 'yoga', level: 'intermediate', partOfSpeech: 'noun', category: 'sports', definition: 'Slow exercises where you stretch and breathe calmly', exampleSentence: 'Mom does yoga every morning.', phonetic: '/ˈjoʊɡə/', hebrewTranslation: 'יוגה', imageUrl: '/images/yoga.webp' },
  { id: 'seesaw', word: 'seesaw', level: 'beginner', partOfSpeech: 'noun', category: 'toys', definition: 'A playground board where one child goes up while the other goes down', exampleSentence: 'The two friends played on the seesaw.', phonetic: '/ˈsiːsɔː/', hebrewTranslation: 'נדנדת מאזניים', imageUrl: '/images/seesaw.webp' },
  // === Pre A1 Starters nouns (2026-10-24, Phase 0) — real photos, sole-answer checked ===
  { id: 'donkey', word: 'donkey', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A farm animal like a small horse with long ears', exampleSentence: 'The donkey carried the bags up the hill.', phonetic: '/ˈdɒŋki/', hebrewTranslation: 'חמור', imageUrl: '/images/donkey.webp' },
  { id: 'polar-bear', word: 'polar bear', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A big white bear that lives on the ice near the North Pole', exampleSentence: 'The polar bear walked across the ice.', phonetic: '/ˌpoʊlər ˈbɛr/', hebrewTranslation: 'דוב קוטב', imageUrl: '/images/polar-bear.webp' },
  { id: 'spider', word: 'spider', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A small animal with eight legs that makes webs', exampleSentence: 'A spider made a web in the corner.', phonetic: '/ˈspaɪdər/', hebrewTranslation: 'עכביש', imageUrl: '/images/spider.webp' },
  { id: 'burger', word: 'burger', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'Meat cooked flat and served inside a round bun', exampleSentence: 'He ate a burger with cheese.', phonetic: '/ˈbɜːrɡər/', hebrewTranslation: 'המבורגר', imageUrl: '/images/burger.webp' },
  { id: 'chicken', word: 'chicken', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'Meat from a chicken that we cook and eat', exampleSentence: 'We had roast chicken for dinner.', phonetic: '/ˈtʃɪkɪn/', hebrewTranslation: 'עוף', imageUrl: '/images/chicken.webp' },
  { id: 'coconut', word: 'coconut', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'A big brown nut with white food and juice inside', exampleSentence: 'She drank the juice from a coconut.', phonetic: '/ˈkoʊkənʌt/', hebrewTranslation: 'קוקוס', imageUrl: '/images/coconut.webp' },
  { id: 'lemonade', word: 'lemonade', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'A sweet cold drink made from lemons', exampleSentence: 'We drank lemonade on a hot day.', phonetic: '/ˌlɛməˈneɪd/', hebrewTranslation: 'לימונדה', imageUrl: '/images/lemonade.webp' },
  { id: 'meat', word: 'meat', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'Food that comes from animals, like beef', exampleSentence: 'The cook put the meat on the grill.', phonetic: '/miːt/', hebrewTranslation: 'בשר', imageUrl: '/images/meat.webp' },
  { id: 'meatballs', word: 'meatballs', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'Small balls of chopped meat that are cooked', exampleSentence: 'Grandma made meatballs for lunch.', phonetic: '/ˈmiːtbɔːlz/', hebrewTranslation: 'קציצות', imageUrl: '/images/meatballs.webp' },
  { id: 'pea', word: 'pea', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'A small round green vegetable that grows in a pod', exampleSentence: 'He found six peas in the pod.', phonetic: '/piː/', hebrewTranslation: 'אפונה', imageUrl: '/images/pea.webp' },
  { id: 'pear', word: 'pear', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'A sweet fruit that is round at the bottom and thin at the top', exampleSentence: 'She ate a juicy green pear.', phonetic: '/pɛr/', hebrewTranslation: 'אגס', imageUrl: '/images/pear.webp' },
  { id: 'pie', word: 'pie', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'A baked food with fruit or meat inside a pastry crust', exampleSentence: 'Mom baked a cherry pie.', phonetic: '/paɪ/', hebrewTranslation: 'פאי', imageUrl: '/images/pie.webp' },
  { id: 'sausage', word: 'sausage', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'Chopped meat inside a long thin skin', exampleSentence: 'Dad cooked sausages on the grill.', phonetic: '/ˈsɒsɪdʒ/', hebrewTranslation: 'נקניק', imageUrl: '/images/sausage.webp' },
  { id: 'water', word: 'water', level: 'beginner', partOfSpeech: 'noun', category: 'food', definition: 'The clear liquid we drink that falls as rain', exampleSentence: 'Please drink some water.', phonetic: '/ˈwɔːtər/', hebrewTranslation: 'מים', imageUrl: '/images/water.webp' },
  { id: 'apartment', word: 'apartment', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'A home in a big building with many homes (in the UK: a flat)', exampleSentence: 'They live in an apartment on the tenth floor.', phonetic: '/əˈpɑːrtmənt/', hebrewTranslation: 'דירה', imageUrl: '/images/apartment.webp' },
  { id: 'armchair', word: 'armchair', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'A big soft chair with places to rest your arms', exampleSentence: 'Grandpa reads in his armchair.', phonetic: '/ˈɑːrmtʃɛr/', hebrewTranslation: 'כורסה', imageUrl: '/images/armchair.webp' },
  { id: 'bathroom', word: 'bathroom', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'The room with a toilet and a sink where you wash', exampleSentence: 'Brush your teeth in the bathroom.', phonetic: '/ˈbæθruːm/', hebrewTranslation: 'חדר אמבטיה', imageUrl: '/images/bathroom.webp' },
  { id: 'bedroom', word: 'bedroom', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'The room where you sleep', exampleSentence: 'My bedroom has a blue bed.', phonetic: '/ˈbɛdruːm/', hebrewTranslation: 'חדר שינה', imageUrl: '/images/bedroom.webp' },
  { id: 'dining-room', word: 'dining room', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'The room with a big table where a family eats', exampleSentence: 'We eat dinner in the dining room.', phonetic: '/ˈdaɪnɪŋ ruːm/', hebrewTranslation: 'חדר אוכל', imageUrl: '/images/dining-room.webp' },
  { id: 'living-room', word: 'living room', level: 'intermediate', partOfSpeech: 'noun', category: 'home', definition: 'The room with a sofa where a family sits and relaxes', exampleSentence: 'We watch TV in the living room.', phonetic: '/ˈlɪvɪŋ ruːm/', hebrewTranslation: 'סלון', imageUrl: '/images/living-room.webp' },
  { id: 'sofa', word: 'sofa', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'A long soft seat for two or more people', exampleSentence: 'The cat is sleeping on the sofa.', phonetic: '/ˈsoʊfə/', hebrewTranslation: 'ספה', imageUrl: '/images/sofa.webp' },
  { id: 'computer', word: 'computer', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A machine with a screen and keyboard for work and games', exampleSentence: 'She does her homework on the computer.', phonetic: '/kəmˈpjuːtər/', hebrewTranslation: 'מחשב', imageUrl: '/images/computer.webp' },
  { id: 'keyboard', word: 'keyboard', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'The keys you press to type letters on a computer', exampleSentence: 'He typed his name on the keyboard.', phonetic: '/ˈkiːbɔːrd/', hebrewTranslation: 'מקלדת', imageUrl: '/images/keyboard.webp' },
  { id: 'tablet', word: 'tablet', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A flat computer with a touch screen', exampleSentence: 'She reads stories on her tablet.', phonetic: '/ˈtæblət/', hebrewTranslation: 'טאבלט', imageUrl: '/images/tablet.webp' },
  { id: 'radio', word: 'radio', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A machine you listen to for music and news', exampleSentence: 'We listen to music on the radio.', phonetic: '/ˈreɪdioʊ/', hebrewTranslation: 'רדיו', imageUrl: '/images/radio.webp' },
  { id: 'watch', word: 'watch', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A small clock you wear on your wrist', exampleSentence: 'My watch says it is three o\'clock.', phonetic: '/wɒtʃ/', hebrewTranslation: 'שעון יד', imageUrl: '/images/watch.webp' },
  { id: 'bookstore', word: 'bookstore', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A store where you buy books (in the UK: a bookshop)', exampleSentence: 'We bought a new book at the bookstore.', phonetic: '/ˈbʊkstɔːr/', hebrewTranslation: 'חנות ספרים', imageUrl: '/images/bookstore.webp' },
  { id: 'street', word: 'street', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A road in a town with houses on the sides', exampleSentence: 'We live on a quiet street.', phonetic: '/striːt/', hebrewTranslation: 'רחוב', imageUrl: '/images/street.webp' },
  { id: 'park', word: 'park', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A big green place in a town with grass and trees', exampleSentence: 'We had a picnic in the park.', phonetic: '/pɑːrk/', hebrewTranslation: 'פארק', imageUrl: '/images/park.webp' },
  { id: 'playground', word: 'playground', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'An outdoor place with slides and swings for children', exampleSentence: 'The kids played on the playground.', phonetic: '/ˈpleɪɡraʊnd/', hebrewTranslation: 'גן שעשועים', imageUrl: '/images/playground.webp' },
  { id: 'shorts', word: 'shorts', level: 'beginner', partOfSpeech: 'noun', category: 'clothing', definition: 'Short pants that end above your knees', exampleSentence: 'He wears shorts in the summer.', phonetic: '/ʃɔːrts/', hebrewTranslation: 'מכנסיים קצרים', imageUrl: '/images/shorts.webp' },
  { id: 'pants', word: 'pants', level: 'beginner', partOfSpeech: 'noun', category: 'clothing', definition: 'Clothing that covers each of your legs (in the UK: trousers)', exampleSentence: 'She put on her red pants.', phonetic: '/pænts/', hebrewTranslation: 'מכנסיים', imageUrl: '/images/pants.webp' },
  { id: 'alphabet', word: 'alphabet', level: 'beginner', partOfSpeech: 'noun', category: 'school', definition: 'All the letters from A to Z', exampleSentence: 'We sang the alphabet song.', phonetic: '/ˈælfəbɛt/', hebrewTranslation: 'אלפבית', imageUrl: '/images/alphabet.webp' },
  { id: 'drawing', word: 'drawing', level: 'beginner', partOfSpeech: 'noun', category: 'school', definition: 'A picture made with pencils or crayons', exampleSentence: 'She showed me her drawing of a cat.', phonetic: '/ˈdrɔːɪŋ/', hebrewTranslation: 'ציור', imageUrl: '/images/drawing.webp' },
  { id: 'painting', word: 'painting', level: 'intermediate', partOfSpeech: 'noun', category: 'school', definition: 'A picture made with paint and a brush', exampleSentence: 'The painting shows yellow flowers.', phonetic: '/ˈpeɪntɪŋ/', hebrewTranslation: 'ציור בצבע', imageUrl: '/images/painting.webp' },
  { id: 'baseball', word: 'baseball', level: 'intermediate', partOfSpeech: 'noun', category: 'sports', definition: 'A game where you hit a small hard ball with a bat and run', exampleSentence: 'They played baseball after school.', phonetic: '/ˈbeɪsbɔːl/', hebrewTranslation: 'בייסבול', imageUrl: '/images/baseball.webp' },
  { id: 'fishing', word: 'fishing', level: 'intermediate', partOfSpeech: 'noun', category: 'sports', definition: 'Trying to catch fish with a rod and a line', exampleSentence: 'Grandpa took me fishing at the lake.', phonetic: '/ˈfɪʃɪŋ/', hebrewTranslation: 'דיג', imageUrl: '/images/fishing.webp' },
  { id: 'skateboarding', word: 'skateboarding', level: 'intermediate', partOfSpeech: 'noun', category: 'sports', definition: 'Riding on a board with four small wheels', exampleSentence: 'He goes skateboarding in the park.', phonetic: '/ˈskeɪtbɔːrdɪŋ/', hebrewTranslation: 'רכיבה על סקייטבורד', imageUrl: '/images/skateboarding.webp' },
  { id: 'table-tennis', word: 'table tennis', level: 'intermediate', partOfSpeech: 'noun', category: 'sports', definition: 'A game where you hit a small light ball over a net on a table', exampleSentence: 'We played table tennis at the club.', phonetic: '/ˈteɪbəl ˌtɛnɪs/', hebrewTranslation: 'טניס שולחן', imageUrl: '/images/table-tennis.webp' },
  { id: 'tennis-racket', word: 'tennis racket', level: 'intermediate', partOfSpeech: 'noun', category: 'sports', definition: 'The bat with strings that you use to hit a tennis ball', exampleSentence: 'She swung her tennis racket at the ball.', phonetic: '/ˈtɛnɪs ˌrækɪt/', hebrewTranslation: 'מחבט טניס', imageUrl: '/images/tennis-racket.webp' },
  { id: 'board-game', word: 'board game', level: 'beginner', partOfSpeech: 'noun', category: 'toys', definition: 'A game you play on a board with dice and small pieces', exampleSentence: 'Our family plays a board game every Friday.', phonetic: '/ˈbɔːrd ɡeɪm/', hebrewTranslation: 'משחק קופסה', imageUrl: '/images/board-game.webp' },
  { id: 'sand', word: 'sand', level: 'beginner', partOfSpeech: 'noun', category: 'nature', definition: 'Tiny grains of rock on a beach or in a desert', exampleSentence: 'The children built a castle in the sand.', phonetic: '/sænd/', hebrewTranslation: 'חול', imageUrl: '/images/sand.webp' },
  { id: 'smile', word: 'smile', level: 'beginner', partOfSpeech: 'noun', category: 'feelings', definition: 'A happy look on your face when your mouth curves up', exampleSentence: 'She gave me a big smile.', phonetic: '/smaɪl/', hebrewTranslation: 'חיוך', imageUrl: '/images/smile.webp' },
  // 1,000-word plan batch 1 (owner review 11-07): the missing teens and tens, drawn like the other numbers
  { id: 'thirteen', word: 'thirteen', level: 'intermediate', partOfSpeech: 'noun', category: 'numbers', definition: 'Ten and three more, written as 13', exampleSentence: 'My sister is thirteen years old.', phonetic: '/ˌθɜːrˈtiːn/', hebrewTranslation: 'שלוש עשרה', imageUrl: '/images/thirteen.webp' },
  { id: 'fourteen', word: 'fourteen', level: 'intermediate', partOfSpeech: 'noun', category: 'numbers', definition: 'Ten and four more, written as 14', exampleSentence: 'There are fourteen apples in the box.', phonetic: '/ˌfɔːrˈtiːn/', hebrewTranslation: 'ארבע עשרה', imageUrl: '/images/fourteen.webp' },
  { id: 'sixteen', word: 'sixteen', level: 'intermediate', partOfSpeech: 'noun', category: 'numbers', definition: 'Ten and six more, written as 16', exampleSentence: 'Our team has sixteen players.', phonetic: '/ˌsɪkˈstiːn/', hebrewTranslation: 'שש עשרה', imageUrl: '/images/sixteen.webp' },
  { id: 'seventeen', word: 'seventeen', level: 'intermediate', partOfSpeech: 'noun', category: 'numbers', definition: 'Ten and seven more, written as 17', exampleSentence: 'I counted seventeen birds in the tree.', phonetic: '/ˌsɛvənˈtiːn/', hebrewTranslation: 'שבע עשרה', imageUrl: '/images/seventeen.webp' },
  { id: 'eighteen', word: 'eighteen', level: 'intermediate', partOfSpeech: 'noun', category: 'numbers', definition: 'Ten and eight more, written as 18', exampleSentence: 'There are eighteen pencils in the box.', phonetic: '/ˌeɪˈtiːn/', hebrewTranslation: 'שמונה עשרה', imageUrl: '/images/eighteen.webp' },
  { id: 'nineteen', word: 'nineteen', level: 'intermediate', partOfSpeech: 'noun', category: 'numbers', definition: 'Ten and nine more, written as 19', exampleSentence: 'We read nineteen pages today.', phonetic: '/ˌnaɪnˈtiːn/', hebrewTranslation: 'תשע עשרה', imageUrl: '/images/nineteen.webp' },
  { id: 'seventy', word: 'seventy', level: 'advanced', partOfSpeech: 'noun', category: 'numbers', definition: 'Seven groups of ten, written as 70', exampleSentence: 'My grandpa is seventy years old.', phonetic: '/ˈsɛvənti/', hebrewTranslation: 'שבעים', imageUrl: '/images/seventy.webp' },
  { id: 'eighty', word: 'eighty', level: 'advanced', partOfSpeech: 'noun', category: 'numbers', definition: 'Eight groups of ten, written as 80', exampleSentence: 'The book has eighty pages.', phonetic: '/ˈeɪti/', hebrewTranslation: 'שמונים', imageUrl: '/images/eighty.webp' },
  // 1,000-word plan batch 1, photo words (owner picks 11-08 from Pixabay; Commons picks rejected 11-07 for unclear subject)
  { id: 'bottle', word: 'bottle', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'A container for drinks with a narrow top', exampleSentence: 'I drink water from a bottle.', phonetic: '/ˈbɑːtəl/', hebrewTranslation: 'בקבוק', imageUrl: '/images/bottle.webp' },
  { id: 'bridge', word: 'bridge', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A road or path built over a river or a road', exampleSentence: 'We walked across the bridge.', phonetic: '/brɪdʒ/', hebrewTranslation: 'גשר', imageUrl: '/images/bridge.webp' },
  { id: 'cage', word: 'cage', level: 'intermediate', partOfSpeech: 'noun', category: 'animals', definition: 'A box made of bars where a bird or a pet can live', exampleSentence: 'The bird sings in its cage.', phonetic: '/keɪdʒ/', hebrewTranslation: 'כלוב', imageUrl: '/images/cage.webp' },
  { id: 'castle', word: 'castle', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A big old building with towers, where kings and queens lived', exampleSentence: 'The king lives in a castle.', phonetic: '/ˈkæsəl/', hebrewTranslation: 'טירה', imageUrl: '/images/castle.webp' },
  { id: 'cinema', word: 'cinema', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A place where you watch movies on a big screen', exampleSentence: 'We saw a funny movie at the cinema.', phonetic: '/ˈsɪnəmə/', hebrewTranslation: 'קולנוע', imageUrl: '/images/cinema.webp' },
  { id: 'city', word: 'city', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A very big town with many buildings and people', exampleSentence: 'New York is a very big city.', phonetic: '/ˈsɪti/', hebrewTranslation: 'עיר', imageUrl: '/images/city.webp' },
  { id: 'cloud', word: 'cloud', level: 'beginner', partOfSpeech: 'noun', category: 'nature', definition: 'A white or grey shape in the sky, made of tiny drops of water', exampleSentence: 'There is a big cloud in the sky.', phonetic: '/klaʊd/', hebrewTranslation: 'ענן', imageUrl: '/images/cloud.webp' },
  { id: 'farm', word: 'farm', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A place where people grow food and keep animals', exampleSentence: 'Cows and sheep live on the farm.', phonetic: '/fɑːrm/', hebrewTranslation: 'חווה', imageUrl: '/images/farm.webp' },
  { id: 'flour', word: 'flour', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'A white powder made from wheat, used to make bread and cakes', exampleSentence: 'We need flour to bake a cake.', phonetic: '/ˈflaʊər/', hebrewTranslation: 'קמח', imageUrl: '/images/flour.webp' },
  { id: 'fly', word: 'fly', level: 'beginner', partOfSpeech: 'noun', category: 'animals', definition: 'A small insect with wings that buzzes around', exampleSentence: 'A fly landed on my sandwich.', phonetic: '/flaɪ/', hebrewTranslation: 'זבוב', imageUrl: '/images/fly.webp' },
  { id: 'golf', word: 'golf', level: 'intermediate', partOfSpeech: 'noun', category: 'sports', definition: 'A game where you hit a small ball into a hole with a club', exampleSentence: 'My dad plays golf on Sundays.', phonetic: '/ɡɑːlf/', hebrewTranslation: 'גולף', imageUrl: '/images/golf.webp' },
  { id: 'mechanic', word: 'mechanic', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A person whose job is to fix cars', exampleSentence: 'The mechanic fixed our car.', phonetic: '/məˈkænɪk/', hebrewTranslation: 'מכונאי', imageUrl: '/images/mechanic.webp' },
  { id: 'paper', word: 'paper', level: 'beginner', partOfSpeech: 'noun', category: 'school', definition: 'Thin sheets that you write, draw or print on', exampleSentence: 'I drew a cat on the paper.', phonetic: '/ˈpeɪpər/', hebrewTranslation: 'נייר', imageUrl: '/images/paper.webp' },
  { id: 'path', word: 'path', level: 'beginner', partOfSpeech: 'noun', category: 'nature', definition: 'A narrow way for walking, in a park or a forest', exampleSentence: 'We walked along the path in the forest.', phonetic: '/pæθ/', hebrewTranslation: 'שביל', imageUrl: '/images/path.webp' },
  { id: 'plant', word: 'plant', level: 'beginner', partOfSpeech: 'noun', category: 'nature', definition: 'A living green thing that grows in soil', exampleSentence: 'I water the plant every day.', phonetic: '/plænt/', hebrewTranslation: 'צמח', imageUrl: '/images/plant.webp' },
  { id: 'pyramid', word: 'pyramid', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A huge stone building with a square bottom and a pointed top', exampleSentence: 'We saw a pyramid in Egypt.', phonetic: '/ˈpɪrəmɪd/', hebrewTranslation: 'פירמידה', imageUrl: '/images/pyramid.webp' },
  { id: 'snow', word: 'snow', level: 'beginner', partOfSpeech: 'noun', category: 'nature', definition: 'Soft white ice that falls from the sky when it is very cold', exampleSentence: 'The children played in the snow.', phonetic: '/snoʊ/', hebrewTranslation: 'שלג', imageUrl: '/images/snow.webp' },
  { id: 'speaker', word: 'speaker', level: 'intermediate', partOfSpeech: 'noun', category: 'everyday', definition: 'A box that plays music and sounds out loud', exampleSentence: 'Turn up the music on the speaker.', phonetic: '/ˈspiːkər/', hebrewTranslation: 'רמקול', imageUrl: '/images/speaker.webp' },
  { id: 'stadium', word: 'stadium', level: 'intermediate', partOfSpeech: 'noun', category: 'sports', definition: 'A huge place with many seats where people watch sports', exampleSentence: 'We watched a football match at the stadium.', phonetic: '/ˈsteɪdiəm/', hebrewTranslation: 'אצטדיון', imageUrl: '/images/stadium.webp' },
  { id: 'storm', word: 'storm', level: 'intermediate', partOfSpeech: 'noun', category: 'nature', definition: 'Very bad weather with strong wind, rain and lightning', exampleSentence: 'The storm was very loud last night.', phonetic: '/stɔːrm/', hebrewTranslation: 'סערה', imageUrl: '/images/storm.webp' },
  // round 2 (owner picks 11-08): four Pixabay photos + a drawn circle (scripts/generate-illustrations.mjs)
  { id: 'cereal', word: 'cereal', level: 'intermediate', partOfSpeech: 'noun', category: 'food', definition: 'Small dry pieces of grain you eat with milk for breakfast', exampleSentence: 'I eat cereal with milk every morning.', phonetic: '/ˈsɪriəl/', hebrewTranslation: 'דגני בוקר', imageUrl: '/images/cereal.webp' },
  { id: 'circle', word: 'circle', level: 'beginner', partOfSpeech: 'noun', category: 'everyday', definition: 'A round shape, like the letter O', exampleSentence: 'Draw a circle on the paper.', phonetic: '/ˈsɜːrkəl/', hebrewTranslation: 'עיגול', imageUrl: '/images/circle.webp' },
  { id: 'rock', word: 'rock', level: 'beginner', partOfSpeech: 'noun', category: 'nature', definition: 'A big hard piece of stone', exampleSentence: 'We sat on a big rock.', phonetic: '/rɑːk/', hebrewTranslation: 'סלע', imageUrl: '/images/rock.webp' },
  { id: 'shower', word: 'shower', level: 'beginner', partOfSpeech: 'noun', category: 'home', definition: 'Water that comes down from above to wash your body', exampleSentence: 'I take a shower after football.', phonetic: '/ˈʃaʊər/', hebrewTranslation: 'מקלחת', imageUrl: '/images/shower.webp' },
  { id: 'wave', word: 'wave', level: 'intermediate', partOfSpeech: 'noun', category: 'nature', definition: 'A line of water that rises and moves across the sea', exampleSentence: 'A big wave hit the beach.', phonetic: '/weɪv/', hebrewTranslation: 'גל', imageUrl: '/images/wave.webp' },
];

export const CATEGORIES = [
  'animals', 'food', 'home', 'transport', 'nature',
  'colors', 'numbers', 'clothing', 'school',
  'sports', 'feelings', 'everyday', 'toys',
];

export const getWordsByLevel = (level) => WORDS.filter(w => w.level === level);
export const getWordsByCategory = (category) => WORDS.filter(w => w.category === category);
const WORD_MAP = new Map(WORDS.map(w => [w.id, w]));
const WORD_NAME_MAP = new Map(WORDS.map(w => [w.word.toLowerCase(), w]));
export const getWordById = (id) => WORD_MAP.get(id);
export const getWordByName = (name) => WORD_NAME_MAP.get(name?.toLowerCase());

// Get distractor words for quiz — same category preferred, then same level, then any
// restrictTo: optional word subset (e.g. known-letters pool) that distractors
// should come from, so a kid limited to letter C sees only readable options.
// Tops up from the full vocabulary only if the restricted pool runs dry.
// Pairs a child cannot be expected to tell apart from a gloss/picture alone —
// never show one as a distractor for the other (optimizer 2026-10-11: jam 60%
// wrong, cap 46% wrong under Hebrew while 0% under English = the OTHER word
// was among the options with the same meaning).
export const CONFUSABLE_PAIRS = [
  ['bored', 'tired'], // two sleepy faces: 5 of 17 misses of bored in 6 weeks (12-22)
  // 1,000-word batch 1 (11-07): -teen and -ty sound alike to a beginner
  // batch 1 photo words (11-08): flour/flower sound the same; a storm photo shows rain, a speaker looks like a radio, a plant like a flower
  ['flour', 'flower'], ['storm', 'rain'], ['speaker', 'radio'], ['plant', 'flower'], ['plant', 'tree'], ['path', 'forest'], ['cage', 'bird'], ['cage', 'parrot'], ['fly', 'bee'], ['fly', 'insect'], ['city', 'street'], ['snow', 'ice'], ['pyramid', 'desert'], ['pyramid', 'camel'], ['rock', 'mountain'], ['wave', 'ocean'], ['wave', 'beach'], ['shower', 'bathtub'], ['circle', 'ball'], ['circle', 'ring'], ['circle', 'moon'], ['cereal', 'milk'],
  ['thirteen', 'thirty'], ['fourteen', 'forty'], ['fifteen', 'fifty'], ['sixteen', 'sixty'], ['seventeen', 'seventy'], ['eighteen', 'eighty'], ['nineteen', 'ninety'],
  ['snail', 'seashell'], ['snail', 'worm'], ['toaster', 'kettle'], ['toaster', 'bread'],
  ['jam', 'jelly'], ['cap', 'hat'], ['stairs', 'staircase'], ['purple', 'violet'],
  ['gloves', 'mittens'], ['taxi', 'cab'], ['run', 'running'], ['fries', 'potato'],
  // image review 2026-10-11: a jet IS an airplane and a jeep IS a car to a 6-year-old
  ['jet', 'airplane'], ['jeep', 'car'], ['jeep', 'truck'],
  // owner 11-07: "be careful to mix ice and ice cream" (both cold, ice-cube shots can read as a frozen treat)
  ['ice', 'icecream'],
  // owner picks 11-07: the rain photo has an umbrella, the nose close-up shows glasses
  ['rain', 'umbrella'], ['nose', 'glasses'],
  // batch-2 review 2026-10-11: an alligator IS a crocodile to a child; the generated
  // colour spheres for silver/lime/scarlet are indistinguishable from gray/green/red
  ['alligator', 'crocodile'], ['silver', 'gray'], ['lime', 'green'], ['scarlet', 'red'],
  // batch-3 review: nervous is DEFINED as 'feeling worried'; frustrated vs angry is one emoji apart
  ['nervous', 'worried'], ['frustrated', 'angry'],
  // batch-4 review: a shopping cart and a kids' wagon are both 'עגלה'; white vs cream spheres
  ['cart', 'wagon'], ['white', 'cream'],
  // batch-5 (drawn-icon) review: singular/plural glosses differ (ענב/ענבים); fear faces sit one emoji apart
  ['nervous', 'scared'], ['scared', 'worried'],
  // batch-6 full photo review: same object/activity photographed for both words
  ['pasta', 'spaghetti'], ['pasta', 'noodles'], ['spaghetti', 'noodles'],
  ['tennis', 'badminton'], ['climb_verb', 'climbing'], ['paint_verb', 'paintbrush'],
  ['goal', 'soccer'], ['goal', 'net'], ['curtain', 'window'],
  ['mirror', 'vase'], // mirror photo reflects a vase; no clean replacement on Commons
  // gloss pass: Spanish 'chimenea'/'escalera' cover both words; a child calls a rooster a chicken
  ['chimney', 'fireplace'], ['ladder', 'staircase'], ['ladder', 'stairs'], ['hen', 'rooster'], ['glasses', 'sunglasses'],
  // Starters nouns (2026-10-24): rooms show their furniture, near-same objects/activities, shared glosses
  ['chair', 'armchair'], ['sofa', 'armchair'], ['bed', 'bedroom'], ['bathtub', 'bathroom'], ['table', 'dining-room'],
  ['kitchen', 'dining-room'], ['sofa', 'living-room'], ['dining-room', 'living-room'], ['house', 'apartment'],
  ['computer', 'keyboard'], ['computer', 'tablet'], ['phone', 'tablet'], ['clock', 'watch'],
  ['book', 'bookstore'], ['bookshelf', 'bookstore'], ['library', 'bookstore'], ['garden', 'park'], ['park', 'playground'],
  ['slide', 'playground'], ['shorts', 'pants'], ['jeans', 'pants'], ['drawing', 'painting'], ['crayons', 'drawing'],
  ['paintbrush', 'painting'], ['ball', 'baseball'], ['bat', 'baseball'], ['skateboard', 'skateboarding'],
  ['tennis', 'table-tennis'], ['tennis', 'tennis-racket'], ['bat', 'tennis-racket'], ['beach', 'sand'], ['desert', 'sand'],
  ['happy', 'smile'], ['bear', 'polar-bear'], ['horse', 'donkey'], ['hen', 'chicken'], ['rooster', 'chicken'],
  ['meat', 'meatballs'], ['meat', 'sausage'], ['meat', 'burger'], ['burger', 'meatballs'], ['sausage', 'hot-dog'],
  ['burger', 'sandwich'], ['cake', 'pie'], ['juice', 'lemonade'], ['lemon', 'lemonade'], ['bean', 'pea'],
  // Hardest-words pass 2026-10-31 (28d wrong-rates in brackets): a picture that IS
  // one of the options' subject makes two answers right.
  // "bird" (45%) next to any specific bird; "wheel" (39%, picks: train, wagon)
  // next to a wheeled vehicle; arrow (he 29%) vs archery (a bow and arrow);
  // rope (35%) vs jump rope; seesaw (43%) vs playground; vase vs jar;
  ...['duck', 'owl', 'parrot', 'rooster', 'ostrich', 'quail', 'eagle', 'penguin', 'chicken', 'flamingo', 'peacock', 'hen', 'goose'].map((b) => ['bird', b]),
  ...['wagon', 'bicycle', 'car', 'cart', 'scooter', 'skateboard', 'train', 'bus'].map((v) => ['wheel', v]),
  ['arrow', 'archery'], ['rope', 'jump-rope'], ['seesaw', 'playground'], ['vase', 'jar'],
];
const CONFUSABLE = new Map();
for (const [a, b] of CONFUSABLE_PAIRS) { (CONFUSABLE.get(a) || CONFUSABLE.set(a, new Set()).get(a)).add(b); (CONFUSABLE.get(b) || CONFUSABLE.set(b, new Set()).get(b)).add(a); }

// A distractor "collides" with the target when the learner would see the same
// meaning twice: same English word (orange homographs), same Hebrew gloss or one
// gloss extending the other (כובע / כובע מצחייה), same gloss in the active
// interface language (glossOf), or a listed confusable pair.
export const collides = (word, w, glossOf = null) => {
  if (w.id === word.id) return true;
  if (w.word.toLowerCase() === word.word.toLowerCase()) return true;
  const ha = (word.hebrewTranslation || '').trim(), hb = (w.hebrewTranslation || '').trim();
  if (ha && hb && (ha === hb || ha.startsWith(hb + ' ') || hb.startsWith(ha + ' '))) return true;
  if (glossOf) { const ga = (glossOf(word) || '').trim().toLowerCase(), gb = (glossOf(w) || '').trim().toLowerCase(); if (ga && gb && ga === gb) return true; }
  return !!CONFUSABLE.get(word.id)?.has(w.id);
};

export const getDistractors = (word, count = 3, restrictTo = null, glossOf = null) => {
  const picked = [];
  const used = new Set([word.id]);
  const take = (candidates) => {
    for (const w of fisherYatesShuffleInline(candidates)) {
      if (picked.length >= count) return;
      if (!used.has(w.id) && !collides(word, w, glossOf)) {
        picked.push(w);
        used.add(w.id);
      }
    }
  };
  const tiers = [
    w => w.category === word.category && w.level === word.level,
    w => w.category === word.category,
    w => w.level === word.level,
    () => true,
  ];
  // One picture style per round (owner 11-07): a lone emoji among photos (or a photo among drawings) gives the
  // answer away, so every tier is tried with same-style words first; styles mix only if a pool truly runs dry.
  const style = pictureStyle(word.id);
  for (const sameStyle of [true, false]) {
    for (const pool of [restrictTo || WORDS, restrictTo ? WORDS : null]) {
      if (!pool) break;
      for (const tier of tiers) {
        if (picked.length >= count) return picked;
        take(pool.filter((w) => tier(w) && (!sameStyle || pictureStyle(w.id) === style)));
      }
    }
  }
  return picked;
};

function fisherYatesShuffleInline(array) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

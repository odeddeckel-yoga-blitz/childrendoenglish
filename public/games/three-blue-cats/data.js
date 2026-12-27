/* Three Blue Cats: the words and the wishes. Plain data, no page code: game.js draws it, core.js does the English,
   scripts/three-blue-cats-audio.py records it, src/__tests__/threeBlueCats.test.js checks it.
   A wish = { g: what must be true, en, he, es, c: 1 when it goes on with what is already in the world }.
   From level 5 on every third wish asks by MEANING ("I'm hungry!", "two birds"): the word on the tile is not in the
   sentence. Then g may hold a list, every right answer on the tray, and k names the words that carry the meaning.
   Hebrew and Spanish are machine-made; the owner reads the Hebrew. */
window.TBC_DATA = {
  // word → { pl: plural when it is not word + s, an: 1 when "an" goes before it }
  THINGS: {
    cat: {}, dinosaur: {}, pizza: {}, rocket: {}, frog: {}, unicorn: {}, ball: {}, bee: {},
    dog: {}, dragon: {}, cake: {}, car: {}, bird: {}, octopus: { pl: 'octopuses', an: 1 }, hat: {}, mouse: { pl: 'mice' },
    elephant: { an: 1 }, robot: {}, apple: { an: 1 }, balloon: {}, horse: {}, penguin: {}, star: {}, fish: { pl: 'fish' },
    rabbit: {}, shark: {}, 'ice cream': { an: 1 }, book: {}, cow: {}, butterfly: { pl: 'butterflies' }, flower: {}, owl: { an: 1 },
    sheep: { pl: 'sheep' }, duck: {}, egg: { an: 1 }, whale: {}, banana: {}, turtle: {}, hen: {}, mushroom: {}
  },
  COLORS: { red: {}, blue: {}, green: {}, yellow: {}, orange: { an: 1 }, purple: {}, pink: {}, black: {} },
  NUMS: { one: 1, two: 2, three: 3, four: 4, five: 5, ten: 10 },
  SIZES: ['big', 'small'],
  ACTS: { sleep: 'sleeps', dance: 'dances', jump: 'jumps', fly: 'flies', run: 'runs', swim: 'swims', eat: 'eats', sing: 'sings' },
  PREPS: ['on', 'in', 'under', 'behind', 'next to'],
  // the scene each place stands in; in: 1 = "in the …" makes sense (never "in the table", "in the island")
  PLACES: {
    house: { scene: 'garden', in: 1 }, tree: { scene: 'garden', in: 1 },
    table: { scene: 'home' }, bed: { scene: 'home', in: 1 }, box: { scene: 'home', in: 1 },
    boat: { scene: 'sea', in: 1 }, island: { scene: 'sea' }
  },
  // words with their own clip here (the site's clip is in another voice, was never heard right, or does not exist)
  OWN: ['cat', 'dog', 'cow', 'flower', 'star', 'rocket', 'sheep', 'robot', 'ball', 'hat', 'two', 'small', 'jump', 'swim', 'owl', 'bee', 'pink', 'next to', 'rabbit', 'whale'],
  // free play: 8 things at a time, "more words" turns the page
  PAGES: [
    ['cat', 'dinosaur', 'pizza', 'rocket', 'frog', 'unicorn', 'ball', 'bee'],
    ['dog', 'dragon', 'cake', 'car', 'bird', 'octopus', 'hat', 'mouse'],
    ['elephant', 'robot', 'apple', 'balloon', 'horse', 'penguin', 'star', 'fish'],
    ['rabbit', 'shark', 'ice cream', 'book', 'cow', 'butterfly', 'flower', 'owl'],
    ['sheep', 'duck', 'egg', 'whale', 'banana', 'turtle', 'hen', 'mushroom']
  ],
  LEVELS: [
    { id: 'things', scene: 'garden',
      thing: ['cat', 'frog', 'pizza', 'dog', 'rocket', 'hat', 'dinosaur', 'car'],
      wishes: [
        { g: { thing: 'frog' }, en: 'I want a frog.', he: 'אני רוצה צפרדע.', es: 'Quiero una rana.' },
        { g: { thing: 'dog' }, en: 'Now I want a dog.', he: 'עכשיו אני רוצה כלב.', es: 'Ahora quiero un perro.' },
        { g: { thing: 'hat' }, en: 'Where is my hat?', he: 'איפה הכובע שלי?', es: '¿Dónde está mi sombrero?' },
        { g: { thing: 'pizza' }, en: "I'm hungry! I want a pizza.", he: 'אני רעבה. אני רוצה פיצה!', es: 'Tengo hambre. ¡Quiero una pizza!' },
        { g: { thing: 'dinosaur' }, en: 'Can I see a dinosaur?', he: 'אפשר לראות דינוזאור?', es: '¿Puedo ver un dinosaurio?' },
        { g: { thing: 'rocket' }, en: "Let's fly! I want a rocket.", he: 'בואו נטוס! אני רוצה רקטה.', es: '¡Vamos a volar! Quiero un cohete.' }
      ] },
    { id: 'colors', scene: 'home',
      thing: ['car', 'frog', 'unicorn', 'apple', 'cat', 'bird'], color: ['red', 'green', 'blue', 'pink', 'yellow', 'purple'],
      wishes: [
        { g: { thing: 'frog', color: 'blue' }, en: 'I want a blue frog.', he: 'אני רוצה צפרדע כחולה.', es: 'Quiero una rana azul.' },
        { g: { thing: 'frog', color: 'pink' }, c: 1, en: 'Make the frog pink!', he: 'תצבעו את הצפרדע בוורוד!', es: '¡Pinta la rana de rosa!' },
        { g: { thing: 'car', color: 'red' }, en: 'I want a red car.', he: 'אני רוצה מכונית אדומה.', es: 'Quiero un coche rojo.' },
        { g: { thing: 'cat', color: 'purple' }, en: 'I want a purple cat.', he: 'אני רוצה חתול סגול.', es: 'Quiero un gato morado.' },
        { g: { thing: 'apple', color: 'green' }, en: 'I want a green apple.', he: 'אני רוצה תפוח ירוק.', es: 'Quiero una manzana verde.' },
        { g: { thing: 'unicorn', color: 'yellow' }, en: 'Can a unicorn be yellow?', he: 'חד־קרן יכול להיות צהוב?', es: '¿Un unicornio puede ser amarillo?' }
      ] },
    { id: 'numbers', scene: 'garden',
      thing: ['mouse', 'egg', 'cat', 'fish', 'frog', 'sheep'], color: ['red', 'blue', 'green', 'yellow'], num: ['one', 'two', 'three', 'four', 'five', 'ten'],
      wishes: [
        { g: { thing: 'frog', num: 'two' }, en: 'I want two frogs.', he: 'אני רוצה שתי צפרדעים.', es: 'Quiero dos ranas.' },
        { g: { thing: 'egg', num: 'five' }, en: 'I want five eggs.', he: 'אני רוצה חמש ביצים.', es: 'Quiero cinco huevos.' },
        { g: { thing: 'egg', num: 'one' }, c: 1, en: 'Oh no! Only one egg, please.', he: 'אוי, לא! רק ביצה אחת, בבקשה.', es: '¡Ay, no! Solo un huevo, por favor.' },
        { g: { thing: 'sheep', num: 'four' }, en: 'I want four sheep.', he: 'אני רוצה ארבע כבשים.', es: 'Quiero cuatro ovejas.' },
        { g: { thing: 'cat', num: 'three', color: 'blue' }, en: 'I want three blue cats.', he: 'אני רוצה שלושה חתולים כחולים.', es: 'Quiero tres gatos azules.' },
        { g: { thing: 'fish', num: 'ten', color: 'red' }, en: 'Wow! I want ten red fish.', he: 'וואו! אני רוצה עשרה דגים אדומים.', es: '¡Vaya! Quiero diez peces rojos.' }
      ] },
    { id: 'sizes', scene: 'sea',
      thing: ['bird', 'elephant', 'cake', 'butterfly', 'ball', 'turtle'], color: ['orange', 'yellow', 'pink', 'green'], num: ['one', 'two', 'three'], size: ['big', 'small'],
      wishes: [
        { g: { thing: 'cake', size: 'big' }, en: 'I want a big cake.', he: 'אני רוצה עוגה גדולה.', es: 'Quiero un pastel grande.' },
        { g: { thing: 'cake', size: 'small' }, c: 1, en: 'Too big! I want a small cake.', he: 'גדולה מדי! אני רוצה עוגה קטנה.', es: '¡Demasiado grande! Quiero un pastel pequeño.' },
        { g: { thing: 'elephant', size: 'small' }, en: 'I want a small elephant.', he: 'אני רוצה פיל קטן.', es: 'Quiero un elefante pequeño.' },
        { g: { thing: 'butterfly', size: 'big', num: 'two' }, en: 'I want two big butterflies.', he: 'אני רוצה שני פרפרים גדולים.', es: 'Quiero dos mariposas grandes.' },
        { g: { thing: 'ball', size: 'big', color: 'orange' }, en: 'I want a big orange ball.', he: 'אני רוצה כדור גדול וכתום.', es: 'Quiero una pelota grande y naranja.' },
        { g: { thing: 'bird', size: 'small', color: 'yellow', num: 'three' }, en: 'I want three small yellow birds.', he: 'אני רוצה שלוש ציפורים קטנות וצהובות.', es: 'Quiero tres pájaros pequeños y amarillos.' }
      ] },
    { id: 'acts', scene: 'garden',
      thing: ['robot', 'cat', 'horse', 'rabbit', 'penguin', 'hen'], color: ['green', 'pink', 'blue', 'red'], num: ['one', 'two', 'three'], act: ['sleep', 'jump', 'dance', 'fly', 'sing', 'run'],
      wishes: [
        { g: { thing: 'cat', act: 'sleep' }, k: 'tired', en: 'The cat is tired. Good night, cat!', he: 'החתול עייף. לילה טוב, חתול!', es: 'El gato está cansado. ¡Buenas noches, gato!' },
        { g: { thing: 'cat', act: 'dance' }, c: 1, en: 'Now the cat wants to dance!', he: 'עכשיו החתול רוצה לרקוד!', es: '¡Ahora el gato quiere bailar!' },
        { g: { thing: ['penguin', 'hen'], num: 'two', act: 'jump' }, k: 'birds', en: 'I want to see two birds jump.', he: 'אני רוצה לראות שתי ציפורים קופצות.', es: 'Quiero ver saltar a dos aves.' },
        { g: { thing: 'penguin', act: 'fly' }, en: 'Can a penguin fly?', he: 'פינגווין יכול לעוף?', es: '¿Un pingüino puede volar?' },
        { g: { thing: 'robot', num: 'three', act: 'sing' }, en: 'Three robots want to sing.', he: 'שלושה רובוטים רוצים לשיר.', es: 'Tres robots quieren cantar.' },
        { g: { thing: 'horse', color: 'green', act: 'run' }, en: 'A green horse wants to run!', he: 'סוס ירוק רוצה לרוץ!', es: '¡Un caballo verde quiere correr!' }
      ] },
    { id: 'where1', scene: 'home',
      thing: ['dog', 'mouse', 'book', 'cat', 'banana', 'apple'], num: ['one', 'two', 'five'], act: ['jump', 'sleep', 'sing'], prep: ['on', 'in', 'under'], at: ['box', 'table', 'bed', 'house', 'tree'],
      wishes: [
        { g: { thing: 'book', prep: 'on', at: 'table' }, en: 'Put a book on the table.', he: 'שימו ספר על השולחן.', es: 'Pon un libro sobre la mesa.' },
        { g: { thing: 'book', prep: 'under', at: 'table' }, c: 1, en: 'Now put it under the table!', he: 'עכשיו שימו אותו מתחת לשולחן!', es: '¡Ahora ponlo debajo de la mesa!' },
        { g: { thing: ['banana', 'apple'], prep: 'in', at: 'box' }, k: 'something to eat', en: "I'm hungry! Put something to eat in the box.", he: 'אני רעבה! שימו משהו לאכול בתוך הקופסה.', es: '¡Tengo hambre! Pon algo de comer en la caja.' },
        { g: { thing: 'cat', prep: 'in', at: 'tree' }, k: 'Meow', en: 'Meow! Which animal is in the tree?', he: 'מיאו! איזו חיה נמצאת בתוך העץ?', es: '¡Miau! ¿Qué animal está en el árbol?' },
        { g: { thing: 'dog', num: 'two', act: 'jump', prep: 'on', at: 'bed' }, en: 'Two dogs jump on the bed!', he: 'שני כלבים קופצים על המיטה!', es: '¡Dos perros saltan sobre la cama!' },
        { g: { thing: 'mouse', num: 'five', prep: 'in', at: 'house' }, en: 'Look! Five mice are in the house.', he: 'תראו! חמישה עכברים נמצאים בתוך הבית.', es: '¡Mira! Hay cinco ratones en la casa.' }
      ] },
    { id: 'where2', scene: 'garden',
      thing: ['duck', 'horse', 'octopus', 'sheep', 'penguin', 'fish'], num: ['one', 'three', 'four'], size: ['big', 'small'], act: ['dance', 'swim', 'sleep'], prep: ['on', 'in', 'under', 'behind', 'next to'], at: ['tree', 'boat', 'house', 'island'],
      wishes: [
        { g: { thing: 'horse', prep: 'behind', at: 'tree' }, en: 'The horse is behind the tree.', he: 'הסוס נמצא מאחורי העץ.', es: 'El caballo está detrás del árbol.' },
        { g: { thing: 'horse', prep: 'next to', at: 'tree' }, c: 1, en: 'Now the horse is next to the tree.', he: 'עכשיו הסוס נמצא ליד העץ.', es: 'Ahora el caballo está al lado del árbol.' },
        { g: { thing: ['duck', 'penguin'], prep: 'next to', at: 'boat' }, k: 'bird', en: 'I want a bird next to the boat.', he: 'אני רוצה ציפור ליד הסירה.', es: 'Quiero un ave al lado del barco.' },
        { g: { thing: 'sheep', num: 'four', prep: 'behind', at: 'house' }, en: 'Four sheep are behind the house.', he: 'ארבע כבשים נמצאות מאחורי הבית.', es: 'Cuatro ovejas están detrás de la casa.' },
        { g: { thing: 'octopus', prep: 'under', at: 'boat' }, k: 'eight arms', en: 'It has eight arms, and it is under the boat!', he: 'יש לו שמונה זרועות, והוא נמצא מתחת לסירה!', es: '¡Tiene ocho brazos y está debajo del barco!' },
        { g: { thing: 'penguin', num: 'three', act: 'dance', prep: 'on', at: 'island' }, en: 'Three penguins dance on the island.', he: 'שלושה פינגווינים רוקדים על האי.', es: 'Tres pingüinos bailan en la isla.' }
      ] },
    { id: 'all', scene: 'garden',
      thing: ['pizza', 'dragon', 'cow', 'fish', 'cat', 'balloon'], color: ['yellow', 'purple', 'red', 'black', 'pink', 'blue', 'green', 'orange'], num: ['one', 'two', 'three', 'ten'], size: ['big', 'small'],
      act: ['fly', 'sleep', 'swim', 'dance', 'eat', 'run'], prep: ['on', 'in', 'under', 'behind', 'next to'], at: ['house', 'bed', 'boat', 'tree', 'table', 'box', 'island'],
      wishes: [
        { g: { thing: ['cow', 'cat', 'fish', 'dragon'], num: 'two', color: 'purple', act: 'dance', prep: 'on', at: 'house' }, k: 'animals', en: 'Two purple animals dance on the house!', he: 'שתי חיות סגולות רוקדות על הבית!', es: '¡Dos animales morados bailan sobre la casa!' },
        { g: { thing: 'pizza', color: 'pink', act: 'run' }, en: 'Can a pink pizza run?', he: 'פיצה ורודה יכולה לרוץ?', es: '¿Una pizza rosa puede correr?' },
        { g: { thing: 'dragon', size: 'small', color: 'red', act: 'sleep', prep: 'in', at: 'bed' }, en: 'A small red dragon sleeps in the bed.', he: 'דרקון קטן ואדום ישן במיטה.', es: 'Un dragón pequeño y rojo duerme en la cama.' },
        { g: { thing: 'cat', size: 'big', color: 'black', act: 'eat', prep: 'under', at: 'table' }, k: 'hungry', en: 'The big black cat is hungry. It is under the table.', he: 'החתול הגדול והשחור רעב. הוא נמצא מתחת לשולחן.', es: 'El gato grande y negro tiene hambre. Está debajo de la mesa.' },
        { g: { thing: 'balloon', num: 'ten', color: 'yellow', act: 'fly', prep: 'behind', at: 'tree' }, en: 'Ten yellow balloons fly behind the tree.', he: 'עשרה בלונים צהובים עפים מאחורי העץ.', es: 'Diez globos amarillos vuelan detrás del árbol.' },
        { g: { thing: 'fish', num: 'three', size: 'big', color: 'blue', act: 'swim', prep: 'next to', at: 'boat' }, en: 'Three big blue fish swim next to the boat!', he: 'שלושה דגים גדולים וכחולים שוחים ליד הסירה!', es: '¡Tres peces grandes y azules nadan al lado del barco!' }
      ] }
  ]
};

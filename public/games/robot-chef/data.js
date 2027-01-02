/* Robot Chef: the words, the foods and the orders. Plain data, no page code: core.js does the rules and the English, art.js draws,
   game.js plays, scripts/robot-chef-audio.py records, src/__tests__/robotChef.test.js checks.
   A food: pl = plural when it is not word + s · an = "an" goes before it · u = not counted, so two of it are "two slices of …"
   pour / nocut / nobake / wash ('no' = you cannot, 'wet' = you can, but …) = what the robot can do with it · base = other food goes on it
   taste = the words the robot has for it · c = its colour in a mixture.
   A round: say = the customer's words, steps = the orders that do it (short: "put two egg in bowl"), any = in any order,
   rank = which steps come before which (0 first), a|b = either word is right (also "on|in plate|bowl"), x / y = either order is right, * = any place,
   c = goes on with the kitchen as it is, dirty / start = what already stands there, food = its own words on the tray.
   Hebrew and Spanish are machine-made; the owner reads the Hebrew. */
window.RC_DATA = {
  FOODS: {
    tomato: { pl: 'tomatoes', taste: ['soft'], c: '#ec4a48' }, bread: { u: ['slice', 'slices'], wash: 'wet', base: 1, taste: ['soft'], c: '#dba868' },
    cheese: { u: ['piece', 'pieces'], wash: 'wet', taste: ['salty'], c: '#ffc52e' }, egg: { an: 1, taste: ['soft'], c: '#ffd23f' },
    milk: { u: ['glass', 'glasses'], pour: 1, nocut: 1, wash: 'no', nobake: 1, wet: 1, taste: ['cold'], c: '#ffffff' },
    banana: { taste: ['sweet', 'soft'], c: '#ffe98a' }, apple: { an: 1, taste: ['sweet', 'crunchy'], c: '#e8564f' }, carrot: { taste: ['crunchy'], c: '#ff9533' },
    potato: { pl: 'potatoes', taste: ['soft'], c: '#e3bd74' }, onion: { an: 1, taste: ['crunchy'], c: '#b98ad0' }, fish: { pl: 'fish', taste: ['salty'], c: '#ff8f6b' },
    rice: { u: ['bowl', 'bowls'], pour: 1, nocut: 1, taste: ['soft'], c: '#fff7e6' },
    cucumber: { taste: ['crunchy'], c: '#58b85c' }, strawberry: { pl: 'strawberries', taste: ['sweet'], c: '#f0466a' }, lemon: { taste: ['sour'], c: '#ffe14d' },
    flour: { u: ['cup', 'cups'], pour: 1, nocut: 1, wash: 'no', taste: ['soft'], c: '#fff1d0' }, honey: { u: ['spoon', 'spoons'], pour: 1, nocut: 1, wash: 'no', nobake: 1, wet: 1, taste: ['sweet'], c: '#f2a51d' },
    cake: { wash: 'wet', base: 1, taste: ['sweet', 'soft'], c: '#ffb3cf' }, cookie: { wash: 'wet', taste: ['sweet', 'crunchy'], c: '#c98d4b' }, pizza: { wash: 'wet', base: 1, taste: ['salty'], c: '#e8703a' },
    soup: { u: ['bowl', 'bowls'], pour: 1, nocut: 1, wash: 'no', nobake: 1, wet: 1, taste: ['salty'], c: '#f08c2e' }, water: { u: ['glass', 'glasses'], pour: 1, nocut: 1, wash: 'no', nobake: 1, wet: 1, taste: ['wet'], c: '#bfe6fb' },
    mushroom: { taste: ['soft'], c: '#d9b48f' }, chocolate: { u: ['piece', 'pieces'], pour: 1, wash: 'wet', taste: ['sweet'], c: '#7a4528' }, 'ice cream': { an: 1, wash: 'wet', taste: ['sweet', 'cold'], c: '#ff9ec4' }
  },
  ACTS: ['put', 'cut', 'wash', 'mix', 'pour', 'cook', 'bake', 'open', 'eat'],
  DETS: ['the', 'a', 'some', 'two', 'three'],
  NUMS: { two: 2, three: 3 },
  PREPS: ['on', 'in'],
  PLACES: { plate: ['on'], bowl: ['in'], bread: ['on'], pan: ['in'], oven: ['in', 'on'], fridge: ['in', 'on'], cake: ['on', 'in'], pizza: ['on'], robot: ['on'] },
  OPENS: ['fridge', 'oven'],
  TASTES: ['sour', 'salty', 'sweet', 'crunchy', 'wet', 'hot', 'cold', 'soft'],   // the first two that fit are said, in this order
  SEQ: ['first', 'then'],
  // words with their own clip here: the site's clip is in another voice or does not exist ("the bowl" = the word on a place)
  OWN: ['put', 'cut', 'mix', 'pour', 'cook', 'a', 'the', 'and', 'two', 'bread', 'strawberry', 'flour', 'cookie', 'salad', 'cheese', 'chocolate'],
  THANKS: ['Thank you!', 'Yum! Thank you!', 'Perfect! Thank you!'],
  // free kitchen: 8 foods at a time, "more words" turns the page
  PAGES: [
    ['cake', 'fish', 'banana', 'pizza', 'cheese', 'ice cream', 'egg', 'honey', 'tomato'],
    ['bread', 'milk', 'chocolate', 'strawberry', 'carrot', 'onion', 'rice', 'water'],
    ['flour', 'apple', 'lemon', 'soup', 'potato', 'cucumber', 'mushroom', 'cookie']
  ],
  LEVELS: [
    { id: 'food', fixed: { act: 'put', prep: 'on', at: 'plate' }, food: ['apple', 'cheese', 'fish', 'banana', 'tomato', 'bread'],
      rounds: [
        { say: 'I want a banana, please.', steps: ['put the banana on plate'], he: 'אני רוצה בננה, בבקשה.', es: 'Quiero un plátano, por favor.' },
        { say: 'Now I want an apple.', steps: ['put the apple on plate'], c: 1, he: 'עכשיו אני רוצה תפוח.', es: 'Ahora quiero una manzana.' },
        { say: 'Can I have some cheese?', steps: ['put the cheese on plate'], he: 'אפשר לקבל גבינה?', es: '¿Me das un poco de queso?' },
        { say: 'It is lunch time! I want a fish.', steps: ['put the fish on plate'], he: 'הגיע זמן ארוחת הצהריים! אני רוצה דג.', es: '¡Es la hora del almuerzo! Quiero un pescado.' },
        { say: 'I want bread and a tomato.', steps: ['put the bread on plate', 'put the tomato on plate'], any: 1, he: 'אני רוצה לחם ועגבנייה.', es: 'Quiero pan y un tomate.' },
        { say: 'I want cheese, an apple and a fish!', steps: ['put the cheese on plate', 'put the apple on plate', 'put the fish on plate'], any: 1, he: 'אני רוצה גבינה, תפוח ודג!', es: '¡Quiero queso, una manzana y un pescado!' }
      ] },
    { id: 'cutwash', act: ['cut', 'wash'], food: ['carrot', 'bread', 'apple', 'potato', 'cucumber', 'tomato'],
      rounds: [
        { say: 'Cut the bread, please.', steps: ['cut the bread'], he: 'תחתוך את הלחם, בבקשה.', es: 'Corta el pan, por favor.' },
        { say: 'Look at the carrot! Wash the carrot, please.', steps: ['wash the carrot'], dirty: ['carrot'], he: 'תראה את הגזר! תשטוף את הגזר, בבקשה.', es: '¡Mira la zanahoria! Lava la zanahoria, por favor.' },
        { say: 'Now cut the carrot.', steps: ['cut the carrot'], c: 1, he: 'עכשיו תחתוך את הגזר.', es: 'Ahora corta la zanahoria.' },
        { say: 'Wash the apple and cut the bread.', steps: ['wash the apple', 'cut the bread'], any: 1, dirty: ['apple'], he: 'תשטוף את התפוח ותחתוך את הלחם.', es: 'Lava la manzana y corta el pan.' },
        { say: 'Cut the tomato and wash the cucumber.', steps: ['cut the tomato', 'wash the cucumber'], any: 1, dirty: ['cucumber'], he: 'תחתוך את העגבנייה ותשטוף את המלפפון.', es: 'Corta el tomate y lava el pepino.' },
        { say: 'Wash the potato, wash the tomato and cut the apple.', steps: ['wash the potato', 'wash the tomato', 'cut the apple'], any: 1, dirty: ['potato', 'tomato'], he: 'תשטוף את תפוח האדמה, תשטוף את העגבנייה ותחתוך את התפוח.', es: 'Lava la patata, lava el tomate y corta la manzana.' }
      ] },
    { id: 'mixcook', fixed: { prep: 'in', at: 'bowl' }, act: ['cook', 'mix', 'pour'], food: ['egg', 'milk', 'fish', 'rice', 'soup', 'potato'],
      rounds: [
        { say: 'Cook the fish, please.', steps: ['cook the fish'], he: 'תבשל את הדג, בבקשה.', es: 'Cocina el pescado, por favor.' },
        { say: 'Mix the egg, please.', steps: ['mix the egg'], he: 'תערבב את הביצה, בבקשה.', es: 'Bate el huevo, por favor.' },
        { say: 'Good! Now cook the egg.', steps: ['cook the egg'], c: 1, he: 'יופי! עכשיו תבשל את הביצה.', es: '¡Bien! Ahora cocina el huevo.' },
        { say: 'Pour the milk in the bowl.', steps: ['pour the milk in bowl'], he: 'תמזוג את החלב לקערה.', es: 'Vierte la leche en el bol.' },
        { say: 'Cook the soup. Then pour the soup in the bowl.', steps: ['cook the soup', 'pour the soup in bowl'], he: 'תבשל את המרק. אחר כך תמזוג את המרק לקערה.', es: 'Cocina la sopa. Luego vierte la sopa en el bol.' },
        { say: 'Pour the milk in the bowl. Mix the milk. Then cook the potato.', steps: ['pour the milk in bowl', 'mix the milk', 'cook the potato'], he: 'תמזוג את החלב לקערה. תערבב את החלב. אחר כך תבשל את תפוח האדמה.', es: 'Vierte la leche en el bol. Mezcla la leche. Luego cocina la patata.' }
      ] },
    { id: 'where', fixed: { act: 'put' }, food: ['cheese', 'egg', 'milk', 'banana', 'fish', 'strawberry'], prep: ['on', 'in'], at: ['bread', 'bowl', 'fridge', 'cake', 'pan'],
      rounds: [
        { say: 'Put the cheese on the bread.', steps: ['put the cheese on bread'], start: ['bread cut'], he: 'שים את הגבינה על הלחם.', es: 'Pon el queso sobre el pan.' },
        { say: 'Put the egg in the bowl.', steps: ['put the egg in bowl'], he: 'שים את הביצה בקערה.', es: 'Pon el huevo en el bol.' },
        { say: 'Put the milk in the fridge.', steps: ['put the milk in fridge'], he: 'שים את החלב במקרר.', es: 'Pon la leche en la nevera.' },
        { say: 'Now a joke! Put the fish on the fridge.', steps: ['put the fish on fridge'], he: 'עכשיו בדיחה! שים את הדג על המקרר.', es: '¡Ahora una broma! Pon el pescado encima de la nevera.' },
        { say: 'Put the fish in the pan and the egg on the bread.', steps: ['put the fish in pan', 'put the egg on bread'], any: 1, start: ['bread cut'], he: 'שים את הדג במחבת ואת הביצה על הלחם.', es: 'Pon el pescado en la sartén y el huevo sobre el pan.' },
        { say: 'Put the strawberry on the cake. Put the banana in the cake!', steps: ['put the strawberry on cake', 'put the banana in cake'], any: 1, start: ['cake cook'], he: 'שים את התות על העוגה. שים את הבננה בתוך העוגה!', es: 'Pon la fresa sobre el pastel. ¡Pon el plátano dentro del pastel!' }
      ] },
    { id: 'order', seq: ['first', 'then'], act: ['cut', 'wash', 'cook', 'put'], food: ['bread', 'cheese', 'tomato', 'apple', 'egg'], prep: ['on', 'in'], at: ['bread', 'bowl', 'plate'],
      rounds: [
        { say: 'I want a sandwich. First cut the bread. Then put the cheese on the bread.', steps: ['cut the bread', 'put the cheese on bread'], he: 'אני רוצה כריך. קודם תחתוך את הלחם. אחר כך שים את הגבינה על הלחם.', es: 'Quiero un sándwich. Primero corta el pan. Luego pon el queso sobre el pan.' },
        { say: 'First wash the apple. Then cut the apple.', steps: ['wash the apple', 'cut the apple'], dirty: ['apple'], he: 'קודם תשטוף את התפוח. אחר כך תחתוך את התפוח.', es: 'Primero lava la manzana. Luego corta la manzana.' },
        { say: 'First cut the tomato. Then put the tomato on the plate.', steps: ['cut the tomato', 'put the tomato on plate'], he: 'קודם תחתוך את העגבנייה. אחר כך שים את העגבנייה על הצלחת.', es: 'Primero corta el tomate. Luego pon el tomate en el plato.' },
        { say: 'Put the egg on the bread. But first cook the egg!', steps: ['cook the egg', 'put the egg on bread'], start: ['bread cut'], he: 'שים את הביצה על הלחם. אבל קודם תבשל את הביצה!', es: 'Pon el huevo sobre el pan. ¡Pero primero cocina el huevo!' },
        { say: 'Cut the tomato. But first wash the tomato!', steps: ['wash the tomato', 'cut the tomato'], dirty: ['tomato'], he: 'תחתוך את העגבנייה. אבל קודם תשטוף את העגבנייה!', es: 'Corta el tomate. ¡Pero primero lava el tomate!' },
        { say: 'First wash the apple. Then cut the apple. Then put the apple in the bowl.', steps: ['wash the apple', 'cut the apple', 'put the apple in bowl'], dirty: ['apple'], he: 'קודם תשטוף את התפוח. אחר כך תחתוך את התפוח. אחר כך שים את התפוח בקערה.', es: 'Primero lava la manzana. Luego corta la manzana. Luego pon la manzana en el bol.' }
      ] },
    { id: 'howmany', det: ['a', 'some', 'two', 'three'], act: ['put', 'cut'], food: ['egg', 'cookie', 'carrot', 'mushroom', 'cheese', 'bread', 'rice'], prep: ['on', 'in'], at: ['plate', 'bowl', 'pizza', 'bread'],
      rounds: [
        { say: 'Put three cookies on the plate.', steps: ['put three cookie on plate'], he: 'שים שלוש עוגיות על הצלחת.', es: 'Pon tres galletas en el plato.' },
        { say: 'Put two eggs in the bowl.', steps: ['put two egg in bowl'], he: 'שים שתי ביצים בקערה.', es: 'Pon dos huevos en el bol.' },
        { say: 'Put some rice in the bowl.', steps: ['put some rice in bowl'], he: 'שים קצת אורז בקערה.', es: 'Pon un poco de arroz en el bol.' },
        { say: 'Cut a carrot and two mushrooms.', steps: ['cut a carrot', 'cut two mushroom'], any: 1, he: 'תחתוך גזר אחד ושתי פטריות.', es: 'Corta una zanahoria y dos champiñones.' },
        { say: 'Put some cheese and three mushrooms on the pizza.', steps: ['put some cheese on pizza', 'put three mushroom on pizza'], any: 1, start: ['pizza'], he: 'שים קצת גבינה ושלוש פטריות על הפיצה.', es: 'Pon un poco de queso y tres champiñones sobre la pizza.' },
        { say: 'Put two slices of bread on the plate. Then put an egg on the bread.', steps: ['put two bread on plate', 'put a egg on bread'], he: 'שים שתי פרוסות לחם על הצלחת. אחר כך שים ביצה על הלחם.', es: 'Pon dos rebanadas de pan en el plato. Luego pon un huevo sobre el pan.' }
      ] },
    // From here on the customer never says the robot's own word: "I'm so thirsty!", "Make it warm", "in small pieces".
    { id: 'mean', other: 1, act: ['put', 'cook', 'wash', 'cut', 'open', 'eat', 'pour'], prep: ['on', 'in'], at: ['plate', 'bowl', 'fridge', 'oven'],
      rounds: [
        { say: "I'm so thirsty!", steps: ['pour|put the water|milk in bowl / put the water|milk on plate'], food: ['cheese', 'water', 'rice', 'milk', 'cookie', 'onion'], he: 'בא לי לשתות משהו!', es: '¡Tengo mucha sed!' },
        { say: 'I want a long yellow fruit.', steps: ['put the banana on|in plate|bowl'], food: ['strawberry', 'cucumber', 'cheese', 'apple', 'banana', 'fish'], he: 'אני רוצה פרי ארוך וצהוב.', es: 'Quiero una fruta larga y amarilla.' },
        { say: 'Oh no, this is so dirty! And it is too big for me. I want small pieces.', steps: ['wash the carrot', 'cut the carrot'], any: 1, dirty: ['carrot'], food: ['potato', 'tomato', 'carrot', 'cucumber', 'bread', 'lemon'], he: 'אוי, זה כל כך מלוכלך! וזה גדול מדי בשבילי. אני רוצה חתיכות קטנות.', es: '¡Ay, esto está muy sucio! Y es demasiado grande para mí. Quiero trozos pequeños.' },
        { say: 'Oh no, this is too cold! Make it warm, please.', steps: ['cook the soup'], start: ['soup'], food: ['milk', 'honey', 'soup', 'bread', 'fish'], he: 'אוי, זה קר מדי! תחמם את זה, בבקשה.', es: '¡Ay, esto está muy frío! Caliéntalo, por favor.' },
        { say: 'What is in the big cold box?', steps: ['open the fridge'], food: ['milk', 'ice cream', 'egg', 'cheese'], he: 'מה יש בתוך הקופסה הגדולה והקרה?', es: '¿Qué hay en la caja grande y fría?' },
        { say: 'The robot is hungry! It wants something sweet.', steps: ['eat the chocolate|strawberry'], food: ['onion', 'fish', 'chocolate', 'potato', 'strawberry', 'carrot'], he: 'הרובוט רעב! הוא רוצה משהו מתוק.', es: '¡El robot tiene hambre! Quiere algo dulce.' }
      ] },
    { id: 'four', listen: 1, other: 1, act: ['cut', 'wash', 'put', 'cook', 'bake', 'mix', 'pour'], prep: ['on', 'in'], at: ['pizza', 'bowl', 'plate', 'bread'],
      rounds: [
        { say: 'I want a fruit salad in the bowl! An apple and a banana, in small pieces.', any: 1, food: ['apple', 'banana', 'tomato', 'lemon', 'fish', 'strawberry'], steps: ['cut the apple', 'cut the banana', 'put the apple in bowl', 'put the banana in bowl'],
          he: 'אני רוצה סלט פירות בקערה! תפוח ובננה, בחתיכות קטנות.', es: '¡Quiero una ensalada de frutas en el bol! Una manzana y un plátano, en trozos pequeños.' },
        { say: 'I want a hot pizza with cheese and a tomato. The tomato in small pieces, please.', rank: [0, 0, 0, 1], start: ['pizza'], food: ['cheese', 'pizza', 'tomato', 'onion', 'cake', 'mushroom'], steps: ['cut the tomato', 'put the tomato on pizza', 'put the cheese on pizza', 'bake|cook the pizza'],
          he: 'אני רוצה פיצה חמה עם גבינה ועגבנייה. את העגבנייה בחתיכות קטנות, בבקשה.', es: 'Quiero una pizza caliente con queso y un tomate. El tomate en trozos pequeños, por favor.' },
        { say: 'I want a hot egg with milk. First the egg and the milk go round and round in the bowl!', rank: [0, 0, 1, 2], food: ['milk', 'water', 'egg', 'rice', 'honey', 'fish'], steps: ['put the egg in bowl', 'pour|put the milk in bowl', 'mix the egg|milk', 'cook|bake the egg|milk'],
          he: 'אני רוצה ביצה חמה עם חלב. קודם הביצה והחלב מסתובבים בקערה!', es: 'Quiero un huevo caliente con leche. ¡Primero el huevo y la leche dan vueltas en el bol!' },
        { say: 'This potato is so dirty! I want it hot, in small pieces, on the plate.', rank: [0, 0, 0, 1], dirty: ['potato'], food: ['carrot', 'potato', 'onion', 'tomato', 'cucumber', 'bread'], steps: ['wash the potato', 'cut the potato', 'cook|bake the potato', 'put the potato on plate'],
          he: 'תפוח האדמה הזה כל כך מלוכלך! אני רוצה אותו חם, בחתיכות קטנות, על הצלחת.', es: '¡Esta patata está muy sucia! La quiero caliente, en trozos pequeños, en el plato.' },
        { say: 'I want a hot sandwich! Two slices of bread, with cheese and a mushroom.', rank: [0, 0, 0, 1], food: ['mushroom', 'cheese', 'bread', 'honey', 'pizza', 'cookie'], steps: ['cut the bread', 'put the cheese on bread', 'put the mushroom on bread', 'bake|cook the bread'],
          he: 'אני רוצה כריך חם! שתי פרוסות לחם, עם גבינה ופטרייה.', es: '¡Quiero un sándwich caliente! Dos rebanadas de pan, con queso y un champiñón.' }
      ] },
    { id: 'five', listen: 1, other: 1, det: ['the', 'a', 'some', 'two', 'three'], act: ['cut', 'put', 'cook', 'bake', 'mix', 'pour', 'eat'], prep: ['on', 'in'], at: ['bowl', 'bread', 'cake', 'plate'],
      rounds: [
        { say: "Let's make a cake! Some flour, two eggs and some milk go in the bowl. Round and round! Then the cake goes in the oven.", rank: [0, 0, 0, 1, 2], food: ['egg', 'flour', 'cake', 'milk', 'water', 'rice', 'cookie'], steps: ['put|pour some flour in bowl', 'put two egg in bowl', 'pour|put some milk in bowl', 'mix the flour|egg|milk', 'bake the cake|flour|egg|milk'],
          he: 'בואו נכין עוגה! קצת קמח, שתי ביצים וקצת חלב נכנסים לקערה. מסתובבים ומסתובבים! אחר כך העוגה נכנסת לתנור.', es: '¡Vamos a hacer un pastel! Un poco de harina, dos huevos y un poco de leche van en el bol. ¡Vueltas y más vueltas! Luego el pastel va al horno.' },
        { say: 'I want a big sandwich! Slices of bread, three tomatoes, some cheese, and a cucumber in small pieces.', any: 1, food: ['tomato', 'cheese', 'bread', 'cucumber', 'carrot', 'honey'], steps: ['cut the bread', 'put three tomato on bread', 'cut a cucumber', 'put the cucumber on bread', 'put some cheese on bread'],
          he: 'אני רוצה כריך גדול! פרוסות לחם, שלוש עגבניות, קצת גבינה, ומלפפון בחתיכות קטנות.', es: '¡Quiero un sándwich grande! Rebanadas de pan, tres tomates, un poco de queso y un pepino en trozos pequeños.' },
        { say: 'I want a hot soup! Some water and two carrots in small pieces go in the bowl. Round and round! Then make it hot.', rank: [0, 0, 0, 1, 2], food: ['carrot', 'water', 'milk', 'onion', 'potato', 'lemon'], steps: ['pour|put some water in bowl', 'cut two carrot', 'put two carrot in bowl', 'mix the water|carrot', 'cook|bake the water|carrot'],
          he: 'אני רוצה מרק חם! קצת מים ושני גזרים בחתיכות קטנות נכנסים לקערה. מסתובבים ומסתובבים! אחר כך תחמם את זה.', es: '¡Quiero una sopa caliente! Un poco de agua y dos zanahorias en trozos pequeños van en el bol. ¡Vueltas y más vueltas! Luego caliéntalo.' },
        { say: 'This cake is for the robot! A fish in the cake, three bananas and some honey on the cake. Make it hot. The robot is hungry!', rank: [0, 0, 0, 1, 2], start: ['cake'], food: ['banana', 'fish', 'honey', 'cake', 'strawberry', 'chocolate'], steps: ['put a fish in cake', 'put three banana on cake', 'pour|put some honey on cake', 'bake|cook the cake', 'eat the cake'],
          he: 'העוגה הזאת בשביל הרובוט! דג בתוך העוגה, שלוש בננות וקצת דבש על העוגה. תחמם אותה. הרובוט רעב!', es: '¡Este pastel es para el robot! Un pescado dentro del pastel, tres plátanos y un poco de miel sobre el pastel. Caliéntalo. ¡El robot tiene hambre!' }
      ] }
  ]
};

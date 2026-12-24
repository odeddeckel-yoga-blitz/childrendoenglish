/* The "Sticker Album" look for the game pages (owner 12-24). Off: nothing on the page changes. ?look=sticker shows it on one
   visit. Runs in <head> before the first paint, so the page never flashes from the old look to the new one.
   Look only: no step, text, sound, count or rule of a game changes here. */
(function () {
  'use strict';
  var ON = false;
  var q = /[?&]look=(sticker|old)\b/.exec(location.search);
  if (q ? q[1] !== 'sticker' : !ON) return;
  var id = (/\/games\/([a-z-]+)/.exec(location.pathname) || [])[1] || '';
  // One page colour and three stickers per game; the stickers are words of that game, never an answer to its first question.
  var G = {
    'odd-one-out': ['coral', 'cat', 'banana', 'bus'], 'feelings': ['yellow', 'happy', 'surprised', 'sad'], 'letter-twins': ['sky', 'bag', 'dog', 'pig'],
    'read-it': ['mint', 'cat', 'bus', 'pig'], 'word-memory': ['lilac', 'apple', 'cat', 'ball'], 'opposites': ['sky', 'happy', 'sad', 'balloon'],
    'picture-bingo': ['yellow', 'pizza', 'cat', 'bus'], 'simon-says': ['mint', 'hand', 'nose', 'ear'], 'sentence-builder': ['lilac', 'dog', 'apple', 'book'],
    'shopping-list': ['mint', 'milk', 'bread', 'banana'], 'sound-pairs': ['coral', 'ship', 'bear', 'tree'], 'rhyme-time': ['sky', 'cat', 'hat', 'cake'],
    'missing-letter': ['yellow', 'apple', 'fish', 'cup'], 'beginning-sounds': ['coral', 'ball', 'sun', 'dog'], 'true-or-false': ['lilac', 'fish', 'car', 'apple'],
    'letter-drop': ['mint', 'cup', 'bed', 'fox'], 'word-zapper': ['sky', 'rocket', 'cow', 'apple'], 'category-conveyor': ['yellow', 'bee', 'pizza', 'car'], 'spelling-forge': ['coral', 'chair', 'milk', 'tree']
  }[id];
  if (!G) return;
  var h = document.documentElement;
  h.setAttribute('data-look', 'sticker'); h.setAttribute('data-page', G[0]);
  document.addEventListener('DOMContentLoaded', function () {
    var menu = document.getElementById('menu');
    if (!menu || menu.querySelector('.stk')) return;
    var box = document.createElement('div'); box.className = 'stk'; box.setAttribute('aria-hidden', 'true');
    for (var i = 1; i < 4; i++) { var im = document.createElement('img'); im.src = '/images/' + G[i] + '.webp'; im.alt = ''; im.width = 104; im.height = 104; box.appendChild(im); }
    menu.insertBefore(box, menu.firstChild);
  });
})();

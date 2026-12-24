/* The "Sticker Album" look for the game pages (owner 12-24). Off: nothing on the page changes. ?look=sticker shows it on one
   visit. Runs in <head> before the first paint, so the page never flashes from the old look to the new one.
   Look only: no step, sound or rule of a game changes here; the game's name is shown in normal letters (owner 12-24).
   SPLIT (owner 12-24, A2961): half the devices get it, by the kit's visitor arm (salt 'look', /arm-bit.js: one random number
   that stays on the device). While it runs, a counted device sends three steps once each: lk @ open | tap | lvl ~arm (a game
   page opened, Start tapped, a level finished). Nothing else about the device or the child is sent. */
(function () {
  'use strict';
  var ON = false, SPLIT = false;
  var q = /[?&]look=(sticker|old)\b/.exec(location.search), arm = null, FN = 'cde_look_fn';
  if (SPLIT && !q) {
    try { arm = window.kitArm && window.kitArm('look'); if ((arm !== 0 && arm !== 1) || !window.kitArm.stable('look')) arm = null; } catch (e) { arm = null; }
  }
  function step(s) {
    try {
      if (arm === null || !navigator.sendBeacon) return;
      var have = (localStorage.getItem(FN) || '').split(',').filter(Boolean);
      if (have.indexOf(s) >= 0) return;
      var next = have.concat(s).join(','), l = localStorage.getItem('cde_lang');
      localStorage.setItem(FN, next); if (localStorage.getItem(FN) !== next) return;
      navigator.sendBeacon('/api/land', JSON.stringify({ batch: [{ e: 'lk', i: s + '~' + arm }], l: l === 'he' || l === 'es' ? l : 'en' }));
    } catch (e) { /* never break a game for a tally */ }
  }
  window.cdeLookStep = step;
  if (arm !== null) {
    step('open');
    document.addEventListener('click', function (e) { if (e.isTrusted && e.target.closest && e.target.closest('#startBtn')) step('tap'); }, true);
  }
  if (q ? q[1] !== 'sticker' : !(ON || arm === 1)) return;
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
  h.setAttribute('data-look', 'sticker'); h.setAttribute('data-page', G[0]); h.setAttribute('data-game', id);
  // Dressed as the menu is parsed, before it is painted: added later, the stickers would push the page down.
  function dress(done) {
    var menu = document.getElementById('menu'), h1 = menu && menu.querySelector('h1');
    if (menu && !menu.querySelector('.stk')) {
      var box = document.createElement('div'); box.className = 'stk'; box.setAttribute('aria-hidden', 'true');
      for (var i = 1; i < 4; i++) { var im = document.createElement('img'); im.src = '/images/' + G[i] + '.webp'; im.alt = ''; im.width = 104; im.height = 104; box.appendChild(im); }
      menu.insertBefore(box, menu.firstChild);
    }
    if (h1 && (done || h1.nextSibling)) {
      for (var n = h1.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && /[A-Z]{2}/.test(n.nodeValue)) {
        n.nodeValue = n.nodeValue.toLowerCase().replace(/[a-z]+/g, function (w) { return w === 'or' ? w : w.charAt(0).toUpperCase() + w.slice(1); });
      }
      return true;
    }
    return false;
  }
  var mo = window.MutationObserver && new MutationObserver(function () { if (dress(false)) mo.disconnect(); });
  if (mo) mo.observe(h, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', function () { if (mo) mo.disconnect(); dress(true); });
})();

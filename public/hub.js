/* Hub pages: grade buttons, "start fresh", tap a word to hear it, the skill filter of /games/. No counting here. */
(function () {
  'use strict';
  var CLIP_V = { socks: 2, panda: 2, pizza: 2, 'a-hundred': 2, bake: 2, bear: 2, cannon: 2, cereal: 2, drawer: 2, fat: 2, igloo: 2, kite: 2, pasta: 2, pig: 2, pink: 2, scarf: 2, scissors: 2, xylophone: 2, yarn: 2, zoo: 2 }; // recorded again: a new address, as in src/data/clipVersions.js
  var d = document, h = d.documentElement;
  var forget = function (k) { try { localStorage.removeItem(k); } catch (e) { /* storage blocked: nothing was kept */ } };

  var grades = d.getElementById('grades');
  if (grades && window.CDE_HUB) grades.addEventListener('click', function (e) {
    var b = e.target.closest('.chip'); if (!b) return;
    var g = b.getAttribute('data-g');
    if (g !== (h.getAttribute('data-grade') || '')) forget('cde_fit'); // another grade is another start (games/fit.js)
    if (g) { try { localStorage.setItem('cde_grade', g); } catch (x) { /* this page only */ } } else forget('cde_grade');
    window.CDE_HUB.grade(g);
  });

  var fresh = d.getElementById('fresh');
  if (fresh) fresh.addEventListener('click', function () {
    forget('cde_played'); forget('cde_grade'); forget('cde_fit');
    h.removeAttribute('data-back');
    if (window.CDE_HUB) window.CDE_HUB.grade('');
    var t = d.querySelector('#grades .chip'); if (t) t.focus();
  });

  // one voice at a time; a second tap starts the word again
  var au = null, on = null;
  var stop = function () { if (on) on.classList.remove('on'); on = null; };
  d.addEventListener('click', function (e) {
    var w = e.target.closest && e.target.closest('.w[data-a]'); if (!w) return;
    if (au) au.pause();
    stop();
    au = new Audio('/audio/' + w.getAttribute('data-a') + '.mp3' + (CLIP_V[w.getAttribute('data-a')] ? '?v=' + CLIP_V[w.getAttribute('data-a')] : '')); on = w; w.classList.add('on');
    au.onended = au.onerror = stop;
    var p = au.play(); if (p && p.catch) p.catch(stop);
  });

  // /games/: a skill chip is a link to its part of the page; with this script it also hides the others
  var bar = d.getElementById('skillbar');
  if (bar) {
    var secs = [].slice.call(d.querySelectorAll('[data-sec]'));
    var show = function () {
      var k = (location.hash || '').slice(1), hit = secs.some(function (s) { return s.id === k; });
      secs.forEach(function (s) { s.hidden = hit && s.id !== k; });
      [].forEach.call(bar.querySelectorAll('.chip'), function (c) {
        var mine = c.getAttribute('href').split('#')[1] === (hit ? k : 'games');
        if (mine) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current');
      });
    };
    addEventListener('hashchange', show); show();
  }
})();

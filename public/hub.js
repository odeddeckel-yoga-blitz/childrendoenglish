/* Hub pages: tap a word to hear it, the skill filter of /games/. No counting here. */
(function () {
  'use strict';
  var d = document;

  // one voice at a time; a second tap starts the word again
  var au = null, on = null;
  var stop = function () { if (on) on.classList.remove('on'); on = null; };
  d.addEventListener('click', function (e) {
    var w = e.target.closest && e.target.closest('.w[data-a]'); if (!w) return;
    if (au) au.pause();
    stop();
    au = new Audio('/audio/' + w.getAttribute('data-a') + '.mp3'); on = w; w.classList.add('on');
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

/* Hub pages: grade buttons, "start fresh", tap a word to hear it, the skill filter of /games/. No counting here. */
(function () {
  'use strict';
  var CLIP_V = { socks: 2, panda: 2, pizza: 2, 'a-hundred': 2, bake: 2, bear: 2, cannon: 2, cereal: 2, drawer: 2, fat: 2, igloo: 2, kite: 2, pasta: 2, pig: 2, pink: 2, scarf: 2, scissors: 2, xylophone: 2, yarn: 2, zoo: 2, 'a-quarter-to': 2, alphabet: 2, better: 2, bird: 2, bus: 2, 'bus-stop': 2, calculator: 2, candle: 2, canoe: 2, cap: 2, cape: 2, cheese: 2, chimney: 2, chocolate: 2, choose: 2, clothes: 2, cold: 2, comb: 2, compass: 2, costume: 2, daughter: 2, dinner: 2, dirty: 2, doctor: 2, drawing: 2, drum: 2, dry: 2, duck: 2, east: 2, end: 2, fairy: 2, farm: 2, feather: 2, fence: 2, flag: 2, flat: 2, floor: 2, glacier: 2, glue: 2, grandson: 2, gray: 2, group: 2, hanukkah: 2, hard: 2, hedgehog: 2, hen: 2, 'hot-dog': 2, iron: 2, jar: 2, jeep: 2, jungle: 2, keyboard: 2, lemonade: 2, letter: 2, lollipop: 2, menorah: 2, motorcycle: 2, mouth: 2, noisemaker: 2, noon: 2, 'on-the-right': 2, oven: 2, painter: 2, pencil: 2, playground: 2, poor: 2, pupil: 2, purim: 2, quail: 2, quilt: 2, rabbit: 2, rain: 2, rich: 2, ship: 2, shoes: 2, short: 2, show: 2, singer: 2, soccer: 2, they: 2, thumb: 2, toilet: 2, tooth: 2, violin: 2, wall: 2, whale: 2, wheel: 2, windmill: 2, world: 2, writer: 2, yoga: 2, bathtub: 2, bone: 2, hockey: 2, owl: 2, towel: 2, van: 2, wood: 2, year: 2, zigzag: 2, scarlet: 2, bath: 2 }; // recorded again: a new address, as in src/data/clipVersions.js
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
    if (window.CDE_GO) window.CDE_GO.forget(); // the level reached in every game (games/go-on.js)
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

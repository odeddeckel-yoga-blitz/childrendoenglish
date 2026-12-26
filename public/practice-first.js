/* The app's page, before the app itself has loaded: a "Learn words" link (/app?practice=…) starts on the hub's cream page, not on
   the picture of the app's own first screen. src/App.jsx takes the class over (components/PracticeLook.jsx). */
(function () {
  'use strict';
  if (!/[?&]practice=[a-z]/.test(window.location.search)) return;
  var d = document, he = /[?&]lang=he/.test(window.location.search);
  d.documentElement.classList.add('practice-look');
  ['fredoka-latin'].concat(he ? ['fredoka-hebrew', 'rubik-hebrew'] : ['rubik-latin']).forEach(function (f) {
    var l = d.createElement('link'); l.rel = 'preload'; l.as = 'font'; l.type = 'font/woff2'; l.crossOrigin = ''; l.href = '/fonts/' + f + '.woff2'; d.head.appendChild(l);
  });
})();

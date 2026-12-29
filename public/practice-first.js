/* The app's page, before the app itself has loaded: what the first picture has to know (index.html, src/start.css). src/App.jsx takes
   the classes over.
   - a "Learn words" link (/app?practice=…): the practice look, not the start page (components/PracticeLook.jsx)
   - the night colours, when they were chosen or the device asks for them (utils/storage.js isDarkMode)
   - a player on this device, a Hebrew or Spanish reader, another address than /app: only the logo until the app is there, because
     the first picture is the English start page. Hebrew starts on the right. */
(function () {
  'use strict';
  var w = window, d = document, e = d.documentElement, q = w.location.search, players = false, lang = '', night = null;
  try {
    var saved = JSON.parse(localStorage.getItem('childrendoenglish-players') || 'null');
    players = !!(saved && saved.players && saved.players.length);
    night = localStorage.getItem('childrendoenglish-dark');
    lang = (players ? localStorage.getItem('cde_lang') : (JSON.parse(localStorage.getItem('childrendoenglish-stats') || 'null') || {}).uiLanguage) || '';
  } catch (x) { /* storage blocked */ }
  var asked = /[?&]lang=(he|es|ar)/.exec(q);
  if (asked) lang = asked[1];
  if (night === 'true' || (night === null && w.matchMedia && w.matchMedia('(prefers-color-scheme: dark)').matches)) e.classList.add('dark');
  if (lang === 'he') { e.dir = 'rtl'; e.lang = 'he'; }
  var practice = /[?&]practice=[a-z]/.test(q), he = lang === 'he';
  if (practice) e.classList.add('practice-look');
  else if (players || /^(he|es|ar)$/.test(lang) || !/^\/(app\/?)?$/.test(w.location.pathname || '/')) e.classList.add('wait');
  if (/^(es|he|ar)$/.test(lang)) e.classList.add('wait-nav');
  ['fredoka-latin'].concat(he ? ['fredoka-hebrew', 'rubik-hebrew'] : ['rubik-latin']).forEach(function (f) {
    var l = d.createElement('link'); l.rel = 'preload'; l.as = 'font'; l.type = 'font/woff2'; l.crossOrigin = ''; l.href = '/fonts/' + f + '.woff2'; d.head.appendChild(l);
  });
})();

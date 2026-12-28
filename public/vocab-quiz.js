/* Static vocabulary-page widget: word audio + one-question mini-quiz.
 * CSP-safe (external file, no inline JS). Answers feed the same cookieless
 * cde_learn aggregate as the app (webdriver + owner devices excluded).
 * The quiz turns a dictionary lookup into a play moment: hear the word,
 * tap the right picture, get the "play more" door to the app. */
(function () {
  'use strict';

  function excluded() {
    try {
      if (navigator.webdriver) return true;
      if (localStorage.getItem('cde_internal') === '1') return true;
    } catch (e) { /* storage unavailable — treat as a real visitor */ }
    return false;
  }
  function beacon(e, i) {
    try {
      if (excluded() || !navigator.sendBeacon || !/^[a-z0-9@_-]{1,40}$/.test(i)) return;
      navigator.sendBeacon('/api/land', JSON.stringify({ batch: [{ e: e, i: i }] }));
    } catch (err) { /* never break the page */ }
  }

  // 🔊 buttons — play the pre-rendered word audio
  var current = null;
  document.addEventListener('click', function (ev) {
    var btn = ev.target.closest('[data-say]');
    if (!btn) return;
    try {
      if (current) current.pause();
      current = new Audio(btn.getAttribute('data-say'));
      try { if (localStorage.getItem('cde_slow') === '1') { current.playbackRate = 0.75; current.preservesPitch = true; } } catch (e) { /* storage off */ }
      current.play().catch(function () {});
      btn.classList.add('say-active');
      current.onended = function () { btn.classList.remove('say-active'); };
    } catch (e) { /* ignore */ }
  });

  // Mini-quiz
  var quiz = document.querySelector('.mini-quiz');
  if (!quiz) return;
  // one word memory: load /word-mem.js (CDE_WORD + the review link) once per page, no extra tag in the page
  try {
    if (!window.CDE_WORDMEM && !document.querySelector('script[src="/word-mem.js"]')) {
      var wmS = document.createElement('script'); wmS.src = '/word-mem.js'; wmS.async = true; document.head.appendChild(wmS);
    }
  } catch (e) { /* no memory on this page — practice still works */ }
  var answer = quiz.getAttribute('data-answer');
  var solved = false, tried = false;
  // pages in the hub's look (scripts/word-page-look.mjs) also have a line of text for a wrong tap; both answers scroll into view
  var note = quiz.querySelector('.mq-note');
  function show(el) { if (note && el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }); }
  // one word memory (/word-mem.js): the first tap is this word's result, kept on this device
  function remember(ok) { if (!tried) { tried = true; if (window.CDE_WORD) window.CDE_WORD(answer, ok); } }
  quiz.addEventListener('click', function (ev) {
    var opt = ev.target.closest('.mq-opt');
    if (!opt || solved) return;
    var k = opt.getAttribute('data-k');
    if (k === answer) {
      solved = true;
      opt.classList.add('mq-right');
      quiz.querySelectorAll('.mq-opt').forEach(function (b) { if (b !== opt) b.classList.add('mq-dim'); });
      var result = quiz.querySelector('.mq-result');
      if (result) result.hidden = false;
      if (note) { note.hidden = true; show(result); }
      beacon('ans_ok', answer);
      remember(true);
    } else {
      opt.classList.add('mq-wrong');
      setTimeout(function () { opt.classList.remove('mq-wrong'); }, 600);
      if (note) { opt.classList.add('mq-no'); note.hidden = false; show(note); }
      beacon('ans_no', answer);
      remember(false);
    }
  });
})();

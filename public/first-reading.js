/* /he/first-reading/: ten short stories on one page (scripts/build-first-reading-page.mjs). CSP-safe external file.
 * Tap a word = hear that word (data-w), or its sentence when the word has no clip of its own. The button under a story
 * plays it sentence by sentence and marks the line being read. Slow = 0.75x, the same key as the other pages (cde_slow).
 * Nothing is sent from here. */
(function () {
  'use strict';
  var root = document.getElementById('first-reading');
  if (!root) return;
  var SLOW_KEY = 'cde_slow', player = null, playing = null, marked = null;
  function slowOn() { try { return localStorage.getItem(SLOW_KEY) === '1'; } catch (e) { return false; } }
  var slowBtn = root.querySelector('[data-slow]');
  slowBtn.setAttribute('aria-pressed', String(slowOn()));
  function mark(el, cls) {
    if (marked) { marked.el.classList.remove(marked.cls); marked = null; }
    if (el) { el.classList.add(cls); marked = { el: el, cls: cls }; }
  }
  function label(btn, on) { btn.querySelector('span').textContent = root.getAttribute(on ? 'data-t-stop' : 'data-t-play'); }
  function stop() {
    if (player) { player.onended = null; player.pause(); player = null; }
    if (playing) { label(playing, false); playing = null; }
    mark(null);
  }
  function play(src, onend) {
    if (player) { player.onended = null; player.pause(); }
    player = new Audio(src);
    if (slowOn()) { player.playbackRate = 0.75; player.preservesPitch = true; }
    player.onended = onend;
    var p = player.play();
    if (p && p.catch) p.catch(function () { stop(); });
  }
  function story(btn) {
    var again = playing === btn;
    stop();
    if (again) return;
    var lines = Array.prototype.slice.call(btn.parentNode.querySelectorAll('.snt')).filter(function (s) { return s.getAttribute('data-src'); });
    playing = btn; label(btn, true);
    (function next() {
      var el = lines.shift();
      if (!el) { stop(); return; }
      mark(el, 'on');
      play(el.getAttribute('data-src'), next);
    })();
  }
  root.addEventListener('click', function (ev) {
    var w = ev.target.closest('.w'), b = ev.target.closest('[data-play]');
    if (w) {
      var line = w.closest('.snt'), own = w.getAttribute('data-w'), src = own || line.getAttribute('data-src');
      stop();
      if (!src) return;
      if (own) mark(w, 'sel'); else mark(line, 'on');
      play(src, stop);
    } else if (b) story(b);
    else if (ev.target.closest('[data-slow]')) {
      var on = !slowOn();
      try { localStorage.setItem(SLOW_KEY, on ? '1' : '0'); } catch (e) { /* storage blocked */ }
      slowBtn.setAttribute('aria-pressed', String(on));
    }
  });
})();

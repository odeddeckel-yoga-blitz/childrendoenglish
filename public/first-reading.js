/* /he/first-reading/: ten short stories on one page (scripts/build-first-reading-page.mjs). CSP-safe external file.
 * Tap a word = hear that word (data-w), or its sentence when the word has no clip of its own. The button under a story
 * plays it sentence by sentence and marks the line being read. Slow = 0.75x, the same key as the other pages (cde_slow).
 * Nothing is sent from here. */
(function () {
  'use strict';
  var root = document.getElementById('first-reading');
  if (!root) return;
  var SLOW_KEY = 'cde_slow', player = null, playing = null, marked = null, slow = false;
  try { slow = localStorage.getItem(SLOW_KEY) === '1'; } catch (e) { /* storage blocked */ }
  var slowBtn = root.querySelector('[data-slow]');
  slowBtn.setAttribute('aria-pressed', String(slow));
  function pace() { player.playbackRate = slow ? 0.75 : 1; player.preservesPitch = true; }
  function mark(el, cls) {
    if (marked) { marked.el.classList.remove(marked.cls); marked = null; }
    if (el) { el.classList.add(cls); marked = { el: el, cls: cls }; }
  }
  function label(btn, on) {
    btn.querySelector('span').textContent = root.getAttribute(on ? 'data-t-stop' : 'data-t-play');
    btn.classList.toggle('playing', on); // the play sign goes while the button says stop
  }
  function quiet() { if (player) { player.onended = player.onerror = null; player.pause(); player = null; } }
  function stop() {
    quiet();
    if (playing) { label(playing, false); playing = null; }
    mark(null);
  }
  function play(src, onend) {
    quiet();
    var mine = player = new Audio(src);
    pace();
    player.onended = onend;
    // a clip that does not load ends the reading; the sound of a story that was stopped or left must not end the next one
    var fail = function () { if (player === mine) stop(); };
    player.onerror = fail;
    var p = player.play();
    if (p && p.catch) p.catch(fail);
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
    var w = ev.target.closest('.fw'), b = ev.target.closest('[data-play]');
    if (w) {
      var line = w.closest('.snt'), own = w.getAttribute('data-w'), src = own || line.getAttribute('data-src');
      stop();
      if (!src) return;
      if (own) mark(w, 'sel'); else mark(line, 'on');
      play(src, stop);
    } else if (b) story(b);
    else if (ev.target.closest('[data-slow]')) {
      slow = !slow;
      try { localStorage.setItem(SLOW_KEY, slow ? '1' : '0'); } catch (e) { /* storage blocked: this visit only */ }
      slowBtn.setAttribute('aria-pressed', String(slow));
      if (player) pace();
    }
  });
})();

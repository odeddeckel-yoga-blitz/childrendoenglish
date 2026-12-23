/* /he/tnufa-6-english/ (scripts/build-tnufa6-pages.mjs): show this device's first-try score on each practice card
 * and name the practice most worth repeating. Scores are written by public/reading.js (data-keep="t6") into
 * localStorage 'cde_t6' = { 't6-<slug>': [firstTry, total] }. Read-only here; nothing is sent. CSP-safe file. */
(function () {
  'use strict';
  var box = document.getElementById('t6-status');
  if (!box) return;
  var s;
  try { s = JSON.parse(localStorage.getItem('cde_t6') || '{}') || {}; } catch (e) { return; }
  var cards = document.querySelectorAll('[data-t6]');
  var done = 0, weak = null;
  for (var i = 0; i < cards.length; i++) {
    var c = cards[i], r = s[c.getAttribute('data-t6')];
    if (!r || !(r[1] > 0)) continue;
    done++;
    var b = c.querySelector('.t6-score');
    // LRI … PDI keeps "7/10" in order inside the Hebrew card
    if (b) { b.textContent = '⁦' + r[0] + '/' + r[1] + '⁩'; b.hidden = false; }
    var p = r[0] / r[1];
    if (p < 0.8) {
      c.classList.add('weak');
      if (!weak || p < weak.p) weak = { p: p, card: c };
    }
  }
  if (!done) return;
  box.textContent = (box.getAttribute('data-t-done') || '').replace('{n}', '⁦' + done + '⁩').replace('{total}', '⁦' + cards.length + '⁩');
  if (weak) {
    var a = document.createElement('a');
    a.className = 'cta';
    a.href = weak.card.getAttribute('href');
    a.textContent = (box.getAttribute('data-t-weak') || '').replace('{name}', weak.card.getAttribute('data-name') || '');
    box.appendChild(document.createElement('br'));
    box.appendChild(a);
  }
  box.hidden = false;
})();

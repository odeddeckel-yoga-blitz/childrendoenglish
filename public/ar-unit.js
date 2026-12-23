/* Arabic textbook-unit trial pages (/ar/units/, scripts/build-ar-units.mjs): word audio, "hear it, choose the meaning" (10 words
 * a round) and a printable 10-question check with a separate answer page. CSP-safe, stores nothing. Answers feed the same
 * cookieless totals as the other unit pages (quiz_start / quiz_done @ unit-hear, ans_ok / ans_no @ word, lang ar). */
(function () {
  'use strict';
  var src = document.getElementById('ar-unit-data');
  if (!src) return;
  var D = JSON.parse(src.textContent), T = D.t, W = D.words;
  var box = document.getElementById('ar-practice'), out = document.getElementById('ar-sheet');
  function beacon(e, i) {
    try {
      if (navigator.webdriver || localStorage.getItem('cde_internal') === '1' || !navigator.sendBeacon) return;
      navigator.sendBeacon('/api/land', JSON.stringify({ batch: [{ e: e, i: i }], l: 'ar' }));
    } catch (err) { /* never break the page */ }
  }
  var player = null;
  function say(url) { try { if (player) player.pause(); player = new Audio(url); player.play().catch(function () { /* blocked: the button is there */ }); } catch (e) { /* no audio */ } }
  document.addEventListener('click', function (ev) { var b = ev.target.closest && ev.target.closest('[data-say]'); if (b) say(b.getAttribute('data-say')); });
  function el(tag, cls, text, attrs) {
    var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text;
    for (var k in attrs || {}) n.setAttribute(k, attrs[k]);
    return n;
  }
  function btn(cls, text, fn) { var b = el('button', cls, text, { type: 'button' }); b.addEventListener('click', fn); return b; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function en(t) { return el('bdi', '', t, { lang: 'en', dir: 'ltr' }); }

  var order, pos, score;
  function start() { order = shuffle(W.filter(function (w) { return w.o.length === 3; })).slice(0, 10); pos = 0; score = 0; beacon('quiz_start', 'unit-hear'); ask(); }
  function ask() {
    var w = order[pos], answered = false;
    box.textContent = '';
    box.appendChild(el('p', 'progress', (pos + 1) + ' / ' + order.length, { dir: 'ltr' }));
    box.appendChild(btn('mode', T.hear, function () { say(w.a); }));
    box.appendChild(el('p', 'clue', T.ask));
    var opts = el('div', 'opts'), fb = el('p', 'feedback');
    shuffle([w.ar].concat(w.o)).forEach(function (o) {
      var b = btn('opt', o, function () {
        if (answered) return;
        answered = true;
        var ok = o === w.ar; if (ok) score++;
        if (w.id) beacon(ok ? 'ans_ok' : 'ans_no', w.id);
        [].forEach.call(opts.children, function (c) { c.disabled = true; if (c.textContent === w.ar) c.classList.add('ok'); });
        if (!ok) b.classList.add('no');
        fb.appendChild(document.createTextNode((ok ? T.right : T.wrong) + ' '));
        fb.appendChild(en(w.en)); fb.appendChild(document.createTextNode(' = ' + w.ar));
        var n = btn('next', T.next, function () { pos++; if (pos < order.length) ask(); else done(); });
        box.appendChild(n); n.focus();
      });
      opts.appendChild(b);
    });
    box.appendChild(opts); box.appendChild(fb);
    say(w.a);
  }
  function done() {
    beacon('quiz_done', 'unit-hear');
    box.textContent = '';
    box.appendChild(el('p', 'feedback', T.done.replace('{a}', score).replace('{b}', order.length)));
    box.appendChild(btn('next', T.again, start));
  }
  box.textContent = '';
  box.appendChild(btn('mode on', T.start, start));

  // 5 words to write in English, 5 to circle (3 choices); wrong choices come from words outside the 10.
  function sheet() {
    var seen = {}, pool = shuffle(W.filter(function (w) { if (!/^[a-z]{3,10}$/i.test(w.en) || seen[w.ar]) return false; seen[w.ar] = 1; return true; }));
    if (pool.length < 14) return;
    var ten = pool.slice(0, 10), rest = pool.slice(10);
    function page(title) { var p = el('div', 'ars-page'), h = el('h2', '', title + ' · '); h.appendChild(en(D.unit)); p.appendChild(h); out.appendChild(p); return p; }
    function row(p, i, ar) { var r = el('div', 'ars-row'); r.appendChild(el('span', '', (i + 1) + '.')); r.appendChild(el('span', 'ars-ar', ar)); p.appendChild(r); return r; }
    out.textContent = '';
    var q = page(T.sheet), k = page(T.key);
    ten.forEach(function (w, i) {
      if (i === 0) q.appendChild(el('h3', '', T.partA));
      if (i === 5) q.appendChild(el('h3', '', T.partB));
      var r = row(q, i, w.ar);
      if (i < 5) r.appendChild(el('span', 'ars-line'));
      else { var o = el('span', 'ars-opts'); shuffle([w].concat(shuffle(rest).slice(0, 2))).forEach(function (x) { o.appendChild(el('span', '', x.en)); }); r.appendChild(o); }
      row(k, i, w.ar).appendChild(el('span', 'ars-en', w.en));
    });
    beacon('sheet', 'check');
    document.body.classList.add('sheet');
    window.print();
  }
  window.addEventListener('afterprint', function () { document.body.classList.remove('sheet'); });
  document.getElementById('ar-print').addEventListener('click', sheet);
})();

/* The hub's first script (/ and /he/): it runs while the page is still being read, right after the empty "Played on this
   device" row and before the game of the day, so the row, the chosen grade and today's game are there from the first
   paint and nothing moves afterwards. Reads this device only; sends nothing. The page is complete without it. */
(function () {
  'use strict';
  var d = document, h = d.documentElement, L = window.location;
  // Addresses the app used to answer at "/" (shared word lists and quizzes, ?lang=, a topic, a review): they open the app.
  if (L.pathname === '/' && (/^#(quiz|words)\//.test(L.hash) || /[?&](lang|topic|review)=/.test(L.search))) {
    L.replace('/app' + L.search + L.hash); return;
  }
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var json = function (k) { try { return JSON.parse(get(k) || 'null'); } catch (e) { return null; } };
  var box = d.getElementById('back'), D;
  try { D = JSON.parse(box.getAttribute('data-hub')); } catch (e) { return; }

  var dayNo = function () { var n = new Date(); return Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5); };
  var grade = function (g) {
    var turn = D.day[g];
    if (turn) h.setAttribute('data-grade', g); else h.removeAttribute('data-grade');
    // a grade's game takes its turn by the date, from the cards the page brings along; without a grade the page's own pick stays
    var id = turn && turn.length ? turn[dayNo() % turn.length] : '', at = d.getElementById('day'), all = d.getElementById('days');
    var card = id && all && all.content.querySelector('[data-id="' + id + '"]');
    at.textContent = '';
    if (card) { at.appendChild(d.importNode(card, true)); h.setAttribute('data-day', id); } else h.removeAttribute('data-day');
    var b = d.querySelectorAll('#grades .chip');
    for (var i = 0; i < b.length; i++) b[i].setAttribute('aria-pressed', String(b[i].getAttribute('data-g') === (turn ? g : '')));
  };
  var saved = get('cde_grade') || '';
  grade(saved);
  window.CDE_HUB = { grade: grade };

  // Played on this device: cde_played = { <game>: { t: last time, n: times, c: topic } }, written by land-beacon.js on a
  // game page. Neutral words, no names; games of the last 30 days only (a shared computer has another child by then).
  var P = json('cde_played') || {}, now = Date.now(), byId = {}, last = [];
  D.games.forEach(function (g) { byId[g.i] = g; });
  Object.keys(P).forEach(function (id) {
    var p = P[id];
    if (byId[id] && p && p.t > 0 && now - p.t < 30 * 864e5) last.push({ g: byId[id], t: p.t, c: byId[id].t[p.c] ? p.c : '' });
  });
  last.sort(function (a, b) { return b.t - a.t; });
  // where the last game goes on (games/go-on.js): its level, and its topic (cde_played knows only a topic from the address, not one
  // chosen on the start screen)
  var GO = window.CDE_GO, was = last[0], at = was && GO ? GO.place(was.g.i, was.c, was.t) : null;
  if (at) {
    was.c = was.g.t[at.c] ? at.c : ''; was.l = at.l;
    was.q = was.g.i === 'letter-twins' ? 'track=' + at.c : was.g.i === 'word-memory' && !at.c ? 'topic=mixed' : '';
  }
  // a game not opened here yet, on the same topic when there is one, that fits the grade, the language and how the levels went
  // here (games/fit.js); of two that fit alike, the one played most
  var next = null, from = last[0];
  if (from) {
    var fresh = D.games.filter(function (g) { return !P[g.i] && (!D.day[saved] || g.g.indexOf(saved) >= 0); });
    var onTopic = from.c ? fresh.filter(function (g) { return g.t[from.c]; }) : [];
    var list = onTopic.length ? onTopic : fresh, F = window.CDE_FIT;
    var best = F ? F.pick(list, F.now(D.lang), { cur: from.g, last: last[1] && last[1].g, topic: onTopic.length > 0 }) : list[0];
    next = best ? { g: best, c: onTopic.length ? from.c : '' } : null;
  }
  var reg = json('childrendoenglish-players'), kids = reg && reg.players && reg.players.length, words = false;
  if (kids) reg.players.forEach(function (p) { var s = json('childrendoenglish-player-' + p.id); if (s && s.wordProgress && Object.keys(s.wordProgress).length) words = true; });
  if (!from && !words) return;
  // words whose day has come, for a child with a player: counted by the site's word memory (word-mem.js), on this device
  var WM = window.CDE_WORDMEM, due = words && WM ? WM.toReview() : 0;

  var tile = function (small, x) {
    var a = d.createElement('a'), g = x.g, im, sp = d.createElement('span'), s = d.createElement('small'), b = d.createElement('b');
    a.className = 'b'; a.style.setProperty('--c', g.c);
    var to = x.c ? g.t[x.c] : '/games/' + g.i + '/' + (D.lang === 'he' ? '?lang=he' : '');
    a.href = to + (x.q ? (to.indexOf('?') < 0 ? '?' : '&') + x.q : '');
    if (g.p) { im = d.createElement('img'); im.src = '/thumbs/s/' + g.p + '.webp'; im.alt = ''; im.width = 52; im.height = 52; a.appendChild(im); }
    s.innerHTML = small; // our own text from the page
    b.innerHTML = '<bdi lang="en" dir="ltr"></bdi>'; b.firstChild.textContent = g.n;
    if (x.c) b.appendChild(d.createTextNode(': ' + D.topics[x.c]));
    if (x.l) b.appendChild(d.createTextNode(', ' + D.txt.level.replace('{}', x.l)));
    sp.appendChild(s); sp.appendChild(b); a.appendChild(sp);
    return a;
  };
  // The row, most useful first: words to review today; else (or then) the last game, at its place; then one new game that fits. A child
  // with words but none for today finds the way back to them last.
  var row = d.getElementById('back-r');
  var wordTile = function (href, text) {
    var a = d.createElement('a'); a.className = 'b'; a.style.setProperty('--c', '#ffe9a3'); a.href = href;
    a.innerHTML = '<span><small>' + D.txt.myWordsP + '</small><b>' + text + '</b></span>'; // our own text from the page
    row.appendChild(a);
  };
  if (due) wordTile(WM.reviewHref(D.lang), D.txt.due.replace('{}', due));
  if (from) row.appendChild(tile(D.txt.cont, from));
  if (next) row.appendChild(tile(D.txt.tryNext, next));
  if (words && !due) wordTile('/app' + (D.lang === 'he' ? '?lang=he' : ''), D.txt.myWords);
  if (!from) d.getElementById('fresh').hidden = true; // nothing here to clear: the words belong to a player in the app
  h.setAttribute('data-back', '');
})();

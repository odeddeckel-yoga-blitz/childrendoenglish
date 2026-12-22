/* Textbook-unit page practice (/units/<book>/unit-<n>/). CSP-safe external file.
 * Two modes that work for ANY word, photo or not:
 *   hear  — play the English word, pick its Hebrew meaning (options built at
 *           page-build time with the app's collides() rule, so no two share a meaning)
 *   spell — play the English word, type it
 *   dict  — dictation (הכתבה): 10 words read one at a time, written in the
 *           notebook, then checked against the list (self-marked; no ans events)
 *   gap   — sentence engine: our example sentence with the word blanked; the
 *           Hebrew meaning is the clue, so only one English option fits
 *   build — sentence engine: tap the sentence's words in order (a wrong tile
 *           shakes and stays; first try with no slip counts as right)
 * Plus 🔊 buttons in the word table (the print button is print-btn.js).
 * Answers feed the same cookieless cde_learn aggregate as the app (ans_ok/ans_no
 * @ CDE word id when the word has one); quiz_start/quiz_done @ unit-hear|unit-spell.
 * Automation and owner devices are excluded, as everywhere else. */
(function () {
  'use strict';
  // one word memory: load /word-mem.js (CDE_WORD + the review link) once per page, no extra tag in the page
  try {
    if (!window.CDE_WORDMEM && !document.querySelector('script[src="/word-mem.js"]')) {
      var wmS = document.createElement('script'); wmS.src = '/word-mem.js'; wmS.async = true; document.head.appendChild(wmS);
    }
  } catch (e) { /* no memory on this page — practice still works */ }

  function excluded() {
    try {
      if (navigator.webdriver) return true;
      if (localStorage.getItem('cde_internal') === '1') return true;
    } catch (e) { /* storage unavailable — treat as a real visitor */ }
    return false;
  }
  // Drawn icons (sprite): own static strings only, so innerHTML is safe for them.
  function ic(n){return '<svg class="ic" aria-hidden="true" focusable="false" style="width:1.15em;height:1.15em;vertical-align:-.2em;flex:none"><use href="/icons.svg#i-'+n+'"/></svg>';}
  function beacon(e, i) {
    try {
      if (excluded() || !navigator.sendBeacon || !/^[a-z0-9@_-]{1,40}$/.test(i)) return;
      navigator.sendBeacon('/api/land', JSON.stringify({ batch: [{ e: e, i: i }], l: 'he' }));
    } catch (err) { /* never break the page */ }
  }

  var player = null;
  // R2C9: 🐢 slow playback (0.75×, pitch kept) — remembered on this device.
  var SLOW_KEY = 'cde_slow';
  function slowOn() { try { return localStorage.getItem(SLOW_KEY) === '1'; } catch (e) { return false; } }
  function say(src) {
    try {
      if (player) player.pause();
      player = new Audio(src);
      if (slowOn()) { player.playbackRate = 0.75; player.preservesPitch = true; }
      player.play().catch(function () { /* autoplay blocked — the 🔊 button is right there */ });
    } catch (e) { /* no audio support */ }
  }

  document.addEventListener('click', function (ev) {
    var s = ev.target.closest('[data-say]');
    if (s) say(s.getAttribute('data-say'));
    // R2C16: the page's word list as TSV (English<TAB>Hebrew per line) for a sheet or a flashcard tool
    var cl = ev.target.closest('[data-copy-list]');
    if (cl) {
      var d; try { d = JSON.parse(document.getElementById('unit-data').textContent); } catch (e) { d = []; }
      var tsv = d.map(function (w) { return w.en + '\t' + w.he; }).join('\n');
      var done = function () { cl.innerHTML = 'הרשימה הועתקה ' + ic('check') + ' (' + (+d.length) + ' מילים)'; beacon('sheet', 'tsv'); };
      try { navigator.clipboard.writeText(tsv).then(done, function () { window.prompt('העתיקו את הרשימה:', tsv); }); }
      catch (err) { window.prompt('העתיקו את הרשימה:', tsv); }
    }
    var c = ev.target.closest('[data-copy]');
    if (c) {
      var url = c.getAttribute('data-copy');
      var ok = function () { c.innerHTML = 'הקישור הועתק ' + ic('check'); };
      try { navigator.clipboard.writeText(url).then(ok, function () { window.prompt('העתיקו את הקישור:', url); }); }
      catch (err) { window.prompt('העתיקו את הקישור:', url); }
    }
    // [data-print] is print-btn.js's (it loads the lazy card images first).
  });

  // Band I review path (/band-1/review/): sets finished on this device, kept
  // only in this browser. The hub ticks them off; a set page records a finish.
  var PATH_KEY = 'cde_b1review';
  function pathDone() {
    try { var v = JSON.parse(localStorage.getItem(PATH_KEY) || '[]'); return Array.isArray(v) ? v : []; }
    catch (e) { return []; }
  }
  var stepCards = document.querySelectorAll('[data-step-card]');
  if (stepCards.length) {
    var done = pathDone(), n = 0;
    for (var k = 0; k < stepCards.length; k++) {
      if (done.indexOf(+stepCards[k].getAttribute('data-step-card')) >= 0) { stepCards[k].classList.add('done'); n++; }
    }
    var prog = document.getElementById('path-progress');
    if (prog && n) { prog.innerHTML = 'סיימתם ' + (+n) + ' מתוך ' + (+stepCards.length) + ' סטים ' + ic('check'); prog.hidden = false; }
  }

  // "This week in class" (RC12): the pinned unit lives only in this browser
  // (cde_class_unit = {p: path, n: name}); the app's home reads it for its card.
  var PIN_KEY = 'cde_class_unit';
  var PIN_PATH = /^\/units\/[a-z0-9-]+\/unit-\d+\/$/;
  function pinned() {
    try { var v = JSON.parse(localStorage.getItem(PIN_KEY) || 'null'); return v && PIN_PATH.test(v.p) ? v : null; }
    catch (e) { return null; }
  }
  var pinBtn = document.querySelector('[data-pin-unit]');
  function showPin(on) {
    pinBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    pinBtn.innerHTML = on ? ic('pin') + ' היחידה שלנו השבוע ' + ic('check') : ic('pin') + ' זו היחידה שלנו השבוע';
    var hint = document.querySelector('.pin-hint');
    if (hint) hint.hidden = !on;
  }
  if (pinBtn) {
    var cur = pinned();
    showPin(!!cur && cur.p === pinBtn.getAttribute('data-pin-unit'));
    pinBtn.addEventListener('click', function () {
      var p = pinBtn.getAttribute('data-pin-unit'), on = pinBtn.getAttribute('aria-pressed') !== 'true';
      try {
        if (on) localStorage.setItem(PIN_KEY, JSON.stringify({ p: p, n: pinBtn.getAttribute('data-pin-name').slice(0, 60) }));
        else localStorage.removeItem(PIN_KEY);
      } catch (e) { return; /* storage unavailable — nothing to save */ }
      showPin(on);
      beacon('wk', on ? 'pin' : 'unpin');
    });
  }
  var weekEl = document.getElementById('week-unit');
  var wk = weekEl && pinned();
  if (wk) {
    weekEl.innerHTML = ic('pin') + ' השבוע בכיתה: ';
    var a = document.createElement('a');
    a.href = wk.p; a.textContent = wk.n; a.setAttribute('dir', 'ltr');
    weekEl.appendChild(a);
    weekEl.hidden = false;
  }

  var dataEl = document.getElementById('unit-data');
  var box = document.getElementById('practice');
  var live = document.getElementById('practice-live');
  if (!dataEl || !box) return;
  var items;
  try { items = JSON.parse(dataEl.textContent); } catch (e) { return; }
  if (!items || !items.length) return;

  function shuffle(a) {
    var b = a.slice();
    for (var i = b.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = b[i]; b[i] = b[j]; b[j] = t; }
    return b;
  }
  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }
  function elh(tag, attrs, html) { var n = el(tag, attrs); n.innerHTML = html; return n; }
  function announce(msg) { if (live) live.textContent = msg; }
  // Hebrew line with English runs isolated, so punctuation doesn't jump sides:
  // parts = ['נכון! ', ['pig'], ' = חזיר'] (an array part is English).
  function mixed(node, parts) {
    node.textContent = '';
    parts.forEach(function (x) {
      if (typeof x === 'string') node.appendChild(document.createTextNode(x));
      else node.appendChild(el('bdi', { lang: 'en', dir: 'ltr' }, x[0]));
    });
    return node;
  }

  // quiz_start fires on the round's first answer, not on page load (every
  // visitor sees round 1 rendered), and audio waits for the first tap.
  var mode = 'hear', order = [], pos = 0, score = 0, tries = 0, begun = false, interacted = false;

  var DICT_N = 10, SENT_N = 10, SENT_MAX = 9;
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function wordRe(en) { return new RegExp('\\b' + esc(en) + '\\b', 'i'); }
  function usable(it) { return !!it.ex && it.ex.trim().split(/\s+/).length <= SENT_MAX && wordRe(it.en).test(it.ex); }

  // Unit pages only (A2576, owner 12-22): pick ten words of the list, and practise what is still missed. Kept on this device in
  // cde_unit_missed = { '<book>/unit-<n>': [words] }: a wrong answer adds a word, a right one takes it off. Never sent, and not
  // put in the shared word memory (CDE_WORD takes app words only). Built here, not in the page: units_* is under a read lock.
  var MISSED_KEY = 'cde_unit_missed', GROUP = 10;
  var um = /^\/units\/([a-z0-9-]+\/unit-\d+)\/$/.exec(location.pathname), unitKey = um && um[1];
  var group = 0, only = null, roundMissed = [], leftBox = null, leftN = 0;
  var groups = unitKey ? Math.ceil(items.length / GROUP) : 0;
  function missedAll() {
    try { var v = JSON.parse(localStorage.getItem(MISSED_KEY) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }
    catch (e) { return {}; }
  }
  function missedItems() {
    var v = unitKey && missedAll()[unitKey];
    return Array.isArray(v) ? items.filter(function (it) { return v.indexOf(it.en) >= 0; }) : [];
  }
  function saveMissed(words) {
    try {
      var all = missedAll();
      if (words.length) all[unitKey] = words; else delete all[unitKey];
      if (Object.keys(all).length) localStorage.setItem(MISSED_KEY, JSON.stringify(all)); else localStorage.removeItem(MISSED_KEY);
    } catch (e) { /* storage off: this round only */ }
  }
  function noteAnswer(it, ok) {
    if (!unitKey) return;
    var words = missedItems().map(function (x) { return x.en; }), at = words.indexOf(it.en);
    if (ok) { if (at >= 0) { words.splice(at, 1); saveMissed(words); } return; }
    if (roundMissed.indexOf(it) < 0) roundMissed.push(it);
    if (at < 0) { words.push(it.en); saveMissed(words); }
  }
  function pool() { return only || (group ? items.slice((group - 1) * GROUP, group * GROUP) : items); }
  function startOnly(list, from) { only = list; beacon('wk', from); start(mode); }
  function showLeft() {
    if (!leftBox) return;
    var left = missedItems(); leftN = left.length;
    leftBox.textContent = ''; leftBox.hidden = !leftN;
    if (!leftN) return;
    var go = el('button', { type: 'button', class: 'next', 'data-left': '' }, leftN === 1 ? 'נשארה מילה אחת לחזרה' : 'נשארו ' + leftN + ' מילים לחזרה');
    go.addEventListener('click', function () { interacted = true; startOnly(missedItems(), 'left'); });
    var clear = el('button', { type: 'button', class: 'slow-say', 'data-clear': '' }, 'ניקוי הרשימה');
    clear.style.margin = '.6rem auto 0'; // .slow-say pulls itself up, onto the button above
    clear.addEventListener('click', function () { saveMissed([]); only = null; showLeft(); start(mode); });
    leftBox.appendChild(go); leftBox.appendChild(document.createTextNode(' ')); leftBox.appendChild(clear);
  }
  function groupFromHash() {
    var h = /^#g(\d{1,2})$/.exec(location.hash), n = h ? +h[1] : 0; // the link carries a group number only
    return n >= 1 && n <= groups ? n : 0;
  }
  if (groups > 1) {
    var tools = el('div', { class: 'unit-tools' });
    tools.style.cssText = 'text-align:center;margin:0 0 .8rem';
    var lab = el('label', { for: 'unit-group' }, 'מתרגלים: ');
    var sel = el('select', { id: 'unit-group' });
    sel.style.cssText = 'font:inherit;min-height:44px;max-width:100%;padding:.3rem .6rem;border-radius:.6rem;border:2px solid #2563eb;background:#fff;color:#1e293b';
    sel.appendChild(el('option', { value: '0' }, 'כל ' + items.length + ' המילים'));
    for (var gi = 1; gi <= groups; gi++) {
      var from = (gi - 1) * GROUP + 1, to = Math.min(gi * GROUP, items.length);
      sel.appendChild(el('option', { value: String(gi) }, 'מילים \u2066' + from + '–' + to + '\u2069: \u2066' + items[from - 1].en + '…\u2069'));
    }
    group = groupFromHash(); sel.value = String(group);
    sel.addEventListener('change', function () {
      group = +sel.value; only = null; interacted = true;
      try { history.replaceState(history.state, '', group ? '#g' + group : location.pathname + location.search); } catch (e) { /* the link just won't remember */ }
      if (group) beacon('wk', 'group');
      start(mode);
    });
    leftBox = el('p', { class: 'unit-left' }); leftBox.hidden = true;
    tools.appendChild(lab); tools.appendChild(sel); tools.appendChild(leftBox);
    var slot = document.getElementById('unit-tools-slot'); // question first: under the question
    if (slot) slot.appendChild(tools); else box.parentNode.insertBefore(tools, box);
    showLeft();
  }

  function start(m) {
    mode = m; order = shuffle(pool()); pos = 0; score = 0; begun = false; roundMissed = [];
    // A1121/A2023 (B7, 12-19): hear and spell used to run through ALL the unit's words (35-99), so almost nobody reached
    // the end screen. Every round is now 10 words; "עוד סיבוב" reshuffles to others.
    if (m === 'dict' || m === 'hear' || m === 'spell') order = order.slice(0, DICT_N);
    if (m === 'gap' || m === 'build') {
      order = shuffle(pool().filter(usable)).slice(0, SENT_N);
      if (!order.length) order = shuffle(items.filter(usable)).slice(0, SENT_N); // no short sentence in these words
    }
    var btns = document.querySelectorAll('.mode');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-mode') === m;
      btns[i].classList.toggle('on', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    render();
  }

  function finish() {
    beacon('quiz_done', 'unit-' + mode);
    var step = +box.getAttribute('data-step');
    if (step) {
      beacon('b1r', step + '-' + mode);
      try { var d = pathDone(); if (d.indexOf(step) < 0) { d.push(step); localStorage.setItem(PATH_KEY, JSON.stringify(d)); } }
      catch (e) { /* storage unavailable — the path just won't tick */ }
    }
    box.textContent = '';
    box.appendChild(elh('p', { class: 'feedback' }, 'סיימתם! ' + (+score) + ' מתוך ' + (+order.length) + ' ' + ic('star')));
    var again = el('button', { type: 'button', class: 'next' }, 'עוד סיבוב');
    again.addEventListener('click', function () { only = null; start(mode); });
    if (unitKey && roundMissed.length) {
      var miss = roundMissed.slice();
      var redo = el('button', { type: 'button', class: 'next', 'data-redo': '' }, 'שוב, רק מה שטעיתי (\u2066' + miss.length + '\u2069)');
      redo.addEventListener('click', function () { startOnly(miss, 'redo'); });
      box.appendChild(redo); box.appendChild(document.createTextNode(' '));
    }
    showLeft();
    box.appendChild(again);
    if (window.CDE_WORDMEM) window.CDE_WORDMEM.card(box, 'unit', 'he');
    announce('סיימתם: ' + score + ' מתוך ' + order.length);
    again.focus();
  }

  function next() { pos += 1; if (pos >= order.length) (mode === 'dict' ? dictCheck : finish)(); else render(); }

  // Dictation end: the answer list to check the notebook against; the child
  // ticks what they got right, so the score is theirs (no per-word events).
  function dictCheck() {
    box.textContent = '';
    box.appendChild(el('p', { class: 'feedback' }, 'בדקו את ההכתבה: סמנו כל מילה שכתבתם נכון'));
    var list = el('ol', { class: 'dict-list' });
    order.forEach(function (it, i) {
      var li = el('li', {});
      var lab = el('label', {});
      var cb = el('input', { type: 'checkbox', id: 'dict-' + i });
      lab.appendChild(el('span', { class: 'dict-n' }, (i + 1) + '.'));
      lab.appendChild(cb);
      lab.appendChild(el('span', { lang: 'en', dir: 'ltr', class: 'dict-en' }, it.en));
      li.appendChild(lab);
      var sb = elh('button', { type: 'button', class: 'say', 'aria-label': 'השמעה: ' + it.en }, ic('volume-2'));
      sb.addEventListener('click', function () { say(it.audio); });
      li.appendChild(sb);
      list.appendChild(li);
    });
    box.appendChild(list);
    var done = el('button', { type: 'button', class: 'next' }, 'סיימתי לבדוק');
    done.addEventListener('click', function () {
      var ticks = box.querySelectorAll('.dict-list input');
      score = 0;
      for (var ti = 0; ti < ticks.length; ti++) { if (ticks[ti].checked) score += 1; noteAnswer(order[ti], ticks[ti].checked); }
      finish();
    });
    box.appendChild(done);
    announce('ההכתבה הסתיימה. בדקו את המילים ברשימה.');
  }

  function record(it, ok) {
    if (!begun) { begun = true; beacon('quiz_start', 'unit-' + mode); }
    if (ok) score += 1;
    if (it.id) beacon(ok ? 'ans_ok' : 'ans_no', it.id);
    noteAnswer(it, ok);
    // one word memory (/word-mem.js): app words only (it.id), kept on this device
    if (it.id && window.CDE_WORD) window.CDE_WORD(it.id, ok);
  }

  function render() {
    var it = order[pos];
    tries = 0;
    box.textContent = '';
    box.appendChild(el('p', { class: 'progress', dir: 'ltr' }, (pos + 1) + ' / ' + order.length));
    if (mode === 'hear' && pos === 0 && box.hasAttribute('data-first')) box.appendChild(el('p', { class: 'dict-hint' }, 'לחצו על הרמקול, שמעו את המילה ובחרו את הפירוש.'));
    // In the gap game the clue is the meaning; hearing the word would give it away.
    if (mode !== 'gap') {
      var big = elh('button', { type: 'button', class: 'big-say', 'aria-label': 'השמעת המילה' }, ic('volume-2'));
      big.addEventListener('click', function () { say(it.audio); });
      box.appendChild(big);
      var slow = elh('button', { type: 'button', class: 'slow-say', 'aria-pressed': slowOn() ? 'true' : 'false', 'aria-label': 'השמעה איטית' }, ic('turtle') + ' לאט');
      slow.addEventListener('click', function () {
        var on = !slowOn();
        try { localStorage.setItem(SLOW_KEY, on ? '1' : '0'); } catch (e) { /* storage off: this tap only */ }
        slow.setAttribute('aria-pressed', on ? 'true' : 'false');
        say(it.audio);
      });
      box.appendChild(slow);
    }
    var fb = el('p', { class: 'feedback', role: 'status' });

    if (mode === 'dict') {
      box.appendChild(elh('p', { class: 'dict-hint' }, 'כתבו את המילה במחברת. אפשר לשמוע שוב ב-' + ic('volume-2') + '.'));
      var nx = elh('button', { type: 'button', class: 'next' }, pos + 1 < order.length ? 'המילה הבאה ' + ic('arrow-left') : 'סיום ובדיקה');
      nx.addEventListener('click', function () {
        if (!begun) { begun = true; beacon('quiz_start', 'unit-dict'); }
        next();
      });
      box.appendChild(nx);
      if (interacted) nx.focus({ preventScroll: true });
    } else if (mode === 'gap') {
      var m = it.ex.match(wordRe(it.en));
      box.appendChild(el('p', { class: 'clue' }, 'השלימו את המשפט במילה שפירושה: ' + it.he));
      var sent = el('p', { class: 'sent', lang: 'en', dir: 'ltr' });
      sent.appendChild(document.createTextNode(it.ex.slice(0, m.index)));
      var blank = el('span', { class: 'blank' }, '\u00a0');
      sent.appendChild(blank);
      sent.appendChild(document.createTextNode(it.ex.slice(m.index + m[0].length)));
      box.appendChild(sent);
      // 3 other page words: a different meaning, and not already in the sentence
      var others = shuffle(items.filter(function (o) { return o.en !== it.en && o.he !== it.he && !wordRe(o.en).test(it.ex); })).slice(0, 3);
      var choices = shuffle(others.concat([it]));
      var g = el('div', { class: 'opts', lang: 'en', dir: 'ltr' });
      choices.forEach(function (c) {
        var b = el('button', { type: 'button', class: 'opt' }, c.en);
        b.addEventListener('click', function () {
          if (box.getAttribute('data-done') === '1') return;
          box.setAttribute('data-done', '1');
          var ok = c === it;
          record(it, ok);
          b.classList.add(ok ? 'ok' : 'no');
          if (!ok) for (var j = 0; j < g.children.length; j++) if (g.children[j].textContent === it.en) g.children[j].classList.add('ok');
          blank.className = ''; blank.textContent = ''; blank.appendChild(el('mark', {}, m[0]));
          mixed(fb, ok ? ['נכון! ', [it.en], ' = ' + it.he] : ['המילה היא: ', [it.en], ' (' + it.he + ')']);
          announce(fb.textContent);
          say(it.audio);
          var n = elh('button', { type: 'button', class: 'next' }, pos + 1 < order.length ? 'הבא ' + ic('arrow-left') : 'סיום');
          n.addEventListener('click', function () { box.removeAttribute('data-done'); next(); });
          box.appendChild(n);
          n.focus();
        });
        g.appendChild(b);
      });
      box.appendChild(g);
      box.appendChild(fb);
    } else if (mode === 'build') {
      var toks = it.ex.trim().split(/\s+/), got = 0, slips = 0;
      box.appendChild(mixed(el('p', { class: 'clue' }), ['בנו את המשפט עם המילה ', [it.en], ' (' + it.he + '): לחצו על המילים לפי הסדר']));
      var built = el('div', { class: 'built', lang: 'en', dir: 'ltr', 'aria-live': 'polite' });
      box.appendChild(built);
      var tiles = el('div', { class: 'tiles', lang: 'en', dir: 'ltr' });
      shuffle(toks.map(function (t, k) { return { t: t, k: k }; })).forEach(function (o) {
        var b = el('button', { type: 'button', class: 'tile' }, o.t);
        b.addEventListener('click', function () {
          if (b.disabled) return;
          if (o.t === toks[got]) {                      // same text = same word, whichever copy
            built.appendChild(el('span', {}, o.t));
            b.disabled = true; b.hidden = true;
            got += 1;
            if (got === toks.length) {
              var ok = slips === 0;
              record(it, ok);
              fb.innerHTML = ok ? 'נכון! ' + ic('party-popper') : 'יפה! המשפט שלם.';
              announce(fb.textContent + ' ' + it.ex);
              say(it.audio);
              var n = elh('button', { type: 'button', class: 'next' }, pos + 1 < order.length ? 'הבא ' + ic('arrow-left') : 'סיום');
              n.addEventListener('click', next);
              box.appendChild(n);
              n.focus();
            }
          } else {
            slips += 1;
            b.classList.add('no');
            setTimeout(function () { b.classList.remove('no'); }, 450);
            fb.textContent = 'לא זו — איזו מילה באה עכשיו?';
            announce(fb.textContent);
          }
        });
        tiles.appendChild(b);
      });
      box.appendChild(tiles);
      box.appendChild(fb);
    } else if (mode === 'hear') {
      var grid = el('div', { class: 'opts' });
      it.opts.forEach(function (o, i) {
        var b = el('button', { type: 'button', class: 'opt' }, o);
        b.addEventListener('click', function () {
          if (box.getAttribute('data-done') === '1') return;
          box.setAttribute('data-done', '1');
          var ok = i === it.ans;
          record(it, ok);
          b.classList.add(ok ? 'ok' : 'no');
          if (!ok) grid.children[it.ans].classList.add('ok');
          mixed(fb, ok ? ['נכון! ', [it.en], ' = ' + it.opts[it.ans]] : [[it.en], ' = ' + it.opts[it.ans]]);
          announce(fb.textContent);
          var n = elh('button', { type: 'button', class: 'next' }, pos + 1 < order.length ? 'הבא ' + ic('arrow-left') : 'סיום');
          n.addEventListener('click', function () { box.removeAttribute('data-done'); next(); });
          box.appendChild(n);
          n.focus();
        });
        grid.appendChild(b);
      });
      box.appendChild(grid);
      box.appendChild(fb);
    } else {
      var form = el('form', { class: 'spell', autocomplete: 'off' });
      var label = el('label', { for: 'spell-in', class: 'sr' }, 'כתבו את המילה ששמעתם');
      var input = el('input', { id: 'spell-in', type: 'text', inputmode: 'latin', autocapitalize: 'off', spellcheck: 'false', lang: 'en' });
      var go = el('button', { type: 'submit' }, 'בדיקה');
      form.appendChild(label); form.appendChild(input); form.appendChild(el('br', {})); form.appendChild(go);
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        // Letters only: phrases like "Say it again, please" shouldn't fail on a comma.
        var letters = function (s) { return s.toLowerCase().replace(/[^a-z]+/g, ' ').trim(); };
        var guess = letters(input.value);
        if (!guess) return;
        var ok = guess === letters(it.en);
        tries += 1;
        if (!ok && tries < 2) { fb.textContent = 'כמעט — נסו שוב (הקשיבו עוד פעם)'; announce(fb.textContent); input.select(); return; }
        record(it, ok);
        input.disabled = true; go.disabled = true;
        mixed(fb, ok ? ['נכון! ', [it.en]] : ['המילה היא: ', [it.en]]);
        announce(fb.textContent);
        var n = elh('button', { type: 'button', class: 'next' }, pos + 1 < order.length ? 'הבא ' + ic('arrow-left') : 'סיום');
        n.addEventListener('click', next);
        box.appendChild(n);
        n.focus();
      });
      box.appendChild(form);
      box.appendChild(fb);
      if (interacted) input.focus({ preventScroll: true });
    }
    if (interacted && mode !== 'gap' && mode !== 'build') say(it.audio);
  }

  box.addEventListener('click', function () { interacted = true; }, true);
  var modeBtns = document.querySelectorAll('.mode');
  for (var i = 0; i < modeBtns.length; i++) {
    modeBtns[i].addEventListener('click', function () { interacted = true; only = null; start(this.getAttribute('data-mode')); });
  }
  start('hear');
})();

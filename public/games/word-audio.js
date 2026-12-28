/* Recorded word audio for the games and Class Battle: plays the site's own
 * /audio/<word>.mp3 (Piper, whisper-checked; the same files as the app and the
 * unit pages) instead of the device's text-to-speech voice, which differs per
 * phone and is missing on some. Every game word has a file (checked 2026-10-29).
 * The caller's TTS runs only if the file can't load. A blocked autoplay is
 * NOT a load failure — TTS would be blocked the same way. */
(function () {
  var clip = null;
  var CLIP_V = { socks: 2, panda: 2, pizza: 2, 'a-hundred': 2, bake: 2, bear: 2, cannon: 2, cereal: 2, drawer: 2, fat: 2, igloo: 2, kite: 2, pasta: 2, pig: 2, pink: 2, scarf: 2, scissors: 2, xylophone: 2, yarn: 2, zoo: 2, 'a-quarter-to': 2, alphabet: 2, better: 2, bird: 2, bus: 2, 'bus-stop': 2, calculator: 2, candle: 2, canoe: 2, cap: 2, cape: 2, cheese: 2, chimney: 2, chocolate: 2, choose: 2, clothes: 2, cold: 2, comb: 2, compass: 2, costume: 2, daughter: 2, dinner: 2, dirty: 2, doctor: 2, drawing: 2, drum: 2, dry: 2, duck: 2, east: 2, end: 2, fairy: 2, farm: 2, feather: 2, fence: 2, flag: 2, flat: 2, floor: 2, glacier: 2, glue: 2, grandson: 2, gray: 2, group: 2, hanukkah: 2, hard: 2, hedgehog: 2, hen: 2, 'hot-dog': 2, iron: 2, jar: 2, jeep: 2, jungle: 2, keyboard: 2, lemonade: 2, letter: 2, lollipop: 2, menorah: 2, motorcycle: 2, mouth: 2, noisemaker: 2, noon: 2, 'on-the-right': 2, oven: 2, painter: 2, pencil: 2, playground: 2, poor: 2, pupil: 2, purim: 2, quail: 2, quilt: 2, rabbit: 2, rain: 2, rich: 2, ship: 2, shoes: 2, short: 2, show: 2, singer: 2, soccer: 2, they: 2, thumb: 2, toilet: 2, tooth: 2, violin: 2, wall: 2, whale: 2, wheel: 2, windmill: 2, world: 2, writer: 2, yoga: 2, bathtub: 2, bone: 2, hockey: 2, owl: 2, towel: 2, van: 2, wood: 2, year: 2, zigzag: 2, scarlet: 2, bath: 2 };   // recorded again: a new address, as in src/data/clipVersions.js
  var urlOf = function (key) { return '/audio/' + key + '.mp3' + (CLIP_V[key] ? '?v=' + CLIP_V[key] : ''); };
  var keyOf = function (text) { return String(text).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-'); };
  /* Words loaded ahead (cdePreload): on a slow line a word fetched only when it is due started up to ~1 s after the
   * word before it (Rhyme Time's pair after an answer, cold speech-sync 11-08). The same element is played later, so it
   * works with the cache off too. */
  var pre = {}, preOrder = [];
  window.cdePreload = function (words) {
    try {
      (words || []).forEach(function (w) {
        var key = keyOf(w);
        if (!key || pre[key]) return;
        var a = new Audio(urlOf(key)); a.preload = 'auto';
        pre[key] = a; preOrder.push(key);
        if (preOrder.length > 40) delete pre[preOrder.shift()];
      });
    } catch (e) {}
  };
  /* A device whose sound output hangs: a clip is loaded and "plays", but its time stays at 0 and neither an end nor an error
   * ever comes. cdeWatch(clip, giveUp) looks at one clip: after STUCK ms like that nobody waits for it any more, and for the
   * clips after it SHORT ms are enough. The time a clip needs to load does not count (a slow line is not a hanging output).
   * Every clip is still asked for, so the first one that moves brings everything back.
   * cdeNoSound(fn): fn runs when a child cannot hear this round's word: at once if that is known already. One fn at a time,
   * so a round's own replaces the one before. */
  var STUCK = 1500, SHORT = 400, STEP = 100, hangs = false, dead = null, eye = null, unheard = null;
  window.cdeWatch = function (c, giveUp) {
    var still = 0; dead = null; clearTimeout(eye);
    eye = setTimeout(function look() {
      if (c.ended || c.currentTime > 0) { hangs = false; dead = null; return; }
      if (c.error || (c.paused && c.readyState >= 3)) return;
      still = c.readyState >= 3 ? still + STEP : 0;
      if (dead !== c && still >= (hangs ? SHORT : STUCK)) {
        var first = !hangs; hangs = true; dead = c;
        if (first && unheard) unheard();
        if (giveUp) giveUp();
      }
      eye = setTimeout(look, STEP);   // it may still start: a headset that wakes up late
    }, STEP);
  };
  window.cdeNoSound = function (fn) { unheard = fn; if (hangs && fn) fn(); };
  /* src (optional): play this file instead of /audio/<word>.mp3 (True or False's sentence clips). */
  window.cdeSay = function (text, fallback, src) {
    try {
      if (clip) clip.pause();
      try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
      var key = keyOf(text), ready = !src && pre[key];
      if (ready && !ready.error) { clip = ready; try { clip.currentTime = 0; } catch (e) {} }
      else clip = new Audio(src || urlOf(key));
      var failed = false;
      var fail = function () { if (!failed) { failed = true; if (fallback) fallback(); } };
      /* a preloaded element is played again later: drop the last word's handler, or its fallback would speak it */
      if (clip.__cdeFail) clip.removeEventListener('error', clip.__cdeFail);
      clip.__cdeFail = fail;
      clip.addEventListener('error', fail, { once: true });
      var p = clip.play();
      window.cdeWatch(clip);
      /* NotAllowedError = blocked autoplay (TTS would be blocked too); AbortError = this clip was cut by the next
       * cdeSay — neither is a load failure, and a fallback there spoke the device voice over the new word (11-07). */
      if (p && p.catch) p.catch(function (e) { if (!e || (e.name !== 'NotAllowedError' && e.name !== 'AbortError')) fail(); });
    } catch (e) { if (fallback) fallback(); }
  };
  /* cb once the word (clip or TTS) has finished or cannot be heard (cdeWatch), or after capMs; at once if nothing is playing.
   * A round must not start while the last word is still playing (kit §8g; 11-07 speech-sync: on a slow line Spelling
   * Forge's reveal word ran ~330 ms into the next round). */
  /* Stop the current word now (a screen the child left must not keep talking). */
  window.cdeHush = function () {
    clearTimeout(eye);
    try { if (clip) clip.pause(); } catch (e) {}
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
  };
  window.cdeSayDone = function (capMs, cb) {
    var tts = function () { try { return !!(window.speechSynthesis && window.speechSynthesis.speaking); } catch (e) { return false; } };
    var go = function () { if (clip && dead === clip) try { clip.pause(); } catch (e) {} cb(); };   // it must not wake up over what comes next
    var playing = clip && dead !== clip && !clip.ended && !clip.error && (!clip.paused || clip.readyState < 3);
    if (!playing && !tts()) return go();
    var fired = false, poll = null, t = null;
    var done = function () { if (fired) return; fired = true; clearTimeout(t); clearInterval(poll); go(); };
    t = setTimeout(done, capMs);
    poll = setInterval(function () { if ((!clip || dead === clip || clip.ended || clip.error || (clip.paused && clip.readyState >= 3)) && !tts()) done(); }, 80);
  };
})();

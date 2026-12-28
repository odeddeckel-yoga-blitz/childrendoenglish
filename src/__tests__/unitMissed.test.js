// Unit pages: practise ten words of the list, only what I missed, and "N words left" on the next visit (public/unit-practice.js).
import { describe, it, expect, beforeEach, vi } from 'vitest';
import fs from 'node:fs';

const SRC = fs.readFileSync('public/unit-practice.js', 'utf8');
const ITEMS = Array.from({ length: 35 }, (_, i) => ({ en: `word${i}`, he: `מילה${i}`, ex: `This is word${i}.`, audio: `/audio/w${i}.mp3`, opts: [`מילה${i}`, 'א', 'ב', 'ג'], ans: 0 }));
const KEY = 'cde_unit_missed';
const $ = (s) => document.querySelector(s);
const stored = () => JSON.parse(localStorage.getItem(KEY) || 'null');
let sent;

function mount(path = '/units/jet-1/unit-1/') {
  history.replaceState(null, '', path);
  document.body.innerHTML = `<button class="mode" data-mode="hear"></button><button class="mode" data-mode="dict"></button><button class="mode" data-mode="gap"></button>
    <div id="wrap"><div id="practice"></div></div><p id="practice-live"></p><script type="application/json" id="unit-data">${JSON.stringify(ITEMS)}</script>`;
  window.Audio = vi.fn(function () { return { play: () => Promise.resolve(), pause() {} }; });
  sent = []; navigator.sendBeacon = vi.fn((u, b) => { sent.push(...JSON.parse(b).batch.map((x) => `${x.e}:${x.i}`)); return true; });
  window.CDE_WORD = vi.fn();
  new Function(SRC)();
}
// play a hear round; wrong(i) says which answers to miss; returns the words asked
function round(wrong = () => false) {
  const asked = [];
  for (let i = 0; $('#practice .opts'); i++) {
    const opts = [...document.querySelectorAll('#practice .opt')], ok = opts.findIndex((o) => /^מילה/.test(o.textContent));
    asked.push(opts[ok].textContent.replace('מילה', 'word'));
    opts[wrong(i) ? (ok + 1) % 4 : ok].click();
    $('#practice .next').click();
  }
  return asked;
}
beforeEach(() => { localStorage.clear(); mount(); });

describe('unit practice: what is still missed', () => {
  it('misses are kept on the device, a right answer takes a word off, and nothing goes to the shared word memory', () => {
    const asked = round((i) => i < 3);
    expect(Object.keys(stored())).toEqual(['jet-1/unit-1']);
    expect([...stored()['jet-1/unit-1']].sort()).toEqual(asked.slice(0, 3).sort()); // the order they are kept in does not matter
    expect($('[data-redo]').textContent).toContain('3');
    // one strong button at the end of a round, and it is the one that has the focus
    expect(document.activeElement).toBe($('[data-redo]'));
    expect([...document.querySelectorAll('#practice .next')].map((b) => !!b.style.backgroundColor)).toEqual([true, false]);
    $('[data-redo]').click();
    expect(round().sort()).toEqual(asked.slice(0, 3).sort());
    expect(stored()).toBeNull();
    expect($('[data-redo]')).toBeNull(); expect($('.unit-left').hidden).toBe(true);
    expect(window.CDE_WORD).not.toHaveBeenCalled();
  });

  it('the next visit says how many are left and practises only those; the list can be cleared', () => {
    const missed = round((i) => i < 2).slice(0, 2);
    mount();
    expect($('[data-left]').textContent).toBe('נשארו 2 מילים לחזרה');
    $('[data-left]').click();
    expect(round((i) => i === 0).sort()).toEqual([...missed].sort());
    expect($('[data-left]').textContent).toBe('נשארה מילה אחת לחזרה');
    $('[data-clear]').click();
    expect(stored()).toBeNull(); expect($('.unit-left').hidden).toBe(true);
  });

  it('dictation: the unticked words are the missed ones', () => {
    $('[data-mode="dict"]').click();
    for (let i = 0; i < 10; i++) $('#practice .next').click();
    const boxes = [...document.querySelectorAll('.dict-list input')], words = [...document.querySelectorAll('.dict-en')].map((x) => x.textContent);
    boxes.slice(1).forEach((b) => { b.checked = true; });
    $('#practice .next').click();
    expect(stored()).toEqual({ 'jet-1/unit-1': [words[0]] });
    expect($('.feedback').textContent).toContain('9 מתוך 10');
  });

  it('ten words of the list: only those are asked, and the link carries just the number', () => {
    const sel = $('#unit-group');
    expect(sel.options).toHaveLength(5);
    sel.value = '4'; sel.dispatchEvent(new Event('change'));
    expect(location.hash).toBe('#g4');
    expect(round().sort()).toEqual(['word30', 'word31', 'word32', 'word33', 'word34']);
    mount('/units/jet-1/unit-1/#g2'); expect($('#unit-group').value).toBe('2');
    for (const bad of ['#g9', '#g0', '#words-h', '#gword1']) { mount(`/units/jet-1/unit-1/${bad}`); expect($('#unit-group').value, bad).toBe('0'); }
  });

  it('counts carry no word and no unit', () => {
    $('#unit-group').value = '1'; $('#unit-group').dispatchEvent(new Event('change'));
    round((i) => i === 0); $('[data-redo]').click();
    expect(sent.filter((s) => s.startsWith('wk:'))).toEqual(['wk:group', 'wk:redo']);
    expect(sent.join()).not.toMatch(/word\d|jet/);
  });

  it('other word-set pages are unchanged; broken or blocked storage does not stop the practice', () => {
    mount('/band-1/food/'); expect($('#unit-group')).toBeNull(); round((i) => i === 0); expect(stored()).toBeNull(); expect($('[data-redo]')).toBeNull();
    for (const bad of ['{', '[]', '"x"', '{"jet-1/unit-1":5}']) { localStorage.setItem(KEY, bad); mount(); expect($('.unit-left').hidden).toBe(true); expect($('#practice .opts')).not.toBeNull(); }
  });
});

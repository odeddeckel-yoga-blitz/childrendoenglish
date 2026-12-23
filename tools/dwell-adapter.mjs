// CDE adapter for the kit's dwell check (kit test/dwell-oracle.mjs, 2026-11-29): how a child plays a CDE arcade game
// (public/games/<id>/, test hook window.XX.dbg.solveForTest / missForTest | wrongForTest, #startBtn, #nextBtn after a
// miss, #nextLevelBtn on the level card). Targets: a game id, optionally with a query: odd-one-out?lang=he.
//   node ~/projects/shared/game-kit/tools/browser-slot.mjs run --site=cde --label=dwell -- \
//     node ~/projects/shared/game-kit/test/dwell-oracle.mjs --adapter=tools/dwell-adapter.mjs --root=public \
//       --targets=odd-one-out,beginning-sounds?lang=he --views=phone,se,desktop --out=/tmp/cde-dwell
// Target `quiz` = the SPA's first lesson for a new player (the listening quiz, flow from e2e/speech-sync.spec.js); run it
// against a built app or production (--base=https://childrendoenglish.com: the runner answers every non-GET with 204).
// Profile k2: CDE's players are 5-9 and many are pre-readers (the interface may be Hebrew; the game content is English).
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const HOOK = () => { for (const k of Object.keys(window)) { if (!/^[A-Z]{2,3}$/.test(k)) continue; try { const v = window[k]; if (v && v.dbg && typeof v.dbg.solveForTest === 'function') return k } catch (e) {} } return null }
const vis = (ctx, sel) => ctx.visible(sel)
const isQuiz = (ctx) => ctx.target === 'quiz'
// SPA quiz: mark the right option from React's props (QuizOptionGrid quiz.currentWord.id) only to choose what to TAP
const QMARK = () => {
  const btns = [...document.querySelectorAll('.grid button:not([disabled])')].filter((b) => b.checkVisibility())
  if (!btns.length) return 0
  const fk = (el) => Object.keys(el).find((k) => k.startsWith('__reactFiber$'))
  let id = null
  for (let f = btns[0][fk(btns[0])]; f && id == null; f = f.return) { const q = f.memoizedProps && f.memoizedProps.quiz; if (q && q.currentWord) id = q.currentWord.id }
  for (const b of btns) { const f = b[fk(b)]; b.setAttribute('data-dw-opt', f && f.key === id ? 'right' : 'wrong') }
  return id == null ? -1 : btns.length
}
async function quizPick (ctx, kind) {
  for (let i = 0; i < 25; i++) { const n = await ctx.eval(QMARK); if (n > 0) break; if (n < 0) { ctx.notes.push('quiz: right option not found in React props'); return false } await sleep(400) }
  await ctx.answer(kind)
  return ctx.tap(`.grid button[data-dw-opt="${kind}"]`)
}

async function answer (ctx, kind, extra) {
  if (isQuiz(ctx)) return quizPick(ctx, kind)
  for (let i = 0; i < 8; i++) {
    await ctx.answer(kind, extra)
    const ok = await ctx.eval(([k, hookSrc]) => {
      const name = new Function('return (' + hookSrc + ')()')(); const g = name && window[name]; if (!g) return 'nohook'
      const f = k === 'right' ? g.dbg.solveForTest : (g.dbg.missForTest || g.dbg.wrongForTest); if (!f) return 'nofn'
      try { const r = f.call(g.dbg); return r === false ? 'notyet' : 'ok' } catch (e) { return 'err ' + String(e).slice(0, 60) }
    }, [kind, HOOK.toString()])
    if (ok === 'ok') return true
    if (ok === 'nofn' || ok === 'nohook' || ok.startsWith('err')) { ctx.notes.push(`${kind}: ${ok}`); return false }
    await sleep(500)   // between rounds / an animation: try again
  }
  return false
}

export default {
  name: 'cde',
  url: (t, base) => { if (t === 'quiz') return `${base}/`; const [id, q] = t.split('?'); return `${base}/games/${id}/index.html${q ? '?' + q : ''}` },
  profile: () => 'k2',
  ctlSel: '#app .opt, #app [data-word], .opt, #root .grid button',
  msgSel: '.fb, .feedback, .reveal, .msg, [role=status]',
  resultSel: '#nextLevelBtn, .end-card, .cde-end',
  revealSel: '#root .grid button[data-dw-opt="right"], #app .opt, #app [data-word]',   // quiz: the marked right card only
  roundKey: function () {
    const pb = document.querySelector('[role=progressbar]'); if (pb && !document.getElementById('startBtn')) return 'q:' + pb.getAttribute('aria-valuenow')
    for (const k of Object.keys(window)) { if (!/^[A-Z]{2,3}$/.test(k)) continue; let g; try { g = window[k] } catch (e) { continue }
      if (g && g.dbg && typeof g.dbg.solveForTest === 'function') { const S = g.S || {}; return [S.lvl != null ? S.lvl : S.level, S.round != null ? S.round : S.i, S.over ? 'over' : ''].join(':') } }
    return ''
  },
  init: () => { try { localStorage.setItem('childrendoenglish-analytics-consent', 'declined') } catch (e) {} },
  async start (ctx) {
    if (isQuiz(ctx)) {
      const p = ctx.page
      await p.waitForSelector('#root > *', { timeout: 20000 })
      await p.locator('button', { hasText: 'Learn vocabulary in English' }).click({ timeout: 10000 })
      await p.locator('#player-name').fill('Kid')
      await p.locator('button:has-text("Start playing")').first().click()
      const read = p.locator('text=I can read!'); if (await read.count()) await read.click()
      await sleep(800)
      await p.locator('[data-kdm-primary], button:has-text("START HERE")').first().click({ timeout: 10000 })
      await p.locator('.grid button:visible').first().waitFor({ timeout: 30000 })
      return true
    }
    await ctx.page.waitForSelector('#startBtn', { timeout: 10000 }).catch(() => {}); const ok = await ctx.tap('#startBtn'); await sleep(900)
    // a game with no rounds (word-zapper, category-conveyor: words fall on a clock) is a real-time board
    if (await ctx.eval((h) => { const n = new Function('return (' + h + ')()')(); const g = n && window[n]; return !!(g && (!g.S || g.S.round == null)) }, HOOK.toString())) await ctx.mark('realtime')
    return ok },
  right: (ctx) => answer(ctx, 'right'),
  wrong: (ctx) => answer(ctx, 'wrong'),
  async fix (ctx) {
    if (isQuiz(ctx)) { await sleep(300); return quizPick(ctx, 'right') }
    if (await vis(ctx, '#nextBtn')) { await ctx.act('next'); await ctx.tap('#nextBtn'); await sleep(900) }
    return answer(ctx, 'right')
  },
  async levelUp (ctx) {
    if (isQuiz(ctx)) {   // the rest of the lesson to its result screen
      for (let i = 0; i < 12; i++) {
        const n = await ctx.eval(() => document.querySelectorAll('.grid button:not([disabled])').length)
        if (!n) { await sleep(2000); if (!(await ctx.eval(() => document.querySelectorAll('.grid button:not([disabled])').length))) return true }
        if (!(await quizPick(ctx, 'right'))) return false
        await ctx.observe({ max: 5000 })
      }
      return true
    }
    for (let i = 0; i < 16; i++) {
      if (await vis(ctx, '#nextLevelBtn')) return true
      if (await vis(ctx, '#nextBtn')) { await ctx.act('next'); await ctx.tap('#nextBtn'); await sleep(700); continue }
      if (!(await answer(ctx, 'right'))) { ctx.notes.push('levelUp: no round to answer (an end card without #nextLevelBtn?)'); return true }
      await sleep(250)
      if (await vis(ctx, '#nextLevelBtn')) return true
      await ctx.observe({ max: 5000 })
    }
    ctx.notes.push('levelUp: no level card in 16 answers'); return false
  },
}

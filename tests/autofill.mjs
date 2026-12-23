// Autofill leads from top to bottom: every answer lands where it can be seen. Usage: node tests/autofill.mjs [width] [height]
import { chromium } from 'playwright-core'
const [w, h] = [+process.argv[2] || 390, +process.argv[3] || 844], b = await chromium.launch({ channel: 'chrome' })
let bad = 0; const ok = (v, m, x) => { console.log(v ? 'ok  ' : 'FAIL', m, x ?? ''); if (!v) bad++ }
const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: w < 500 }); p.setDefaultTimeout(9000)
const film = () => p.evaluate(async () => {
  const f = document.querySelector('main form'), ys = [], seen = new Map(), t0 = performance.now(), t = () => performance.now() - t0
  document.querySelector('main .autofill').click(); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
  while (t() < 8000 && ('filling' in f.dataset || t() < 700)) {
    ys.push(scrollY)
    for (const el of f.querySelectorAll('.control')) if (!seen.has(el) && el.getAnimations({ subtree: true }).some(a => a.playState === 'running' && a.effect.getTiming().delay > 0 && a.currentTime > a.effect.getTiming().delay)) { const r = el.getBoundingClientRect(); seen.set(el, [el.querySelector('input')?.id, r.top > 60 && r.bottom < innerHeight - 40]) }
    await new Promise(requestAnimationFrame)
  }
  return { ys, seen: [...seen.values()], jump: Math.max(0, ...ys.map((y, i) => i ? Math.abs(y - ys[i - 1]) : 0)), back: ys.some((y, i) => i && y < ys[i - 1] - 2) }
})
await p.goto('http://localhost:5190/'); await p.waitForTimeout(900)
for (const [step, next] of [['What does', 'What should'], ['What should', 'How does'], ['How does', 'Is everything']]) {
  await p.locator('main h1', { hasText: step }).waitFor(); await p.waitForTimeout(1200); const r = await film()
  ok(r.seen.every(s => s[1]), step + ': every field is on the screen when it fills', r.seen.filter(s => !s[1])); ok(!r.back && r.jump < 140, step + ': one smooth way down', Math.round(r.jump))
  await p.waitForTimeout(600); await p.locator('main .primary').last().click(); await p.locator('main h1', { hasText: next }).waitFor()
}
const q = await b.newPage({ viewport: { width: w, height: h } }); await q.goto('http://localhost:5190/'); await q.waitForTimeout(900); await q.locator('main .autofill').last().click(); await q.waitForTimeout(900)
await q.mouse.move(w / 2, h / 2); await q.mouse.wheel(0, -2000); await q.waitForTimeout(500); const y = await q.evaluate(() => scrollY); await q.waitForTimeout(1500); ok(await q.evaluate(() => scrollY) === y, 'a turn of the wheel gives the page back', y)
const c = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); await c.goto('http://localhost:5190/'); await c.waitForTimeout(600); await c.locator('main .autofill').last().click(); await c.waitForTimeout(900); ok(await c.evaluate(() => scrollY) === 0, 'with reduced motion the page stays')
console.log('BAD', bad); await b.close()

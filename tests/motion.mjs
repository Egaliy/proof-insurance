// One price at a time, a link that takes the click, and pages that do not pile up. node tests/motion.mjs [engine]
import { chromium, firefox, webkit } from 'playwright-core'
const E = process.argv[2] ?? 'chrome'; let bad = 0; const errs = [], ok = (v, m, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', m, v ? '' : JSON.stringify(x)) }
const b = E === 'webkit' ? await webkit.launch({ executablePath: process.env.WEBKIT }) : E === 'firefox' ? await firefox.launch({ executablePath: process.env.FIREFOX }) : await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); p.on('pageerror', e => errs.push(String(e))); p.setDefaultTimeout(12000)
const h = t => p.locator('main h1', { hasText: t }).waitFor(), press = async n => { await p.locator('main').getByRole('button', { name: n }).last().evaluate(e => e.click()); await p.waitForTimeout(500) }
/** Watches every frame until stop() is called. */
const film = () => p.evaluate(() => { window.film = []; window.on = true; const f = () => { const box = document.querySelector('main .price-box'), top = document.querySelector('.price-top'); window.film.push({ based: document.querySelector('main .based')?.innerText, card: box?.children[1].textContent, all: box ? [...box.children].slice(1).map(e => e.textContent) : [], top: top?.innerText.match(/£(\d+)/)?.[1], y: box ? Math.round(box.getBoundingClientRect().top + scrollY) : 0, left: document.querySelectorAll('.leaving').length }); if (window.on) requestAnimationFrame(f) }; f() })
const cut = () => p.evaluate(() => { window.on = false; return window.film })

await p.goto('http://localhost:5190/'); await p.getByRole('option', { name: 'Retail bakery' }).click(); await p.waitForTimeout(800); await press('Autofill'); await p.waitForTimeout(2600); await p.waitForFunction(() => !document.querySelector('[data-filling]'))
await film(); await press('Continue'); await p.evaluate(() => history.back()); await p.waitForTimeout(90); await p.evaluate(() => history.forward()); await p.waitForTimeout(90); await p.evaluate(() => history.back()); await p.waitForTimeout(60); await p.evaluate(() => history.forward()); await p.waitForTimeout(900)
let r = await cut(); ok(Math.max(...r.map(f => f.left)) === 1, 'only one page leaves at a time', Math.max(...r.map(f => f.left))); ok(r.at(-1).left === 0, 'and nothing is left behind'); await h('What should we cover')
for (const s of ['Continue', 'Check my answers']) { await press('Autofill'); await p.waitForTimeout(2600); await p.waitForFunction(() => !document.querySelector('[data-filling]')); await press(s) }
await film(); await press('Get my price'); await h('price is ready'); await p.waitForTimeout(900); r = await cut(); ok(r.every(f => f.all.every(t => t === '65')), 'the first price comes without other sums', [...new Set(r.flatMap(f => f.all))])

// A real mouse, from another corner each time, right into the middle of the link.
const change = p.locator('.based button')
for (const [w, ht] of [[1440, 900], [1440, 800], [1100, 800], [390, 844]]) {
  await p.setViewportSize({ width: w, height: ht }); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(400); r = []
  for (const from of [[20, 200], [w - 20, 300], [w / 2, ht - 20]]) {
    await p.mouse.move(...from); await p.waitForTimeout(500); let q = await change.boundingBox(); await p.mouse.move(q.x + q.width / 2, q.y + q.height / 2, { steps: 6 }); await p.waitForTimeout(60); const a = await change.boundingBox(); await p.waitForTimeout(400); const z = await change.boundingBox()
    q = z; await p.mouse.click(q.x + q.width / 2, q.y + q.height / 2); const open = await p.locator('.line-editor').waitFor({ timeout: 1500 }).then(() => true, () => false); r.push([open, +Math.hypot(a.x - z.x, a.y - z.y).toFixed(1)])
    if (open) { await press('Cancel'); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(700) }
  }
  ok(r.every(x => x[0]), `Change opens with a click at ${w}×${ht}`, r); ok(r.every(x => x[1] <= 1), `and stands still under the pointer at ${w}×${ht}`, r)
}
let from = '2'
for (const [w, ht] of [[1440, 900], [390, 844]]) {
  await p.setViewportSize({ width: w, height: ht }); await p.mouse.move(w / 2, 300); await p.waitForTimeout(500); const to = from === '2' ? '4' : '2', old = from === '2' ? '65' : '82', now = from === '2' ? '82' : '65'
  await p.addStyleTag({ content: '.leans { transform: none !important }' })
  await p.locator('#change-employees').evaluate(e => e.click()); await p.waitForTimeout(600); await p.locator('#employees').fill(to); await film(); await press('Save and update price'); await p.waitForTimeout(500)
  await h('new price is ready'); await p.waitForTimeout(900); r = await cut()
  const wait = r.filter(f => /Previous price, for/.test(f.based)); ok(wait.length && wait.every(f => f.card === old), `${w}: the old price stays, and says so`, wait.slice(0, 2))
  ok(r.every(f => f.all.every(t => t === old || t === now)), `${w}: no other sum on the way`, [...new Set(r.flatMap(f => f.all))])
  ok(r.every(f => !f.top || f.top === f.card || f.top === undefined), `${w}: the header and the card change together`, r.filter(f => f.top && f.top !== f.card).slice(0, 3)); const both = r.filter(f => f.all.length > 1).length; ok(both < 16, `${w}: the change is quick`, both)
  const ys = r.filter(f => f.card === now).map(f => f.y), busy = r.filter(f => f.card === old).slice(-20).map(f => f.y); ok(Math.max(...ys, ...busy) - Math.min(...ys, ...busy) <= 2, `${w}: the sum stays in its place`, [Math.min(...busy), Math.max(...busy), Math.min(...ys), Math.max(...ys)]); from = to
}
ok(!errs.length, 'no page errors', errs); console.log('BAD', bad); await b.close()

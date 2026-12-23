// Wide text, contrast, what a screen reader hears, where the focus goes, and room to press a step. node tests/a11y.mjs [engine]
import { chromium, firefox, webkit } from 'playwright-core'
const E = process.argv[2] ?? 'chrome'; let bad = 0; const errs = [], ok = (v, m, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', m, v ? '' : JSON.stringify(x)) }
const b = E === 'webkit' ? await webkit.launch({ executablePath: process.env.WEBKIT }) : E === 'firefox' ? await firefox.launch({ executablePath: process.env.FIREFOX }) : await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({ viewport: { width: 375, height: 812 } }); p.on('pageerror', e => errs.push(String(e))); p.setDefaultTimeout(12000)
const h = t => p.locator('main h1', { hasText: t }).waitFor(), press = async n => { await p.locator('main').getByRole('button', { name: n }).last().evaluate(e => e.click()); await p.waitForTimeout(500) }
const contrast = (sel, prop, on) => p.evaluate(([sel, prop, on]) => {
  const L = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4 }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2] }
  const a = L(getComputedStyle(document.querySelector(sel))[prop]), c = L(on), [x, y] = a > c ? [a, c] : [c, a]; return (x + .05) / (y + .05)
}, [sel, prop, on])
const WHITE = 'rgb(255, 255, 255)'

await p.goto('http://localhost:5190/'); await p.waitForTimeout(800)
await p.setViewportSize({ width: 1280, height: 800 }); await p.waitForTimeout(400)
let c = await contrast('.policy-name[data-empty]', 'color', WHITE); ok(c >= 3, 'the empty policy name can be read', c); await p.setViewportSize({ width: 375, height: 812 })
await p.getByRole('option', { name: 'Retail bakery' }).click(); await p.waitForTimeout(900)
c = await contrast('main form .control', 'borderTopColor', WHITE); ok(c >= 3, 'the edge of a field can be seen', c)
for (const s of ['Continue', 'Continue', 'Check my answers']) {
  if (await p.locator('main .primary[data-ready=false]').count()) { await p.waitForTimeout(500); c = await p.evaluate(() => getComputedStyle(document.querySelector('main .primary[data-ready=false]')).color); ok(c === 'rgb(95, 92, 84)', 'the words of a pale button are dark enough', c) }
  await press('Autofill'); await p.waitForTimeout(2600); await p.waitForFunction(() => !document.querySelector('[data-filling]')); await press(s)
}
await h('Is everything right')
let r = await p.evaluate(() => [...document.querySelectorAll('.progress button')].map(e => { const q = e.getBoundingClientRect(); return [q.width, q.height, document.elementFromPoint(q.x + q.width / 2, q.bottom - 3) === e, document.elementFromPoint(q.x + q.width / 2, q.top + 3) === e] })); ok(r.length > 1 && r.every(x => x[0] >= 24 && x[1] >= 24 && x[2] && x[3]), 'a step is at least 24 px to press', r)

// Every change of the hidden status line is kept.
await p.evaluate(() => { window.heard = []; new MutationObserver(() => { const t = document.querySelector('#news').textContent; if (t) window.heard.push(t) }).observe(document.querySelector('#news'), { childList: true, characterData: true, subtree: true }) })
const heard = async () => p.evaluate(() => window.heard.splice(0))
await press('Get my price'); await h('price is ready'); await p.waitForTimeout(400)
r = await heard(); ok(r.length === 1 && r[0] === 'Your price is £65 a month for 2 employees.', 'the first price is said once', r)

const edit = async n => { await p.locator('#change-employees').evaluate(e => e.click()); await p.waitForTimeout(600); await p.locator('#employees').fill(n) }
await edit('4'); await press('Save and update price'); await h('new price is ready'); await p.waitForTimeout(1500)
r = await heard(); ok(r.length === 1 && r[0] === 'Quote updated. £82 a month, up £17 from £65, because you changed the number of employees from 2 to 4. Your cover hasn’t changed.', 'the new price is said once and in full', r)
ok(await p.evaluate(() => !document.querySelector('#news').closest('[aria-live=off],[aria-hidden=true]') && document.querySelectorAll('#news').length === 1), 'the status line is always there')

// The recalculation fails, by mouse and by keyboard.
for (const how of ['mouse', 'keyboard']) {
  await p.evaluate(() => scrollTo(0, 0)); await p.getByRole('button', { name: 'Demo tools' }).click(); await p.getByText('Updated quote fails').click(); await p.keyboard.press('Escape'); await p.waitForTimeout(300)
  await edit(how === 'mouse' ? '2' : '4'); const save = p.locator('main').getByRole('button', { name: 'Save and update price' })
  if (how === 'mouse') await save.click(); else { await save.focus(); await p.keyboard.press('Enter') }
  await h('We couldn’t update your price'); await p.waitForTimeout(500)
  r = await p.evaluate(() => { const a = document.activeElement; return [a.tagName, a.textContent, document.getElementById(a.getAttribute('aria-describedby'))?.textContent] })
  ok(r[0] === 'H1' && /couldn’t update/.test(r[1]) && /^Your changes are saved/.test(r[2]), `${how}: the focus is on what happened`, r); await heard()
  await p.keyboard.press(E === 'webkit' ? 'Alt+Tab' : 'Tab'); r = await p.evaluate(() => document.activeElement.textContent); ok(r === 'Try again', `${how}: the next stop is Try again`, r)
  await p.keyboard.press('Enter'); await h('new price is ready'); await p.waitForTimeout(500); r = await heard(); ok(r.length === 1 && /^Quote updated\. £\d+ a month, (up|down) £17/.test(r[0]), `${how}: the price is said after all`, r)
}

// Wider letters, words and lines.
await p.addStyleTag({ content: '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}' })
await edit('2.5'); await p.locator('#employees').press('Enter'); await p.waitForTimeout(600)
for (const w of [320, 375, 390]) {
  await p.setViewportSize({ width: w, height: 812 }); await p.waitForTimeout(500)
  r = await p.evaluate(() => {
    const out = [], box = document.querySelector('.line-editor').getBoundingClientRect(), text = e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect() }
    for (const e of document.querySelectorAll('.line-editor :is(button, .problem, .control, .hint, label)')) { if (!e.offsetHeight) continue; const q = e.getBoundingClientRect(), t = text(e); if (q.right > box.right + 1 || q.left < box.left - 1 || t.right > Math.max(q.right, 0) + 2 || t.bottom > q.bottom + 3) out.push(e.className + ' ' + e.textContent.slice(0, 30)) }
    if (document.querySelectorAll('.line-editor .step').length !== 2) out.push('no plus')
    const top = [...document.querySelectorAll('.progress > p')].filter(e => e.offsetHeight > 2 && getComputedStyle(e).clipPath === 'none').map(e => [e.textContent, text(e)]).concat([['logo', document.querySelector('.logo-rail svg').getBoundingClientRect()]])
    top.forEach(([n, q], i) => { if (q.right > innerWidth + 1) out.push('off ' + n); for (const [m, k] of top.slice(i + 1)) if (Math.min(q.right, k.right) - Math.max(q.left, k.left) > 1 && Math.min(q.bottom, k.bottom) - Math.max(q.top, k.top) > 2) out.push(n + ' on ' + m) })
    if (document.documentElement.scrollWidth > innerWidth) out.push('scrolls sideways'); return out
  }); ok(!r.length, `wide text at ${w}: nothing is cut`, r)
}
ok(!errs.length, 'no page errors', errs); console.log('BAD', bad); await b.close()

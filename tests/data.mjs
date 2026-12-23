// Changed answers reach every place: the card, the payment, the receipt on paper. Usage: node tests/data.mjs [width]
import { chromium } from 'playwright-core'
const w = +process.argv[2] || 1280, b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage({ viewport: { width: w, height: 900 } }); p.setDefaultTimeout(9000)
let bad = 0; const ok = (v, m, x) => { console.log(v ? 'ok  ' : 'FAIL', m, x ?? ''); if (!v) bad++ }, errs = []; p.on('pageerror', e => errs.push('' + e))
const go = n => p.getByRole('button', { name: n }).first().click(), h = t => p.locator('main h1', { hasText: t }).waitFor(), calm = () => p.waitForTimeout(700)
await p.goto('http://localhost:5190/'); await go('Demo tools'); await calm()
ok(!/any team/i.test(await p.locator('body').innerText()), 'no switch for other prices')
await go('Autofill all steps'); await h('Is everything right'); await calm(); await go('Get my price'); await h('Your price is ready'); await calm()
await p.locator('.based button').click(); await calm(); await p.locator('#employees').fill('3'); await calm(); ok(!/£74\b|£888\b/.test(await p.locator('main').innerText()), 'three people get no price')
await p.locator('#employees').fill('4'); await go('Save and update'); await h('new price'); await calm()
await p.locator('#agree').click(); await go('Accept and'); await h('Pay £82'); ok(await p.locator('#cardName').inputValue() === 'Alex Morgan', 'the contact is on the card')
const due = await p.locator('.due').innerText(); ok(/£82/.test(due) && /Cover starts/.test(due) && /£984/.test(due), 'today, the start and the year stand together', due.replace(/\n+/g, ' | '))
await calm(); await p.goBack(); await h('price'); await calm(); await p.locator('#change-contact').click(); await calm(); await p.locator('#contactName').fill('Jamie Harper'); await go('Save'); await h('price'); await calm()
ok(!await p.locator('#agree').isChecked(), 'it has to be accepted again'); await p.locator('#agree').click(); await go('Accept and'); await h('Pay £82'); ok(await p.locator('#cardName').inputValue() === 'Jamie Harper', 'the card follows the contact')
await calm(); await p.locator('#cardName').fill('Sam Lee'); await p.reload(); await h('Pay £82'); await calm(); await p.goBack(); await h('price'); await calm(); await p.locator('#change-businessName').click(); await calm(); await p.locator('#businessName').fill('Maple Kitchen'); await go('Save'); await h('price'); await calm()
await p.locator('#agree').click(); await go('Accept and'); await h('Pay £82'); ok(await p.locator('#cardName').inputValue() === 'Sam Lee', 'a name typed by hand stays'); await calm()
await go('Autofill'); await p.waitForTimeout(2200); await go(/^Pay £82/); await h('covered'); await calm()
await p.emulateMedia({ media: 'print' }); const paper = await p.locator('body').innerText()
ok(['Maple Kitchen', 'DEMO-MK-001', 'This is a demo', '£984', 'Stock spoilage'].every(t => paper.includes(t)), 'the printed receipt says whose it is and that it is a demo')
if (process.env.SHOTS) { await p.setViewportSize({ width: 794, height: 1123 }); await p.screenshot({ path: process.env.SHOTS + '/paper.png' }); await p.pdf?.({ path: process.env.SHOTS + '/paper.pdf', format: 'A4', printBackground: true }).then(() => 0, () => 0) }
{ const q = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }); await q.goto('http://localhost:5190/'); await q.waitForTimeout(900); const r = await q.locator('main .autofill').last().boundingBox(), at = [r.x + r.width / 2, r.y + r.height / 2]
  await q.mouse.click(...at); await q.waitForTimeout(150); await q.mouse.click(...at); await q.waitForTimeout(700); ok(/What does your business/.test(await q.locator('main h1').last().innerText()), 'a double press on Autofill does not go on to the next step'); await q.locator('main .primary').last().click(); await q.locator('main h1', { hasText: 'What should we cover' }).waitFor(); await q.close() }
ok(!errs.length, 'no page errors', errs.join().slice(0, 300)); console.log('BAD', bad); await b.close()

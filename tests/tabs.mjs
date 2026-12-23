// Two tabs of one browser follow each other and never argue. Usage: node tests/tabs.mjs
import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome' }), URL = 'http://localhost:5190/'
let bad = 0; const ok = (v, m, x) => { console.log(v ? 'ok  ' : 'FAIL', m, x ?? ''); if (!v) bad++ }
// How often a page hears from the other tab in one second. A quiet pair hears nothing.
const noise = p => p.evaluate(() => new Promise(r => { let n = 0; const f = () => n++; addEventListener('storage', f); setTimeout(() => { removeEventListener('storage', f); r(n) }, 1000) }))
const field = p => p.locator('#trade').inputValue()
for (const old of [false, true]) {
  const c = await b.newContext({ viewport: { width: 1280, height: 800 } }), one = await c.newPage(), name = old ? 'next to a tab with an older version' : 'two tabs'
  one.setDefaultTimeout(8000); await one.goto(URL); await one.waitForTimeout(700)
  const two = await c.newPage()
  if (old) { // An older version writes back everything it hears, with a field of its own.
    await two.goto(URL + 'system.html'); await two.evaluate(() => addEventListener('storage', e => { if (e.newValue) localStorage.setItem(e.key, JSON.stringify({ ...JSON.parse(e.newValue), anyTeam: false, z: Math.random() })) }))
  } else { await two.goto(URL); await two.waitForTimeout(700) }
  await one.bringToFront(); await one.getByRole('option', { name: 'Café' }).click(); await one.waitForTimeout(900)
  if (!old) ok(await field(two) === 'Café', name + ': the other tab follows')
  await one.locator('.clear').click(); await one.waitForTimeout(500); ok(await field(one) === '', name + ': the cross removes the activity', await field(one))
  await one.getByRole('option', { name: 'Florist' }).click(); await one.waitForTimeout(900)
  await one.locator('#businessName').pressSequentially('Willow Lane Flowers', { delay: 4 }); await one.waitForTimeout(700)
  ok(await one.locator('#businessName').inputValue() === 'Willow Lane Flowers', name + ': quick typing stays', await one.locator('#businessName').inputValue())
  const n = await noise(one); ok(n === 0, name + ': then it is quiet', n)
  if (!old) { ok(await two.locator('#businessName').inputValue() === 'Willow Lane Flowers', name + ': both show the same'); await two.bringToFront(); await two.locator('.clear').click(); await two.waitForTimeout(500); ok(await field(one) === '' && await field(two) === '', name + ': a change goes the other way too') }
  await c.close()
}
console.log('BAD', bad); await b.close()

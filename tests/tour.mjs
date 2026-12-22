// The presentation page: its parts work, and every moment opens in the quote. Usage: node tests/tour.mjs [width]
import { chromium } from 'playwright-core'
const w=+process.argv[2]||1440, S=process.env.SHOTS, U='http://localhost:5190/', b=await chromium.launch({channel:'chrome'}), c=await b.newContext({viewport:{width:w,height:w<600?844:900}}), p=await c.newPage(); p.setDefaultTimeout(9000)
let bad=0; const ok=(v,m,x)=>{console.log(v?'ok  ':'FAIL',m,x??'');if(!v)bad++}, errs=[], listen=q=>{q.on('pageerror',e=>errs.push(''+e)); q.on('console',m=>m.type()==='error'&&errs.push(m.text()))}; listen(p)
await p.goto(U+'tour.html'); await p.waitForTimeout(700); ok(await p.evaluate(()=>scrollY)===0,'it opens at the top'); ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'nothing sticks out at the side')
const T=n=>p.getByRole('button',{name:n,exact:true}), at=i=>p.evaluate(i=>document.getElementById(i).scrollIntoView({behavior:'instant'}),i)
ok(await p.evaluate(()=>{const i=[...document.querySelectorAll('[id]')].map(e=>e.id);return i.length===new Set(i).size}),'every id is there once')
await at('paper'); await T('Bo').click(); await p.waitForTimeout(700); ok((await p.locator('.policy-name .sr').innerText())==='Bo','the policy writes the name')
await at('jokes'); await T('£200,000,000').click(); await p.waitForTimeout(500); ok((await p.locator('blockquote').innerText()).includes('buy the insurer'),'a huge turnover gets its joke')
await at('price'); await T('2').click(); ok((await p.locator('.t-sum .amount .sr').innerText())==='£65','2 people cost £65'); await T('4').click(); ok((await p.locator('.t-sum .amount .sr').innerText())==='£82','4 people cost £82')
await at('buttons'); await p.locator('.t-buttons .flip').first().click(); ok(await p.locator('.t-buttons .primary').first().getAttribute('data-ready')==='true','the button wakes up')
await at('typing'); await T('hairdreser').click(); await p.waitForTimeout(1300); ok((await p.locator('#trade-list').innerText()).includes('Hair'),'a misspelled business is found'); await T('alex@gmial.com').click(); await p.locator('.typo').waitFor(); ok(true,'a wrong email is noticed')
await at('check'); await p.locator('.t-check li button').first().click(); ok(!(await p.locator('.t-check').getAttribute('data-good')),'one wrong digit breaks the sum'); await T('Put it back').click(); ok(await p.locator('.t-total').innerText()==='80','and it is put back')
await at('pay'); await p.locator('.t-answer .primary').click(); await p.getByText('The bank refused this card').waitFor(); ok(true,'the bank refuses'); await p.locator('.try button').first().click(); await p.waitForTimeout(400); await p.locator('.t-answer .primary').click(); await p.getByText('Paid. That was').waitFor(); ok(true,'a good card pays')
await at('keys'); await p.locator('#t-amount').focus(); await p.keyboard.press('ArrowUp'); await p.keyboard.press('Shift+ArrowUp'); ok((await p.locator('#t-amount').inputValue()).replace(/\D/g,'')==='26000','arrow and Shift with arrow',await p.locator('#t-amount').inputValue())
const WANT=['What does your business do','Working out your price','','Your price is ready','Your price is ready','','Your new price is ready','Pay £82','Pay £82','Pay £82','is covered','is covered'], SAY={2:'could not',5:'could not',7:'refused this card',8:'security code does not match',9:'did not go through'}
const links=p.locator('.t-scenes a'); ok(await links.count()===12,'twelve moments')
for(let i=0;i<12;i++){ const [q]=await Promise.all([c.waitForEvent('page'),links.nth(i).click()]); listen(q); q.setDefaultTimeout(9000)
  try{ if(SAY[i]) await q.locator('main',{hasText:new RegExp(SAY[i],'i')}).waitFor(); else await q.locator('main h1',{hasText:WANT[i]}).waitFor(); ok(true,'opens: '+await links.nth(i).locator('strong').innerText()) }catch{ ok(false,'opens: '+await links.nth(i).locator('strong').innerText(),await q.locator('main').innerText().catch(()=>'')) }
  if(i===4) ok(await q.locator('#employees').inputValue()==='4','with 4 typed and not saved'); if(i>9){const s=await q.evaluate(()=>JSON.parse(localStorage['proof-demo-v2'])); ok(s.charges.length===1&&s.charges[0].amount===82,'one payment of £82')}
  await q.close() }
ok(!errs.length,'no page errors',[...new Set(errs)].join().slice(0,400)); console.log('BAD',bad); await b.close()

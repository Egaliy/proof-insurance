import { fake } from './fake.mjs'
// Clicks through the whole journey. Needs the dev server and Chrome.
// node tests/journey.mjs [width] [height] [name] [reduce]. SHOTS=folder saves screenshots. NOSCENE=1 runs it without the picture.
import { chromium, webkit } from 'playwright-core'
const [,, W='1440', H='900', tag='d', rm=''] = process.argv
const S=process.env.SHOTS && process.env.SHOTS.replace(/\/?$/,'/')
const b = process.env.WEBKIT ? await webkit.launch({ executablePath:process.env.WEBKIT }) : await chromium.launch({ channel:'chrome' })
const ctx = await b.newContext({ viewport:{width:+W,height:+H}, reducedMotion: rm?'reduce':'no-preference', hasTouch:+W<500 })
const p = await ctx.newPage(); p.setDefaultTimeout(9000)
if(process.env.NOSCENE) await p.route('**/look/Scene.tsx*',r=>r.fulfill({contentType:'text/javascript',body:'export default () => null'}))
const errs=[]; p.on('console',m=>['error','warning'].includes(m.type())&&errs.push(m.text())); p.on('pageerror',e=>errs.push(String(e)))
let n=0, bad=0, s0
const shot=async(name,full)=>{ await p.waitForTimeout(rm||!S?60:(/activity-filled|cover|edit4$|quote82$|done$|questions$|quote65$/.test(name)?2500:500)); if(S) await p.screenshot({path:`${S}${tag}-${String(++n).padStart(2,'0')}-${name}.png`,fullPage:!!full}); const o=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth); if(o>0){bad++;console.log('OVERFLOW',name,o)}
  const cut=await p.evaluate(()=>[...document.querySelectorAll('main button, main input:not([type=range]), main .card')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>innerWidth+1||r.left<-1)}).map(e=>e.innerText||e.id)); if(cut.length){bad++;console.log('CUT OFF',name,cut.join('|'))}
  // The blur belongs to the top and bottom edges. It must never cover the page itself.
  const tall=await p.evaluate(()=>Math.max(0,...[...document.querySelectorAll('.blur')].map(e=>e.getBoundingClientRect().height))); if(tall>200){bad++;console.log('BLUR COVERS',name,tall)} }
const ok=(c,m)=>{ console.log(c?'ok  ':'FAIL',m); if(!c)bad++ }
const h=()=>p.locator('main h1').innerText()
const waitH=async t=>{ await p.waitForFunction(t=>[...document.querySelectorAll('main h1, .hero > .amount .sr')].some(e=>e.textContent.replace(/\s+/g,' ').includes(t)),t,{timeout:9000}) }
const st=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('proof-demo-v2')))
const btn=t=>p.locator('main').getByRole('button',{name:t})
const tool=async f=>{ await p.getByRole('button',{name:'Demo tools'}).click(); await f(); if(await p.locator('#demo-panel').count()) await p.keyboard.press('Escape') }
const fail=l=>tool(()=>p.locator('.flip',{hasText:l}).click())
// Autofill moves focus to the main button one frame later. Wait for it, or the script types faster than any person could.
const fill=async()=>{ await btn('Autofill').click(); await p.waitForFunction(()=>document.activeElement?.classList.contains('primary')) }
await fake(p)
await p.goto('http://localhost:5190/'); await shot('activity')
await btn('Continue').click(); ok(await p.locator('.problem').count()===1,'step 1 empty shows an error')
await p.waitForTimeout(700); ok(await p.evaluate(()=>document.activeElement.name)==='trade','focus on first problem'); await shot('activity-errors')
await p.getByRole('option',{name:'Retail bakery'}).click(); await p.getByLabel('Business name').waitFor(); ok(await btn('Continue').getAttribute('data-ready')==='false'&&await p.locator('.problem').count()===0,'the first answer opens the details on the same page, no errors yet'); await shot('activity-filled')
ok(await p.locator('.progress button').count()===0,'later steps are not links')
ok(await p.locator('[data-card]').count()===2,'one new card at a time'); await p.getByLabel('Business name').fill('Willow Bakery'); await p.getByLabel('Postcode').fill('bristol'); await p.getByLabel('Town').click()
ok(await p.locator('.problem').count()===1,'blur shows the postcode error'); await p.keyboard.press('Escape'); await btn('Continue').click(); ok(await p.locator('.problem').count()===3&&await p.getByLabel('Business name').inputValue()==='Willow Bakery','Continue shows the rest of this card, other entries kept'); ok(await p.getByLabel('Email').count()===0,'the next card waits'); await shot('details-errors')
await fill(); ok(await p.locator('.progress button').count()===1,'the next step is a link once this one is ready'); await p.reload(); await waitH('What does'); ok(await p.getByLabel('Email').inputValue()==='alex@willowbakery.example','reload keeps typed answers'); await shot('resumed')
await btn('Continue').click(); await waitH('What should we cover'); ok(await p.evaluate(()=>document.activeElement.tagName)==='H1','focus moves to heading'); ok(await p.locator('.covers :checked').count()===2,'both covers are chosen already'); for(const t of ['Public liability','Business equipment']) await p.locator('main').getByText(t,{exact:true}).click(); await btn('Continue').click(); ok(await p.locator('.problem').count()===1,'no cover chosen: error'); await p.locator('main').getByText('Public liability',{exact:true}).click()
await p.locator('main').getByText('Business equipment',{exact:true}).click(); await shot('cover',1)
await btn('Continue').click(); await waitH('A few more'); await btn('Continue').click(); await p.getByLabel('Employees',{exact:true}).waitFor(); await btn('Continue').click(); await p.getByText('Past insurance claims').waitFor(); await btn('Continue').click(); ok(await p.locator('.problem').count()===1,'only past claims are left to answer')
await fill(); for(const [v,t] of [['','how many'],['-2','negative'],['2.5','whole number']]){ await p.getByLabel('Employees',{exact:true}).fill(v); await btn('Continue').click(); const x=await p.locator('#employees-note').innerText(); ok(x.includes(t)&&await p.getByLabel('Employees',{exact:true}).inputValue()===v,`count "${v}": ${x.trim().replace(/\n/g,' ')}`) }
await p.getByLabel('Employees',{exact:true}).fill('15'); await shot('questions-15'); await p.getByLabel('Employees',{exact:true}).fill('2'); await shot('questions',1)
await p.goBack(); await waitH('What should we cover'); ok(await p.locator('.covers :checked').count()===2,'browser back keeps cover'); 
await p.reload(); await waitH('A few more'); ok(await p.getByLabel('Employees',{exact:true}).inputValue()==='2','reload returns to next unfinished step')
await p.getByLabel('Employees',{exact:true}).fill('15'); await btn('Continue').click(); await waitH('Check your'); await btn('Get my price').click(); await waitH('We cannot price'); s0=await st(); ok(s0.quotes.length===0&&s0.answers.employees==='15','15 employees: taken, kept, no invented price'); await shot('noprice'); await btn('Use 2').click(); await waitH('Now we can'); await p.goBack(); await waitH('Check your'); ok((await p.locator('main').innerText()).includes('Retail bakery selling bread, cakes and pastries'),'activity text in full on check'); await shot('check',1)
await btn('Edit your business').click(); await waitH('What does'); await btn('Save and go back').click(); await waitH('Check your')
await fail('Fail the next quote'); await btn('Get my price').click(); await p.waitForTimeout(1500); await shot('rating'); await waitH('could not get'); ok((await st()).quotes.length===0,'failed quote: none made'); await shot('quote-failed')
await btn('Try again').dblclick(); await p.waitForTimeout(900); await p.goBack(); await p.waitForTimeout(200); ok((await h()).includes('Working out'),'back while rating stays'); await p.reload(); await waitH('£65'); await p.waitForTimeout(300); { const q=(await st()).quotes.length; ok(q===1,'double click + reload: one quote, found '+q) }; ok((await p.locator('main').innerText()).includes('Retail bakery selling bread, cakes and pastries'),'activity text in full on quote'); await shot('quote65',1); await shot('quote65-view')
await btn('Change number of employees').click(); await waitH('Change your'); await p.getByLabel('Employees',{exact:true}).fill('-4'); await btn('Save and update').click(); ok(await p.locator('.problem.error').count()===1,'edit: negative blocked'); await p.getByLabel('Employees',{exact:true}).fill('4'); await shot('edit4'); await shot('edit4-full',1)
await btn('Cancel').click(); await waitH('£65'); let s=await st(); ok(s.answers.employees==='2'&&s.quotes.length===1,'cancel: still 2 and £65')
await p.goBack(); await waitH('Change your'); ok(await p.getByLabel('Employees',{exact:true}).inputValue()==='2','back opens edit with saved 2'); await p.getByLabel('Employees',{exact:true}).fill('4'); ok((await p.locator('.app').innerText()).includes('until you save'),'price line says the old price holds until saving'); 
await fail('Fail the next price update'); await p.getByLabel('Employees',{exact:true}).fill('4'); await p.keyboard.press('Enter'); await waitH('could not update'); ok(await btn('Continue').count()===0,'recalc failed: no checkout'); await shot('recalc-failed')
await p.reload(); await waitH('could not update'); s=await st(); ok(s.answers.employees==='4','count kept after reload')
await btn('Try again').click(); await p.waitForTimeout(400); await shot('recalculating'); await waitH('£82'); await p.waitForTimeout(0); await shot('quote82'); await shot('quote82-full',1); ok((await p.locator('.reason').innerText()).includes('from 2 to 4'),'reason shown')
await btn('Continue').click(); await waitH('Review and'); await btn('Accept and').click(); ok(await p.locator('.problem').count()===1,'must tick to accept'); await p.locator('.agree').click(); await shot('accept',1); await btn('Accept and').click(); await waitH('Pay £82')
await p.goBack(); await waitH('Review and'); await btn('Edit your answers').click(); await waitH('Change your'); await p.getByLabel('Employees',{exact:true}).fill('2'); await btn('Save and').click(); await waitH('£65'); s=await st(); ok(s.acceptedId===null,'later edit cancels acceptance')
await btn('Change number').click(); await p.getByLabel('Employees',{exact:true}).fill('4'); await btn('Save and').click(); await waitH('£82'); await btn('Continue').click(); await waitH('Review and'); ok(!(await p.locator('.agree input').isChecked()),'must accept again'); await p.locator('.agree').click(); await btn('Accept and').click(); await waitH('Pay £82')
await btn('Pay £82').click(); ok(await p.locator('.problem').count()===3,'empty card: 3 errors, the name is known'); await shot('checkout-errors',1)
await p.getByLabel('Test card number').fill('5555555555554444'); ok((await p.locator('#cardNumber-note').innerText()).includes('Only the test card'),'real card refused')
await btn('Autofill').click(); await fail('Fail the next payment'); await btn('Pay £82').click(); await p.waitForTimeout(500); await shot('paying'); await p.getByRole('alert').waitFor(); ok(await p.getByLabel('Test card number').inputValue()==='4242 4242 4242 4242','card kept after failure'); await shot('payment-failed',1)
await btn('Try again').dblclick(); await p.waitForTimeout(300); await p.reload(); await waitH('is covered'); s=await st(); ok(s.charges.length===1&&s.charges[0].amount===82&&s.policy.employees===4,'one charge, one policy, found '+s.charges.length); await p.waitForTimeout(1200); await shot('done'); await shot('done-full',1)
await p.goBack(); await p.waitForTimeout(300); ok((await h()).includes('is covered'),'back after buying stays'); await p.reload(); await waitH('is covered')
await btn('Start a new').click(); await waitH('What does'); ok((await st()).quotes.length===0,'reset'); ok(errs.length===0,'no console errors '+errs.join('|'))
console.log('BAD',bad); await b.close(); process.exit(bad?1:0)

// Every way a payment can end. Usage: node tests/cards.mjs [width]
import { chromium } from 'playwright-core'
const w=+process.argv[2]||1440, S=process.env.SHOTS, b=await chromium.launch({channel:'chrome'}), p=await b.newPage({viewport:{width:w,height:w<600?844:900}}); p.setDefaultTimeout(8000)
let bad=0; const ok=(c,m,x)=>{console.log(c?'ok  ':'FAIL',m,x??'');if(!c)bad++}, errs=[]; p.on('pageerror',e=>errs.push(''+e)); p.on('console',m=>m.type()==='error'&&errs.push(m.text()))
const B=n=>p.getByRole('button',{name:n}).first(), T=n=>p.locator('.try button',{hasText:n}), st=()=>p.evaluate(()=>JSON.parse(localStorage['proof-demo-v2'])), at=()=>p.evaluate(()=>document.activeElement.id)
await p.goto('http://localhost:5190/'); await B('Demo tools').click(); await B('Autofill all steps').click(); await p.waitForTimeout(700); await B('Get my price').click(); await p.locator('.hero').waitFor({timeout:12000}); await p.locator('#agree').check({force:true}); await B('Accept and go to payment').click(); await p.locator('.try').waitFor(); await p.waitForTimeout(700)
if(S) await p.screenshot({path:`${S}/card${w}-start.png`,fullPage:true})
for(const [n,title,field] of [['Refused','The bank refused this card','cardNumber'],['No money','Not enough money on this card','cardNumber'],['Expired','The bank says this card has expired','cardNumber'],['Wrong code','The security code does not match','cardCvc']]){
  await T(n).click(); await p.waitForTimeout(900); ok(await p.getByRole('alert').count()===0,'a new card clears the message'); await B(/^Pay £65/).click(); const a=p.getByRole('alert'); await a.waitFor(); ok((await a.innerText()).includes(title),title); await p.waitForTimeout(80); ok(await at()===field,'and you stand on the right field',await at()); const s=await st(); ok(!s.charges.length&&!s.policy&&s.acceptedId===s.quoteId,'nothing charged, quote still accepted')
  if(S&&n==='Refused'){await p.waitForTimeout(700); await p.screenshot({path:`${S}/card${w}-refused.png`,fullPage:true})}
}
await T('Mistyped').click(); await p.waitForTimeout(500); ok((await p.locator('#cardNumber-note').innerText()).includes('does not add up'),'mistyped number is found before paying')
await p.locator('#cardNumber').fill('5555555555554444'); await p.waitForTimeout(200); await B(/^Pay £65/).click(); await p.getByRole('alert').waitFor(); ok((await p.getByRole('alert').innerText()).includes('not a test card'),'another real looking number: refused, nothing sent'); ok(!JSON.stringify(await st()).includes('5555'),'and it is not saved')
await T('Pays').click(); await p.waitForTimeout(900); await B(/^Pay £65/).click(); await p.locator('main h1',{hasText:'is covered'}).waitFor(); ok((await st()).charges.length===1,'one charge in the end')
if(w>600){await p.context().grantPermissions(['clipboard-read','clipboard-write']); await B('Copy reference').click(); await p.waitForTimeout(900); ok(await B('Copied').count()===1,'the button says Copied'); await p.waitForTimeout(2500); ok(await B('Copy reference').count()===1,'and goes back')}
ok(!errs.length,'no page errors',errs.join()); console.log('BAD',bad); await b.close()

// Address help with both services answering, then with street search refusing. LIVE=1 asks the real services: run it rarely, they turn busy callers away.
import { createRequire } from 'module'
import { fake } from './fake.mjs'
const { chromium, webkit } = createRequire(import.meta.url)('playwright-core')
const wk=process.env.WEBKIT, S=process.env.SHOTS, w=+process.argv[2]||1280, b=wk?await webkit.launch({executablePath:wk}):await chromium.launch({channel:'chrome'})
const p=await(await b.newContext({viewport:{width:w,height:w<600?812:860}})).newPage(); p.setDefaultTimeout(8000)
let bad=0; const ok=(c,m,x)=>{console.log(c?'ok  ':'FAIL',m,x??'');if(!c)bad++}
const errs=[];p.on('pageerror',e=>errs.push(''+e)); const s=process.env.LIVE?{}:await fake(p)
const L=t=>p.getByLabel(t,{exact:true}), O=()=>p.locator('.menu [role=option]'), snap=async n=>{ if(S) await p.screenshot({path:`${S}/a${w}-${n}.png`}) }
const vals=async()=>[await L('Building and street').inputValue(),await L('Town or city').inputValue(),await L('Postcode').inputValue()].join(' | ')
const clear=async()=>{for(const f of ['Building and street','Town or city','Postcode'])await L(f).fill('')}, focus=()=>p.evaluate(()=>document.activeElement.id), pick=async t=>{await O().filter({hasText:t}).first().waitFor(); await O().filter({hasText:t}).first().click(); await p.waitForTimeout(250)}
await p.goto('http://localhost:5190/'); await p.getByRole('option',{name:'Retail bakery'}).click(); await L('Business name').fill('Joe'); await L('Building and street').waitFor(); ok(!s.streets&&!s.codes,'nothing is sent before typing an address')
await L('Building and street').click(); await p.keyboard.type('45 gloucester road bris',{delay:30}); await O().filter({hasText:'BS7 8AD'}).waitFor(); await snap('house'); if(!process.env.LIVE) ok(s.streets===1,'a pause in typing means one request',s.streets)
await pick('BS7 8AD'); ok(await vals()==='45 Gloucester Road | Bristol | BS7 8AD','an address fills all three',await vals()); ok(await focus()==='contactName','the next card opens, ready to type',await focus()); await p.waitForTimeout(1200)
await clear(); await L('Building and street').click(); await p.keyboard.type('nw16xe'); await O().filter({hasText:'add your street'}).waitFor(); await snap('postcode'); ok(await O().filter({hasText:'221B Baker'}).count()===1,'a postcode finds its houses')
await clear(); await L('Building and street').click(); await p.keyboard.type('deansgate'); await pick('add your number'); await p.keyboard.type('15'); ok(await vals()==='15 Deansgate | Manchester | M','a street waits for its number, the postcode has its letters',await vals()); await snap('number')
await clear(); await L('Town or city').click(); await p.keyboard.type('swan'); await O().filter({hasText:'Swanage'}).waitFor(); await snap('town'); await pick('Swanage'); ok(await L('Postcode').inputValue()==='BH','a small town brings its letters',await vals())
await clear(); await L('Town or city').fill('Bristol'); await L('Building and street').click(); ok(await L('Postcode').inputValue()==='BS','so does a town typed by hand',await vals())
await clear(); await L('Postcode').click(); await p.keyboard.type('bs14qa'); await p.waitForFunction(()=>document.querySelector('#town').value==='Bristol'); ok(true,'a postcode brings its town',await vals())
await clear(); await L('Postcode').click(); await p.keyboard.type('bs1'); await O().first().waitFor(); ok((await O().first().innerText()).startsWith('BS1'),'real postcodes are offered',(await O().allInnerTexts()).join(', '))
if(!process.env.LIVE){ s.down=true; await clear(); await L('Building and street').click(); await p.keyboard.type('77 kings road'); await p.getByText('Street search is busy').waitFor(); await snap('down'); const n=s.streets; await p.keyboard.type(' east'); await p.waitForTimeout(700); ok(s.streets===n,'a refusal is not asked again at once'); await L('Postcode').click(); await p.keyboard.type('nw16xe'); await p.waitForFunction(()=>document.querySelector('#town').value==='London'); ok(await vals()==='77 kings road east | London | NW1 6XE','without streets the postcode still finds the town',await vals()) }
ok(!errs.length,'no page errors',errs.join()); console.log('BAD',bad); await b.close()

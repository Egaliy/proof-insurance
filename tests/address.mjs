// Address search against the real service, then with the service down. A few requests only.
import { createRequire } from 'module'
const { chromium, webkit } = createRequire(import.meta.url)('playwright-core')
const wk=process.env.WEBKIT, S=process.env.SHOTS, w=+process.argv[2]||1280, b=wk?await webkit.launch({executablePath:wk}):await chromium.launch({channel:'chrome'})
const p=await(await b.newContext({viewport:{width:w,height:w<600?812:860}})).newPage(); p.setDefaultTimeout(8000)
let bad=0,asked=0; const ok=(c,m,x)=>{console.log(c?'ok  ':'FAIL',m,x??'');if(!c)bad++}
const errs=[];p.on('pageerror',e=>errs.push(''+e)); p.on('request',r=>{if(r.url().includes('photon'))asked++})
const L=t=>p.getByLabel(t,{exact:true}), O=()=>p.locator('.menu [role=option]'), snap=async n=>{ if(S) await p.screenshot({path:`${S}/a${w}-${n}.png`}) }
const vals=async()=>[await L('Building and street').inputValue(),await L('Town or city').inputValue(),await L('Postcode').inputValue()].join(' | ')
const clear=async()=>{for(const f of ['Building and street','Town or city','Postcode'])await L(f).fill('')}, focus=()=>p.evaluate(()=>document.activeElement.id)
await p.goto('http://localhost:5190/'); await p.getByRole('option',{name:'Retail bakery'}).click(); await p.waitForTimeout(700); ok(asked===0,'nothing is sent before typing an address')
await L('Building and street').click(); await p.keyboard.type('45 gloucester road bris',{delay:40}); await O().filter({hasText:'BS7 8AD'}).waitFor(); await snap('house'); console.log('    ',(await O().allInnerTexts()).join(' / ').replace(/\n/g,', '))
ok(asked<=4,'a pause in typing means one request',asked); await O().filter({hasText:'BS7 8AD'}).click(); await p.waitForTimeout(400); ok(await vals()==='45 Gloucester Road | Bristol | BS7 8AD','a real address fills all three',await vals()); ok(await focus()==='contactName','then the name')
await p.waitForTimeout(1200); await clear(); await L('Building and street').click(); await p.keyboard.type('nw16xe'); await O().filter({hasText:'NW1 6XE'}).first().waitFor(); await snap('postcode'); ok(await O().filter({hasText:'Baker Street'}).count()>0,'a postcode finds its street',(await O().allInnerTexts()).join(' / ').replace(/\n/g,', '))
await clear(); await L('Building and street').click(); await p.keyboard.type('deansgate manch'); await O().filter({hasText:'add your number'}).first().waitFor(); await snap('street'); await O().filter({hasText:'add your number'}).first().click(); await p.waitForTimeout(200); await p.keyboard.type('15'); ok(await vals()==='15 Deansgate | Manchester | ','a street waits for its number',await vals()); await snap('number')
await clear(); await L('Town or city').click(); await p.keyboard.type('swana'); await O().filter({hasText:'Swanage'}).waitFor(); await snap('town'); await O().filter({hasText:'Swanage'}).click(); ok(await L('Town or city').inputValue()==='Swanage','towns outside the big ones')
await clear(); await L('Building and street').click(); await p.keyboard.type('qzxv wkkj'); await p.getByText('We did not find it').waitFor(); ok(true,'says when nothing is found')
await p.route('**/photon.komoot.io/**',r=>r.abort()); await clear(); await L('Building and street').click(); await p.keyboard.type('77 kings road'); await p.getByText('not answering').waitFor(); await snap('down'); ok(await vals()==='77 kings road |  | ','typing by hand still works without the service')
ok(!errs.length,'no page errors',errs.join()); console.log('BAD',bad); await b.close()

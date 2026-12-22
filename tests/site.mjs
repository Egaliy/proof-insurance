// The site around the form: menus, pages on top, footer. And the order in which the first step asks.
import { chromium, webkit } from 'playwright-core'
import { fake } from './fake.mjs'
const w=+process.argv[2]||1280, wk=process.env.WEBKIT, b=wk?await webkit.launch({executablePath:wk}):await chromium.launch({channel:'chrome'}), p=await(await b.newContext({viewport:{width:w,height:w<600?812:860}})).newPage(); p.setDefaultTimeout(7000); await fake(p)
let bad=0; const ok=(c,m,x)=>{console.log(c?'ok  ':'FAIL',m,x??'');if(!c)bad++}, errs=[]; p.on('pageerror',e=>errs.push(''+e)); p.on('console',m=>m.type()==='error'&&errs.push(m.text()))
const L=t=>p.getByLabel(t,{exact:true}), active=()=>p.evaluate(()=>document.activeElement.innerText?.trim()), dialog=p.getByRole('dialog'), small=w<861
await p.goto('http://localhost:5190/')
ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no sideways scroll')
ok(await p.locator('[data-card]').count()===1&&!await L('Your name').count(),'first only the business')
await p.getByRole('option',{name:'Retail bakery'}).click(); await L('Business name').waitFor(); ok(await L('Building and street').isVisible()&&await L('Town or city').isVisible()&&await L('Postcode').isVisible(),'then its name and address, the whole card'); ok(!await L('Your name').count()&&!await L('Email').count(),'the contact waits')
await L('Business name').fill('Willow Bakery'); 
const T=p.getByRole('button',{name:small?'Menu':'Cover',exact:true}); await p.evaluate(()=>scrollTo(0,0)); await T.click(); const menu=p.locator('.site-menu'); await menu.getByRole('button',{name:/^Public liability/}).click(); await dialog.waitFor(); ok(!await menu.count()&&(await dialog.innerText()).includes('£1 million'),'a menu link opens its page')
await p.keyboard.press('Escape'); await dialog.waitFor({state:'hidden'}); ok(await active()===(small?'Menu':'Cover'),'Escape returns to the menu button',await active()); ok(await L('Business name').inputValue()==='Willow Bakery','answers are still there')
await T.click(); await p.keyboard.press('Escape'); ok(!await menu.count(),'Escape closes the menu'); await T.click(); if(!small){ await p.mouse.click(20,800); ok(!await menu.count(),'so does a click outside')
  const B=n=>p.locator('.site-head nav').getByRole('button',{name:n,exact:true}), seen=[]; for(const n of ['Cover','Businesses','Claims','About']){await B(n).hover(); await p.waitForTimeout(600); seen.push(await menu.innerText()); if(process.env.SHOTS) await p.screenshot({path:`${process.env.SHOTS}/h-${n}.png`})}
  ok(new Set(seen).size===4,'the pointer alone opens four different menus'); await B('Cover').hover(); await p.waitForTimeout(500); await menu.getByRole('button',{name:/^How your price/}).hover(); ok((await menu.innerText()).includes('12 equal parts'),'a line in it changes the yellow side'); await p.mouse.move(20,820); await p.waitForTimeout(500); ok(!await menu.count(),'and it closes when the pointer leaves')
  await B('Cover').focus(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(120); ok((await active())==='Bakeries','arrow keys go through it',await active()); await p.keyboard.press('Escape') } else await p.keyboard.press('Escape')
const links=p.locator('.site-foot nav button'), n=await links.count(), titles=new Set; for(let i=0;i<n;i++){await links.nth(i).click(); await dialog.waitFor(); titles.add(await dialog.getByRole('heading',{level:2}).innerText()); await dialog.getByRole('button',{name:'Back to where I was'}).click(); await dialog.waitFor({state:'hidden'})}
ok(titles.size===n&&n>12,'every footer link has its own page',n)
await L('Building and street').fill('24 Willow Lane'); await L('Town or city').fill('Bristol'); await L('Postcode').fill('BS1 4QA'); await L('Your name').waitFor(); ok(true,'name and email come after the address')
ok(!errs.length,'no errors',errs.join()); console.log('BAD',bad); await b.close()

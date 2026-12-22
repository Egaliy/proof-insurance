// The site around the quote: its pages and the footer. Every link opens a short page on top of the form, so no answer is lost.
import { useEffect, useRef, type ReactNode } from 'react'
import { Camera, Coffee, Croissant, Flower2, Hammer, Scissors, ShieldCheck, ShoppingBag, SprayCan, Tag, Wrench, X, type LucideIcon } from 'lucide-react'
import { Lines, Wordmark } from './look'

interface Page { title: string; lead: string; body: ReactNode }
const List = ({ items }: { items: string[] }) => <ul>{items.map(t => <li key={t}>{t}</li>)}</ul>

/** One example of each cover per business. */
export const TRADES: [id: string, name: string, icon: LucideIcon, accident: string, tools: string][] = [
  ['bakeries', 'Bakeries', Croissant, 'A customer slips on a wet floor by the counter.', 'Ovens, mixers and display cases.'],
  ['cafes', 'Cafés', Coffee, 'Hot coffee lands on a customer’s laptop.', 'Coffee machines, grinders and fridges.'],
  ['salons', 'Hair salons', Scissors, 'Dye ruins a client’s coat.', 'Chairs, dryers and mirrors.'],
  ['florists', 'Florists', Flower2, 'A vase tips over at a wedding and hurts a guest.', 'Cold rooms, workbenches and stands.'],
  ['builders', 'Builders', Hammer, 'A ladder falls against a neighbour’s car.', 'Power tools, ladders and mixers.'],
  ['shops', 'Clothes shops', ShoppingBag, 'A rail falls on a customer’s foot.', 'Tills, rails and mannequins.'],
  ['cleaners', 'Cleaners', SprayCan, 'The wrong product marks a client’s stone floor.', 'Vacuums, steamers and polishers.'],
  ['photographers', 'Photographers', Camera, 'A guest trips over your light stand.', 'Cameras, lenses and lights.'],
]

const PAGES: Record<string, Page> = {
  liability: { title: 'Public liability', lead: 'Up to £1 million, for when someone is hurt or their things are damaged because of your business.', body: <><h3>For example</h3><List items={['A customer slips on a wet floor.', 'You spill something on a client’s laptop.', 'Your sign falls on a parked car.']} /></> },
  equipment: { title: 'Business equipment', lead: 'For the things you use to do your work, like tools, machines or an oven. You choose the amount.', body: <><h3>What you pay</h3><p>You pay the first £250 of each equipment claim.</p></> },
  excluded: { title: 'What is not covered', lead: 'Stock spoilage. If food or other goods you sell go bad, this insurance does not pay for them.', body: <><h3>For example</h3><p>A fridge breaks overnight and the cakes inside go off. The cakes are not covered.</p></> },
  price: { title: 'How your price works', lead: 'You see the price before you accept anything, and you pay in 12 equal parts with no extra fees.', body: <><h3>What changes it</h3><p>The number of employees. If you change it later, we show the old price, the new one and the difference.</p><h3>In this demo</h3><p>Two example prices were given: £65 a month for 2 employees and £82 a month for 4. Other team sizes are worked out from those two.</p></> },
  claims: { title: 'Make a claim', lead: 'Tell us what happened as soon as you can. Three things make it quicker.', body: <><List items={['Your policy number. It is on your receipt.', 'What happened, where and when.', 'Photos, and receipts for anything damaged.']} /><p className="demo-line">This demo cannot take a claim.</p></> },
  contact: { title: 'Talk to us', lead: 'A person answers, Monday to Friday, 8am to 6pm.', body: <><dl><div><dt>Phone</dt><dd>020 7946 0120</dd></div><div><dt>Email</dt><dd>help@proof.example</dd></div></dl><p className="demo-line">Both are made up for this demo, so nobody will answer.</p></> },
  about: { title: 'About Proof', lead: 'Insurance for people who run small businesses. Plain words, one form, and a price you can check.', body: <p className="demo-line">Proof is not a real company. It was made up for a design assignment.</p> },
  privacy: { title: 'Privacy', lead: 'Your answers stay in this browser. We do not have a server that receives them.', body: <><h3>The one exception</h3><p>While you type your address, that text goes to two public services, postcodes.io and OpenStreetMap search, to find the street and town.</p><h3>Delete everything</h3><p>Open Demo tools at the top of the page and press Reset and start again.</p></> },
  access: { title: 'Accessibility', lead: 'The whole quote works with a keyboard, and every field has a label that a screen reader can read.', body: <p>If you asked your device for less motion, the animations are off.</p> },
}
for (const [id, name, , accident, tools] of TRADES) PAGES[id] = {
  title: `Insurance for ${name.toLowerCase()}`, lead: 'Two covers in one policy. Take both, or only the one you need.',
  body: <><h3>Public liability</h3><p>{accident}</p><h3>Business equipment</h3><p>{tools}</p><p className="demo-line">The prices in this demo are examples.</p></>,
}

export const COVER: [id: string, name: string, icon: LucideIcon, note: string][] = [
  ['liability', 'Public liability', ShieldCheck, 'If someone is hurt'],
  ['equipment', 'Business equipment', Wrench, 'Tools and machines'],
  ['excluded', 'What is not covered', X, 'Stock that goes bad'],
  ['price', 'How your price works', Tag, '12 equal payments'],
]

export type Open = (id: string) => void

export function SiteFooter({ open, calm, children }: { open: Open; calm?: boolean; children?: ReactNode }) {
  const columns: [title: string, links: string[][]][] = [
    ['Cover', COVER.map(([id, name]) => [id, name])],
    ['Businesses', TRADES.slice(0, 5).map(([id, name]) => [id, name])],
    ['Help', [['claims', 'Make a claim'], ['contact', 'Talk to us'], ['access', 'Accessibility']]],
    ['Proof', [['about', 'About us'], ['privacy', 'Privacy']]],
  ]
  return (
    <footer className="site-foot" data-calm={calm || undefined}>{!calm && <Lines plain run />}<div className="wide">
      {!calm && <div className="foot-top">
        <div className="foot-brand"><Wordmark /><p>Insurance for small businesses, in plain words.</p></div>
        {columns.map(([title, links]) => <nav key={title} aria-label={`${title} links`}><h2>{title}</h2><ul>{links.map(([id, name]) => <li key={id}><button onClick={() => open(id)}>{name}</button></li>)}</ul></nav>)}
      </div>}
      <p className="legal">Design assignment. Proof is not a real insurer, and nothing here is real cover.{children}</p>
    </div></footer>
  )
}

/** A page of the site, on top of the quote. */
export function SitePage({ id, close }: { id: string | null; close: () => void }) {
  const box = useRef<HTMLDialogElement>(null)
  useEffect(() => { if (id && !box.current?.open) box.current?.showModal() }, [id])
  if (!id) return null
  const page = PAGES[id]
  return (
    <dialog ref={box} className="site-page" aria-labelledby="page-title" onClose={close} onClick={e => { if (e.target === e.currentTarget) box.current?.close() }}>
      <div>
        <button className="page-close" onClick={() => box.current?.close()} aria-label="Close"><X aria-hidden="true" /></button>
        <h2 id="page-title">{page.title}</h2><p className="lead">{page.lead}</p>
        <div className="page-body">{page.body}</div>
        <button className="secondary" onClick={() => box.current?.close()}>Back to where I was</button>
      </div>
    </dialog>
  )
}

// The header. Menus open under the pointer, or with a click, or with Enter and the arrow keys. One panel serves all of them and grows to fit.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as Key, type PointerEvent as Point, type ReactNode } from 'react'
import { ArrowRight, Camera, ChevronDown, FileText, Hash, Info, Menu, Phone, X } from 'lucide-react'
import { COVER, TRADES, type Open } from './Site'
import { Lines, Solid, Wordmark, useSnake } from './look'
import { Glide } from './look/glide'
import { calm as still } from './ui'

type Name = 'cover' | 'trades' | 'claims' | 'about' | 'all'
const MENUS: [Name, string][] = [['cover', 'Cover'], ['trades', 'Businesses'], ['claims', 'Claims'], ['about', 'About']]

/** What stands on the yellow side when a cover is under the pointer. */
const SAYS: Record<string, [big: string, small: string]> = {
  liability: ['£1 million', 'The most we pay if someone is injured or their property is damaged.'],
  equipment: ['First £250', 'Is yours to pay on each equipment claim. We pay the rest, up to your amount.'],
  excluded: ['Spoiled stock', 'You won’t be reimbursed for ingredients or products that spoil.'],
  price: ['12 equal parts', 'You see the price before you accept anything. No extra fees.'],
}

function Cover({ go }: { go: Open }) {
  const [at, setAt] = useState('liability'), [big, small] = SAYS[at]
  return <div className="m-cover">
    <div className="glides"><Glide at={at} /><ul>{COVER.map(([id, name, I, note]) => <li key={id}><button data-at={at === id || undefined} onPointerEnter={() => setAt(id)} onFocus={() => setAt(id)} onClick={() => go(id)}><I aria-hidden="true" /><span>{name}<small>{note}</small></span><ArrowRight aria-hidden="true" /></button></li>)}</ul></div>
    <div className="m-stage" aria-hidden="true"><Lines plain run /><div key={at}><strong>{big}</strong><p>{small}</p></div></div>
  </div>
}
function Trades({ go }: { go: Open }) {
  const [at, setAt] = useState(0), [, name, , accident, tools] = TRADES[at]
  return <div className="m-trades">
    <div className="glides"><Glide at={at} /><ul>{TRADES.map(([id, label, T], i) => <li key={id}><button data-at={at === i || undefined} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onClick={() => go(id)}><T aria-hidden="true" /><span>{label}</span></button></li>)}</ul></div>
    <div className="m-story" aria-hidden="true" key={at}><strong>{name}</strong><p><b>Public liability</b>{accident}</p><p><b>Business equipment</b>{tools}</p></div>
  </div>
}
const READY: [typeof Hash, string, string][] = [[Hash, 'Your policy number', 'It’s on your receipt.'], [FileText, 'What happened', 'Where and when, in your own words.'], [Camera, 'Photos', 'And receipts for anything damaged.']]
function Claims({ go }: { go: Open }) {
  return <div className="m-claims">
    <div><strong>Something happened? Have these three ready.</strong><button className="m-main" onClick={() => go('claims')}>Make a claim<ArrowRight aria-hidden="true" /></button></div>
    <ul>{READY.map(([I, name, note]) => <li key={name}><I aria-hidden="true" /><span>{name}<small>{note}</small></span></li>)}</ul>
  </div>
}
function About({ go }: { go: Open }) {
  const [at, setAt] = useState('about')
  return <div className="m-about">
    <Lines plain run />
    <div><strong>Insurance in plain words, with a price you can check.</strong>
      <p className="glides"><Glide at={at} />{[['about', 'About Proof'], ['contact', 'Talk to us'], ['privacy', 'Privacy'], ['access', 'Accessibility']].map(([id, name]) => <button key={id} data-at={at === id || undefined} onPointerEnter={() => setAt(id)} onFocus={() => setAt(id)} onClick={() => go(id)}>{name}</button>)}</p></div>
    <Solid />
  </div>
}
function All({ go }: { go: Open }) {
  return <div className="m-all">
    <section><h2>Cover</h2><ul>{COVER.map(([id, name, I]) => <li key={id}><button onClick={() => go(id)}><I aria-hidden="true" />{name}</button></li>)}</ul></section>
    <section><h2>Businesses</h2><ul>{TRADES.map(([id, name, I]) => <li key={id}><button onClick={() => go(id)}><I aria-hidden="true" />{name}</button></li>)}</ul></section>
    <section><h2>Help</h2><ul>{([['claims', 'Make a claim', FileText], ['contact', 'Talk to us', Phone], ['about', 'About Proof', Info]] as const).map(([id, name, I]) => <li key={id}><button onClick={() => go(id)}><I aria-hidden="true" />{name}</button></li>)}</ul></section>
  </div>
}
const INSIDE: Record<Name, (p: { go: Open }) => ReactNode> = { cover: Cover, trades: Trades, claims: Claims, about: About, all: All }

export function SiteHeader({ open, calm }: { open: Open; calm?: boolean }) {
  const [menu, setMenu] = useState<Name | null>(null), [dir, setDir] = useState(0), [over, setOver] = useState<Name | null>(null)
  // The curtain needs what was in it until it is closed.
  const [view, setView] = useState<Name | null>(null)
  if (menu && view !== menu) setView(menu)
  const root = useRef<HTMLElement>(null), body = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement | null>(null), timer = useRef(0)
  const [height, setHeight] = useState(0)
  const show = (name: Name | null, from?: HTMLButtonElement) => {
    clearTimeout(timer.current)
    if (from) trigger.current = from
    const order = (n: Name | null) => MENUS.findIndex(m => m[0] === n)
    setDir(menu && name ? Math.sign(order(name) - order(menu)) : 0)
    setMenu(name)
  }
  const later = (f: () => void, ms: number) => { clearTimeout(timer.current); timer.current = window.setTimeout(f, ms) }
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => { if (calm) setMenu(null) }, [calm])
  useLayoutEffect(() => {
    const el = body.current
    if (!menu || !el) {
      setHeight(0)
      const t = setTimeout(() => setView(null), still() ? 0 : 420)
      return () => clearTimeout(t)
    }
    const size = new ResizeObserver(() => setHeight(el.offsetHeight))
    size.observe(el)
    return () => size.disconnect()
  }, [menu])
  useEffect(() => {
    if (!menu) return
    const place = () => root.current?.style.setProperty('--end', `${root.current.getBoundingClientRect().bottom}px`)
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setMenu(null); trigger.current?.focus() } }
    const away = (e: Event) => { if (!root.current?.contains(e.target as Node) || (e.target as Element).classList.contains('menu-shade')) setMenu(null) }
    place()
    addEventListener('keydown', key); addEventListener('pointerdown', away); addEventListener('focusin', away); addEventListener('scroll', place, { passive: true })
    return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', away); removeEventListener('focusin', away); removeEventListener('scroll', place) }
  }, [menu])
  // Focus goes back to the button that stays on the page, so closing the page returns there.
  const go = (id: string) => { clearTimeout(timer.current); if (menu) trigger.current?.focus(); setMenu(null); open(id) }
  const button = (name: Name) => ({
    'aria-expanded': menu === name, 'aria-controls': 'site-menu',
    // A short wait, so a pointer on its way to somewhere else opens nothing.
    'data-at': name !== 'all' && (over ?? menu) === name || undefined,
    onPointerEnter: (e: Point<HTMLButtonElement>) => { const el = e.currentTarget; if (e.pointerType === 'mouse') setOver(name); if (e.pointerType === 'mouse' && name !== 'all') later(() => show(name, el), menu ? 60 : 110) },
    // The pointer has opened it already, so a click of the mouse leaves it open.
    onClick: (e: { currentTarget: HTMLButtonElement; nativeEvent: unknown }) => { const mouse = (e.nativeEvent as PointerEvent).pointerType === 'mouse' && name !== 'all'; show(menu === name && !mouse ? null : name, e.currentTarget) },
  })
  const keys = (e: Key) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key], list = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('button')], at = list.indexOf(e.target as HTMLButtonElement)
    if (step) { const to = list[(at + step + list.length) % list.length]; to.focus(); if (menu) show(MENUS[list.indexOf(to)][0], to) }
    else if (e.key === 'ArrowDown') { show(MENUS[at][0], list[at]); setTimeout(() => body.current?.querySelector('button')?.focus(), 40) } else return
    e.preventDefault()
  }
  const inside = (e: Key) => {
    const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key], list = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('button')]
    if (!by) return
    e.preventDefault()
    const to = list.indexOf(e.target as HTMLButtonElement) + by
    if (to < 0) trigger.current?.focus(); else list[Math.min(to, list.length - 1)]?.focus()
  }
  const snake = useSnake<HTMLButtonElement>()
  const Inside = view && INSIDE[view], out = !menu || undefined
  return (
    <>
    {/* One logo for the whole page: it starts in the header and stays when the header has gone. */}
    <div className="logo-rail"><div className="wide"><button className="logo" {...snake} onClick={() => go('about')}><Wordmark live /></button></div></div>
    <header className="site-head" ref={root} data-open={view ?? undefined} onPointerLeave={e => { if (e.pointerType === 'mouse' && menu !== 'all') later(() => setMenu(null), 260) }}>
      <div className="wide">
        {!calm && <nav aria-label="Site" onKeyDown={keys} onPointerLeave={() => setOver(null)}>
          <Glide at={over ?? menu} />
          {MENUS.map(([name, label]) => <button key={name} {...button(name)}>{label}<ChevronDown aria-hidden="true" /></button>)}
        </nav>}
        <button className="call" onPointerEnter={() => later(() => setMenu(null), 160)} onClick={() => go('contact')}><Phone aria-hidden="true" />020 7946 0120</button>
        {!calm && <button className="burger" {...button('all')}>{menu === 'all' ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}Menu</button>}
      </div>
      {Inside && <>
        <div className="menu-shade" data-out={out} aria-hidden="true" onPointerEnter={() => { if (menu !== 'all') later(() => setMenu(null), 200) }} />
        <div className="wide menu-place" inert={out}><div className="site-menu" id="site-menu" data-out={out} style={{ height }} onPointerEnter={() => clearTimeout(timer.current)} onKeyDown={inside}>
          <div ref={body}><div className="menu-in" key={view} style={{ '--dir': dir } as CSSProperties}><Inside go={go} /></div></div>
        </div></div>
      </>}
    </header>
    </>
  )
}

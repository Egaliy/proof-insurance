// The shop is the customer's business. It is built from the answers, and the helmet is the insurance.
import { useEffect, useRef, useState } from 'react'
import { Croissant } from 'lucide-react'
import { wholeNumber } from '../answers'
import { TradeIcon } from '../forms'
import type { Screen, State } from '../machine'
import { calm } from '../ui'

/** A hard hat. `r` is half its width without the brim, and 0,0 is the middle of the brim. */
export function Helmet({ r }: { r: number }) {
  const w = Math.max(4, r * .05)
  return <g className="helmet" strokeWidth={w}>
    <path d={`M${-r} 0C${-r} ${-r * 1.18} ${r} ${-r * 1.18} ${r} 0Z`} />
    <path d={`M${-r * .2} ${-r * .2}V${-r * .92}a${r * .2} ${r * .16} 0 0 1 ${r * .4} 0V${-r * .2}`} />
    <path className="shine" fill="none" d={`M${-r * .72} ${-r * .24}Q${-r * .64} ${-r * .52} ${-r * .44} ${-r * .64}`} />
    <rect x={-r * 1.2} y={-r * .13} width={r * 2.4} height={r * .26} rx={r * .13} />
  </g>
}

/** One person. Customers are white, the team is black. */
function Person({ x, guest, helmet, wave }: { x: number; guest?: boolean; helmet?: boolean; wave?: boolean }) {
  return <g transform={`translate(${x} 540)`}><g className={`person ${guest ? 'guest' : ''}`}>
    <path className="limb" d={`M-10 -24V-3h-9M10 -24V-3h9M-25 -58l-15 16M25 -58l${wave ? '17 -20' : '15 16'}`} />
    <rect x="-26" y="-108" width="52" height="88" rx="26" />
    <circle cx="-6" cy="-82" r="4.5" /><circle cx="11" cy="-82" r="4.5" />
    {helmet && <g transform="translate(0 -99)"><g className="lands"><Helmet r={28} /></g></g>}
  </g></g>
}

const PLACES = [580, 660, 740, 480, 415, 345]
const MAX = PLACES.length

export interface ShopProps {
  name?: string; trade?: string; team?: number; guest?: boolean; guestSafe?: boolean; goodsSafe?: boolean; stock?: boolean
  /** Where the helmet is: not there yet, on its way, waiting above, or on. */
  helmet?: 'none' | 'coming' | 'above' | 'on'
  /** Goes up by one each time something is dropped. */
  drops?: number
}

const THINGS = [
  <g key="pot"><path fill="#e8623d" d="M-30 -8H30L22 40H-22Z" /><rect fill="#e8623d" x="-37" y="-24" width="74" height="20" rx="5" /><path fill="none" d="M0 -26V-52M0 -38Q-22 -40 -24 -60Q-2 -60 0 -40Q4 -66 26 -64Q24 -42 0 -38" /></g>,
  <g key="brick"><rect fill="#e8623d" x="-44" y="-24" width="88" height="46" rx="6" /><path fill="none" d="M-44 -1H44M0 -24V-1M-20 -1V22M22 -1V22" /></g>,
  <g key="piano"><path fill="#161616" stroke="#fff" d="M-46 32V-36H-20Q-8 -36 -8 -14Q-6 0 14 0H46V32Z" /><path stroke="#fff" fill="none" d="M-46 14H46M-28 14V32M-10 14V32M8 14V32M26 14V32" /></g>,
]

export function Shop({ name = '', trade = '', team = 0, guest, guestSafe, goodsSafe, stock, helmet = 'none', drops = 0 }: ShopProps) {
  const svg = useRef<SVGSVGElement>(null)
  // The eyes follow the pointer.
  useEffect(() => {
    if (calm()) return
    const look = (e: PointerEvent) => {
      const r = svg.current?.getBoundingClientRect(); if (!r?.width) return
      const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height * .42), d = Math.hypot(x, y) || 1, k = Math.min(1, d / 160) * 13
      svg.current!.style.setProperty('--ex', `${x / d * k}px`); svg.current!.style.setProperty('--ey', `${y / d * k}px`)
    }
    addEventListener('pointermove', look, { passive: true })
    return () => removeEventListener('pointermove', look)
  }, [])
  const sign = name.trim().length > 24 ? `${name.trim().slice(0, 23)}…` : name.trim()
  return (
    <svg ref={svg} className="shop" viewBox="0 -30 780 584" preserveAspectRatio="xMidYMax meet" aria-hidden="true" data-helmet={helmet}>
      <path className="ground" d="M14 540H766" />
      <g className={drops ? 'hit' : ''} key={`b${drops}`}>
        <rect className="wall" x="230" y="180" width="300" height="360" rx="14" />
        <g className="eyes"><circle cx="322" cy="238" r="34" /><circle cx="438" cy="238" r="34" /><g className="pupils"><circle cx="322" cy="238" r="16" /><circle cx="438" cy="238" r="16" /></g></g>
        <path className="ouch" d="M302 218l40 40M342 218l-40 40M418 218l40 40M458 218l-40 40" />
        <rect className="glass" x="254" y="400" width="146" height="108" rx="10" />
        {trade ? <g transform="translate(327 508)"><g className="arrives machine"><rect x="-38" y="-62" width="76" height="62" rx="9" /><circle cx="-13" cy="-41" r="5" /><circle cx="13" cy="-41" r="5" /><path d="M-20 -19H20" /></g>{goodsSafe && <g transform="translate(0 -61)"><g className="lands"><Helmet r={33} /></g></g>}</g> : <path className="blank" d="M276 482l40 -40M300 484l22 -22" />}
        <path className="door" d="M426 540V414a10 10 0 0 1 10 -10h58a10 10 0 0 1 10 10V540" /><circle className="knob" cx="441" cy="478" r="5" />
        {[0, 1, 2, 3, 4, 5].map(i => <path key={i} className={i % 2 ? 'stripe' : 'stripe on'} d={`M${218 + i * 54} 338h54v26a27 25 0 0 1 -54 0z`} />)}
        <rect className="sign" x="212" y="290" width="336" height="52" rx="12" />
        <text className={sign ? '' : 'empty'} x="380" y="325" textAnchor="middle" fontSize={sign.length > 17 ? Math.max(18, 470 / sign.length) : 27}>{sign || 'Your business'}</text>
        {trade && <g className="arrives hanging" key={trade}><path d="M533 208H584V226" /><circle cx="584" cy="262" r="36" /><TradeIcon id={trade} x={563} y={241} width={42} height={42} strokeWidth={2.2} /></g>}
        <g transform="translate(380 184)"><g className={`big ${helmet}`}><Helmet r={158} /></g></g>
      </g>
      {stock && <g className="arrives crate" transform="translate(166 540)">{trade === 'retail' && <Croissant x={-27} y={-98} width={54} height={54} strokeWidth={2.4} />}<path d="M-40 -48H40V-3H-40ZM-40 -26H40" /></g>}
      {guest && <Person x={74} guest helmet={guestSafe} wave />}
      {PLACES.slice(0, Math.min(MAX, team)).map((x, i) => <g key={x} className="arrives" style={{ animationDelay: `${i * 60}ms` }}><Person x={x} wave={i === 1} /></g>)}
      {team > MAX && <g className="more" transform="translate(708 396)"><rect x="-52" y="-24" width="104" height="48" rx="24" /><text textAnchor="middle" y="9" fontSize="25">+{(team - MAX).toLocaleString('en-GB')}</text></g>}
      {drops > 0 && <g transform="translate(380 0)" key={`d${drops}`}><g className={`thing ${helmet === 'on' ? 'off' : 'bonk'} ${drops % 2 ? 'left' : ''}`}>{THINGS[(drops - 1) % THINGS.length]}</g></g>}
    </svg>
  )
}

/** The team in a row, for the price. */
export function Crew({ n }: { n: number }) {
  const k = Math.min(n, 5)
  return <svg className="crew" viewBox={`0 428 ${k * 82 + 10} 116`} aria-hidden="true">{Array.from({ length: k }, (_, i) => <g key={i} className="arrives" style={{ animationDelay: `${i * 90}ms` }}><Person x={44 + i * 82} wave={i === k - 1} /></g>)}</svg>
}

/** The two o's are eyes, and they wear the helmet. */
export function Logo() {
  return <span className="wordmark" role="img" aria-label="Proof"><span aria-hidden="true">pr<span className="oo">oo<svg viewBox="-60 -62 120 72"><Helmet r={47} /></svg></span>f</span></span>
}

const SAYS: Record<Screen, string> = {
  details: 'Stuff happens.', cover: 'Put a lid on it.', questions: 'Count heads.', check: 'Looking good.', rating: 'Hats on.', noprice: 'We won’t guess.',
  quote: 'Try it on.', edit: 'New plan?', accept: 'Read it first.', checkout: 'Nearly on.', done: 'Bring it on.',
}
const HELMET: Partial<Record<Screen, ShopProps['helmet']>> = { rating: 'coming', quote: 'above', edit: 'above', accept: 'above', checkout: 'above', done: 'on' }
const HURT = ['Ouch.', 'Not again.', 'A piano?!'], SAFE = ['Tickles.', 'Is that all?', 'Even a piano.']

/** The picture beside the form. It only shows what the form already says in words. */
export function Stage({ state }: { state: State }) {
  const { screen } = state, a = screen === 'edit' && state.draft ? state.draft : state.answers
  const [drops, setDrops] = useState(0), [said, setSaid] = useState('')
  useEffect(() => { setDrops(0); setSaid('') }, [screen])
  useEffect(() => { if (!said) return; const t = setTimeout(() => setSaid(''), 3200); return () => clearTimeout(t) }, [said, drops])
  const helmet = state.failed && screen === 'rating' ? 'none' : HELMET[screen] ?? 'none', on = helmet === 'on'
  const drop = () => { setDrops(d => d + 1); setSaid((on ? SAFE : HURT)[drops % 3]) }
  const later = screen !== 'details' || !!a.liability || !!a.equipment
  return (
    <aside className="stage" data-look={on ? 'covered' : undefined} aria-label="Your business, drawn">
      <Logo />
      <p className="says-big" key={said || screen} role={said ? 'status' : undefined}>{said || SAYS[screen]}</p>
      <div className="scene" onClick={drop}><Shop name={a.businessName} trade={a.trade} team={wholeNumber(a.employees) ?? 0} guest={later} guestSafe={!!a.liability} goodsSafe={!!a.equipment} stock={later} helmet={helmet} drops={drops} /></div>
      <button type="button" className="drop" onClick={drop}>{on ? 'Drop something on it' : drops ? 'No cover yet. Try again' : 'See what could go wrong'}</button>
    </aside>
  )
}

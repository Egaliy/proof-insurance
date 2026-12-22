import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { addressText, wholeNumber } from '../answers'
import { currentQuote, isStale, type State } from '../machine'

const INK = '#3A0B2E', CHERRY = '#C8103E', BUTTER = '#FFD84D', PINK = '#FF9CC2', BLUE = '#2338D9', PALE = '#FFE4EE'
const line = { stroke: INK, strokeWidth: 5, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

const STAFF = [
  { x: 300, skin: '#8D5524', hair: '#2A1310', style: 'bun', shirt: BLUE },
  { x: 366, skin: '#F2C6A0', hair: '#A23B12', style: 'short', shirt: CHERRY },
  { x: 432, skin: '#C98A5B', hair: '#1D1420', style: 'long', shirt: BUTTER },
  { x: 498, skin: '#5C3317', hair: '#1D1420', style: 'curly', shirt: PINK },
]

/** Slides in from the street, with a small step as it goes. */
function Walk({ here, from, children, order = 0 }: { here: boolean; from: number; children: ReactNode; order?: number }) {
  return (
    <g className="walk" style={{ '--from': `${from}px`, '--order': order } as CSSProperties} data-here={here}>
      <g key={String(here)} className="bob">{children}</g>
    </g>
  )
}

function Baker({ skin, hair, style, shirt }: Omit<typeof STAFF[number], 'x'>) {
  return (
    <g {...line}>
      {style === 'long' && <path d="M-27-68c0 30-6 40-4 52h62c2-12-4-22-4-52z" fill={hair} />}
      <path d="M-32 60V6C-32-12-18-22 0-22S32-12 32 6v54z" fill={shirt} />
      <path d="M-17 60V4h34v56z" fill="#FFF" />
      <circle cy="-50" r="26" fill={skin} />
      {style === 'bun' && <><circle cy="-88" r="12" fill={hair} /><path d="M-26-52c0-34 52-34 52 0-12-12-34-16-52 0z" fill={hair} /></>}
      {style === 'short' && <path d="M-27-50c-4-36 58-40 54 0-6-12-10-14-16-15-14 6-30 4-38 15z" fill={hair} />}
      {style === 'long' && <path d="M-27-50c-4-36 58-36 54 0-10-8-18-14-22-19-6 9-20 14-32 19z" fill={hair} />}
      {style === 'curly' && <path d="M-28-52c-12-10 0-22 4-22 0-12 14-14 20-8 8-8 22-2 22 8 10 2 14 14 8 22-8-8-14-10-26-10s-20 2-28 10z" fill={hair} />}
      <g stroke="none" fill={INK}><circle cx="-9" cy="-47" r="3.4" /><circle cx="9" cy="-47" r="3.4" /></g>
      <path d="M-7-37q7 7 14 0" fill="none" strokeWidth="4" />
    </g>
  )
}

function Customer() {
  return (
    <g {...line}>
      <path d="M-17 98v40M15 98v40" strokeWidth="13" />
      <path d="M-36 104V12c0-22 16-34 36-34s36 12 36 34v92z" fill="#FFF" />
      <path d="M-36 40H36M-36 66H36" stroke={BLUE} strokeWidth="9" strokeLinecap="butt" />
      <path d="M-36 104V12c0-22 16-34 36-34s36 12 36 34v92z" fill="none" />
      <circle cy="-52" r="27" fill="#E9B48A" />
      <path d="M-29-50c-6-40 64-40 56 2-12-2-24-10-30-18-6 10-14 14-26 16z" fill="#5A2A12" />
      <g stroke="none" fill={INK}><circle cx="-16" cy="-46" r="3.4" /><circle cx="2" cy="-46" r="3.4" /></g>
      <path d="M-15-36q7 7 13 0" fill="none" strokeWidth="4" />
      <g transform="translate(-26 46)"><rect x="-30" y="0" width="58" height="36" rx="4" fill={PINK} /><path d="M-1 0v36M-30 16h58" stroke={CHERRY} strokeWidth="4" /><path d="M-1 0c-14-16-20 0 0 0 20 0 14-16 0 0" fill="none" stroke={CHERRY} strokeWidth="4" /></g>
    </g>
  )
}

const Loaf = ({ x }: { x: number }) => <g transform={`translate(${x} 0)`} {...line}><path d="M-32 0v-20c-12-20 8-28 32-28s44 8 32 28V0z" fill="#E58A3A" /><path d="M-14-36l8 12M4-38l8 12" fill="none" stroke="#FFE4B8" /></g>
const Baguettes = ({ x }: { x: number }) => <g transform={`translate(${x} 0)`} {...line}><path d="M-22-4-10-70q8-8 14 2L-4 0zM2-2l12-62q9-8 14 3L20 0z" fill="#F0A64F" /><path d="M-30 0h60l-5-26h-50z" fill={CHERRY} /></g>
const Cake = ({ x }: { x: number }) => <g transform={`translate(${x} 0)`} {...line}><path d="M-28 0v-30h56V0z" fill="#FFF" /><path d="M-28-30h56v8q-7 10-14 0-7 10-14 0-7 10-14 0-7 10-14 0z" fill={PINK} /><circle cy="-38" r="7" fill={CHERRY} /></g>
const Croissant = ({ x }: { x: number }) => <g transform={`translate(${x} 0)`} {...line}><path d="M-27-3c-6-22 12-32 27-32s33 10 27 32c-9 3-13-7-27-7s-18 10-27 7z" fill="#F0A64F" /><path d="M-10-33-7-11M10-33 7-11" fill="none" strokeWidth="4" /></g>

/** The tag turns over, and the number changes half way. */
function PriceTag({ monthly, stale }: { monthly: number | null; stale: boolean }) {
  const [shown, setShown] = useState(monthly)
  const [turning, setTurning] = useState(false)
  useEffect(() => {
    if (monthly === shown) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !monthly || !shown) { setShown(monthly); return }
    const a = setTimeout(() => setTurning(true), 500)
    const b = setTimeout(() => setShown(monthly), 1000)
    const c = setTimeout(() => setTurning(false), 1550)
    return () => [a, b, c].forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthly])
  return (
    <g className="tag-hang" data-here={!!shown}>
      <g className="tag-swing">
        <path d="M0-58V4" {...line} strokeWidth="4" stroke={INK} />
        <g className={`tag-turn ${turning ? 'turning' : ''}`}>
          <path d="M-20-6h40l40 30v74q0 8-8 8H-52q-8 0-8-8V24z" fill={stale ? '#FFF' : CHERRY} {...line} />
          <circle cy="13" r="7" fill={BUTTER} {...line} strokeWidth="4" />
          <text className="display" y="71" textAnchor="middle" fontSize="46" fill={stale ? INK : '#FFF'}>£{shown ?? ''}</text>
          <text y="93" textAnchor="middle" fontSize="17" fontWeight="700" fill={stale ? INK : '#FFF'}>{stale ? 'out of date' : 'a month'}</text>
          {stale && <path d="M-46 56h92" stroke={CHERRY} strokeWidth="6" strokeLinecap="round" />}
        </g>
      </g>
    </g>
  )
}

function Label({ x, y, w, text, dark }: { x: number; y: number; w: number; text: string; dark?: boolean }) {
  return <g transform={`translate(${x} ${y})`} className="scene-label"><rect width={w} height="32" rx="16" fill={dark ? '#FFF' : BLUE} stroke={dark ? INK : 'none'} strokeWidth="4" /><text x={w / 2} y="22" textAnchor="middle" fontSize="17" fontWeight="700" fill={dark ? INK : '#FFF'}>{text}</text></g>
}

function useNarrow() {
  const q = '(max-width: 999px)'
  const [n, set] = useState(() => matchMedia(q).matches)
  useEffect(() => { const m = matchMedia(q); const f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])
  return n
}

/** The shop, drawn from the answers. Decoration for the eye: everything it says is also text in the page. */
export default function Scene({ state }: { state: State }) {
  const a = state.draft ?? state.answers
  const quote = currentQuote(state)
  const count = wholeNumber(a.employees) ?? 0
  const narrow = useNarrow()
  const done = !!state.policy
  const name = a.businessName.trim()
  const address = addressText(a)
  const sell = (p: 'bread' | 'cakes' | 'pastries') => a.products.includes(p)
  const covered = a.liability || a.equipment

  return (
    <aside className="scene" aria-hidden="true">
      <svg viewBox={narrow ? '0 236 720 536' : '0 40 720 860'} preserveAspectRatio="xMidYMax meet">
        <defs><clipPath id="room"><rect x="64" y="380" width="482" height="352" /></clipPath></defs>
        <rect x="-2000" y="736" width="5000" height="1000" fill={INK} />
        <rect x="-2000" y="736" width="5000" height="14" fill="#7A3A66" />

        {/* building */}
        <path d="M30 118h550v26H30z" fill={CHERRY} {...line} />
        <path d="M42 144h526v594H42z" fill={PINK} {...line} />
        {[150, 305, 460].map(x => <g key={x} className="upper" {...line}>
          <path d={`M${x - 40} 236v-34a40 40 0 0 1 80 0v34z`} className="glass" fill="#FFF" /><path d={`M${x} 162v74M${x - 40} 204h80`} fill="none" />
          <path d={`M${x - 50} 236h100`} strokeWidth="11" /></g>)}

        {/* sign */}
        <g className="sign">
          <rect x="58" y="254" width="494" height="86" rx="12" fill={INK} {...line} />
          <text className="display sign-name" x="305" y={address ? 302 : 312} textAnchor="middle" fontSize="42"
            {...(name.length > 17 ? { textLength: 460, lengthAdjust: 'spacingAndGlyphs' as const } : {})} opacity={name ? 1 : .45} fill={BUTTER}>{name || 'Your shop'}</text>
          {address && <text x="305" y="327" textAnchor="middle" fontSize="17" fontWeight="600" fill="#FFF" {...(address.length > 54 ? { textLength: 460, lengthAdjust: 'spacingAndGlyphs' as const } : {})}>{address}</text>}
        </g>

        {/* room */}
        <rect x="62" y="380" width="486" height="356" className="room" fill="#FFF" {...line} />
        <g clipPath="url(#room)">
          <path d="M62 380h486v92H62z" fill={PALE} />
          <g {...line}><path d="M222 482h310" strokeWidth="9" /><path d="M246 486v18M508 486v18" /></g>
          <g transform="translate(0 477)">
            {[<Loaf key="a" x={268} />, <Baguettes key="b" x={344} />, <Loaf key="c" x={420} />, <Loaf key="d" x={492} />].map((el, i) => <g key={i} className="pop" data-here={sell('bread')} style={{ '--order': i } as CSSProperties}>{el}</g>)}
          </g>

          {/* oven */}
          <g className="pop" data-here={a.equipment}>
            <g {...line}>
              <path d="M126 380v176" strokeWidth="20" /><path d="M126 380v176" stroke="#C9BFD0" strokeWidth="11" />
              <rect x="78" y="548" width="98" height="186" rx="8" fill="#C9BFD0" />
              <rect x="90" y="596" width="74" height="54" rx="6" fill={INK} /><path className="glow" d="M100 638q10-22 26-22t28 22z" fill={BUTTER} stroke="none" />
              <path d="M92 672h70" /><circle cx="102" cy="572" r="6" fill={CHERRY} /><circle cx="126" cy="572" r="6" fill="#FFF" /><circle cx="150" cy="572" r="6" fill="#FFF" />
            </g>
          </g>

          {/* staff */}
          {STAFF.map(({ x, ...look }, i) => <g key={x} transform={`translate(${x} 612)`}>
            <Walk here={count > i} from={600 - x} order={i % 2}><Baker {...look} /></Walk></g>)}

          {/* counter, with the glass case in it */}
          <path d="M196 634h352v102H196z" fill={CHERRY} {...line} />
          <path d="M188 626h360" {...line} strokeWidth="13" />
          <rect x="296" y="648" width="236" height="76" rx="6" fill="#FFF" {...line} />
          <g transform="translate(0 720)">
            {[<Cake key="a" x={334} />, <Cake key="b" x={400} />].map((el, i) => <g key={i} className="pop" data-here={sell('cakes')} style={{ '--order': i } as CSSProperties}>{el}</g>)}
            {[<Croissant key="a" x={460} />, <Croissant key="b" x={512} />].map((el, i) => <g key={i} className="pop" data-here={sell('pastries')} style={{ '--order': i } as CSSProperties}>{el}</g>)}
          </g>

          {/* mixer */}
          <g className="pop" data-here={a.equipment} style={{ '--order': 1 } as CSSProperties}>
            <g {...line} transform="translate(228 620)">
              <path d="M-26 0h56v-9H12v-34h-18v34h-20z" fill={BUTTER} /><rect x="-32" y="-64" width="56" height="26" rx="13" fill={BUTTER} />
              <path d="M-35-32h30c0 16-5 23-15 23s-15-7-15-23z" fill="#FFF" />
            </g>
          </g>

          <g fill="none" stroke={BLUE} strokeWidth="7" strokeLinejoin="round" className="outline" data-here={a.equipment}>
            <rect x="69" y="539" width="116" height="193" rx="14" pathLength="1" /><path d="M188 612V560q0-12 12-12h58q12 0 12 12v52z" pathLength="1" />
          </g>
        </g>

        {/* awning */}
        <g {...line}>
          {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${42 + i * 52.6} 346h52.6v36a26.3 22 0 0 1-52.6 0z`} fill={i % 2 ? '#FFF' : CHERRY} />)}
        </g>

        <g transform="translate(640 428)"><path d="M-72-62H12" {...line} strokeWidth="8" /><PriceTag monthly={quote?.monthly ?? null} stale={isStale(state)} /></g>

        {/* a customer, for public liability */}
        <g transform="translate(642 626)">
          <Walk here={a.liability} from={420}>
            <Customer />
            <path className="outline" data-here={a.liability} d="M-46 146V84h-22V44h22V20c0-18 8-32 20-42-26-26-8-66 26-66s52 40 26 66c12 10 20 24 20 42v126z" fill="none" stroke={BLUE} strokeWidth="7" strokeLinejoin="round" pathLength="1" />
          </Walk>
        </g>

        {!narrow && <>
          <g className="fade" data-here={a.equipment}><Label x={52} y={756} w={216} text={`Equipment, £${a.equipmentAmount.slice(0, 11)}`} /></g>
          <g className="fade" data-here={covered}><Label x={284} y={756} w={250} text="Stock spoilage: not covered" dark /></g>
          <g className="fade" data-here={a.liability}><Label x={550} y={790} w={160} text="Public liability" /></g>
        </>}
      </svg>
      <p className="legend" data-here={covered}><span className="swatch" />Blue outline: {done ? 'covered' : 'the cover you chose'}</p>
    </aside>
  )
}

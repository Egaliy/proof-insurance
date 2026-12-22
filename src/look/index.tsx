// The whole visual idea lives in this folder. The journey only uses these four pieces,
// all decorative: the same information is always in the page text.
// To swap the look, replace them and tokens.css. Scene may also be `() => null`.
import '@fontsource/bagel-fat-one/latin.css'
import '@fontsource-variable/figtree/wght.css'
import { TERMS } from '../answers'
import './tokens.css'
import './look.css'

export { default as Scene } from './Scene'

/** One mark per step. */
export function StepMarks({ steps }: { steps: ('done' | 'now' | 'ahead')[] }) {
  return <div className="buns" aria-hidden="true">{steps.map((s, i) => <span key={i} className={s === 'done' ? 'risen' : s === 'now' ? 'now' : ''} />)}</div>
}

/** Shown while a price is worked out, or when that failed. */
export function Waiting({ state, ms }: { state: 'working' | 'failed'; ms?: number }) {
  return (
    <svg className={`dough ${state === 'working' ? 'rising' : 'flat'}`} style={{ '--ms': `${ms ?? 0}ms` } as React.CSSProperties} viewBox="0 0 320 230" aria-hidden="true">
      <g className="dome">
        <path d="M44 150C44 60 100 22 160 22s116 38 116 128z" fill="#FFF" stroke="#3A0B2E" strokeWidth="6" />
        <path d="M92 92c10-22 28-34 48-38" fill="none" stroke="#FFD84D" strokeWidth="9" strokeLinecap="round" />
        {state === 'working'
          ? <g fill="#3A0B2E"><circle cx="138" cy="112" r="6" /><circle cx="184" cy="112" r="6" /><path d="M148 124q13 13 26 0" fill="none" stroke="#3A0B2E" strokeWidth="5" strokeLinecap="round" /></g>
          : <g fill="none" stroke="#3A0B2E" strokeWidth="5" strokeLinecap="round"><path d="M130 112h16M176 112h16M150 132q11-9 22 0" /></g>}
      </g>
      <path d="M22 146h276c0 50-42 78-88 78H110c-46 0-88-28-88-78z" fill="#C8103E" stroke="#3A0B2E" strokeWidth="6" strokeLinejoin="round" />
      <path d="M60 176c8 16 22 24 38 26" fill="none" stroke="#FF9CC2" strokeWidth="8" strokeLinecap="round" />
    </svg>
  )
}

/** The twelve payments. */
export function PaymentPicture({ monthly }: { monthly: number }) {
  return (
    <div className="tray" aria-hidden="true">
      {Array.from({ length: TERMS.payments }, (_, i) => <span key={i} className={i ? '' : 'first'} style={{ '--i': i } as React.CSSProperties}>{i ? `£${monthly}` : 'Today'}</span>)}
    </div>
  )
}


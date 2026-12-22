import { CreditCard, Eye, RotateCcw, ShieldCheck, SlidersHorizontal, Tag, Users, WandSparkles, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type Dispatch } from 'react'
import { FORM_STEPS, exampleFor } from './answers'
import type { Action, RequestKind, State } from './machine'

const FAILS: { kind: RequestKind; Icon: LucideIcon; label: string; when: string }[] = [
  { kind: 'quote', Icon: Tag, label: 'Fail the next quote', when: 'Then press Get my price.' },
  { kind: 'recalc', Icon: Users, label: 'Fail the next price update', when: 'Then change employees and save.' },
  { kind: 'payment', Icon: CreditCard, label: 'Fail the next payment', when: 'Then pay with the test card.' },
]

/** For the person reviewing this demo. Kept apart from the customer journey. */
export default function DemoTools({ state, dispatch }: { state: State; dispatch: Dispatch<Action> }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus() } }
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    addEventListener('keydown', key); addEventListener('pointerdown', away)
    return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', away) }
  }, [open])

  const fillAll = () => {
    dispatch({ type: 'answer', patch: exampleFor(state.answers.trade) })
    // The last step stays open: its button asks for the price.
    FORM_STEPS.slice(0, -1).forEach(step => dispatch({ type: 'submitStep', step }))
    setOpen(false)
  }
  return (
    <div className="demo" ref={root}>
      <button ref={button} className="demo-button" aria-expanded={open} aria-controls="demo-panel" onClick={() => setOpen(o => !o)}><SlidersHorizontal aria-hidden="true" />Demo tools</button>
      {open && (
        <section id="demo-panel" className="demo-panel" aria-label="Demo tools for reviewers">
          <p>For reviewers. Customers would not see this.</p>
          <a className="secondary" href="./tour.html" target="_blank" rel="noopener"><Eye aria-hidden="true" />What you may have missed</a>
          {!state.quoteId && !state.request && <button className="secondary" onClick={fillAll}><WandSparkles aria-hidden="true" />Autofill all steps</button>}
          <fieldset>
            <legend>Try a failure</legend>
            {FAILS.map(f => (
              <label key={f.kind} className="flip">
                <input type="checkbox" role="switch" checked={state.failNext[f.kind]} onChange={e => dispatch({ type: 'failNext', kind: f.kind, on: e.target.checked })} />
                <span className="track" aria-hidden="true" />
                <f.Icon className="demo-icon" aria-hidden="true" />
                <span><strong>{f.label}</strong><small>{f.when}</small></span>
              </label>
            ))}
            <p className="hint">Each switch works once, so trying again succeeds. They stay on when you start again.</p>
          </fieldset>
          <dl className="counts">
            <div><dt><Tag aria-hidden="true" />Quotes made</dt><dd>{state.quotes.length}</dd></div>
            <div><dt><CreditCard aria-hidden="true" />Payments taken</dt><dd>{state.charges.length}</dd></div>
            <div><dt><ShieldCheck aria-hidden="true" />Policies</dt><dd>{state.policy ? 1 : 0}</dd></div>
          </dl>
          <button className="secondary" onClick={() => { dispatch({ type: 'reset' }); setOpen(false) }}><RotateCcw aria-hidden="true" />Reset and start again</button>
        </section>
      )}
    </div>
  )
}

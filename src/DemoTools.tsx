import { CreditCard, Eye, RefreshCw, RotateCcw, Route, ShieldCheck, SlidersHorizontal, Tag, Users, WandSparkles, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type Dispatch } from 'react'
import { FORM_STEPS, exampleFor } from './answers'
import type { Action, RequestKind, State } from './machine'

const FAILS: { kind: RequestKind; Icon: LucideIcon; label: string; when: string }[] = [
  { kind: 'quote', Icon: Tag, label: 'First quote fails', when: 'Turn on, then press Get my price.' },
  { kind: 'recalc', Icon: RefreshCw, label: 'Updated quote fails', when: 'Turn on, then change employees and save.' },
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
    // It ends right before the price.
    if (state.draft) dispatch({ type: 'saveEdit' })
    else FORM_STEPS.slice(0, state.short ? -1 : undefined).forEach(step => dispatch({ type: 'submitStep', step }))
    setOpen(false)
  }
  return (
    <div className="demo" ref={root}>
      <button ref={button} className="demo-button" aria-expanded={open} aria-controls="demo-panel" onClick={() => setOpen(o => !o)}><SlidersHorizontal aria-hidden="true" />Demo tools</button>
      {open && (
        <section id="demo-panel" className="demo-panel" aria-label="Demo tools for reviewers">
          <p>Reviewer tools. Hidden from customers.</p>
          <a className="secondary" href="./tour.html" target="_blank" rel="noopener"><Eye aria-hidden="true" />What you may have missed</a>
          <a className="secondary" href={state.short ? './' : '?short'}><Route aria-hidden="true" />{state.short ? 'Try the flow with the check step' : 'Try the flow without the check step'}</a>
          {!state.quoteId && !state.request && <button className="secondary" onClick={fillAll}><WandSparkles aria-hidden="true" />Autofill all steps</button>}
          <label className="flip">
            <input type="checkbox" role="switch" checked={state.anyTeam} disabled={!!state.request || !!state.policy} onChange={e => dispatch({ type: 'anyTeam', on: e.target.checked })} />
            <span className="track" aria-hidden="true" />
            <Users className="demo-icon" aria-hidden="true" />
            <span><strong>Any team size</strong><small>Adds example prices for other team sizes. By default, only the two quotes supplied in the assignment are available.</small></span>
          </label>
          <fieldset>
            <legend>Simulate errors</legend>
            {FAILS.map(f => (
              <label key={f.kind} className="flip">
                <input type="checkbox" role="switch" checked={state.failNext[f.kind]} onChange={e => dispatch({ type: 'failNext', kind: f.kind, on: e.target.checked })} />
                <span className="track" aria-hidden="true" />
                <f.Icon className="demo-icon" aria-hidden="true" />
                <span><strong>{f.label}</strong><small>{f.when}</small></span>
              </label>
            ))}
            <p className="hint">Each error occurs once. Select Try again to continue. To simulate a failed payment, select Autofill at checkout and choose a test card.</p>
          </fieldset>
          <div className="counts"><p>Demo activity</p><dl>
            <div><dt><Tag aria-hidden="true" />Quotes generated</dt><dd>{state.quotes.length}</dd></div>
            <div><dt><CreditCard aria-hidden="true" />Successful payments</dt><dd>{state.charges.length}</dd></div>
            <div><dt><ShieldCheck aria-hidden="true" />Policies issued</dt><dd>{state.policy ? 1 : 0}</dd></div>
          </dl></div>
          <button className="secondary" onClick={() => { dispatch({ type: 'reset' }); setOpen(false) }}><RotateCcw aria-hidden="true" />Reset and start again</button>
        </section>
      )}
    </div>
  )
}

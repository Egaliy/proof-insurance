import { useEffect, useRef, useState, type Dispatch } from 'react'
import { FORM_STEPS, SAMPLE, STEP_FIELDS, type Answers, type FormStep } from './answers'
import type { Action, RequestKind, State } from './machine'

const FAILS: { kind: RequestKind; label: string; when: string }[] = [
  { kind: 'quote', label: 'Fail the next quote', when: 'Then press Get my price.' },
  { kind: 'recalc', label: 'Fail the next price update', when: 'Then change employees and save.' },
  { kind: 'payment', label: 'Fail the next payment', when: 'Then pay with the test card.' },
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

  const step = (FORM_STEPS as string[]).includes(state.screen) ? state.screen as FormStep : null
  const fill = () => {
    if (!step) return
    dispatch({ type: 'answer', patch: Object.fromEntries(STEP_FIELDS[step].map(f => [f, SAMPLE[f]])) as Partial<Answers> })
    setOpen(false); button.current?.focus()
  }
  return (
    <div className="demo" ref={root}>
      <button ref={button} className="demo-button" aria-expanded={open} aria-controls="demo-panel" onClick={() => setOpen(o => !o)}>Demo tools</button>
      {open && (
        <section id="demo-panel" className="demo-panel" aria-label="Demo tools for reviewers">
          <p>For reviewers. Customers would not see this.</p>
          {step && <button className="secondary" onClick={fill}>Fill this step with Willow Bakery</button>}
          <fieldset>
            <legend>Try a failure</legend>
            {FAILS.map(f => (
              <label key={f.kind} className="switch">
                <input type="checkbox" role="switch" checked={state.failNext[f.kind]} onChange={e => dispatch({ type: 'failNext', kind: f.kind, on: e.target.checked })} />
                <span className="track" aria-hidden="true" />
                <span><strong>{f.label}</strong><small>{f.when}</small></span>
              </label>
            ))}
            <p className="hint">Each switch works once, so trying again succeeds.</p>
          </fieldset>
          <dl className="counts">
            <div><dt>Quotes made</dt><dd>{state.quotes.length}</dd></div>
            <div><dt>Payments taken</dt><dd>{state.charges.length}</dd></div>
            <div><dt>Policies</dt><dd>{state.policy ? 1 : 0}</dd></div>
          </dl>
          <button className="secondary" onClick={() => { dispatch({ type: 'reset' }); setOpen(false) }}>Reset and start again</button>
        </section>
      )}
    </div>
  )
}

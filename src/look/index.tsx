// The visual layer. Right now it is deliberately plain: no pictures and no colour,
// so the journey itself can be tested. All of this is decorative.
import '@fontsource-variable/figtree/wght.css'
import './tokens.css'

/** How far along the visitor is. The same thing is written next to it. */
export function StepMarks({ steps }: { steps: ('done' | 'now' | 'ahead')[] }) {
  return <div className="steps" aria-hidden="true">{steps.map((s, i) => <span key={i} className={s} />)}</div>
}

/** Fills up while a price is worked out. */
export function Waiting({ ms }: { ms: number }) {
  return <div className="fill-bar" aria-hidden="true"><span style={{ animationDuration: `${ms}ms` }} /></div>
}

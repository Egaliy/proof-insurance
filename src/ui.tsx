import { useEffect, useRef, type ReactNode } from 'react'
import type { Problem } from './answers'

export function Heading({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="heading">
      <h1 tabIndex={-1}>{children}</h1>
      {note && <p className="lead">{note}</p>}
    </div>
  )
}

export function Note({ id, problem }: { id: string; problem?: Problem }) {
  return (
    <div id={id} aria-live="polite">
      {problem && (
        <p className={`problem ${problem.kind}`}>
          <Icon name={problem.kind === 'error' ? 'alert' : 'info'} />
          <span><span className="sr">{problem.kind === 'error' ? 'Error: ' : 'Demo limit: '}</span>{problem.text}</span>
        </p>
      )}
    </div>
  )
}

interface TextProps {
  id: string; label: string; value: string; onChange: (v: string) => void
  hint?: ReactNode; problem?: Problem; onBlur?: () => void; prefix?: string
  type?: string; inputMode?: 'text' | 'numeric' | 'email'; autoComplete?: string; width?: string; disabled?: boolean
  after?: ReactNode; min?: string
}
export function TextField({ id, label, value, onChange, hint, problem, onBlur, prefix, type = 'text', inputMode, autoComplete, width, disabled, after, min }: TextProps) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      <div className="control-row">
        <div className={`control ${problem ? problem.kind : ''}`} style={{ maxWidth: width }}>
          {prefix && <span className="prefix" aria-hidden="true">{prefix}</span>}
          <input id={id} name={id} type={type} inputMode={inputMode} autoComplete={autoComplete} value={value} disabled={disabled} min={min}
            aria-invalid={!!problem} aria-describedby={`${hint ? `${id}-hint ` : ''}${id}-note`}
            onChange={e => onChange(e.target.value)} onBlur={onBlur} />
        </div>
        {after}
      </div>
      <Note id={`${id}-note`} problem={problem} />
    </div>
  )
}

export function Choices<T extends string>({ id, legend, hint, options, value, onChange, problem }: {
  id: string; legend: string; hint?: string; value: T | ''; onChange: (v: T) => void; problem?: Problem
  options: { value: T; label: string; detail?: string }[]
}) {
  return (
    <fieldset className="field" aria-describedby={`${id}-note`}>
      <legend>{legend}</legend>
      {hint && <p className="hint">{hint}</p>}
      <div className="choices">
        {options.map((o, i) => (
          <label key={o.value} className="choice">
            <input type="radio" id={i ? undefined : id} name={id} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span className="mark" aria-hidden="true" />
            <span><strong>{o.label}</strong>{o.detail && <small>{o.detail}</small>}</span>
          </label>
        ))}
      </div>
      <Note id={`${id}-note`} problem={problem} />
    </fieldset>
  )
}

export function Actions({ children }: { children: ReactNode }) {
  return <div className="actions">{children}</div>
}

/** Every screen starts at the top with focus on its heading, except the very first load. */
export function useScreenFocus(screen: string) {
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    scrollTo(0, 0)
    document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true })
  }, [screen])
}

export function focusFirstProblem() {
  requestAnimationFrame(() => {
    const note = document.querySelector('main .problem')
    const field = note?.closest('.field, .cover-choice')
    const input = field?.querySelector<HTMLElement>('[aria-invalid="true"], input')
    input?.focus({ preventScroll: true })
    field?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  })
}

const PATHS = {
  alert: <><path d="M12 3 2 20h20L12 3Z" /><path d="M12 10v4M12 17v.1" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8v.1" /></>,
  check: <path d="m5 13 4.5 4.5L19 7" />,
  cross: <path d="M6 6l12 12M18 6 6 18" />,
  minus: <path d="M6 12h12" />,
  plus: <path d="M6 12h12M12 6v12" />,
}
export function Icon({ name }: { name: keyof typeof PATHS }) {
  return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">{PATHS[name]}</svg>
}

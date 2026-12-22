import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleAlert, Info, Minus, Plus, X, type LucideIcon } from 'lucide-react'
import { wholeNumber, type Problem } from './answers'

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

const ICONS = { alert: CircleAlert, info: Info, check: Check, cross: X, right: ArrowRight, left: ArrowLeft }
export function Icon({ name }: { name: keyof typeof ICONS }) {
  const I = ICONS[name]
  return <I className="icon" aria-hidden="true" />
}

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
  hint?: ReactNode; problem?: Problem; onBlur?: () => void
  type?: string; inputMode?: 'text' | 'numeric' | 'email'; autoComplete?: string; disabled?: boolean; min?: string; placeholder?: string
  /** Shows a tick at the end of the field. */
  valid?: boolean
}
export function TextField({ id, label, value, onChange, hint, problem, onBlur, type = 'text', inputMode, autoComplete, disabled, min, valid }: TextProps) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className={`control ${problem ? problem.kind : ''}`}>
        <input id={id} name={id} type={type} inputMode={inputMode} autoComplete={autoComplete} value={value} disabled={disabled} min={min}
          aria-invalid={!!problem} aria-describedby={`${hint ? `${id}-hint ` : ''}${id}-note`}
          onChange={e => onChange(e.target.value)} onBlur={onBlur} />
        {valid && !problem && <span className="ok"><Icon name="check" /></span>}
      </div>
      {hint && !problem && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      <Note id={`${id}-note`} problem={problem} />
    </div>
  )
}

interface NumberProps {
  id: string; label: string; value: string; onChange: (v: string) => void; onBlur?: () => void
  problem?: Problem; hint?: ReactNode; prefix?: string
  /** How far one press goes. Presses land on round numbers. */
  step: number; min?: number; max?: number
  /** Where an empty field starts. */
  first: number
  /** Adds thousands commas while typing. */
  commas?: boolean
  slider?: { min: number; max: number; step: number }
  less: string; more: string
}
/** Type it, press plus and minus, hold them, use the arrow keys, or drag. */
export function NumberField({ id, label, value, onChange, onBlur, problem, hint, prefix, step, min = 0, max = Infinity, first, commas, slider, less, more }: NumberProps) {
  const input = useRef<HTMLInputElement>(null)
  const latest = useRef(value); latest.current = value
  const caret = useRef<number | null>(null)
  const [settling, setSettling] = useState(false)
  const settle = useRef(0), hold = useRef(0), held = useRef(false)
  const n = wholeNumber(value)
  const show = (v: number) => commas ? v.toLocaleString('en-GB') : String(v)

  // Passing through 3 on the way to 4 should not flash a message.
  const pause = () => { setSettling(true); clearTimeout(settle.current); settle.current = window.setTimeout(() => setSettling(false), 700) }
  const move = (dir: 1 | -1) => {
    const now = wholeNumber(latest.current)
    const next = now === null ? first : dir > 0 ? (Math.floor(now / step) + 1) * step : (Math.ceil(now / step) - 1) * step
    const v = show(Math.min(max, Math.max(min, next)))
    latest.current = v
    pause(); onChange(v)
  }
  const stop = () => clearTimeout(hold.current)
  const press = (dir: 1 | -1) => {
    held.current = false
    let wait = 380
    const again = () => { held.current = true; move(dir); wait = Math.max(45, wait * .72); hold.current = window.setTimeout(again, wait) }
    hold.current = window.setTimeout(again, wait)
  }
  useEffect(() => () => { clearTimeout(settle.current); clearTimeout(hold.current) }, [])

  const type = (el: HTMLInputElement) => {
    const raw = el.value
    // Anything that is not a plain number stays exactly as typed, so it can be corrected.
    if (!commas || !/^[\d,]+$/.test(raw) || !raw.replaceAll(',', '')) return onChange(raw)
    caret.current = raw.slice(0, el.selectionStart ?? raw.length).replaceAll(',', '').length
    onChange(Number(raw.replaceAll(',', '').slice(0, 12)).toLocaleString('en-GB'))
  }
  useLayoutEffect(() => {
    if (caret.current === null || !input.current) return
    let at = 0, digits = caret.current
    while (digits > 0 && at < value.length) { if (value[at] !== ',') digits--; at++ }
    input.current.setSelectionRange(at, at); caret.current = null
  }, [value])
  const keys = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
    e.preventDefault(); move(e.key === 'ArrowUp' ? 1 : -1)
  }
  const button = (dir: 1 | -1) => (
    <button type="button" className="step" aria-label={dir > 0 ? more : less} disabled={n !== null && (dir > 0 ? n >= max : n <= min)}
      onPointerDown={() => press(dir)} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={e => e.preventDefault()}
      onClick={() => { if (!held.current) move(dir); held.current = false; onBlur?.() }}>
      {dir > 0 ? <Plus aria-hidden="true" /> : <Minus aria-hidden="true" />}
    </button>
  )
  const shown = settling && problem?.kind === 'limit' ? undefined : problem
  const at = slider ? Math.min(slider.max, Math.max(slider.min, n ?? slider.min)) : 0
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className={`control number ${shown ? shown.kind : ''}`}>
        {button(-1)}
        <span className="value" onClick={() => input.current?.focus()}>
          {prefix && value && <span aria-hidden="true">{prefix}</span>}
          <input ref={input} id={id} name={id} inputMode="numeric" autoComplete="off" value={value} style={{ width: `calc(${Math.max(value.replaceAll(',', '').length, 2)}ch + ${value.split(',').length - 1} * .27em + 4px)` }}
            aria-invalid={!!shown} aria-describedby={`${hint ? `${id}-hint ` : ''}${id}-note`}
            onChange={e => type(e.target)} onKeyDown={keys} onBlur={onBlur} />
        </span>
        {button(1)}
      </div>
      {slider && <input className="slider" type="range" aria-label={`${label}, slider`} aria-valuetext={`${prefix ?? ''}${show(at)}`} min={slider.min} max={slider.max} step={slider.step} value={at}
        style={{ '--at': (at - slider.min) / (slider.max - slider.min) } as CSSProperties} onChange={e => { pause(); onChange(show(+e.target.value)) }} />}
      {hint && !shown && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      <Note id={`${id}-note`} problem={shown} />
    </div>
  )
}

interface Option<T> { value: T; label: string; detail?: string; icon?: LucideIcon }
/** One choice out of a few. `tiles` for big targets with icons, `switch` for two short answers. */
export function Choices<T extends string>({ id, legend, look = 'tiles', options, value, onChange, problem, children }: {
  id: string; legend: string; look?: 'tiles' | 'switch'; value: T | ''; onChange: (v: T) => void; problem?: Problem; options: Option<T>[]; children?: ReactNode
}) {
  return (
    <fieldset className="field" aria-describedby={`${id}-note`}>
      <legend>{legend}</legend>
      <div className={look}>
        {options.map((o, i) => (
          <label key={o.value}>
            <input type="radio" id={i ? undefined : id} name={id} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            {o.icon && <o.icon className="tile-icon" aria-hidden="true" />}
            <span>{o.label}{o.detail && <small>{o.detail}</small>}</span>
            {look === 'tiles' && <span className="ok"><Icon name="check" /></span>}
          </label>
        ))}
      </div>
      {children}
      <Note id={`${id}-note`} problem={problem} />
    </fieldset>
  )
}

/** A price that counts to its new value. Screen readers get the final number at once. */
export function Price({ value, from }: { value: number; from?: number }) {
  const [n, setN] = useState(from ?? value)
  useEffect(() => {
    if (from === undefined || calm()) { setN(value); return }
    let frame = 0
    const start = performance.now() + 450
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / 900))
      setN(Math.round(from + (value - from) * (1 - (1 - t) ** 3)))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, from])
  return <><span className="sr">£{value}</span><span aria-hidden="true">£{n}</span></>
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
    const field = document.querySelector('main .problem')?.closest('.field')
    field?.querySelector<HTMLElement>('[aria-invalid="true"], input')?.focus({ preventScroll: true })
    field?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' })
  })
}

/** After an autofill: a light passes down the filled fields, and Enter is ready to continue. */
export function showFilled() {
  requestAnimationFrame(() => {
    if (!calm()) document.querySelectorAll('main .control, main .tiles :checked, main .switch :checked').forEach((el, i) => {
      const target = el.matches('input') ? el.parentElement! : el
      target.animate([{ boxShadow: '0 0 0 0 #3b5bfd00', transform: 'scale(.985)' }, { boxShadow: '0 0 0 5px #3b5bfd33', transform: 'none', offset: .4 }, { boxShadow: '0 0 0 9px #3b5bfd00' }], { duration: 750, delay: i * 65, easing: 'ease-out' })
    })
    document.querySelector<HTMLElement>('main .primary')?.focus({ preventScroll: true })
  })
}

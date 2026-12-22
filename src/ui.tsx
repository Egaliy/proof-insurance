import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleAlert, Info, Minus, Plus, X, type LucideIcon } from 'lucide-react'
import { wholeNumber, type Answers, type Problem } from './answers'
import { Wheels } from './look/wheels'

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

export type OnFix = (patch: Partial<Answers>) => void

export function Note({ id, problem, onFix }: { id: string; problem?: Problem; onFix?: OnFix }) {
  const fix = (patch: Partial<Answers>) => {
    onFix!(patch)
    requestAnimationFrame(() => document.querySelector<HTMLElement>('main .primary')?.focus({ preventScroll: true }))
  }
  return (
    <div id={id} aria-live="polite">
      {problem && (
        <div className={`problem ${problem.kind}`}>
          <Icon name={problem.kind === 'error' ? 'alert' : 'info'} />
          <div><span className="sr">{problem.kind === 'error' ? 'Error: ' : 'Demo limit: '}</span>{problem.text}
            {onFix && !!problem.fix?.length && <span className="fixes">{problem.fix.map(f => <button type="button" key={f.label} onClick={() => fix(f.patch)}>{f.label}</button>)}</span>}</div>
        </div>
      )}
    </div>
  )
}

/** A small shake says: that character does not belong here. */
export function refuse(input: HTMLElement | null) {
  if (!calm()) input?.closest('.control')?.animate([{ transform: 'none' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], { duration: 220 })
}

export interface Suggestion { key: string; label: string; detail?: string; icon?: ReactNode; pick: () => void }
interface TextProps {
  id: string; label: string; value: string; onChange: (v: string) => void
  hint?: ReactNode; problem?: Problem; onBlur?: () => void
  type?: string; inputMode?: 'text' | 'numeric' | 'email'; autoComplete?: string; disabled?: boolean; min?: string
  /** Shows a tick at the end of the field. */
  valid?: boolean
  /** Offered under the field while it has focus. */
  suggest?: Suggestion[]
  /** The rest of a fixed pattern, shown faintly after the typed text. */
  rest?: string
  /** Shown at the start of the field. */
  lead?: ReactNode
  /** Only these characters can be typed. */
  only?: RegExp; max?: number
  /** A line under the suggestions. */
  source?: string
  /** Said in the menu while there is nothing to pick. */
  status?: string
}
export function TextField({ id, label, value, onChange, hint, problem, onBlur, type = 'text', inputMode, autoComplete, disabled, min, valid, suggest = [], rest, lead, only, max = 80, source, status }: TextProps) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const list = open ? suggest : []
  useEffect(() => { if (active >= 0) document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: 'nearest' }) }, [active])
  const pick = (s: Suggestion) => { setOpen(false); setActive(-1); s.pick() }
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { setOpen(false); setActive(-1) }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && suggest.length) {
      e.preventDefault(); setOpen(true)
      setActive(i => (i + (e.key === 'ArrowDown' ? 1 : i < 0 ? 0 : -1) + suggest.length) % suggest.length)
    }
    if (e.key === 'Enter' && list[active]) { e.preventDefault(); pick(list[active]) }
  }
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className={`control ${problem ? problem.kind : ''}`}>
        {lead}
        <input id={id} name={id} type={type} maxLength={max} inputMode={inputMode} autoComplete={autoComplete} value={value} disabled={disabled} min={min}
          aria-invalid={!!problem} aria-describedby={`${hint ? `${id}-hint ` : ''}${id}-note`}
          {...(suggest.length || list.length ? { role: 'combobox', 'aria-expanded': !!list.length, 'aria-controls': `${id}-list`, 'aria-autocomplete': 'list' as const, 'aria-activedescendant': list[active] ? `${id}-${active}` : undefined } : {})}
          onFocus={() => setOpen(true)} onKeyDown={keys}
          onChange={e => {
            const v = only ? [...e.target.value].filter(c => only.test(c)).join('') : e.target.value
            if (v !== e.target.value) refuse(e.target)
            onChange(v); setOpen(true); setActive(-1)
          }} onBlur={() => { setOpen(false); onBlur?.() }} />
        {rest && <span className="rest" aria-hidden="true"><span>{value}</span>{rest}</span>}
        {valid && !problem && <span className="ok"><Icon name="check" /></span>}
        {open && !list.length && status && <div className="menu" role="status"><p>{status}</p></div>}
        {!!list.length && (
          <div className="menu" id={`${id}-list`} role="listbox" aria-label={`Suggestions for ${label}`} onMouseDown={e => e.preventDefault()}>
            {list.map((s, i) => (
              <div key={s.key} id={`${id}-${i}`} role="option" aria-selected={i === active} className={i === active ? 'active' : ''} onMouseDown={e => e.preventDefault()} onClick={() => pick(s)}>
                {s.icon}<span><strong>{s.label}</strong>{s.detail && <small>{s.detail}</small>}</span>
              </div>
            ))}
            {source && <p>{source}</p>}
          </div>
        )}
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
  /** Most digits that can be typed. */
  digits: number
  /** Lets a minus or a point in, so the message can explain why it does not fit. */
  loose?: boolean
  /** Words under the two ends of the ruler. */
  ends?: [string, string]
  /** Common answers, one press each. */
  quick?: number[]
  onFix?: OnFix
}
/** Type it, press plus and minus, hold them, use the arrow keys, or drag. */
export function NumberField({ id, label, value, onChange, onBlur, problem, hint, prefix, step, min = 0, max = Infinity, first, commas, slider, less, more, quick, onFix, digits, loose, ends }: NumberProps) {
  const input = useRef<HTMLInputElement>(null)
  const latest = useRef(value); latest.current = value
  const caret = useRef<number | null>(null)
  // The number that is already there gives way to the first digit typed.
  const fresh = useRef(false)
  const [settling, setSettling] = useState(false)
  const settle = useRef(0), hold = useRef(0), held = useRef(false)
  const n = wholeNumber(value)
  // Number wheels turn when the number changes by a press or a drag. After a press the ruler glides there too, and the wheels count along.
  const box = useRef<HTMLSpanElement>(null), wheels = useRef<Wheels>(null), turning = useRef<{ from: string; glide: boolean } | null>(null)
  const [glide, setGlide] = useState<number | null>(null), glideFrame = useRef(0), seen = useRef(0)
  const still = () => { cancelAnimationFrame(glideFrame.current); setGlide(null); wheels.current?.stop() }
  const jump = (v: string) => { turning.current = { from: latest.current, glide: true }; latest.current = v; pause(); onChange(v) }
  const show = (v: number) => commas ? v.toLocaleString('en-GB') : String(v)

  // Passing through 3 on the way to 4 should not flash a message.
  const pause = () => { setSettling(true); clearTimeout(settle.current); settle.current = window.setTimeout(() => setSettling(false), 700) }
  const move = (dir: 1 | -1) => {
    const now = wholeNumber(latest.current)
    const next = now === null ? first : dir > 0 ? (Math.floor(now / step) + 1) * step : (Math.ceil(now / step) - 1) * step
    const v = show(Math.min(max, Math.max(min, next)))
    if (v !== latest.current) jump(v)
  }
  const stop = () => clearTimeout(hold.current)
  const press = (dir: 1 | -1) => {
    held.current = false
    let wait = 380
    const again = () => { held.current = true; move(dir); wait = Math.max(45, wait * .72); hold.current = window.setTimeout(again, wait) }
    hold.current = window.setTimeout(again, wait)
  }
  useEffect(() => () => { clearTimeout(settle.current); clearTimeout(hold.current); cancelAnimationFrame(glideFrame.current); wheels.current?.stop() }, [])

  const type = (el: HTMLInputElement) => {
    still()
    // Letters and endless numbers never get in.
    const raw = [...el.value].filter(c => (loose ? /[\d,.\-−]/ : /[\d,]/).test(c)).join('')
    if (raw !== el.value.replace(/[£\s]/g, '') || raw.replace(/\D/g, '').length > digits) refuse(el)
    if (raw.replace(/\D/g, '').length > digits) return
    if (!commas || !raw.replaceAll(',', '')) return onChange(raw.replace(/^,+$/, ''))
    caret.current = raw.slice(0, el.selectionStart ?? raw.length).replaceAll(',', '').length
    onChange(Number(raw.replaceAll(',', '')).toLocaleString('en-GB'))
  }
  useLayoutEffect(() => {
    const how = turning.current, from = wholeNumber(how?.from ?? ''), to = wholeNumber(value); turning.current = null
    if (!how || from === null || to === null || calm()) return
    const w = wheels.current ??= new Wheels(box.current!, prefix, commas)
    cancelAnimationFrame(glideFrame.current)
    if (!slider || !how.glide) { setGlide(null); return w.turn(from, to) }
    const fit = (x: number) => Math.min(slider.max, Math.max(slider.min, x)), start = glide ?? fit(from), end = fit(to), steps = Math.abs(end - start) / slider.step
    // One step is quick, a long way takes a little longer, never more than a second.
    const time = Math.min(1000, 260 + 190 * Math.sqrt(steps)), begun = performance.now(); let last = glide === null ? from : seen.current
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - begun) / time)), e = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, x = start + (end - start) * e
      const n = t === 1 ? to : steps <= 1 ? to : Math.round(x / slider.step) * slider.step
      if (n !== last || !w.turning) { w.turn(last, n); last = seen.current = n }
      setGlide(t === 1 ? null : x)
      if (t < 1) glideFrame.current = requestAnimationFrame(tick)
    }
    glideFrame.current = requestAnimationFrame(tick)
  }, [value])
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
  const at = slider ? Math.min(slider.max, Math.max(slider.min, n ?? slider.min)) : 0, drawn = glide ?? at
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className={`control number ${shown ? shown.kind : ''}`}>
        {button(-1)}
        <span ref={box} className="value" onClick={() => { const el = input.current!; el.focus(); if (fresh.current && el.selectionStart === el.selectionEnd) el.select(); fresh.current = false }}>
          {prefix && value && <span aria-hidden="true">{prefix}</span>}
          <input ref={input} id={id} name={id} inputMode="numeric" autoComplete="off" value={value} style={{ width: `calc(${Math.max(value.replaceAll(',', '').length, 2)}ch + ${value.split(',').length - 1} * .27em + 4px)` }}
            aria-invalid={!!shown} aria-describedby={`${hint ? `${id}-hint ` : ''}${id}-note`}
            onFocus={e => { fresh.current = true; e.target.select() }}
            onChange={e => { fresh.current = false; type(e.target) }} onKeyDown={keys} onBlur={onBlur} />
        </span>
        {button(1)}
      </div>
      {slider && <div className={`ruler ${n === null ? 'empty' : ''}`}>
        <Ruler count={Math.min(41, (slider.max - slider.min) / slider.step + 1)} at={n === null ? null : (drawn - slider.min) / (slider.max - slider.min)} />
        <input className="slider" type="range" aria-label={`${label}, slider`} aria-valuetext={`${prefix ?? ''}${show(at)}`} min={slider.min} max={slider.max} step={glide === null ? slider.step : 'any'} value={drawn}
          onChange={e => { cancelAnimationFrame(glideFrame.current); setGlide(null); turning.current = { from: latest.current, glide: false }; const v = show(Math.round(+e.target.value / slider.step) * slider.step); latest.current = v; pause(); onChange(v) }} />
      </div>}
      {ends && <p className="ends" aria-hidden="true"><span>{ends[0]}</span><span>{ends[1]}</span></p>}
      {quick && <div className="quick">{quick.map(q => <button type="button" key={q} aria-pressed={n === q} onClick={() => { if (n !== q) jump(show(q)); onBlur?.() }}>{prefix}{show(q)}</button>)}</div>}
      {hint && !shown && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      <Note id={`${id}-note`} problem={shown} onFix={onFix} />
    </div>
  )
}

/** Bars that fill up to the number and rise around it. */
function Ruler({ at, count }: { at: number | null; count: number }) {
  return <span className="bars" aria-hidden="true">{Array.from({ length: count }, (_, i) => {
    const far = at === null ? 99 : Math.abs(i - at * (count - 1))
    return <i key={i} className={at !== null && i <= at * (count - 1) + .01 ? 'on' : ''} style={{ transform: `scaleY(${(.32 + .68 * Math.exp(-(far ** 2) / 9)).toFixed(3)})` }} />
  })}</span>
}

interface Option<T> { value: T; label: string; detail?: string; icon?: LucideIcon }
/** One choice out of a few. `tiles` for big targets with icons, `switch` for two short answers. */
export function Choices<T extends string>({ id, legend, look = 'tiles', options, value, onChange, problem, onFix, children }: {
  id: string; legend: string; look?: 'tiles' | 'tiles icons' | 'switch'; value: T | ''; onChange: (v: T) => void; problem?: Problem; onFix?: OnFix; options: Option<T>[]; children?: ReactNode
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
            {look !== 'switch' && <span className="ok"><Icon name="check" /></span>}
          </label>
        ))}
      </div>
      {children}
      <Note id={`${id}-note`} problem={problem} onFix={onFix} />
    </fieldset>
  )
}

/** A price on number wheels. It turns when the price changes, and once when it first arrives. Screen readers get the final number at once. */
export function Price({ value }: { value: number }) {
  const box = useRef<HTMLSpanElement>(null), was = useRef(0)
  useLayoutEffect(() => {
    if (was.current === value) return
    const from = was.current, w = new Wheels(box.current!, '£', false, 4.2)
    was.current = value
    if (!calm()) w.turn(from, value)
    return () => w.stop()
  }, [value])
  return <><span className="sr">£{value}</span><span className="price-box" aria-hidden="true" ref={box}><span>£</span><span>{value}</span></span></>
}

/** Where the visitor stands with the price. App fills it in, so every screen shows the same words. */
export const PriceNow = createContext<ReactNode>(null)

/** Back on the left, the price in the middle, the way forward on the right. Tab order follows the eye. */
export function Actions({ children, back }: { children: ReactNode; back?: { label?: string; go: () => void } }) {
  // The gap keeps the end of the page clear of the blur.
  return <><div className="clear-end" aria-hidden="true" />
    <div className="actions">
      <Blur />
      {back && <button type="button" className="quiet back" onClick={back.go}><Icon name="left" />{back.label ?? 'Back'}</button>}
      <p className="price-now">{useContext(PriceNow)}</p>
      {children}
    </div>
  </>
}

/** Blur that grows towards the edge of the window. Each layer is stronger and shorter than the one before. */
export function Blur() {
  return <span className="blur" aria-hidden="true"><i /><i /><i /><i /><i /></span>
}

/**
 * The main button. Pale until the step is ready, then it wakes up.
 * Pressing it early is not lost: that shows what is missing, which a truly disabled button cannot do.
 */
export function Primary({ found = {}, ready = !Object.keys(found).length, busy, children }: { found?: Partial<Record<string, Problem>>; ready?: boolean; busy?: boolean; children: ReactNode }) {
  const el = useRef<HTMLButtonElement>(null)
  const was = useRef(ready), why = useId()
  useEffect(() => {
    if (ready && !was.current && el.current && !el.current.closest('[data-filling]')) wake(el.current)
    was.current = ready
  }, [ready])
  return <>
    <button ref={el} className="primary" data-ready={ready} aria-disabled={busy} aria-describedby={ready ? undefined : why}>
      {children}{!busy && <span className="end"><Icon name="right" /></span>}
    </button>
    {!ready && <span className="sr" id={why}>Not ready yet. Press to see what is missing.</span>}
  </>
}

function wake(button: Element) {
  if (calm()) return
  button.animate([{ transform: 'scale(.97)' }, { transform: 'scale(1.035)', offset: .45 }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.3, .7, .3, 1)' })
  button.querySelector('.end')?.animate([{ transform: 'translateX(-10px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: 120, fill: 'backwards', easing: 'cubic-bezier(.2, .8, .3, 1)' })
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

/** Something new appeared below: bring all of it into view, and start there when a keyboard is at hand. */
export function follow(box: string, focus: string) {
  requestAnimationFrame(() => {
    if (focus && matchMedia('(hover: hover)').matches) document.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true })
    document.querySelector(box)?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' })
  })
}

export function focusFirstProblem() {
  requestAnimationFrame(() => {
    const field = document.querySelector('main .problem')?.closest('.field')
    field?.querySelector<HTMLElement>('[aria-invalid="true"], input')?.focus({ preventScroll: true })
    field?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' })
  })
}

/** A copy of the field's text, exactly on top of it, that can be animated letter by letter. */
function ghostOf(control: HTMLElement, input: HTMLInputElement) {
  control.querySelector('.ghost')?.remove()
  const box = control.getBoundingClientRect(), r = input.getBoundingClientRect(), look = getComputedStyle(input)
  const ghost = document.createElement('span')
  ghost.className = 'ghost'; ghost.setAttribute('aria-hidden', 'true')
  Object.assign(ghost.style, {
    left: `${r.left - box.left - control.clientLeft}px`, top: `${r.top - box.top - control.clientTop}px`, width: `${r.width}px`, height: `${r.height}px`,
    fontFamily: look.fontFamily, fontSize: look.fontSize, fontWeight: look.fontWeight, lineHeight: look.lineHeight, letterSpacing: look.letterSpacing, fontVariantNumeric: look.fontVariantNumeric, padding: look.padding, justifyContent: look.textAlign === 'center' ? 'center' : 'start',
  })
  return ghost
}

/** Letters appear one by one over the real field, which already holds the full answer. Returns how long it takes. */
function typeIn(control: HTMLElement, input: HTMLInputElement, delay: number) {
  const step = Math.min(38, 620 / input.value.length), time = step * input.value.length + 300
  const ghost = ghostOf(control, input)
  ;[...input.value].forEach((c, i) => {
    const s = document.createElement('span')
    s.textContent = c
    s.style.setProperty('--d', `${delay + i * step}ms`); s.style.setProperty('--step', `${step}ms`)
    ghost.append(s)
  })
  control.append(ghost); control.dataset.typing = ''
  control.querySelector('.value > span')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay, fill: 'backwards' })
  const glow = control.animate([{}, { borderColor: '#161616', boxShadow: '0 0 0 4px #ffd60a8c', background: '#fff', offset: .2 }, { borderColor: '#161616', boxShadow: '0 0 0 4px #ffd60a8c', background: '#fff', offset: .7 }, {}], { duration: time + 250, delay })
  const end = () => { ghost.remove(); delete control.dataset.typing; glow.cancel(); clearTimeout(timer); control.removeEventListener('focusin', end); control.removeEventListener('pointerdown', end) }
  const timer = setTimeout(end, delay + time)
  // Someone who starts editing sees the real field at once.
  control.addEventListener('focusin', end); control.addEventListener('pointerdown', end)
  return time
}

const CHOSEN = 'main .tiles label:has(:checked), main .tiles [aria-selected=true], main .switch label:has(:checked)'

/** Call right before an autofill changes the answers. Plays only what changed, top to bottom, then wakes the main button. */
export function showFilled(focus = 'main .primary') {
  const form = document.querySelector<HTMLElement>('main form')
  if (!form) return
  const before = new Map([...form.querySelectorAll<HTMLInputElement>('.control input')].map(i => [i.id, i.value]))
  const chosen = new Set(document.querySelectorAll(CHOSEN))
  form.dataset.filling = ''
  requestAnimationFrame(() => {
    const button = form.querySelector<HTMLElement>('.primary')
    let at = 0, last = 0
    if (!calm()) form.querySelectorAll<HTMLElement>(`.control, ${CHOSEN}`).forEach(el => {
      if (!el.matches('.control')) {
        if (chosen.has(el)) return
        const start = { delay: at, fill: 'backwards', easing: 'cubic-bezier(.2, .8, .3, 1)' } as const
        el.animate([{ backgroundColor: '#f7f6f2', borderColor: '#dcd9d0', boxShadow: '0 0 0 0 #ffd60a00' }, { boxShadow: '0 0 0 5px #ffd60a8c', offset: .4 }, {}], { duration: 480, ...start })
        el.querySelector('.ok')?.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.15)', offset: .6 }, { transform: 'none' }], { duration: 420, ...start })
        last = Math.max(last, at + 420); at += 130
        return
      }
      const input = el.querySelector<HTMLInputElement>('input')
      if (!input?.value || input.type === 'date' || before.get(input.id) === input.value) return
      const time = typeIn(el, input, at)
      last = Math.max(last, at + time); at += time * .32
    })
    document.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true })
    setTimeout(() => { delete form.dataset.filling; if (last && button?.dataset.ready === 'true') wake(button) }, last)
  })
}

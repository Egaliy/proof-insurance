import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleAlert, Info, Minus, Plus, X, type LucideIcon, WandSparkles } from 'lucide-react'
import { wholeNumber, type Answers, type Problem } from './answers'
import { Eight } from './look'
import { Wheels } from './look/wheels'
import { goOn, stand, stopsIn, withKeys } from './keys'

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

const ICONS = { alert: CircleAlert, info: Info, check: Check, cross: X, right: ArrowRight, left: ArrowLeft }
export function Icon({ name }: { name: keyof typeof ICONS }) {
  const I = ICONS[name]
  return <I className="icon" aria-hidden="true" />
}

/** `told`: the note is read out together with the heading. */
export function Heading({ children, note, told }: { children: ReactNode; note?: ReactNode; told?: boolean }) {
  return (
    <div className="heading">
      <h1 id="step-title" tabIndex={-1} aria-describedby={told ? 'step-note' : undefined}>{children}</h1>
      {note && <p className="lead" id="step-note">{note}</p>}
    </div>
  )
}

/** Opens and closes what is inside instead of making it appear. What is closing stays visible until it is gone. */
export function Fold({ open, children }: { open: boolean; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), [keep, setKeep] = useState(open), last = useRef(children), was = useRef(open), run = useRef<Animation>(null), high = useRef(0)
  if (open) last.current = children
  const there = open || keep
  // The height it has right now, also halfway through.
  if (box.current && open !== was.current) high.current = box.current.offsetHeight
  useLayoutEffect(() => {
    if (open === was.current) return
    was.current = open
    const el = box.current
    if (calm() || !el) return setKeep(open)
    run.current?.cancel(); setKeep(true)
    const to = open ? el.scrollHeight : 0, from = high.current; high.current = 0
    const a = run.current = el.animate([{ height: `${from}px`, opacity: open ? 0 : 1, overflow: 'clip' }, { height: `${to}px`, opacity: open ? 1 : 0, overflow: 'clip' }], { duration: 520, easing: 'cubic-bezier(.6, 0, .15, 1)', fill: open ? 'none' : 'forwards' })
    a.onfinish = () => { if (!open) setKeep(false) }
  }, [open])
  return there ? <div ref={box} className="fold" inert={!open} aria-hidden={!open || undefined}>{last.current}</div> : null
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
          <div><span className="sr">Error: </span>{problem.text}
            {onFix && !!problem.fix?.length && <span className="fixes">{problem.fix.map(f => <button type="button" key={f.label} onClick={() => fix(f.patch)}>{f.label}</button>)}</span>}</div>
        </div>
      )}
    </div>
  )
}

/** The mark in a box you tick. It draws itself. */
export const Tick = () => <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9.500 16.800 14 21.200 22.800 11.600" pathLength={1} /></svg>

/** A small shake says: that character does not belong here. */
export function refuse(input: HTMLElement | null) {
  if (!calm()) input?.closest('.control')?.animate([{ transform: 'none' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], { duration: 220 })
}

export interface Suggestion { key: string; label: string; detail?: string; icon?: ReactNode; pick: () => void; /** Something is still missing in this field after the pick. */ stay?: boolean }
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
  only?: RegExp
  /** A line under the suggestions. */
  source?: string
  /** Said in the menu while there is nothing to pick. */
  status?: string
}
export function TextField({ id, label, value, onChange, hint, problem, onBlur, type = 'text', inputMode, autoComplete, disabled, min, valid, suggest = [], rest, lead, only, source, status }: TextProps) {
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
    if (e.key === 'Enter' && list[active]) {
      e.preventDefault()
      const s = list[active], el = e.currentTarget as HTMLElement
      pick(s)
      // Some picks move on by themselves. The others go to the next question here.
      if (!s.stay) setTimeout(() => { if (document.activeElement === el) goOn(el) }, 60)
    }
  }
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className={`control ${problem ? problem.kind : ''}`}>
        {lead}
        <input id={id} name={id} type={type} maxLength={1000} inputMode={inputMode} autoComplete={autoComplete} value={value} disabled={disabled} min={min}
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
  /** Some numbers have no price. A press or a drag may run past, then the number rolls back to the one this gives. `up` is the way it was going. */
  rollsTo?: (n: number, up: boolean) => number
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
export function NumberField({ id, label, value: saved, onChange, rollsTo, onBlur, problem, hint, prefix, step, min = 0, max = Infinity, first, commas, slider, less, more, quick, onFix, digits, loose, ends }: NumberProps) {
  const input = useRef<HTMLInputElement>(null)
  // The form is given the number it will roll back to at once. The far one is only shown, so it can never be sent.
  const [past, setPast] = useState<{ shown: string; to: string } | null>(null), back = useRef(0), far = useRef(false), dragging = useRef(false)
  const value = past && past.to === saved ? past.shown : saved
  const latest = useRef(value); latest.current = value
  const caret = useRef<number | null>(null)
  // The number that is already there gives way to the first digit typed.
  const fresh = useRef(false)
  const n = wholeNumber(value)
  // Number wheels turn when the number changes by a press or a drag. After a press the ruler glides there too, and the wheels count along.
  const box = useRef<HTMLSpanElement>(null), wheels = useRef<Wheels>(null), turning = useRef<{ from: string; way: 'step' | 'count' | 'drag' } | null>(null)
  const [glide, setGlide] = useState<number | null>(null), glideFrame = useRef(0), seen = useRef(0), motion = useRef({ x: 0, v: 0, to: 0, end: 0, count: false, on: false, last: 0 })
  const halt = () => { cancelAnimationFrame(glideFrame.current); motion.current.on = false; setGlide(null) }
  const still = () => { halt(); wheels.current?.stop() }
  const jump = (v: string, way: 'step' | 'count' = 'step') => { const was = latest.current; turning.current = { from: was, way }; latest.current = v; give(v, was) }
  const show = (v: number) => commas ? v.toLocaleString('en-GB') : String(v)
  const roll = (wait: number) => { clearTimeout(back.current); back.current = window.setTimeout(() => {
    if (dragging.current || !far.current) return
    turning.current = { from: latest.current, way: 'count' }; far.current = false; setPast(null)
  }, wait) }
  const give = (v: string, was: string) => {
    const n = wholeNumber(v), to = rollsTo && n !== null ? show(rollsTo(n, n >= (wholeNumber(was) ?? 0))) : v
    clearTimeout(back.current); far.current = to !== v; setPast(to === v ? null : { shown: v, to })
    if (to !== saved) onChange(to)
    if (to !== v) roll(420)
  }
  const drop = () => { if (!dragging.current) return; dragging.current = false; roll(140) }

  const hold = useRef(0), held = useRef(false)
  useEffect(() => () => { clearTimeout(hold.current); clearTimeout(back.current); cancelAnimationFrame(glideFrame.current); wheels.current?.stop() }, [])
  /** With Shift one press is ten. */
  const move = (dir: 1 | -1, far = false) => {
    const by = far ? step * 10 : step
    const now = wholeNumber(latest.current)
    const next = now === null ? first : dir > 0 ? far ? now + by : (Math.floor(now / by) + 1) * by : far ? now - by : (Math.ceil(now / by) - 1) * by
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

  const type = (el: HTMLInputElement) => {
    still(); clearTimeout(back.current); far.current = false; setPast(null)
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
    const m = motion.current
    // Plus and minus turn the wheels right away. A far jump counts along with the ruler.
    if (how.way !== 'count' || !slider) { m.count = false; w.turn(m.on ? seen.current : from, to); seen.current = to }
    if (!slider || how.way === 'drag') return halt()
    const fit = (x: number) => Math.min(slider.max, Math.max(slider.min, x))
    m.to = fit(to); m.end = to
    if (how.way === 'count') { m.count = true; if (!m.on) seen.current = from }
    // Already on its way: it keeps its speed and only gets a new place to go, however fast the presses come.
    if (m.on) return
    Object.assign(m, { x: fit(from), v: 0, on: true, last: performance.now() })
    const pull = 9.5, tick = (now: number) => {
      const dt = Math.min(.034, Math.max(0, (now - m.last) / 1000)); m.last = now
      for (let i = 0; i < 4; i++) { m.v += (pull * pull * (m.to - m.x) - 2 * pull * m.v) * dt / 4; m.x += m.v * dt / 4 }
      const there = Math.abs(m.to - m.x) < slider.step * .02 && Math.abs(m.v) < slider.step * .4
      if (m.count) { const n = there ? m.end : Math.round(m.x / slider.step) * slider.step; if (n !== seen.current) { w.turn(seen.current, n); seen.current = n } }
      if (there) { m.on = false; return setGlide(null) }
      setGlide(m.x); glideFrame.current = requestAnimationFrame(tick)
    }
    setGlide(m.x); glideFrame.current = requestAnimationFrame(tick)
  }, [value])
  useLayoutEffect(() => {
    if (caret.current === null || !input.current) return
    let at = 0, digits = caret.current
    while (digits > 0 && at < value.length) { if (value[at] !== ',') digits--; at++ }
    input.current.setSelectionRange(at, at); caret.current = null
  }, [value])
  const keys = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
    e.preventDefault(); move(e.key === 'ArrowUp' ? 1 : -1, e.shiftKey)
  }
  const button = (dir: 1 | -1) => (
    <button type="button" className="step" aria-label={dir > 0 ? more : less} disabled={n !== null && (dir > 0 ? n >= max : n <= min)}
      onPointerDown={() => press(dir)} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={e => e.preventDefault()}
      onClick={e => { if (!held.current) move(dir, e.shiftKey); held.current = false; onBlur?.() }}>
      {dir > 0 ? <Plus aria-hidden="true" /> : <Minus aria-hidden="true" />}
    </button>
  )
  // An empty field shows, in grey, the number that plus and minus begin with. It is never sent.
  const sample = `${prefix ?? ''}${show(first)}`
  const at = slider ? Math.min(slider.max, Math.max(slider.min, n ?? first)) : 0, drawn = glide ?? at
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className={`control number ${problem ? problem.kind : ''}`}>
        {button(-1)}
        <span ref={box} className="value" onClick={() => { const el = input.current!; el.focus(); if (fresh.current && el.selectionStart === el.selectionEnd) el.select(); fresh.current = false }}>
          {prefix && value && <span aria-hidden="true">{prefix}</span>}
          <input ref={input} id={id} name={id} inputMode="numeric" autoComplete="off" value={value} placeholder={sample} style={{ width: `calc(${Math.max((value || sample).replaceAll(',', '').length, 2)}ch + ${(value || sample).split(',').length - 1} * .27em + 4px)` }}
            aria-invalid={!!problem} aria-describedby={`${hint ? `${id}-hint ` : ''}${id}-note`}
            onFocus={e => { fresh.current = true; e.target.select() }}
            onChange={e => { fresh.current = false; type(e.target) }} onKeyDown={keys} onBlur={onBlur} />
        </span>
        {button(1)}
      </div>
      {slider && <div className={`ruler ${n === null ? 'empty' : ''}`}>
        <Ruler count={Math.min(41, (slider.max - slider.min) / slider.step + 1)} at={(drawn - slider.min) / (slider.max - slider.min)} />
        <input className="slider" type="range" aria-label={`${label}, slider`} aria-valuetext={n === null ? 'No answer yet' : `${prefix ?? ''}${show(at)}`} min={slider.min} max={slider.max} step={glide === null ? slider.step : 'any'} value={drawn}
          onPointerDown={() => { dragging.current = true }} onPointerUp={() => { drop(); if (!latest.current) { jump(show(at)); onBlur?.() } }} onPointerCancel={drop} onLostPointerCapture={drop} onTouchEnd={drop} onBlur={drop}
          onChange={e => { halt(); const was = latest.current, v = show(Math.round(+e.target.value / slider.step) * slider.step); turning.current = { from: was, way: 'drag' }; latest.current = v; give(v, was) }} />
      </div>}
      {ends && <p className="ends" aria-hidden="true"><span>{ends[0]}</span><span>{ends[1]}</span></p>}
      {quick && <div className="quick">{quick.map(q => <button type="button" key={q} aria-pressed={n === q} onClick={() => { if (n !== q) jump(show(q), 'count'); onBlur?.() }}>{prefix}{show(q)}</button>)}</div>}
      {hint && !problem && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      <Note id={`${id}-note`} problem={problem} onFix={onFix} />
    </div>
  )
}

/** Bars that fill up to the number and rise around it. */
function Ruler({ at, count }: { at: number; count: number }) {
  return <span className="bars" aria-hidden="true">{Array.from({ length: count }, (_, i) => {
    const far = Math.abs(i - at * (count - 1))
    return <i key={i} className={i <= at * (count - 1) + .01 ? 'on' : ''} style={{ transform: `scaleY(${(.32 + .68 * Math.exp(-(far ** 2) / 9)).toFixed(3)})` }} />
  })}</span>
}

interface Option<T> { value: T; label: string; detail?: string; icon?: LucideIcon }
/** One choice out of a few. `tiles` for big targets with icons, `switch` for two short answers. */
export function Choices<T extends string>({ id, legend, look = 'tiles', options, value, onChange, problem, onFix, children }: {
  id: string; legend: string; look?: 'tiles' | 'tiles icons' | 'tiles icons row' | 'switch'; value: T | ''; onChange: (v: T) => void; problem?: Problem; onFix?: OnFix; options: Option<T>[]; children?: ReactNode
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

/** A price. The new sum takes the place of the old one in one quick move, so no other sum can ever be read on the way. */
export function Price({ value }: { value: number }) {
  const box = useRef<HTMLSpanElement>(null), was = useRef<number>(null), text = value.toLocaleString('en-GB')
  useLayoutEffect(() => {
    const old = was.current, el = box.current!, number = el.children[1] as HTMLElement
    was.current = value
    if (old === value || calm()) return
    const time = { duration: 220, easing: 'cubic-bezier(.2, .8, .3, 1)' }
    if (old === null) { number.animate([{ opacity: 0, transform: 'translateY(-.12em)' }, { opacity: 1, transform: 'none' }], time); return }
    const wide = el.offsetWidth, gone = number.cloneNode() as HTMLElement
    gone.textContent = old.toLocaleString('en-GB'); gone.className = 'gone'; gone.style.left = `${number.offsetLeft}px`; el.append(gone)
    el.animate([{ width: `${number.offsetLeft + gone.offsetWidth}px` }, { width: `${wide}px` }], time)
    gone.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(.12em)' }], { duration: 90, easing: 'ease-in', fill: 'both' }).finished.catch(() => {}).finally(() => gone.remove())
    number.animate([{ opacity: 0, transform: 'translateY(-.12em)' }, { opacity: 1, transform: 'none' }], { duration: 150, delay: 80, easing: time.easing, fill: 'backwards' })
  }, [value])
  return <><span className="sr">£{text}</span><span className="price-box" aria-hidden="true" ref={box}><span>£</span><span>{text}</span></span></>
}

/** A box that glides to its new height when the words inside it change. */
export function Soft({ className, children }: { className: string; children: ReactNode }) {
  const el = useRef<HTMLDivElement>(null), was = useRef({ height: 0, width: 0 }), move = useRef<Animation>(null)
  useLayoutEffect(() => {
    const box = el.current!, from = move.current?.playState === 'running' ? box.offsetHeight : was.current.height
    move.current?.cancel()
    const now = { height: box.offsetHeight, width: box.offsetWidth }
    if (from && from !== now.height && was.current.width === now.width && !calm()) move.current = box.animate([{ height: `${from}px` }, { height: `${now.height}px` }], { duration: 400, easing: 'cubic-bezier(.3, .7, .2, 1)' })
    was.current = now
  })
  return <div ref={el} className={className}>{children}</div>
}

/** Where the visitor stands with the price. App fills it in, so every screen shows the same words. */
export const PriceNow = createContext<ReactNode>(null)

/** Back on the left, the price in the middle, the way forward on the right. Tab order follows the eye. */
export function Actions({ children, back, aid }: { children: ReactNode; aid?: ReactNode; back?: { label?: string; go: () => void } }) {
  // The gap keeps the end of the page clear of the blur.
  return <><div className="clear-end" aria-hidden="true" />
    <div className="actions">
      <Blur />
      {back && <button type="button" className="quiet back" onClick={back.go}><Icon name="left" /><span>{back.label ?? 'Back'}</span></button>}
      {aid}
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
      <Morph id={`${busy ? 'busy' : ''}${typeof children === 'string' ? children : ''}`}>{children}{!busy && <span className="end"><Icon name="right" /></span>}</Morph>
    </button>
    {!ready && <span className="sr" id={why}>Not ready yet. Press to see what is missing.</span>}
  </>
}

/** The words of a button. When they change, the old ones leave, the new ones come, and the button grows or shrinks to fit. */
export function Morph({ id, children }: { id: string; children: ReactNode }) {
  const el = useRef<HTMLSpanElement>(null), was = useRef<{ id: string; width: number; copy: Node } | null>(null)
  useLayoutEffect(() => {
    const box = el.current!, words = box.firstElementChild as HTMLElement, before = was.current
    box.getAnimations().forEach(a => a.cancel())
    const width = box.offsetWidth
    was.current = { id, width, copy: words.cloneNode(true) }
    if (!before || before.id === id || calm()) return
    box.querySelectorAll('.morph-old').forEach(o => o.remove())
    const old = before.copy as HTMLElement, ease = 'cubic-bezier(.3, .7, .2, 1)'
    old.classList.add('morph-old'); old.setAttribute('aria-hidden', 'true'); box.append(old)
    old.animate([{ opacity: 1, transform: 'translate(-50%, -50%)' }, { opacity: 0, transform: 'translate(-50%, -115%)' }], { duration: 300, easing: ease, fill: 'forwards' }).onfinish = () => old.remove()
    words.animate([{ opacity: 0, transform: 'translateY(65%)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 90, easing: ease, fill: 'backwards' })
    if (before.width !== width) box.animate([{ width: `${before.width}px` }, { width: `${width}px` }], { duration: 460, easing: ease })
  })
  return <span className="morph" ref={el}><span className="morph-in">{children}</span></span>
}

function wake(button: Element) {
  if (calm()) return
  button.animate([{ transform: 'scale(.97)' }, { transform: 'scale(1.035)', offset: .45 }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.3, .7, .3, 1)' })
  button.querySelector('.end')?.animate([{ transform: 'translateX(-10px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: 120, fill: 'backwards', easing: 'cubic-bezier(.2, .8, .3, 1)' })
}

/** Every screen starts at the top with focus on its heading, except the very first load. */
export function useScreenFocus(screen: string) {
  const was = useRef(screen)
  useEffect(() => {
    if (was.current === screen) return
    was.current = screen
    scrollTo(0, 0)
    // Back from changing one part of the check: go on from that part.
    const part = document.querySelector('main [data-back]')
    if (part) { part.querySelector('button')?.focus({ preventScroll: true }); part.scrollIntoView({ block: 'center' }); return }
    document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true })
    // Someone who came here with the keyboard can answer at once.
    const form = document.querySelector('main form.asks')
    if (!withKeys()) return
    if (form) stand(stopsIn(form).find(i => i.closest('.cards') && !i.value) ?? stopsIn(form)[0])
    else document.querySelector<HTMLElement>('main .check .primary')?.focus({ preventScroll: true })
  }, [screen])
}

/** Something new appeared below: bring all of it into view, and start there when a keyboard is at hand. */
export function follow(box: string, focus: string, wait = 0) {
  requestAnimationFrame(() => {
    if (focus && matchMedia('(hover: hover)').matches) document.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true })
    // Something above may still be folding. Scroll once it has its final height.
    const form = document.querySelector('main form')
    setTimeout(() => (!form || form.isConnected) && document.querySelector(box)?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }), calm() ? 0 : wait)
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

/** The helper that fills a page. While the letters run in, the button fills up too, and ends with a tick. */
export function Autofill({ fill, disabled }: { fill: () => void; disabled?: boolean }) {
  const [phase, setPhase] = useState<'' | 'busy' | 'done'>(''), timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const go = (e: { clientX: number; clientY: number; detail: number }) => {
    if (phase === 'busy') return
    onePress(e)
    timers.current.forEach(clearTimeout)
    fillTime = 0; fill()
    if (calm()) return
    setPhase('busy')
    // One frame later it is known how long the filling takes.
    requestAnimationFrame(() => { const ms = Math.max(1300, fillTime); timers.current = [window.setTimeout(() => setPhase('done'), ms), window.setTimeout(() => setPhase(''), ms + 1600)] })
  }
  return <button type="button" className="autofill" aria-label="Autofill" data-phase={phase || undefined} disabled={disabled} onClick={go}>
    <span className="fill-icon" aria-hidden="true"><WandSparkles /><Eight spin /><Tick /></span>
    <span className="fill-words" aria-hidden="true"><span>Autofill</span><span>Filling in</span><span>Done</span></span>
  </button>
}

/** On a phone the main button takes the place of Autofill once the page is filled. The second half of a double press must not land on it. */
function onePress({ clientX: x, clientY: y, detail }: { clientX: number; clientY: number; detail: number }) {
  if (!detail) return
  const drop = (e: MouseEvent) => { if (e.detail && Math.hypot(e.clientX - x, e.clientY - y) < 24) { e.preventDefault(); e.stopPropagation() } }
  addEventListener('click', drop, true); setTimeout(() => removeEventListener('click', drop, true), 600)
}

let fillTime = 0
type Stop = { el: HTMLElement; at: number }
/** The page travels with the filling, so every answer is seen as it lands. The first touch of the visitor takes the page back. */
function travel(form: HTMLElement, stops: Stop[], button: HTMLElement | null) {
  const start = performance.now(), end = stops[stops.length - 1].at, hands = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const
  let last = start, y = scrollY, on = true
  const stop = () => { on = false; hands.forEach(h => removeEventListener(h, stop, true)) }
  hands.forEach(h => addEventListener(h, stop, { capture: true, passive: true }))
  const middle = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return r.top + scrollY + r.height / 2 }
  const tick = (now: number) => {
    if (!on) return
    if (!form.isConnected) return stop()
    const t = now - start, i = Math.max(0, stops.filter(s => s.at <= t).length - 1), a = stops[i], b = stops[i + 1]
    const part = b ? Math.min(1, Math.max(0, (t - a.at) / (b.at - a.at))) : 0
    let to = middle(a.el) + (b ? (middle(b.el) - middle(a.el)) * part : 0) - innerHeight * .46
    if (!b && button) to = Math.max(to, button.getBoundingClientRect().bottom + scrollY + 24 - innerHeight)
    to = Math.min(document.documentElement.scrollHeight - innerHeight, Math.max(0, to))
    y += (to - y) * (1 - Math.exp(-Math.min(.05, (now - last) / 1000) * 6)); last = now
    scrollTo({ top: y, behavior: 'instant' })
    if (t > end + 1500 || (t > end && Math.abs(to - y) < 1)) return stop()
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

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
    // What is about to change. When it does not all fit on the screen, the page goes along, a little slower.
    const stops: Stop[] = [], news = [...form.querySelectorAll<HTMLElement>(`.control, ${CHOSEN}`)].filter(el => { if (!el.matches('.control')) return !chosen.has(el); const i = el.querySelector<HTMLInputElement>('input'); return !!i?.value && i.type !== 'date' && before.get(i.id) !== i.value })
    const along = !calm() && news.some(el => { const r = el.getBoundingClientRect(); return r.top < 110 || r.bottom > innerHeight - 110 }), pace = along ? 430 : 0
    if (!calm()) form.querySelectorAll<HTMLElement>(`.control, ${CHOSEN}`).forEach(el => {
      if (!el.matches('.control')) {
        if (chosen.has(el)) return
        const start = { delay: at, fill: 'backwards', easing: 'cubic-bezier(.2, .8, .3, 1)' } as const
        el.animate([{ color: '#161616', backgroundColor: '#f7f6f2', borderColor: '#dcd9d0', boxShadow: '0 0 0 0 #ffd60a00' }, { boxShadow: '0 0 0 5px #ffd60a8c', offset: .4 }, {}], { duration: 480, ...start })
        el.querySelector('.ok')?.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.15)', offset: .6 }, { transform: 'none' }], { duration: 420, ...start })
        stops.push({ el, at }); last = Math.max(last, at + 420); at += Math.max(130, pace)
        return
      }
      const input = el.querySelector<HTMLInputElement>('input')
      if (!input?.value || input.type === 'date' || before.get(input.id) === input.value) return
      const time = typeIn(el, input, at)
      stops.push({ el, at }); last = Math.max(last, at + time); at += Math.max(time * .32, pace)
    })
    document.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true })
    fillTime = last; if (along && stops.length) travel(form, stops, button)
    setTimeout(() => { delete form.dataset.filling; if (last && button?.isConnected && button.dataset.ready === 'true') wake(button) }, last)
  })
}

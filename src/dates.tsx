// Dates people can type or pick. Both ways always show the same answer.
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { LAST_START, TODAY, dateText, dayNumber, isoOf, type Problem } from './answers'
import { Note, refuse } from './ui'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const THIS_YEAR = +TODAY.slice(0, 4)
/** Monday is 0. */
const weekday = (iso: string) => (new Date(`${iso}T00:00Z`).getUTCDay() + 6) % 7
const shift = (iso: string, days: number) => new Date((dayNumber(iso) + days) * 864e5).toISOString().slice(0, 10)
const inRange = (iso: string) => iso >= TODAY && iso <= LAST_START

interface Props { id: string; label: string; value: string; onChange: (v: string) => void; onBlur: () => void; problem?: Problem }

function yearNote(y: number) {
  const years = THIS_YEAR - y
  return years === 0 ? 'Started this year. Good luck!' : years >= 100 ? `${years} years. Longer than sliced bread.` : `About ${years} ${years === 1 ? 'year' : 'years'} in business`
}
/** Most small businesses are young, so the last years are one press away. Older ones type four digits. */
export function YearField({ id, label, value, onChange, onBlur, problem }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const year = /^\d{4}$/.test(value) && +value >= 1800 && +value <= THIS_YEAR ? +value : null
  const first = THIS_YEAR - 10
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className={`control ${problem ? problem.kind : ''}`}>
        <input ref={input} id={id} name={id} inputMode="numeric" autoComplete="off" value={value} aria-invalid={!!problem} aria-describedby={`${id}-says ${id}-note`} onBlur={onBlur}
          onChange={e => { const v = e.target.value.replace(/\D/g, '').slice(0, 4); if (v !== e.target.value) refuse(e.target); onChange(v) }} />
        {value.length < 4 && <span className="rest" aria-hidden="true"><span>{value}</span>{'YYYY'.slice(value.length)}</span>}
        <span className="says" id={`${id}-says`}>{year === null ? '' : yearNote(year)}</span>
      </div>
      <div className="years">
        {Array.from({ length: 11 }, (_, i) => THIS_YEAR - i).map(y => <button type="button" key={y} aria-pressed={year === y} onClick={() => { onChange(String(y)); onBlur() }}>{y}</button>)}
        <button type="button" aria-pressed={year !== null && year < first} onClick={() => { if (year === null || year >= first) onChange(''); input.current?.focus() }}>Earlier</button>
      </div>
      <Note id={`${id}-note`} problem={problem} />
    </div>
  )
}

const show = (v: string) => /^\d{4}-\d\d-\d\d$/.test(v) ? v.split('-').reverse().join(' / ') : v
/** Puts the slashes in. "7" can only be the 7th, so it becomes "07 / " at once. */
export function maskDate(typed: string, was = '') {
  if (typed.length < was.length) return typed.replace(/[ /]+$/, '')
  const parts = typed.replace(/[^\d/.\- ]/g, '').split(/[ /.-]+/)
  const digits = parts.map((p, i) => p.length === 1 && i < 2 && i < parts.length - 1 ? `0${p}` : p).join('').slice(0, 8)
  let d = digits
  if (/^[4-9]/.test(d)) d = `0${d}`
  if (/^\d\d[2-9]/.test(d)) d = `${d.slice(0, 2)}0${d.slice(2)}`
  d = d.slice(0, 8)
  return d.length >= 4 ? `${d.slice(0, 2)} / ${d.slice(2, 4)} / ${d.slice(4)}` : d.length >= 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d
}

export function DateField({ id, label, value, onChange, onBlur, problem }: Props) {
  const chosen = isoOf(show(value)) ?? '', text = show(value)
  const [month, setMonth] = useState((inRange(chosen) ? chosen : TODAY).slice(0, 7))
  // The day the arrow keys stand on.
  const [day, setDay] = useState(inRange(chosen) ? chosen : TODAY)
  const grid = useRef<HTMLDivElement>(null), move = useRef(false)
  const see = (iso: string) => { setDay(iso); setMonth(iso.slice(0, 7)) }
  useEffect(() => { if (inRange(chosen)) see(chosen) }, [chosen])
  useEffect(() => { if (move.current) { move.current = false; grid.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus() } }, [day])
  const type = (v: string) => {
    const next = maskDate(v, text)
    if (/[^\d/.\- ]/.test(v)) refuse(document.getElementById(id))
    onChange(isoOf(next) ?? next)
  }
  const pick = (iso: string) => { onChange(iso); onBlur() }
  const [y, m] = month.split('-').map(Number), first = `${month}-01`
  const turn = (by: number) => { const d = new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 10); setMonth(d.slice(0, 7)); setDay(d < TODAY ? TODAY : d) }
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const keys = (e: KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, PageUp: -28, PageDown: 28, Home: -weekday(day), End: 6 - weekday(day) }[e.key]
    if (by === undefined) return
    e.preventDefault()
    const to = shift(day, by)
    if (inRange(to) && to !== day) { move.current = true; see(to) }
  }
  const quick: [string, string][] = [['Tomorrow', shift(TODAY, 1)], ['Next Monday', shift(TODAY, 7 - weekday(TODAY))], ['1 January', `${THIS_YEAR + 1}-01-01`]]
  const away = inRange(chosen) ? dayNumber(chosen) - dayNumber(TODAY) : null
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className={`control ${problem ? problem.kind : ''}`}>
        <input id={id} name={id} inputMode="numeric" autoComplete="off" value={text} aria-invalid={!!problem} aria-describedby={`${id}-says ${id}-note`} onChange={e => type(e.target.value)}
          onBlur={() => { const short = /^(\d\d \/ \d\d \/ )(\d\d)$/.exec(text), full = short && isoOf(`${short[1]}20${short[2]}`); if (full) onChange(full); onBlur() }} />
        {text.length < 14 && <span className="rest" aria-hidden="true"><span>{text}</span>{'DD / MM / YYYY'.slice(text.length)}</span>}
        <span className="says" id={`${id}-says`}>{away === null ? '' : `${DAYS[weekday(chosen)]}${away === 0 ? ', today' : away === 1 ? ', tomorrow' : `, in ${away} days`}`}</span>
      </div>
      <Note id={`${id}-note`} problem={problem} />
      <div className="calendar">
        <div className="month">
          <button type="button" aria-label="Month before" disabled={month <= TODAY.slice(0, 7)} onClick={() => turn(-1)}><ChevronLeft aria-hidden="true" /></button>
          <strong aria-live="polite">{MONTHS[m - 1]} {y}</strong>
          <button type="button" aria-label="Month after" disabled={month >= LAST_START.slice(0, 7)} onClick={() => turn(1)}><ChevronRight aria-hidden="true" /></button>
        </div>
        <div className="week" aria-hidden="true">{DAYS.map(d => <span key={d}>{d.slice(0, 2)}</span>)}</div>
        <div className="days" key={month} ref={grid} role="group" aria-label={`${MONTHS[m - 1]} ${y}. Arrow keys move between days.`} onKeyDown={keys}>
          {Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`).map((iso, i) => (
            <button type="button" key={iso} style={i ? undefined : { gridColumnStart: weekday(first) + 1 }} className={iso === TODAY ? 'today' : ''} disabled={!inRange(iso)} tabIndex={iso === day ? 0 : -1}
              aria-label={`${DAYS[weekday(iso)]} ${dateText(iso)}`} aria-pressed={iso === chosen} onClick={() => pick(iso)}>{i + 1}</button>
          ))}
        </div>
        <div className="quick">{quick.map(([name, iso]) => <button type="button" key={name} aria-pressed={iso === chosen} onClick={() => pick(iso)}>{name}</button>)}</div>
      </div>
    </div>
  )
}

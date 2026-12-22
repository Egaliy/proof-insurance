// The whole way without a mouse. Arrows choose, Enter goes on to the next question, and after the last one to the next step.
import { useEffect, useState, type KeyboardEvent } from 'react'

const root = globalThis.document?.documentElement
if (root) {
  addEventListener('keydown', e => { if (!['Shift', 'Control', 'Alt', 'Meta'].includes(e.key) && !e.metaKey && !e.ctrlKey) root.dataset.keys = '' }, true)
  addEventListener('pointerdown', () => { delete root.dataset.keys }, true)
}
/** True while the last thing that was used is the keyboard. */
export const withKeys = () => 'keys' in root.dataset

/** Every question of a form, one stop each. A group of choices counts once. */
export function stopsIn(form: Element) {
  return [...form.querySelectorAll<HTMLInputElement>('input:not([type=range], :disabled)')].filter(i => {
    if (i.closest('[inert]')) return false
    if (i.type !== 'radio') return true
    const group = [...form.querySelectorAll<HTMLInputElement>(`input[name="${i.name}"]`)]
    return i === (group.find(g => g.checked) ?? group[0])
  })
}
export function stand(el?: HTMLInputElement | null) {
  if (!el) return
  el.focus({ preventScroll: true })
  if (['text', 'email'].includes(el.type)) el.select()
  const r = (el.closest('label') ?? el).getBoundingClientRect()
  if (r.top < 110 || r.bottom > innerHeight - 120) el.closest('.field')?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}
/** Goes to the question after this one, or sends the form when there is none. */
export function goOn(from: HTMLElement) {
  const form = from.closest('form')
  if (!form) return
  const next = stopsIn(form).find(s => s !== from && (s as HTMLInputElement).name !== (from as HTMLInputElement).name && !!(from.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING))
  if (next) stand(next); else form.requestSubmit()
}

/** `stuck` shows what is wrong with a field and says whether something is. */
export function enterGoesOn(e: KeyboardEvent, stuck: (id: string) => boolean) {
  const el = e.target as HTMLInputElement
  if (e.defaultPrevented || el.tagName !== 'INPUT') return
  if (el.type === 'checkbox' && el.closest('.covers') && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
    e.preventDefault()
    const all = [...el.closest('.covers')!.querySelectorAll<HTMLInputElement>('input')]
    return all[(all.indexOf(el) + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length].focus()
  }
  if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
  e.preventDefault()
  if (e.repeat) return
  if (e.metaKey || e.ctrlKey) return el.form?.requestSubmit()
  if (el.type === 'checkbox') {
    // The first Enter chooses, so nobody walks past the covers without one. A second cover is only taken on purpose, with Space.
    if (!el.closest('.covers')?.querySelector(':checked')) return el.click()
    const boxes = [...el.closest('.covers')!.querySelectorAll<HTMLInputElement>('input')], after = boxes[boxes.indexOf(el) + 1]
    return after ? after.focus() : goOn(el)
  }
  if (el.type === 'radio') {
    if (!el.checked) el.click()
    // What the choice opens has to be there first.
    return void setTimeout(() => goOn(el), 30)
  }
  if (!stuck(el.id)) goOn(el)
}

type Hint = [keys: string, does: string][]
function hintFor(el: Element | null): Hint {
  if (!(el instanceof HTMLElement)) return []
  if (el.closest('.days')) return [['← → ↑ ↓', 'move'], ['Enter', 'pick the day']]
  if (el.matches('.answers .quiet')) return [['↑ ↓', 'move'], ['Enter', 'change']]
  if (el.matches('h1') && document.querySelector('#agree')) return [['↓', 'to your answers'], ['Enter', 'to accept']]
  if (!(el instanceof HTMLInputElement)) return []
  if (el.id === 'agree') return [['Enter', el.checked ? 'go to payment' : 'accept'], ['↑', 'to your answers']]
  if (el.type === 'checkbox') return el.closest('.covers')?.querySelector(':checked') ? [['Space', el.checked ? 'take off' : 'add'], ['Enter', 'next']] : [['↑ ↓', 'move'], ['Enter', 'choose']]
  if (el.type === 'radio') return [['← →', 'choose'], ['Enter', 'next']]
  if (el.type === 'range') return [['← →', 'change'], ['Enter', 'next']]
  if (el.id === 'startDate') return [['↓', 'to the calendar'], ['Enter', 'next']]
  if (el.closest('.number')) return [['↑ ↓', 'change'], ['Enter', 'next']]
  if (el.getAttribute('aria-expanded') === 'true') return [['↑ ↓', 'choose'], ['Enter', el.getAttribute('aria-activedescendant') || el.id === 'trade' ? 'pick' : 'next']]
  return [['Enter', 'next']]
}
/** What the keys do right now. Only there for someone who uses them. */
export function KeyHint() {
  const [hint, setHint] = useState<Hint>([])
  useEffect(() => {
    let t = 0
    const look = () => { clearTimeout(t); t = window.setTimeout(() => setHint(withKeys() ? hintFor(document.activeElement) : []), 40) }
    look()
    for (const e of ['focusin', 'keyup', 'pointerdown', 'input']) addEventListener(e, look)
    return () => { clearTimeout(t); for (const e of ['focusin', 'keyup', 'pointerdown', 'input']) removeEventListener(e, look) }
  }, [])
  return hint.length ? <p className="key-hint" aria-hidden="true">{hint.map(([k, does]) => <span key={k}><kbd>{k}</kbd>{does}</span>)}</p> : null
}

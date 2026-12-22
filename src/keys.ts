// The whole way without a mouse. Arrows choose, Enter turns a box on or off, and everywhere else goes on to the next question, and after the last one to the next step.
import type { KeyboardEvent } from 'react'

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
    const all = [...el.closest('.covers')!.querySelectorAll<HTMLInputElement>('input')], to = all[all.indexOf(el) + (e.key === 'ArrowDown' ? 1 : -1)]
    // Down from the last cover leads on: to its amount, or to the main button.
    if (to) to.focus(); else if (e.key === 'ArrowDown') { const amount = stopsIn(el.form!).find(s => !s.closest('.covers')); if (amount) stand(amount); else el.form!.querySelector<HTMLElement>('.primary')?.focus() }
    return
  }
  if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
  e.preventDefault()
  if (e.repeat) return
  if (e.metaKey || e.ctrlKey) return el.form?.requestSubmit()
  // On a box Enter does what Space does: on and off.
  if (el.type === 'checkbox') return el.click()
  if (el.type === 'radio') {
    if (!el.checked) el.click()
    // What the choice opens has to be there first.
    return void setTimeout(() => goOn(el), 30)
  }
  if (!stuck(el.id)) goOn(el)
}

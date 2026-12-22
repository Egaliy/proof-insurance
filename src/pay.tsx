// The payment form is the card itself. Focus walks from field to field on its own.
import { useState, type KeyboardEvent } from 'react'
import type { Problem } from './answers'
import { TEST_CARD, type Card } from './machine'
import { Autofill, TextField, showFilled } from './ui'
import { Eight, Lines, Wordmark } from './look'

const digitsOf = (v: string) => v.replace(/\D/g, '')
const TEST = digitsOf(TEST_CARD.number)

export function cardProblems(c: Card) {
  const p: Partial<Record<keyof Card, Problem>> = {}
  const e = (text: string): Problem => ({ kind: 'error', text })
  const digits = digitsOf(c.number)
  if (!digits) p.number = e('Enter the test card number.')
  else if (digits !== TEST) p.number = e(TEST.startsWith(digits) ? `This number needs 16 digits. It has ${digits.length}.` : 'Only the test card works here: 4242 4242 4242 4242. Please do not enter a real card.')
  const m = /^(\d{2})\s*\/?\s*(\d{2})$/.exec(c.expiry.trim())
  if (!c.expiry.trim()) p.expiry = e('Enter the expiry date.')
  else if (!m || +m[1] < 1 || +m[1] > 12) p.expiry = e('Enter the month and year, like 12 / 30.')
  else if (+m[2] * 12 + +m[1] < 26 * 12 + 12) p.expiry = e('This date has passed. Use 12 / 30.')
  if (!c.cvc.trim()) p.cvc = e('Enter the security code.')
  else if (!/^\d{3}$/.test(c.cvc.trim())) p.cvc = e('Enter 3 digits, like 123.')
  if (!c.name.trim()) p.name = e('Enter the name on the card.')
  return p
}

const groups = (v: string) => digitsOf(v).slice(0, 16).replace(/(.{4})(?=.)/g, '$1 ')
/** 1230 becomes 12 / 30, and 4 can only be April. */
export function maskExpiry(v: string, was = '') {
  if (v.length < was.length) return v.replace(/[ /]+$/, '')
  let d = digitsOf(v)
  if (/^[2-9]/.test(d) || /^\d\s*\//.test(v)) d = `0${d}`
  d = d.slice(0, 4)
  return d.length >= 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d
}

const ORDER = ['cardNumber', 'cardExpiry', 'cardCvc', 'cardName']
const to = (id: string) => document.querySelector<HTMLElement>(id)?.focus()

export function CardForm({ card, set, all, busy, name, onFill }: { card: Card; set: (p: Partial<Card>) => void; all: boolean; busy: boolean; name: string; onFill: () => void }) {
  const [at, setAt] = useState(''), [left, setLeft] = useState<Set<string>>(new Set())
  const found = cardProblems(card), [asked, setAsked] = useState<Set<string>>(new Set()), id = (f: keyof Card) => ({ number: 'cardNumber', expiry: 'cardExpiry', cvc: 'cardCvc', name: 'cardName' })[f]
  // A wrong number shows at the first digit that does not fit, not after sixteen.
  const wrong = !!card.number && !TEST.startsWith(digitsOf(card.number))
  const show = (f: keyof Card, id: string) => all || asked.has(id) || (left.has(id) && card[f]) || (f === 'number' && wrong) ? found[f] : undefined
  const next = (c: Card) => { const p = cardProblems(c); return p.number ? '#cardNumber' : p.expiry ? '#cardExpiry' : p.cvc ? '#cardCvc' : p.name ? '#cardName' : 'main .primary' }
  const change = (patch: Partial<Card>, done: boolean) => { set(patch); if (done) requestAnimationFrame(() => to(next({ ...card, ...patch }))) }
  const back = (e: KeyboardEvent) => {
    const el = e.target as HTMLInputElement, i = ORDER.indexOf(el.id)
    if (e.key === 'Enter' && i >= 0) {
      const f = (['number', 'expiry', 'cvc', 'name'] as const)[i]
      // A field with a mistake says so. A good one passes on to the next that is open, and the last one pays.
      if (found[f]) { e.preventDefault(); setAsked(a => new Set(a).add(id(f))) } else if (Object.keys(found).length) { e.preventDefault(); to(next(card)) } else if (e.repeat) e.preventDefault()
      return
    }
    if (e.key === 'Backspace' && i > 0 && !el.value) { e.preventDefault(); to(`#${ORDER[i - 1]}`) }
  }
  const text = (f: keyof Card, id: string) => ({ id, value: card[f], problem: show(f, id), valid: !found[f], disabled: busy, onBlur: () => setLeft(l => new Set(l).add(id)) })
  const digits = digitsOf(card.number).length
  // The card is the form: every field sits where it is printed on a real one. The code is on the back, so the back looks out from behind.
  return (
    <div className="pay" data-busy={busy || undefined}>
      <Lines run />
      <div className="cards" onKeyDown={back} onFocus={e => setAt(e.target.id)} onBlur={() => setAt('')} data-at={at || undefined}>
        <div className="bank front">
          <div className="bank-top"><Wordmark /><span>Test card</span></div>
          <TextField label="Test card number" autoComplete="off" inputMode="numeric" rest={wrong ? '' : '4242 4242 4242 4242'.slice(card.number.length)}
            {...text('number', 'cardNumber')} onChange={v => { const number = groups(v); change({ number }, digitsOf(number) === TEST && number.length > card.number.length) }} />
          <div className="bank-low">
            <TextField label="Name on card" autoComplete="off" max={40} {...text('name', 'cardName')} onChange={name => set({ name })} />
            <TextField label="Expiry date" autoComplete="off" inputMode="numeric" rest={'MM / YY'.slice(card.expiry.length)}
              {...text('expiry', 'cardExpiry')} onChange={v => { const expiry = maskExpiry(v, card.expiry); change({ expiry }, !cardProblems({ ...card, expiry }).expiry && expiry.length > card.expiry.length) }} />
          </div>
          {/* Sixteen digits draw the eight. */}
          <Eight part={wrong ? 0 : digits / 16} />
        </div>
        <div className="bank rear">
          <TextField label="Security code" autoComplete="off" inputMode="numeric" rest={'123'.slice(card.cvc.length)}
            {...text('cvc', 'cardCvc')} onChange={v => { const cvc = digitsOf(v).slice(0, 3); change({ cvc }, cvc.length === 3 && card.cvc.length < 3) }} />
        </div>
      </div>
      <div className="demo-note">
        <p><strong>No money moves.</strong> Use the test card, never a real one. Any future date and any three digits work with it.</p>
        <Autofill disabled={busy} fill={() => { showFilled(); set({ ...TEST_CARD, name }); onFill() }} />
      </div>
    </div>
  )
}

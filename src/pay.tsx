// The payment form. A drawn card fills in as the visitor types, and focus walks from field to field by itself.
import { useState, type KeyboardEvent } from 'react'
import { WandSparkles } from 'lucide-react'
import type { Problem } from './answers'
import { TEST_CARD, type Card } from './machine'
import { TextField, showFilled } from './ui'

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

/** For the eyes only. Screen readers have the fields. */
function Plastic({ card, at }: { card: Card; at: string }) {
  const digits = digitsOf(card.number), expiry = digitsOf(card.expiry)
  return (
    <div className="plastic" data-side={at === 'cardCvc' ? 'back' : 'front'} aria-hidden="true">
      <div className="face front">
        <p className="plastic-top"><b>Proof</b><span>Test card</span></p>
        <p className="digits" data-on={at === 'cardNumber' || undefined}>{[0, 4, 8, 12].map(g => <span key={g}>{[0, 1, 2, 3].map(i => { const c = digits[g + i]; return <i key={`${i}${c ?? ''}`} className={c ? 'in' : ''}>{c ?? '•'}</i> })}</span>)}</p>
        <p className="plastic-low"><span data-on={at === 'cardName' || undefined}>{card.name.trim() || 'Name on card'}</span><span data-on={at === 'cardExpiry' || undefined}>{expiry.slice(0, 2).padEnd(2, '•')} / {expiry.slice(2).padEnd(2, '•')}</span></p>
      </div>
      <div className="face rear"><p className="strip" /><p className="code"><span>Security code</span><b>{card.cvc.padEnd(3, '•')}</b></p></div>
    </div>
  )
}

export function CardForm({ card, set, all, busy, name, onFill }: { card: Card; set: (p: Partial<Card>) => void; all: boolean; busy: boolean; name: string; onFill: () => void }) {
  const [at, setAt] = useState(''), [left, setLeft] = useState<Set<string>>(new Set())
  const found = cardProblems(card)
  // A wrong number shows at the first digit that does not fit, not after sixteen.
  const wrong = !!card.number && !TEST.startsWith(digitsOf(card.number))
  const show = (f: keyof Card, id: string) => all || (left.has(id) && card[f]) || (f === 'number' && wrong) ? found[f] : undefined
  const next = (c: Card) => { const p = cardProblems(c); return p.expiry ? '#cardExpiry' : p.cvc ? '#cardCvc' : p.name ? '#cardName' : 'main .primary' }
  const change = (patch: Partial<Card>, done: boolean) => { set(patch); if (done) requestAnimationFrame(() => to(next({ ...card, ...patch }))) }
  const back = (e: KeyboardEvent) => {
    const el = e.target as HTMLInputElement, i = ORDER.indexOf(el.id)
    if (e.key === 'Backspace' && i > 0 && !el.value) { e.preventDefault(); to(`#${ORDER[i - 1]}`) }
  }
  const text = (f: keyof Card, id: string) => ({ id, value: card[f], problem: show(f, id), valid: !found[f], disabled: busy, onBlur: () => setLeft(l => new Set(l).add(id)) })
  return (
    <div className="card pay">
      <div className="stage"><Plastic card={card} at={at} /></div>
      <div className="demo-note">
        <p><strong>No money moves.</strong> Use the test card, never a real one.</p>
        <button type="button" className="autofill" disabled={busy} onClick={() => { showFilled(); set({ ...TEST_CARD, name }); onFill() }}><WandSparkles aria-hidden="true" />Autofill</button>
      </div>
      <div className="fields" onKeyDown={back} onFocus={e => setAt(e.target.id)} onBlur={() => setAt('')}>
        <TextField label="Test card number" autoComplete="off" inputMode="numeric" rest={wrong ? '' : '4242 4242 4242 4242'.slice(card.number.length)} hint="Any future date and any three digits work with it."
          {...text('number', 'cardNumber')} onChange={v => { const number = groups(v); change({ number }, digitsOf(number) === TEST && number.length > card.number.length) }} />
        <div className="pair">
          <TextField label="Expiry date" autoComplete="off" inputMode="numeric" rest={'MM / YY'.slice(card.expiry.length)}
            {...text('expiry', 'cardExpiry')} onChange={v => { const expiry = maskExpiry(v, card.expiry); change({ expiry }, !cardProblems({ ...card, expiry }).expiry && expiry.length > card.expiry.length) }} />
          <TextField label="Security code" autoComplete="off" inputMode="numeric" rest={'123'.slice(card.cvc.length)}
            {...text('cvc', 'cardCvc')} onChange={v => { const cvc = digitsOf(v).slice(0, 3); change({ cvc }, cvc.length === 3 && card.cvc.length < 3) }} />
        </div>
        <TextField label="Name on card" autoComplete="off" max={40} {...text('name', 'cardName')} onChange={name => set({ name })} />
      </div>
    </div>
  )
}

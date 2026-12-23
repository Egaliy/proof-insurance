// The payment form is the card itself. Focus walks from field to field on its own.
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { Problem } from './answers'
import { TEST_CARD, TEST_NUMBERS, type Card, type Refusal } from './machine'
import { Autofill, Fold, TextField, showFilled } from './ui'
import { Eight, Lines, Wordmark } from './look'

const digitsOf = (v: string) => v.replace(/\D/g, '')
const TEST = digitsOf(TEST_CARD.number)

/** The check every card number carries (Luhn): every second digit from the right counts double, and the sum ends in 0. One wrong digit always breaks it. */
export function addsUp(number: string) {
  const sum = [...digitsOf(number)].reverse().reduce((t, c, i) => { const d = +c * (i % 2 ? 2 : 1); return t + (d > 9 ? d - 9 : d) }, 0)
  return sum % 10 === 0
}

export function cardProblems(c: Card) {
  const p: Partial<Record<keyof Card, Problem>> = {}
  const e = (text: string): Problem => ({ kind: 'error', text })
  const digits = digitsOf(c.number)
  if (!digits) p.number = e('Enter the test card number.')
  else if (digits.length < 16) p.number = e(`This number needs 16 digits. It has ${digits.length}.`)
  else if (!addsUp(digits)) p.number = e('This card number looks incorrect. Check the digits and try again.')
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

/** Cards to try. Each one ends in its own way. */
const TRY: { name: string; ends: string; card: Partial<Card>; breaks?: boolean }[] = [
  { name: 'Success', ends: '4242', card: {} },
  { name: 'Declined', ends: '0002', card: { number: '4000 0000 0000 0002' } },
  { name: 'Insufficient funds', ends: '9995', card: { number: '4000 0000 0000 9995' } },
  { name: 'Expired', ends: '0069', card: { number: '4000 0000 0000 0069' } },
  { name: 'Wrong code', ends: 'code 321', card: { cvc: '321' } },
  { name: 'Invalid number', ends: '4243', card: { number: '4242 4242 4242 4243' } },
  { name: 'Not a test card', ends: '1111', card: { number: '4111 1111 1111 1111' } },
  { name: 'System error', ends: 'fails once', card: {}, breaks: true },
]

export const REFUSALS: Record<Refusal, (price: string) => [title: string, text: string]> = {
  system: p => ['The payment didn’t go through', `You haven’t been charged. Your ${p} quote and test card details are saved. Please try again.`],
  refused: p => ['Your card was declined', `The bank didn’t say why. You haven’t been charged, and your ${p} quote is still accepted. Try a different card.`],
  funds: p => ['Insufficient funds', `The bank couldn’t take ${p}. You haven’t been charged, and your quote is still accepted. Try a different card.`],
  expired: p => ['Your card has expired', `You haven’t been charged, and your ${p} quote is still accepted. Try a different card.`],
  code: p => ['The security code doesn’t match', `It’s the three digits on the back. On the test card they’re 123. You haven’t been charged, and your ${p} quote is still accepted.`],
  unknown: p => ['This is not a test card', `The demo takes only its own test cards, so nothing was sent, charged or saved. Please don’t use a real card. Your ${p} quote is still accepted.`],
}

/** What the bank said, short, at the field it is about. A tick there would say the opposite. */
const AT_FIELD: Partial<Record<Refusal, string>> = { code: 'This code doesn’t match.', refused: 'This card was declined.', funds: 'There isn’t enough money on this card.', expired: 'This card has expired.', unknown: 'This isn’t a test card.' }

const ORDER = ['cardNumber', 'cardExpiry', 'cardCvc', 'cardName']
const to = (id: string) => document.querySelector<HTMLElement>(id)?.focus()

export function CardForm({ card, set, all, busy, name, refusal, onFill, broken, setBroken }: { /** The next payment fails on our side. */ broken: boolean; setBroken: (on: boolean) => void; refusal: Refusal | null; card: Card; set: (p: Partial<Card>) => void; all: boolean; busy: boolean; name: string; onFill: () => void }) {
  const [at, setAt] = useState(''), [left, setLeft] = useState<Set<string>>(new Set())
  const found = cardProblems(card), [asked, setAsked] = useState<Set<string>>(new Set()), id = (f: keyof Card) => ({ number: 'cardNumber', expiry: 'cardExpiry', cvc: 'cardCvc', name: 'cardName' })[f]
  // A mistyped number shows with its last digit. Before that there is nothing to check.
  const typed = digitsOf(card.number), wrong = typed.length === 16 && !addsUp(typed), cards = useRef<HTMLDivElement>(null)
  // The other cards come with Autofill. Someone who types a card by hand has no use for them.
  const [more, setMore] = useState(typed in TEST_NUMBERS)
  // A refusal shakes the card a little.
  useEffect(() => {
    if (!refusal || refusal === 'system') return
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) cards.current?.animate([0, -9, 8, -5, 3, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 520, easing: 'ease-out' })
  }, [refusal])
  const pick = (c: Partial<Card>, breaks = false) => { setBroken(breaks); const full = { ...TEST_CARD, name, ...c }; showFilled(cardProblems(full).number ? '#cardNumber' : 'main .primary'); set(full); onFill() }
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
  // It goes away with the first change to the card.
  const said = (f: keyof Card): Problem | undefined => refusal && AT_FIELD[refusal] && f === (refusal === 'code' ? 'cvc' : 'number') ? { kind: 'error', text: AT_FIELD[refusal] } : undefined
  const text = (f: keyof Card, id: string) => ({ id, value: card[f], problem: show(f, id) ?? said(f), valid: !found[f] && !said(f), disabled: busy, onBlur: () => setLeft(l => new Set(l).add(id)) })
  const digits = digitsOf(card.number).length
  // The card is the form: every field sits where it is printed on a real one. The code is on the back, so the back looks out from behind.
  return (
    <div className="pay" data-busy={busy || undefined}>
      <Lines run />
      <div className="cards" ref={cards} onKeyDown={back} onFocus={e => setAt(e.target.id)} onBlur={() => setAt('')} data-at={at || undefined}>
        <div className="bank front">
          <div className="bank-top"><Wordmark /><span>Test card</span></div>
          <TextField label="Test card number" autoComplete="off" inputMode="numeric" rest={TEST.startsWith(typed) ? '4242 4242 4242 4242'.slice(card.number.length) : ''}
            {...text('number', 'cardNumber')} onChange={v => { const number = groups(v); change({ number }, digitsOf(number).length === 16 && addsUp(number) && number.length > card.number.length) }} />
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
        <p><strong>No real money will be taken.</strong> {more ? 'Choose a test card to try different payment outcomes.' : 'Autofill puts in a test card. Never use a real one.'}</p>
        <Autofill disabled={busy} fill={() => { pick({}); setMore(true) }} />
      </div>
      <Fold open={more}><div className="try" role="group" aria-label="Test cards">
        {TRY.map(t => { const c = { ...TEST_CARD, ...t.card }; return <button key={t.name} type="button" disabled={busy} aria-pressed={t.breaks ? broken : !broken && c.number === card.number && c.cvc === card.cvc} onClick={() => pick(t.card, t.breaks)}><b>{t.name}</b><span>{t.ends}</span></button> })}
      </div></Fold>
    </div>
  )
}

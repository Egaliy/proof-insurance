import { useEffect, useState, type Dispatch, type FormEvent } from 'react'
import { FORM_STEPS, SECTION_TITLES, STEP_FIELDS, TERMS, addressText, activityText, people, problemsIn, summary, type Answers, type Field, type FormStep, type Problem, type Problems } from './answers'
import { TEST_CARD, currentQuote, isAccepted, isStale, previousQuote, type Action, type Card, type State } from './machine'
import { Employees, Excluded, StepForm } from './forms'
import { Actions, Heading, Icon, Note, TextField, focusFirstProblem } from './ui'
import { WAIT } from './useJourney'

interface P { state: State; dispatch: Dispatch<Action> }

/** Show a problem once its field was left, or once Continue was pressed. */
function useProblems(step: FormStep, a: Answers) {
  const [touched, setTouched] = useState<Set<Field>>(new Set())
  const [all, setAll] = useState(false)
  const found = problemsIn(step, a)
  const shown = Object.fromEntries(Object.entries(found).filter(([f]) => all || touched.has(f as Field))) as Problems
  return {
    shown, touch: (f: Field) => setTouched(t => new Set(t).add(f)),
    /** True when everything is fine. Otherwise shows every problem and moves to the first. */
    check: () => { if (!Object.keys(found).length) return true; setAll(true); focusFirstProblem(); return false },
  }
}

// ---- Questionnaire ----

const STEP_COPY: Record<FormStep, [title: string, note: string]> = {
  activity: ['What does your business do?', 'No account needed. We save your answers in this browser as you go.'],
  details: ['Tell us about your business', 'You only enter this once. We reuse it for your quote and payment.'],
  cover: ['What should we cover?', 'Choose what you need. Each one says what it is for.'],
  questions: ['A few more questions', 'These help us work out your price.'],
}

export function FormScreen({ step, state, dispatch }: P & { step: FormStep }) {
  const { shown, touch, check } = useProblems(step, state.answers)
  const i = FORM_STEPS.indexOf(step)
  const submit = (e: FormEvent) => { e.preventDefault(); if (check()) dispatch({ type: 'submitStep', step }) }
  return (
    <form onSubmit={submit} noValidate>
      <Heading note={STEP_COPY[step][1]}>{STEP_COPY[step][0]}</Heading>
      <StepForm step={step} a={state.answers} set={patch => dispatch({ type: 'answer', patch })} problems={shown} touch={touch} />
      <Actions>
        <button className="primary">{state.fromCheck ? 'Save and go back to check' : 'Continue'}</button>
        {i > 0 && !state.fromCheck && <button type="button" className="quiet" onClick={() => dispatch({ type: 'go', screen: FORM_STEPS[i - 1] })}>Back</button>}
      </Actions>
    </form>
  )
}

function Summary({ rows }: { rows: [string, string][] }) {
  return <dl className="rows">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
}

export function CheckScreen({ state, dispatch }: P) {
  return <>
    <Heading note="Read them through. You can change anything before we work out your price.">Check your answers</Heading>
    {FORM_STEPS.map(step => (
      <section className="block" key={step}>
        <header><h2>{SECTION_TITLES[step]}</h2>
          <button className="quiet" onClick={() => dispatch({ type: 'go', screen: step })}>Edit<span className="sr"> {SECTION_TITLES[step].toLowerCase()}</span></button></header>
        <Summary rows={summary(step, state.answers)} />
      </section>
    ))}
    <Actions>
      <button className="primary" onClick={() => dispatch({ type: 'requestQuote' })}>Get my price</button>
      <button className="quiet" onClick={() => dispatch({ type: 'go', screen: 'questions' })}>Back</button>
    </Actions>
  </>
}

// ---- Working out the price ----

export function Dough({ state, ms }: { state: 'rising' | 'flat'; ms?: number }) {
  return (
    <svg className={`dough ${state}`} style={{ '--ms': `${ms ?? 0}ms` } as React.CSSProperties} viewBox="0 0 320 230" aria-hidden="true">
      <g className="dome">
        <path d="M44 150C44 60 100 22 160 22s116 38 116 128z" fill="#FFF" stroke="#3A0B2E" strokeWidth="6" />
        <path d="M92 92c10-22 28-34 48-38" fill="none" stroke="#FFD84D" strokeWidth="9" strokeLinecap="round" />
        {state === 'rising'
          ? <g fill="#3A0B2E"><circle cx="138" cy="112" r="6" /><circle cx="184" cy="112" r="6" /><path d="M148 124q13 13 26 0" fill="none" stroke="#3A0B2E" strokeWidth="5" strokeLinecap="round" /></g>
          : <g fill="none" stroke="#3A0B2E" strokeWidth="5" strokeLinecap="round"><path d="M130 112h16M176 112h16M150 132q11-9 22 0" /></g>}
      </g>
      <path d="M22 146h276c0 50-42 78-88 78H110c-46 0-88-28-88-78z" fill="#C8103E" stroke="#3A0B2E" strokeWidth="6" strokeLinejoin="round" />
      <path d="M60 176c8 16 22 24 38 26" fill="none" stroke="#FF9CC2" strokeWidth="8" strokeLinecap="round" />
    </svg>
  )
}

export function RatingScreen({ state, dispatch }: P) {
  const recalc = state.request?.kind === 'recalc'
  const ms = recalc ? WAIT.recalc : WAIT.quote
  const n = state.answers.employees
  const lines = recalc
    ? [`Employees changed to ${n}`, 'Keeping your cover the same', 'Working out your new price']
    : ['Reading your answers', 'Adding your cover', `Working out a price for ${people(n)}`]
  const [at, setAt] = useState(0)
  useEffect(() => {
    if (!state.request) return
    setAt(0)
    const ts = [1, 2].map(i => setTimeout(() => setAt(i), (ms / 3) * i))
    return () => ts.forEach(clearTimeout)
  }, [state.request, ms])

  if (state.failed) return (
    <div>
      <Dough state="flat" />
      <Heading note="Something went wrong on our side. All your answers are saved, and no quote was made.">We could not get your price</Heading>
      <Actions>
        <button className="primary" onClick={() => dispatch({ type: 'requestQuote' })}>Try again</button>
        <button className="quiet" onClick={() => dispatch({ type: 'go', screen: 'check' })}>Back to my answers</button>
      </Actions>
    </div>
  )
  return (
    <div>
      <Dough state="rising" ms={ms} />
      <Heading note="This takes a few seconds. Your answers are saved.">{recalc ? 'Updating your price' : 'Working out your price'}</Heading>
      <ol className="progress-lines">
        {lines.map((l, i) => <li key={l} className={i < at ? 'past' : i === at ? 'now' : ''}>
          <span className="mark" aria-hidden="true">{i < at && <Icon name="check" />}</span>{l}<span className="sr">{i < at ? ', done' : i === at ? ', in progress' : ', waiting'}</span></li>)}
      </ol>
      <p className="sr" role="status">{lines[at]}</p>
    </div>
  )
}

// ---- The quote ----

function CoverDetails() {
  return (
    <section className="block">
      <h2>What is covered</h2>
      <div className="terms">
        <div><h3>Public liability</h3><p className="figure">Up to {TERMS.liabilityLimit}</p>
          <p>If a customer or passer-by is hurt, or their things are damaged, because of your business.</p></div>
        <div><h3>Business equipment</h3><p className="figure">£15,000 of cover</p>
          <p>For the things you use to run the shop, like your oven and mixer.</p></div>
        <div><h3>What you pay on an equipment claim</h3><p className="figure">The first {TERMS.excess}</p>
          <p>This is called the excess. If a £1,000 mixer is covered by a claim, you pay £250 and we pay £750.</p></div>
      </div>
      <Excluded />
    </section>
  )
}

export function QuoteScreen({ state, dispatch }: P) {
  const quote = currentQuote(state)!
  const before = previousQuote(state)
  const { answers } = state

  if (isStale(state)) return <>
    <Heading note="Something went wrong on our side. Your change is saved, so you do not need to enter it again.">We could not update your price</Heading>
    <div className="compare">
      <div className="price old"><span className="tag">Out of date</span><p className="amount"><s>£{quote.monthly}</s> <small>a month</small></p><p>For {people(quote.employees)}</p></div>
      <div className="price waiting"><span className="tag">Needs a new price</span><p className="amount">?</p><p>For {people(answers.employees)}</p></div>
    </div>
    <p className="plain">You can continue to payment once we have a current price.</p>
    <Actions>
      <button className="primary" onClick={() => dispatch({ type: 'saveEdit' })}>Try again</button>
      <button className="quiet" onClick={() => dispatch({ type: 'openEdit', section: 'employees' })}>Change my answers</button>
    </Actions>
  </>

  const changed = before && before.employees !== quote.employees ? before : null
  const gap = changed ? quote.monthly - changed.monthly : 0
  return <>
    {changed ? <>
      <Heading>Your new price is £{quote.monthly} a month</Heading>
      <div className="compare">
        <div className="price old"><span className="tag">Before</span><p className="amount">£{changed.monthly} <small>a month</small></p><p>For {people(changed.employees)}</p></div>
        <div className="price new"><span className="tag">Now</span><p className="amount">£{quote.monthly} <small>a month</small></p><p>For {people(quote.employees)}</p></div>
      </div>
      <div className="reason">
        <p className="gap">{gap > 0 ? '+' : '−'}£{Math.abs(gap)}</p>
        <p><strong>You changed employees from {changed.employees} to {quote.employees}.</strong> That is the only reason the price went {gap > 0 ? 'up' : 'down'} by £{Math.abs(gap)} a month. Your cover is exactly the same.</p>
      </div>
    </> : <>
      <Heading note={`For ${answers.businessName}, ${addressText(answers)}`}><span className="big">£{quote.monthly}</span> a month</Heading>
      {before && <p className="plain">Your answers are updated. The price is still £{quote.monthly} a month.</p>}
    </>}

    <section className="basis">
      <div><h2>{people(quote.employees)}</h2><p>{changed ? 'Your price is now based on this number.' : 'Your price is based on this number. Is it still right?'}</p></div>
      <button className="secondary" onClick={() => dispatch({ type: 'openEdit', section: 'employees' })}>Change<span className="sr"> number of employees</span></button>
    </section>
    <CoverDetails />
    <section className="block">
      <header><h2>Your other answers</h2><button className="quiet" onClick={() => dispatch({ type: 'openEdit', section: 'questions' })}>Edit<span className="sr"> your other answers</span></button></header>
      <Summary rows={[['Business activity', activityText(answers)], ...summary('questions', answers).filter(([k]) => k !== 'Employees')]} />
    </section>
    <Actions>
      <button className="primary" onClick={() => dispatch({ type: 'go', screen: 'accept' })}>Continue with £{quote.monthly} a month</button>
    </Actions>
  </>
}

// ---- Editing a saved quote ----

export function EditScreen({ state, dispatch }: P) {
  const draft = state.draft ?? state.answers
  const quote = currentQuote(state)!
  const saved = state.answers
  const [open, setOpen] = useState<Set<FormStep>>(new Set())
  const [all, setAll] = useState(false)
  const [touched, setTouched] = useState<Set<Field>>(new Set())
  const section = state.editing
  useEffect(() => {
    if (section && section !== 'employees') {
      setOpen(o => new Set(o).add(section))
      requestAnimationFrame(() => document.getElementById(`edit-${section}`)?.scrollIntoView({ block: 'start' }))
    }
  }, [section])

  const set = (patch: Partial<Answers>) => dispatch({ type: 'answer', patch })
  const touch = (f: Field) => setTouched(t => new Set(t).add(f))
  const found = Object.fromEntries(FORM_STEPS.map(s => [s, problemsIn(s, draft)])) as Record<FormStep, Problems>
  const show = (p: Problems) => Object.fromEntries(Object.entries(p).filter(([f]) => all || touched.has(f as Field))) as Problems
  const form = { a: draft, set, touch }

  const save = (e: FormEvent) => {
    e.preventDefault()
    const bad = FORM_STEPS.filter(s => Object.keys(found[s]).some(f => f !== 'employees'))
    if (bad.length || found.questions.employees) {
      setAll(true); setOpen(o => new Set([...o, ...bad])); focusFirstProblem(); return
    }
    dispatch({ type: 'saveEdit' })
  }
  const others = FORM_STEPS.filter(s => STEP_FIELDS[s].some(f => f !== 'employees' && JSON.stringify(draft[f]) !== JSON.stringify(saved[f])))
  const countChanged = draft.employees.trim() !== saved.employees
  const anything = countChanged || others.length > 0
  const stale = isStale(state)

  return (
    <form onSubmit={save} noValidate>
      <Heading note={stale ? 'Your last price is out of date. Save to get a new one.' : `Your £${quote.monthly} quote stays as it is until you save.`}>Change your answers</Heading>
      <section className="block edit-count">
        <Employees {...form} problems={show(found.questions)} hint={`Your quote has ${quote.employees}. Count everyone you employ, full or part time.`} />
        {countChanged && !found.questions.employees && <p className="changed"><Icon name="info" /><span>Changing {saved.employees} to {draft.employees.trim()}. We will work out a new price when you save.</span></p>}
      </section>
      <h2 className="group-title">Your other answers stay the same</h2>
      {FORM_STEPS.map(step => (
        <section className="block" key={step} id={`edit-${step}`}>
          <header><h3>{SECTION_TITLES[step]}{others.includes(step) && <span className="tag">Changed</span>}</h3>
            {!open.has(step) && <button type="button" className="quiet" onClick={() => setOpen(o => new Set(o).add(step))}>Edit<span className="sr"> {SECTION_TITLES[step].toLowerCase()}</span></button>}</header>
          {open.has(step)
            ? <StepForm step={step} hideEmployees {...form} problems={show(found[step])} />
            : <Summary rows={summary(step, draft).filter(([k]) => k !== 'Employees')} />}
        </section>
      ))}
      <Actions>
        <button className="primary">{anything || stale ? 'Save and update price' : 'Keep my answers'}</button>
        <button type="button" className="quiet" onClick={() => dispatch({ type: 'cancelEdit' })}>Cancel</button>
      </Actions>
    </form>
  )
}

// ---- Review and accept ----

export function Tray({ monthly, paid }: { monthly: number; paid?: boolean }) {
  return (
    <div className="tray" aria-hidden="true">
      {Array.from({ length: TERMS.payments }, (_, i) => <span key={i} className={i ? '' : 'first'} style={{ '--i': i } as React.CSSProperties}>{i ? `£${monthly}` : paid ? 'Paid' : 'Today'}</span>)}
    </div>
  )
}

export function AcceptScreen({ state, dispatch }: P) {
  const quote = currentQuote(state)!
  const [ticked, setTicked] = useState(isAccepted(state))
  const [problem, setProblem] = useState<Problem>()
  const total = quote.monthly * TERMS.payments
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!ticked) { setProblem({ kind: 'error', text: 'Tick the box to accept this quote, or go back and change it.' }); focusFirstProblem(); return }
    dispatch({ type: 'accept' })
  }
  return (
    <form onSubmit={submit} noValidate>
      <Heading note="Read this before you accept. You have not paid anything yet.">Review and accept</Heading>
      <section className="block">
        <header><h2>Payments</h2></header>
        <Tray monthly={quote.monthly} />
        <p className="plain"><strong>12 equal payments of £{quote.monthly}, £{total} in total.</strong> You pay the first £{quote.monthly} at checkout, then 11 monthly payments of £{quote.monthly}. There are no extra fees.</p>
      </section>
      <section className="block">
        <header><h2>Cover</h2><button type="button" className="quiet" onClick={() => dispatch({ type: 'openEdit', section: 'employees' })}>Edit<span className="sr"> your answers</span></button></header>
        <Summary rows={[
          ['Business', `${state.answers.businessName}, ${addressText(state.answers)}`],
          ['Employees', String(quote.employees)],
          ['Cover dates', `${TERMS.start} to ${TERMS.end}`],
          ['Public liability', `Up to ${TERMS.liabilityLimit}`],
          ['Business equipment', '£15,000 of cover'],
          ['Equipment excess', `You pay the first ${TERMS.excess} of each equipment claim`],
          ['Not covered', 'Stock spoilage'],
        ]} />
      </section>
      <div className="field accept">
        <label className="agree">
          <input type="checkbox" checked={ticked} aria-invalid={!!problem} aria-describedby="agree-note" onChange={e => { setTicked(e.target.checked); setProblem(undefined) }} />
          <span className="mark" aria-hidden="true"><Icon name="check" /></span>
          <span>I accept this quote: £{quote.monthly} a month for {people(quote.employees)}, with the cover shown above.</span>
        </label>
        <p className="hint">If you change an answer later, you will need to accept again.</p>
        <Note id="agree-note" problem={problem} />
      </div>
      <Actions>
        <button className="primary">Accept and go to payment</button>
        <button type="button" className="quiet" onClick={() => dispatch({ type: 'go', screen: 'quote' })}>Back to quote</button>
      </Actions>
    </form>
  )
}

// ---- Checkout ----

function cardProblems(c: Card) {
  const p: Partial<Record<keyof Card, Problem>> = {}
  const e = (text: string): Problem => ({ kind: 'error', text })
  if (!c.name.trim()) p.name = e('Enter the name on the card.')
  const digits = c.number.replace(/\D/g, '')
  if (!digits) p.number = e('Enter the test card number.')
  else if (digits !== '4242424242424242') p.number = e('Only the test card works here: 4242 4242 4242 4242. Please do not enter a real card.')
  const m = /^(\d{2})\s*\/?\s*(\d{2})$/.exec(c.expiry.trim())
  if (!c.expiry.trim()) p.expiry = e('Enter the expiry date.')
  else if (!m || +m[1] < 1 || +m[1] > 12) p.expiry = e('Enter the month and year, like 12 / 30.')
  else if (+m[2] * 12 + +m[1] < 26 * 12 + 12) p.expiry = e('This date has passed. Use 12 / 30.')
  if (!c.cvc.trim()) p.cvc = e('Enter the security code.')
  else if (!/^\d{3}$/.test(c.cvc.trim())) p.cvc = e('Enter 3 digits, like 123.')
  return p
}

export function CheckoutScreen({ state, dispatch }: P) {
  const quote = currentQuote(state)!
  const busy = !!state.request
  const { card } = state
  const [all, setAll] = useState(false)
  const found = cardProblems(card)
  const shown = all ? found : {}
  const set = (patch: Partial<Card>) => dispatch({ type: 'card', patch })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (Object.keys(found).length) { setAll(true); focusFirstProblem(); return }
    dispatch({ type: 'pay' })
  }
  const groups = (v: string) => v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})(?=.)/g, '$1 ')
  return (
    <form onSubmit={submit} noValidate aria-busy={busy}>
      <Heading note={`First of 12 payments. It starts your cover on ${TERMS.start}.`}>Pay £{quote.monthly} today</Heading>
      {state.failed === 'payment' && !busy && (
        <div className="banner bad" role="alert">
          <Icon name="alert" />
          <div><strong>The payment did not go through</strong><p>You have not been charged. Your accepted £{quote.monthly} quote and the test card details are still here, so you can try again.</p></div>
        </div>
      )}
      <div className="test-card">
        <div><h2>This is a demo checkout</h2>
          <p>No money moves. Do not enter a real card. Use this test card:</p>
          <p className="test-details"><strong>4242 4242 4242 4242</strong><span>Expiry 12 / 30</span><span>Security code 123</span></p></div>
        <button type="button" className="secondary" disabled={busy} onClick={() => { set({ ...TEST_CARD, name: state.answers.contactName }); setAll(false) }}>Fill in test card</button>
      </div>
      <TextField id="cardName" label="Name on card" autoComplete="off" value={card.name} onChange={name => set({ name })} problem={shown.name} disabled={busy} />
      <TextField id="cardNumber" label="Test card number" autoComplete="off" inputMode="numeric" value={card.number} onChange={v => set({ number: groups(v) })} problem={shown.number} disabled={busy} />
      <div className="pair">
        <TextField id="cardExpiry" label="Expiry date" autoComplete="off" value={card.expiry} onChange={expiry => set({ expiry })} problem={shown.expiry} disabled={busy} />
        <TextField id="cardCvc" label="Security code" autoComplete="off" inputMode="numeric" value={card.cvc} onChange={cvc => set({ cvc })} problem={shown.cvc} disabled={busy} />
      </div>
      <Summary rows={[['Due today', `£${quote.monthly}`], ['Then', `11 monthly payments of £${quote.monthly}`], ['Total', `£${quote.monthly * 12}, no extra fees`], ['Receipt for', state.answers.email]]} />
      <p className="sr" role="status">{busy ? 'Processing your test payment' : ''}</p>
      <Actions>
        <button className="primary" aria-disabled={busy}>{busy ? <><span className="spinner" aria-hidden="true" />Processing payment</> : state.failed === 'payment' ? `Try again, pay £${quote.monthly}` : `Pay £${quote.monthly} test payment`}</button>
        {!busy && <button type="button" className="quiet" onClick={() => dispatch({ type: 'go', screen: 'accept' })}>Back</button>}
      </Actions>
    </form>
  )
}

// ---- Confirmation ----

export function DoneScreen({ state, dispatch }: P) {
  const p = state.policy!
  const a = state.answers
  return <>
    <Heading note={`Thank you, ${a.contactName}. Your demo policy is active and the first payment went through.`}>{a.businessName} is covered</Heading>
    <div className="receipt-slot">
      <article className="receipt" aria-labelledby="policy-title">
        <header><h2 id="policy-title">Demo policy</h2><span className="tag active"><Icon name="check" />Active</span></header>
        <Summary rows={[
          ['Policy reference', TERMS.reference],
          ['Cover dates', `${TERMS.start} to ${TERMS.end}`],
          ['Employees', String(p.employees)],
          ['Agreed price', `£${p.monthly} a month`],
          ['Public liability', `Up to ${TERMS.liabilityLimit}`],
          ['Business equipment', `£15,000, with a ${TERMS.excess} excess per equipment claim`],
          ['Not covered', 'Stock spoilage'],
        ]} />
        <h2>Payment receipt</h2>
        <Summary rows={[
          ['Paid', `£${p.paid} on ${TERMS.start}`],
          ['Card', `Test card ending ${p.cardEnding}`],
          ['Still to pay', `11 monthly payments of £${p.monthly}`],
          ['Total for the year', `£${p.monthly * 12}, no extra fees`],
        ]} />
      </article>
    </div>
    <p className="plain">This is a demo. No real policy exists, no money was taken and no email was sent.</p>
    <Actions>
      <button className="secondary" onClick={() => print()}>Print receipt</button>
      <button className="quiet" onClick={() => dispatch({ type: 'reset' })}>Start a new demo</button>
    </Actions>
  </>
}

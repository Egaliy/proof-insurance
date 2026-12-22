import { useEffect, useState, type Dispatch, type FormEvent } from 'react'
import { Copy, WandSparkles } from 'lucide-react'
import { FORM_STEPS, SAMPLE, SECTION_TITLES, STEP_FIELDS, TERMS, TODAY, addressText, activityText, coverDates, dateText, limitsIn, people, problemsIn, summary, type Answers, type Field, type FormStep, type Problem, type Problems } from './answers'
import { TEST_CARD, currentQuote, isAccepted, isStale, previousQuote, type Action, type Card, type State } from './machine'
import { Employees, Excluded, StepForm } from './forms'
import { Actions, Primary, Heading, Icon, Note, Price, TextField, focusFirstProblem, showFilled } from './ui'
import { Loops, Tangle, Waiting } from './look'
import { WAIT } from './useJourney'

interface P { state: State; dispatch: Dispatch<Action> }

/** Show a problem once its field was left, or once Continue was pressed. */
function useProblems(step: FormStep, a: Answers) {
  const [touched, setTouched] = useState<Set<Field>>(new Set())
  const [all, setAll] = useState(false)
  const found = problemsIn(step, a)
  const shown = Object.fromEntries(Object.entries(found).filter(([f]) => all || touched.has(f as Field))) as Problems
  return {
    shown, found, touch: (f: Field) => setTouched(t => new Set(t).add(f)),
    /** True when everything is fine. Otherwise shows every problem and moves to the first. */
    check: () => { if (!Object.keys(found).length) return true; if (found.trade) setTouched(t => new Set(t).add('trade')); else setAll(true); focusFirstProblem(); return false },
  }
}

// ---- Questionnaire ----

const STEP_COPY: Record<FormStep, [title: string, note: string]> = {
  details: ['What does your business do?', 'No account needed. We save your answers in this browser as you go.'],
  cover: ['What should we cover?', 'Choose what you need. Each one says what it is for.'],
  questions: ['A few more questions', 'These help us work out your price.'],
}

export function FormScreen({ step, state, dispatch }: P & { step: FormStep }) {
  const { shown, found, touch, check } = useProblems(step, state.answers)
  const i = FORM_STEPS.indexOf(step)
  const submit = (e: FormEvent) => { e.preventDefault(); if (check()) dispatch({ type: 'submitStep', step }) }
  // For this demo: puts in the Willow Bakery answers for this step.
  const fill = () => {
    showFilled()
    dispatch({ type: 'answer', patch: Object.fromEntries(STEP_FIELDS[step].map(f => [f, SAMPLE[f]])) as Partial<Answers> })
  }
  return (
    <form onSubmit={submit} noValidate>
      <div className="heading-row">
        <Heading note={STEP_COPY[step][1]}>{STEP_COPY[step][0]}</Heading>
        <button type="button" className="autofill" onClick={fill}><WandSparkles aria-hidden="true" />Autofill</button>
      </div>
      <StepForm step={step} a={state.answers} set={patch => dispatch({ type: 'answer', patch })} problems={shown} found={found} touch={touch} />
      <Actions back={i > 0 && !state.fromCheck ? { go: () => dispatch({ type: 'go', screen: FORM_STEPS[i - 1] }) } : undefined}>
        <Primary found={found}>{state.fromCheck ? 'Save and go back' : 'Continue'}</Primary>
      </Actions>
    </form>
  )
}

function Summary({ rows }: { rows: [string, string][] }) {
  return <dl className="rows">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v.includes('@') ? <>{v.split('@')[0]}<wbr />@{v.split('@')[1]}</> : v}</dd></div>)}</dl>
}

export function CheckScreen({ state, dispatch }: P) {
  return <>
    <Heading note="Read them through. You can change anything before we work out your price.">Check your answers</Heading>
    {FORM_STEPS.map(step => (
      <section className="card" key={step}>
        <header><h2>{SECTION_TITLES[step]}</h2>
          <button className="quiet" onClick={() => dispatch({ type: 'go', screen: step })}>Edit<span className="sr"> {SECTION_TITLES[step].toLowerCase()}</span></button></header>
        <Summary rows={summary(step, state.answers)} />
      </section>
    ))}
    <Actions back={{ go: () => dispatch({ type: 'go', screen: 'questions' }) }}>
      <button className="primary" onClick={() => dispatch({ type: 'requestQuote' })}>Get my price<Icon name="right" /></button>
    </Actions>
  </>
}

// ---- Working out the price ----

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
      <Heading note="Something went wrong on our side. All your answers are saved, and no quote was made.">We could not get your price</Heading>
      <Actions back={{ label: 'Back to my answers', go: () => dispatch({ type: 'go', screen: 'check' }) }}>
        <button className="primary" onClick={() => dispatch({ type: 'requestQuote' })}>Try again</button>
      </Actions>
    </div>
  )
  return (
    <div>
      <Heading note="This takes a few seconds. Your answers are saved.">{recalc ? 'Updating your price' : 'Working out your price'}</Heading>
      <Waiting ms={ms} people={Number(n)} />
      <ol className="progress-lines">
        {lines.map((l, i) => <li key={l} className={i < at ? 'past' : i === at ? 'now' : ''}>
          <span className="mark" aria-hidden="true">{i < at && <Icon name="check" />}</span>{l}<span className="sr">{i < at ? ', done' : i === at ? ', in progress' : ', waiting'}</span></li>)}
      </ol>
      <p className="sr" role="status">{lines[at]}</p>
    </div>
  )
}

// ---- Good answers without a price ----

export function NoPriceScreen({ state, dispatch }: P) {
  const limits = limitsIn(state.answers)
  const get = () => {
    limits.forEach(l => dispatch({ type: 'answer', patch: l.problem.fix![0].patch }))
    dispatch({ type: 'requestQuote' })
  }
  return <>
    <Heading note="Your answers are fine and they are saved. We just do not have a price for this yet, and we will not guess one.">{limits.length ? 'We cannot price this yet' : 'Now we can price this'}</Heading>
    {limits.length > 0 && <section className="card">
      <h2>To see a price, change {limits.length === 1 ? 'this' : 'these'}</h2>
      <ul className="limits">{limits.map(l => (
        <li key={l.field}><div><span>{l.name}</span><strong>{l.answer}</strong></div>
          <div className="fixes">{l.problem.fix!.map(f => <button key={f.label} onClick={() => { dispatch({ type: 'answer', patch: f.patch }); requestAnimationFrame(() => document.querySelector<HTMLElement>('main .limits button, main .primary')?.focus()) }}>{f.label}</button>)}</div></li>
      ))}</ul>
    </section>}
    <p className="plain">Our example, the only one this demo can price: a retail bakery in one leased shop, with 2 or 4 employees.</p>
    <Actions back={{ go: () => dispatch({ type: 'go', screen: 'check' }) }}>
      <button className="primary" onClick={get}>{limits.length ? 'Use our example' : 'Get my price'}<Icon name="right" /></button>
    </Actions>
  </>
}

// ---- The quote ----

function CoverDetails() {
  const row = (title: string, figure: string, text: string) => (
    <li><span className="yes"><Icon name="check" /></span><div><h3>{title}</h3><p>{text}</p></div><b>{figure}</b></li>
  )
  return (
    <section className="card">
      <h2>What is covered</h2>
      <ul className="terms">
        {row('Public liability', `Up to ${TERMS.liabilityLimit}`, 'For when someone is hurt, or their things are damaged, because of your business.')}
        {row('Business equipment', '£15,000 of cover', 'For the things you use to do your work, like tools, machines or an oven.')}
        <li><span className="yes"><Icon name="info" /></span><div><h3>What you pay on an equipment claim</h3><p>This is called the excess. If a £1,000 mixer is covered by a claim, you pay £250 and we pay £750.</p></div><b>The first {TERMS.excess}</b></li>
      </ul>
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
    <Actions back={{ label: 'Change my answers', go: () => dispatch({ type: 'openEdit', section: 'employees' }) }}>
      <button className="primary" onClick={() => dispatch({ type: 'saveEdit' })}>Try again</button>
    </Actions>
  </>

  const changed = before && before.employees !== quote.employees ? before : null
  const gap = changed ? quote.monthly - changed.monthly : 0
  return <>
    <Heading note={changed ? undefined : `For ${answers.businessName}, ${addressText(answers)}`}>{changed ? 'Your new price is ready' : 'Your price is ready'}</Heading>
    <section className="card hero">
      <Loops n={quote.employees} ms={1100} />
      <p className="amount"><Price value={quote.monthly} from={changed?.monthly} /> <small>a month</small></p>
      {changed ? <>
        <p className="was"><span>Before</span> <strong>£{changed.monthly} a month</strong> <span className="delta">{gap > 0 ? '+' : '−'}£{Math.abs(gap)}</span></p>
        <p className="reason"><strong>You changed employees from {changed.employees} to {quote.employees}.</strong> That is the only reason the price went {gap > 0 ? 'up' : 'down'} by £{Math.abs(gap)} a month. Your cover is exactly the same.</p>
      </> : <p className="reason">{before ? `Your answers are updated. The price is still £${quote.monthly} a month.` : 'Paid monthly for 12 months, with no extra fees.'}</p>}
      <div className="basis">
        <div><h2>{people(quote.employees)}</h2><p>{changed ? 'Your price is now based on this.' : 'Your price is based on this. Is it still right?'}</p></div>
        <button className="secondary" onClick={() => dispatch({ type: 'openEdit', section: 'employees' })}>Change<span className="sr"> number of employees</span></button>
      </div>
    </section>
    <CoverDetails />
    <section className="card">
      <header><h2>Your other answers</h2><button className="quiet" onClick={() => dispatch({ type: 'openEdit', section: 'questions' })}>Edit<span className="sr"> your other answers</span></button></header>
      <Summary rows={[['Business activity', activityText(answers)], ...summary('questions', answers).filter(([k]) => k !== 'Employees')]} />
    </section>
    <Actions>
      <button className="primary" onClick={() => dispatch({ type: 'go', screen: 'accept' })}>Continue<Icon name="right" /></button>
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
  const found = Object.fromEntries(FORM_STEPS.map(s => [s, { ...Object.fromEntries(limitsIn(draft).filter(l => l.step === s).map(l => [l.field, l.problem])), ...problemsIn(s, draft) }])) as Record<FormStep, Problems>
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
      <div className="heading-row">
        <Heading note={stale ? 'Your last price is out of date. Save to get a new one.' : `Your £${quote.monthly} quote stays as it is until you save.`}>Change your answers</Heading>
        <button type="button" className="autofill" onClick={() => { showFilled(); set({ employees: '4' }) }}><WandSparkles aria-hidden="true" />Autofill</button>
      </div>
      <section className="card edit-count">
        <Employees {...form} found={found.questions} problems={show(found.questions)} hint={`Your quote has ${quote.employees}. Count everyone, full or part time.`} />
        {countChanged && !found.questions.employees && <p className="changed reveal"><strong>{saved.employees}</strong><Icon name="right" /><span className="sr">changes to</span><strong>{draft.employees.trim()}</strong><span>We will work out a new price when you save.</span></p>}
      </section>
      <h2 className="group-title">Your other answers stay the same</h2>
      {FORM_STEPS.map(step => (
        <section className="card" key={step} id={`edit-${step}`}>
          <header><h3>{SECTION_TITLES[step]}{others.includes(step) && <span className="tag">Changed</span>}</h3>
            {!open.has(step) && <button type="button" className="quiet" onClick={() => setOpen(o => new Set(o).add(step))}>Edit<span className="sr"> {SECTION_TITLES[step].toLowerCase()}</span></button>}</header>
          {open.has(step)
            ? <StepForm step={step} hideEmployees {...form} found={found[step]} problems={show(found[step])} />
            : <Summary rows={summary(step, draft).filter(([k]) => k !== 'Employees')} />}
        </section>
      ))}
      <Actions back={{ label: 'Cancel', go: () => dispatch({ type: 'cancelEdit' }) }}>
        <button className="primary">{anything || stale ? 'Save and update price' : 'Keep my answers'}</button>
      </Actions>
    </form>
  )
}

// ---- Review and accept ----

export function AcceptScreen({ state, dispatch }: P) {
  const quote = currentQuote(state)!
  const [ticked, setTicked] = useState(isAccepted(state))
  const [problem, setProblem] = useState<Problem>()
  const before = previousQuote(state)
  const total = quote.monthly * TERMS.payments
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!ticked) { setProblem({ kind: 'error', text: 'Tick the box to accept this quote, or go back and change it.' }); focusFirstProblem(); return }
    dispatch({ type: 'accept' })
  }
  return (
    <form onSubmit={submit} noValidate>
      <Heading note="Read this before you accept. You have not paid anything yet.">Review and accept</Heading>
      <section className="card">
        <header><h2>Payments</h2></header>
        <ol className="schedule">
          <li><span>At checkout</span><b>£{quote.monthly}</b></li>
          <li><span>Then 11 monthly payments</span><b>£{quote.monthly} each</b></li>
          {before && before.monthly !== quote.monthly && <li className="why"><span>£{Math.abs(quote.monthly - before.monthly)} {quote.monthly > before.monthly ? 'more' : 'less'} than your first price, because employees changed from {before.employees} to {quote.employees}</span></li>}
          <li><span>Total for 12 equal payments, no extra fees</span><b>£{total}</b></li>
        </ol>
      </section>
      <section className="card">
        <header><h2>Cover</h2><button type="button" className="quiet" onClick={() => dispatch({ type: 'openEdit', section: 'employees' })}>Edit<span className="sr"> your answers</span></button></header>
        <Summary rows={[
          ['Business', `${state.answers.businessName}, ${addressText(state.answers)}`],
          ['Employees', String(quote.employees)],
          ['Cover dates', coverDates(state.answers)],
          ['Public liability', `Up to ${TERMS.liabilityLimit}`],
          ['Business equipment', '£15,000 of cover'],
          ['Equipment excess', `You pay the first ${TERMS.excess} of each equipment claim`],
          ['Not covered', 'Stock spoilage'],
        ]} />
      </section>
      <div className="field card accept">
        <label className="agree">
          <input type="checkbox" checked={ticked} aria-invalid={!!problem} aria-describedby="agree-note" onChange={e => { setTicked(e.target.checked); setProblem(undefined) }} />
          <span>I accept this quote: £{quote.monthly} a month for {people(quote.employees)}, with the cover shown above.</span>
        </label>
        <p className="hint">If you change an answer later, you will need to accept again.</p>
        <Note id="agree-note" problem={problem} />
      </div>
      <Actions back={{ go: () => dispatch({ type: 'go', screen: 'quote' }) }}>
        <Primary ready={ticked}>Accept and pay</Primary>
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
  // 1230 becomes 12 / 30. Deleting is left alone.
  const slash = (v: string, was: string) => { const d = v.replace(/\D/g, '').slice(0, 4); return v.length < was.length ? v : d.length > 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d }
  return (
    <form onSubmit={submit} noValidate aria-busy={busy}>
      <Heading note={`First of 12 payments. Your cover starts on ${dateText(state.answers.startDate)}.`}>Pay £{quote.monthly} today</Heading>
      {state.failed === 'payment' && !busy && (
        <div className="banner bad" role="alert">
          <Icon name="alert" />
          <div><strong>The payment did not go through</strong><p>You have not been charged. Your accepted £{quote.monthly} quote and the test card details are still here, so you can try again.</p></div>
        </div>
      )}
      <div className="test-card">
        <div><strong>Demo checkout. No money moves.</strong>
          <p>Do not enter a real card. Test card: <span className="nowrap">4242 4242 4242 4242</span>, <span className="nowrap">expiry 12 / 30</span>, <span className="nowrap">code 123</span>.</p></div>
        <button type="button" className="autofill" disabled={busy} onClick={() => { showFilled(); set({ ...TEST_CARD, name: state.answers.contactName }); setAll(false) }}><WandSparkles aria-hidden="true" />Autofill</button>
      </div>
      <div className="card">
      <TextField id="cardName" label="Name on card" autoComplete="off" value={card.name} onChange={name => set({ name })} problem={shown.name} valid={!found.name} disabled={busy} />
      <TextField id="cardNumber" label="Test card number" autoComplete="off" inputMode="numeric" value={card.number} onChange={v => set({ number: groups(v) })} problem={shown.number} valid={!found.number} disabled={busy} />
      <div className="pair">
        <TextField id="cardExpiry" label="Expiry date" autoComplete="off" value={card.expiry} onChange={v => set({ expiry: slash(v, card.expiry) })} inputMode="numeric" valid={!found.expiry} problem={shown.expiry} disabled={busy} />
        <TextField id="cardCvc" label="Security code" autoComplete="off" inputMode="numeric" value={card.cvc} onChange={v => set({ cvc: v.slice(0, 4) })} problem={shown.cvc} disabled={busy} valid={!found.cvc} />
      </div>
      </div>
      <div className="card"><Summary rows={[['Due today', `£${quote.monthly}`], ['Then', `11 monthly payments of £${quote.monthly}`], ['Total', `£${quote.monthly * 12}, no extra fees`], ['Receipt for', state.answers.email]]} /></div>
      <p className="sr" role="status">{busy ? 'Processing your test payment' : ''}</p>
      <Actions back={busy ? undefined : { go: () => dispatch({ type: 'go', screen: 'accept' }) }}>
        <Primary found={found} busy={busy}>{busy ? <><span className="spinner" aria-hidden="true" />Processing payment</> : state.failed === 'payment' ? `Try again, pay £${quote.monthly}` : `Pay £${quote.monthly} test payment`}</Primary>
      </Actions>
    </form>
  )
}

// ---- Confirmation ----

export function DoneScreen({ state, dispatch }: P) {
  const p = state.policy!
  const [copied, setCopied] = useState(false)
  const copy = () => { navigator.clipboard?.writeText(TERMS.reference).then(() => setCopied(true), () => {}) }
  const a = state.answers, now = a.startDate === TODAY
  return <>
    <div className="covered">
      <Tangle />
      <span className="success"><Icon name="check" /></span>
      <Heading note={`Thank you, ${a.contactName}. ${now ? 'Your demo policy is active and the' : 'The'} first payment went through.${now ? '' : ` Your cover starts on ${dateText(a.startDate)}.`}`}>{a.businessName} is covered</Heading>
    </div>
    <div className="receipt-slot">
      <article className="receipt card" aria-labelledby="policy-title">
        <header><h2 id="policy-title">Demo policy</h2><span className="tag active"><Icon name="check" />{now ? 'Active' : `Starts ${dateText(a.startDate)}`}</span></header>
        <Summary rows={[
          ['Policy reference', TERMS.reference],
          ['Business activity', activityText(a)],
          ['Cover dates', coverDates(a)],
          ['Employees', String(p.employees)],
          ['Agreed price', `£${p.monthly} a month`],
          ['Public liability', `Up to ${TERMS.liabilityLimit}`],
          ['Business equipment', `£15,000, with a ${TERMS.excess} excess per equipment claim`],
          ['Not covered', 'Stock spoilage'],
        ]} />
        <h2>Payment receipt</h2>
        <Summary rows={[
          ['Paid', `£${p.paid} on ${dateText(TODAY)}`],
          ['Card', `Test card ending ${p.cardEnding}`],
          ['Still to pay', `11 monthly payments of £${p.monthly}`],
          ['Total for the year', `£${p.monthly * 12}, no extra fees`],
        ]} />
      </article>
    </div>
    <p className="plain">This is a demo. No real policy exists, no money was taken and no email was sent.</p>
    <Actions>
      <button className="secondary" onClick={() => print()}>Print receipt</button>
      <button className="secondary" onClick={copy}><Copy aria-hidden="true" />{copied ? 'Copied' : 'Copy reference'}</button>
      <button className="quiet" onClick={() => dispatch({ type: 'reset' })}>Start a new demo</button>
    </Actions>
  </>
}

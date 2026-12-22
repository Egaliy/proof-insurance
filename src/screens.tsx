import { useEffect, useState, type Dispatch, type FormEvent } from 'react'
import { Copy, WandSparkles } from 'lucide-react'
import { FORM_STEPS, ROWS, SAMPLE, STEP_CARDS, STEP_FIELDS, TERMS, TODAY, activityText, addressText, coverDates, dateText, isComplete, limitsIn, people, premisesText, problemsIn, stillTypical, type Answers, type Field, type FormStep, type Problem, type Problems, type Row } from './answers'
import { currentQuote, isAccepted, isStale, keyOf, previousQuote, type Action, type Card, type State } from './machine'
import { Excluded, StepForm } from './forms'
import { Actions, Primary, Heading, Icon, Note, Price, focusFirstProblem, follow, showFilled } from './ui'
import { CardForm, cardProblems } from './pay'
import { Eight, Lines } from './look'
import { WAIT } from './useJourney'

interface P { state: State; dispatch: Dispatch<Action> }

/** Show a problem once its field was left, or once Continue was pressed. */
function useProblems(step: FormStep, a: Answers, fields: Field[], priced = false) {
  const [touched, setTouched] = useState<Set<Field>>(new Set())
  // Once there is a price, a good answer that has none is said right at the field.
  const all = { ...priced && Object.fromEntries(limitsIn(a).filter(l => l.step === step).map(l => [l.field, l.problem])), ...problemsIn(step, a) }
  const found = Object.fromEntries(Object.entries(all).filter(([f]) => fields.includes(f as Field))) as Problems
  const shown = Object.fromEntries(Object.entries(found).filter(([f]) => touched.has(f as Field))) as Problems
  return {
    shown, found, touch: (f: Field) => setTouched(t => new Set(t).add(f)),
    /** True when everything is fine. Otherwise shows every problem and moves to the first. */
    check: () => { if (!Object.keys(found).length) return true; setTouched(t => new Set([...t, ...fields])); focusFirstProblem(); return false },
  }
}

// ---- Questionnaire ----

const STEP_COPY: Record<FormStep, [title: string, note: string]> = {
  details: ['What does your business do?', 'No account needed. We save your answers in this browser as you go.'],
  cover: ['What should we cover?', 'We chose both for you. Take off what you do not need.'],
  questions: ['How do you work?', 'We put in typical answers. Change what is different for you.'],
}

export function FormScreen({ step, state, dispatch }: P & { step: FormStep }) {
  const quote = currentQuote(state), a = state.draft ?? state.answers, cards = STEP_CARDS[step], every = cards.length
  const [shown, setShown] = useState(() => {
    // Only the first step grows. The others open with answers already in, so there is nothing to wait for.
    if (step !== 'details' || state.submitted.includes(step)) return every
    const first = cards.findIndex(c => c.some(f => problemsIn(step, a)[f]))
    return first < 0 ? every : first + 1
  })
  const { shown: problems, found, touch, check } = useProblems(step, a, cards.slice(0, shown).flat(), !!quote)
  const i = FORM_STEPS.indexOf(step)
  /** Brings in the card after number `n`. Focus moves only when the visitor asked to go on. */
  const reveal = (n: number, focus = false) => {
    if (n < shown || n >= every) return
    setShown(n + 1); follow(`[data-card="${n}"]`, focus ? `[data-card="${n}"] :is(input, button)` : '')
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    // Enter in an earlier card goes on to the newest one. It is too early to call that one wrong.
    const from = document.activeElement?.closest<HTMLElement>('[data-card]'), newest = `[data-card="${shown - 1}"]`
    if (from && +from.dataset.card! < shown - 1 && Object.keys(found).every(f => cards[shown - 1].includes(f as Field)) && Object.keys(found).length) return follow(newest, `${newest} :is(input, button)`)
    if (!check()) return
    if (shown < every) return reveal(shown, true)
    // Something may be left open in another step of a changed quote.
    const other = quote && FORM_STEPS.find(s => !isComplete(s, a) || limitsIn(a).some(l => l.step === s))
    if (other) dispatch({ type: 'go', screen: other })
    else if (quote) dispatch({ type: 'saveEdit' })
    else dispatch({ type: 'submitStep', step })
  }
  // A card that has just been answered brings the next one. Typing gets a short pause first.
  const done = !Object.keys(found).length
  useEffect(() => {
    if (!done || shown >= every) return
    const t = setTimeout(() => reveal(shown), shown === 2 ? 700 : 0)
    return () => clearTimeout(t)
  }, [done, shown, a])
  // For this demo: puts in the Willow Bakery answers for this step.
  const fields = STEP_FIELDS[step], filled = fields.every(f => a[f] === SAMPLE[f])
  const fill = () => {
    showFilled(); setShown(every)
    dispatch({ type: 'answer', patch: Object.fromEntries(fields.map(f => [f, SAMPLE[f]])) as Partial<Answers> })
  }
  return (
    <form onSubmit={submit} noValidate>
      <div className="heading-row">
        <Heading note={quote ? `Your £${quote.monthly} quote stays as it is until you save.` : STEP_COPY[step][1]}>{STEP_COPY[step][0]}</Heading>
        {!(filled && step === 'cover') && <button type="button" className="autofill" onClick={fill}><WandSparkles aria-hidden="true" />Autofill</button>}
      </div>
      <StepForm step={step} a={a} set={patch => dispatch({ type: 'answer', patch })} problems={problems} found={quote ? found : problemsIn(step, a)} touch={touch} shown={shown} reveal={reveal} />
      <Actions back={quote ? { label: 'Cancel', go: () => dispatch({ type: 'cancelEdit' }) } : i > 0 ? { go: () => dispatch({ type: 'go', screen: FORM_STEPS[i - 1] }) } : undefined}>
        <Primary found={found}>{quote ? keyOf(a) === quote.key ? 'Back to my price' : 'Save and update price' : step === 'questions' ? 'Get my price' : 'Continue'}</Primary>
      </Actions>
    </form>
  )
}

function Summary({ rows }: { rows: [string, string][] }) {
  return <dl className="rows">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v.includes('@') ? <>{v.split('@')[0]}<wbr />@{v.split('@')[1]}</> : v}</dd></div>)}</dl>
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
    <div className="whole">
      <Heading note="Something went wrong on our side. All your answers are saved, and no quote was made.">We could not get your price</Heading>
      <Actions back={{ label: 'Back to my answers', go: () => dispatch({ type: 'go', screen: 'questions' }) }}>
        <button className="primary" onClick={() => dispatch({ type: 'requestQuote' })}>Try again</button>
      </Actions>
    </div>
  )
  return (
    <div className="slab rating">
      <div>
        <Heading note="This takes a few seconds. Your answers are saved.">{recalc ? 'Updating your price' : 'Working out your price'}</Heading>
        <ol className="progress-lines">
          {lines.map((l, i) => <li key={l} className={i < at ? 'past' : i === at ? 'now' : ''}>
            <span className="mark" aria-hidden="true">{i < at && <Icon name="check" />}</span>{l}<span className="sr">{i < at ? ', done' : i === at ? ', in progress' : ', waiting'}</span></li>)}
        </ol>
        <p className="sr" role="status">{lines[at]}</p>
      </div>
      <Eight draw={ms * .92} />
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
    <p className="plain">Our example, the only one this demo can price: a retail bakery in one leased shop, with 2 or 4 employees.{limits.length > 0 && ' Seeing its price replaces your answers above.'}</p>
    <Actions back={{ go: () => dispatch({ type: 'go', screen: 'questions' }) }}>
      <button className="primary" onClick={get}>{limits.length ? 'See our example price' : 'Get my price'}<Icon name="right" /></button>
    </Actions>
  </>
}

// ---- The price: a receipt where every line can be changed ----

const LINES: { title: string; rows: Row[] }[] = [
  { title: 'Your cover', rows: ['cover'] },
  { title: 'How you work', rows: ['employees', 'premises', 'turnover', 'tradingSince', 'claims', 'startDate'] },
  { title: 'Your business', rows: ['trade', 'businessName', 'address', 'contact'] },
]
const NAMES: Record<Row, string> = { cover: 'Cover', employees: 'Employees', premises: 'Where you work', turnover: 'Yearly turnover', tradingSince: 'Trading since', claims: 'Past insurance claims', startDate: 'Cover starts', trade: 'Business activity', businessName: 'Business name', address: 'Address', contact: 'Contact' }
const VALUES: Partial<Record<Row, (a: Answers) => string>> = {
  employees: a => a.employees, premises: premisesText, turnover: a => `£${a.turnover}`, tradingSince: a => a.tradingSince, claims: a => a.claims === 'none' ? 'None' : 'One or more',
  startDate: a => dateText(a.startDate), trade: activityText, businessName: a => a.businessName, address: addressText, contact: a => `${a.contactName}, ${a.email}`,
}

/** What the answers are worth: the limits, the excess and the exclusion. */
function CoverTerms({ a }: { a: Answers }) {
  return <ul className="terms">
    {a.liability && <li><h3>Public liability</h3><b>Up to {TERMS.liabilityLimit}</b><p>For when someone is hurt, or their things are damaged, because of your business.</p></li>}
    {a.equipment && <>
      <li><h3>Business equipment</h3><b>£{a.equipmentAmount} of cover</b><p>For the things you use to do your work, like tools, machines or an oven.</p></li>
      <li><h3>What you pay on an equipment claim</h3><b>The first {TERMS.excess}</b><p>This is called the excess. If a £1,000 mixer is covered by a claim, you pay £250 and we pay £750.</p></li>
    </>}
  </ul>
}

/** One line, opened. It works on a copy, so the price stays as it is until the change is saved. */
function LineEditor({ row, state, dispatch }: P & { row: Row }) {
  const draft = state.draft ?? state.answers, { step, fields } = ROWS[row], quote = currentQuote(state)!
  const { shown, touch, check } = useProblems(step, draft, fields, true)
  const anything = keyOf(draft) !== quote.key
  const save = (e: FormEvent) => { e.preventDefault(); if (check()) dispatch({ type: 'saveEdit' }) }
  const cancel = () => { dispatch({ type: 'cancelEdit' }); requestAnimationFrame(() => document.getElementById(`change-${row}`)?.focus()) }
  useEffect(() => follow('.line-editor', '.line-editor :is(input, button)'), [])
  return <form className="line-editor reveal" onSubmit={save} onKeyDown={e => { if (e.key === 'Escape' && !e.defaultPrevented) cancel() }} noValidate>
    <StepForm step={step} only={row} a={draft} set={patch => dispatch({ type: 'answer', patch })} problems={shown} found={shown} touch={touch} />
    <p className="hint">Your £{quote.monthly} quote stays as it is until you save.</p>
    <div className="editor-end"><button type="button" className="secondary" onClick={cancel}>Cancel</button><button className="primary">{anything ? 'Save and update price' : 'Keep as it is'}</button></div>
  </form>
}

export function QuoteScreen({ state, dispatch }: P) {
  const quote = currentQuote(state)!, before = previousQuote(state), { answers } = state
  const open = state.screen === 'edit' ? state.editing : null
  const [ticked, setTicked] = useState(isAccepted(state)), [problem, setProblem] = useState<Problem>()

  if (isStale(state) && !open) return <>
    <Heading note="Something went wrong on our side. Your change is saved, so you do not need to enter it again.">We could not update your price</Heading>
    <div className="compare">
      <div className="price old"><span className="tag">Out of date</span><p className="amount"><s>£{quote.monthly}</s> <small>a month</small></p><p>For {people(quote.employees)}</p></div>
      <div className="price waiting"><span className="tag">Needs a new price</span><p className="amount">?</p><p>For {people(answers.employees)}</p></div>
    </div>
    <p className="plain">You can continue to payment once we have a current price.</p>
    <Actions back={{ label: 'Change my answers', go: () => dispatch({ type: 'openEdit', row: 'employees' }) }}>
      <button className="primary" onClick={() => dispatch({ type: 'saveEdit' })}>Try again</button>
    </Actions>
  </>

  const changed = before && before.employees !== quote.employees ? before : null
  const gap = changed ? quote.monthly - changed.monthly : 0
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!ticked) { setProblem({ kind: 'error', text: 'Tick the box to accept this quote.' }); focusFirstProblem(); return }
    dispatch({ type: 'accept' })
  }
  const line = (row: Row) => <li key={row} data-open={open === row || undefined}>
    <h3 className={open === row && row !== 'cover' ? 'sr' : ''}>{NAMES[row]}</h3>
    {open === row ? <LineEditor row={row} state={state} dispatch={dispatch} /> : <>
      <div>{row === 'cover' ? <CoverTerms a={answers} /> : <p>{VALUES[row]!(answers)}{row === 'employees' && changed && <span className="tag">was {changed.employees}</span>}</p>}
        {stillTypical(row, answers) && <small>We put this in. Is it right for you?</small>}</div>
      {!open && <button className="quiet" id={`change-${row}`} onClick={() => dispatch({ type: 'openEdit', row })}>Change<span className="sr"> {NAMES[row].toLowerCase()}</span></button>}
    </>}
  </li>
  return <>
    <Heading note={changed ? undefined : `For ${answers.businessName}, ${addressText(answers)}`}>{changed ? 'Your new price is ready' : 'Your price is ready'}</Heading>
    <section className="card hero">
      <div className="hero-in">
        <p className="amount"><Price value={quote.monthly} /> <small>a month</small></p>
        {changed ? <>
          <p className="was"><span>Before</span> <strong>£{changed.monthly} a month</strong> <span className="delta">{gap > 0 ? '+' : '−'}£{Math.abs(gap)}</span></p>
          <p className="reason"><strong>You changed employees from {changed.employees} to {quote.employees}.</strong> That is the only reason the price went {gap > 0 ? 'up' : 'down'} by £{Math.abs(gap)} a month. Your cover is exactly the same.</p>
        </> : <p className="reason">{before ? `Your answers are updated. The price is still £${quote.monthly} a month.` : 'Paid monthly for 12 months, with no extra fees.'}</p>}
      </div>
      <Lines draw />
    </section>
    <div className="beside">
      <section className="card lines-card" aria-label="What this price is for">
        {LINES.map(({ title, rows }) => <div key={title}><h2>{title}</h2><ul className="answers">{rows.map(line)}</ul>{title === 'Your cover' && <Excluded />}</div>)}
      </section>
      <form id="accept" className="to-pay" onSubmit={submit} noValidate>
        <section className="card">
          <h2>What you pay</h2>
          <ol className="schedule">
            <li><span>Today</span><b>£{quote.monthly}</b></li>
            <li><span>Then 11 monthly payments</span><b>£{quote.monthly} each</b></li>
            <li><span>Total, no extra fees</span><b>£{quote.monthly * TERMS.payments}</b></li>
          </ol>
          <p className="hint">Covered from {coverDates(answers)}.</p>
        </section>
        {!open && <div className="field card accept">
          <label className="agree">
            <input type="checkbox" checked={ticked} aria-invalid={!!problem} aria-describedby="agree-note" onChange={e => { setTicked(e.target.checked); setProblem(undefined) }} />
            <span>My answers are right, and I accept this quote: £{quote.monthly} a month for {people(quote.employees)}, with the cover shown here.</span>
          </label>
          <p className="hint">If you change an answer later, you will need to accept again.</p>
          <Note id="agree-note" problem={problem} />
        </div>}
        {!open && <Actions><Primary ready={ticked}>Accept and go to payment</Primary></Actions>}
      </form>
    </div>
  </>
}

// ---- Checkout ----

export function CheckoutScreen({ state, dispatch }: P) {
  const quote = currentQuote(state)!
  const busy = !!state.request
  const { card } = state
  const [all, setAll] = useState(false)
  const found = cardProblems(card)
  const set = (patch: Partial<Card>) => dispatch({ type: 'card', patch })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (Object.keys(found).length) { setAll(true); focusFirstProblem(); return }
    dispatch({ type: 'pay' })
  }
  return (
    <form onSubmit={submit} noValidate aria-busy={busy}>
      <Heading note={`The first of 12 payments. Your cover starts on ${dateText(state.answers.startDate)}.`}>Pay £{quote.monthly} today</Heading>
      {state.failed === 'payment' && !busy && (
        <div className="banner bad" role="alert">
          <Icon name="alert" />
          <div><strong>The payment did not go through</strong><p>You have not been charged. Your accepted £{quote.monthly} quote and the test card details are still here, so you can try again.</p></div>
        </div>
      )}
      <div className="card due"><Summary rows={[['Due today', `£${quote.monthly}`], ['Then', `11 monthly payments of £${quote.monthly}`], ['Total', `£${quote.monthly * 12}, no extra fees`]]} /></div>
      <CardForm card={card} set={set} all={all} busy={busy} name={state.answers.contactName} onFill={() => setAll(false)} />
      <p className="sr" role="status">{busy ? 'Processing your test payment' : ''}</p>
      <Actions back={busy ? undefined : { go: () => dispatch({ type: 'go', screen: 'quote' }) }}>
        <Primary found={found} busy={busy}>{busy ? <><Eight spin />Processing payment</> : state.failed === 'payment' ? `Try again, pay £${quote.monthly}` : `Pay £${quote.monthly} test payment`}</Primary>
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
    <div className="slab bought">
      <div>
        <Heading note={`Thank you, ${a.contactName}. ${now ? 'Your demo policy is active and the' : 'The'} first payment went through.${now ? '' : ` Your cover starts on ${dateText(a.startDate)}.`}`}>{a.businessName} is covered</Heading>
        <div className="done-actions">
          <button className="primary" onClick={() => print()}>Print receipt</button>
          <button className="secondary" onClick={copy}><Copy aria-hidden="true" />{copied ? 'Copied' : 'Copy reference'}</button>
        </div>
      </div>
      <Lines draw open />
    </div>
    <article className="receipt" aria-label="Demo policy and receipt">
      <section className="card">
        <header><h2>Demo policy</h2><span className="tag active"><Icon name="check" />{now ? 'Active' : `Starts ${dateText(a.startDate)}`}</span></header>
        <Summary rows={[
          ['Policy reference', TERMS.reference],
          ['Business activity', activityText(a)],
          ['Cover dates', coverDates(a)],
          ['Employees', String(p.employees)],
          ['Public liability', `Up to ${TERMS.liabilityLimit}`],
          ['Business equipment', `£${a.equipmentAmount}, you pay the first ${TERMS.excess} of each claim`],
          ['Not covered', 'Stock spoilage'],
        ]} />
      </section>
      <section className="card paid">
        <header><h2>Payment receipt</h2></header>
        <p className="amount">£{p.paid} <small>paid</small></p>
        <Summary rows={[
          ['Date', dateText(TODAY)],
          ['Card', `Test card ending ${p.cardEnding}`],
          ['Agreed price', `£${p.monthly} a month`],
          ['Still to pay', `11 monthly payments of £${p.monthly}`],
          ['Total for the year', `£${p.monthly * 12}, no extra fees`],
        ]} />
      </section>
    </article>
    <p className="plain end-note"><span>This is a demo. No real policy exists, no money was taken and no email was sent.</span> <button className="quiet" onClick={() => dispatch({ type: 'reset' })}>Start a new demo</button></p>
  </>
}

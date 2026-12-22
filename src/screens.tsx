import { useEffect, useState, type Dispatch, type FormEvent } from 'react'
import { Copy, WandSparkles } from 'lucide-react'
import { FORM_STEPS, SAMPLE, SECTION_TITLES, STEP_CARDS, STEP_FIELDS, TERMS, TODAY, addressText, activityText, coverDates, dateText, limitsIn, people, problemsIn, listWords, stillTypical, summary, type Answers, type Field, type FormStep, type Problem, type Problems } from './answers'
import { currentQuote, isAccepted, isStale, previousQuote, type Action, type Card, type State } from './machine'
import { Employees, Excluded, StepForm } from './forms'
import { Actions, Primary, Heading, Icon, Note, Price, focusFirstProblem, follow, showFilled } from './ui'
import { CardForm, cardProblems } from './pay'
import { Seal } from './look'
import { WAIT } from './useJourney'

interface P { state: State; dispatch: Dispatch<Action> }

/** Show a problem once its field was left, or once Continue was pressed. */
function useProblems(step: FormStep, a: Answers, fields: Field[]) {
  const [touched, setTouched] = useState<Set<Field>>(new Set())
  const found = Object.fromEntries(Object.entries(problemsIn(step, a)).filter(([f]) => fields.includes(f as Field))) as Problems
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
  const a = state.answers, cards = STEP_CARDS[step], every = cards.length
  const [shown, setShown] = useState(() => {
    // Only the first step grows. The others open with answers already in, so there is nothing to wait for.
    if (step !== 'details' || state.submitted.includes(step)) return every
    const first = cards.findIndex(c => c.some(f => problemsIn(step, a)[f]))
    return first < 0 ? every : first + 1
  })
  const { shown: problems, found, touch, check } = useProblems(step, a, cards.slice(0, shown).flat())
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
    if (shown < every) reveal(shown, true)
    else dispatch({ type: 'submitStep', step })
  }
  // A card that has just been answered brings the next one. Typing gets a short pause first.
  const done = !Object.keys(found).length
  useEffect(() => {
    if (!done || shown >= every) return
    const t = setTimeout(() => reveal(shown), shown === 2 ? 700 : 0)
    return () => clearTimeout(t)
  }, [done, shown, a.businessName])
  // For this demo: puts in the Willow Bakery answers for this step.
  const fields = STEP_FIELDS[step], filled = fields.every(f => a[f] === SAMPLE[f])
  const fill = () => {
    showFilled(); setShown(every)
    dispatch({ type: 'answer', patch: Object.fromEntries(fields.map(f => [f, SAMPLE[f]])) as Partial<Answers> })
  }
  return (
    <form onSubmit={submit} noValidate>
      <div className="heading-row">
        <Heading note={STEP_COPY[step][1]}>{STEP_COPY[step][0]}</Heading>
        {!(filled && step === 'cover') && <button type="button" className="autofill" onClick={fill}><WandSparkles aria-hidden="true" />Autofill</button>}
      </div>
      <StepForm step={step} a={a} set={patch => dispatch({ type: 'answer', patch })} problems={problems} found={problemsIn(step, a)} touch={touch} shown={shown} reveal={reveal} />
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
  const typical = stillTypical(state.answers)
  return <>
    <Heading note="Read them through. You can change anything before we work out your price.">Check your answers</Heading>
    {FORM_STEPS.map(step => (
      <section className="card" key={step}>
        <header><h2>{SECTION_TITLES[step]}</h2>
          <button className="quiet" onClick={() => dispatch({ type: 'go', screen: step })}>Edit<span className="sr"> {SECTION_TITLES[step].toLowerCase()}</span></button></header>
        <Summary rows={summary(step, state.answers)} />
        {step === 'questions' && typical.length > 0 && <p className="look-again"><Icon name="info" /><span>We put in a typical answer for {listWords(typical)}. {typical.length > 1 ? 'Are they' : 'Is it'} right for you? Your policy depends on it.</span></p>}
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
    <div className="whole">
      <Heading note="Something went wrong on our side. All your answers are saved, and no quote was made.">We could not get your price</Heading>
      <Actions back={{ label: 'Back to my answers', go: () => dispatch({ type: 'go', screen: 'check' }) }}>
        <button className="primary" onClick={() => dispatch({ type: 'requestQuote' })}>Try again</button>
      </Actions>
    </div>
  )
  const before = recalc ? currentQuote(state) : null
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
      {before ? <Seal answers={state.answers} from={{ ...state.answers, employees: String(before.employees) }} delay={500} /> : <Seal answers={state.answers} draw={ms * .92} />}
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
    <Actions back={{ go: () => dispatch({ type: 'go', screen: 'check' }) }}>
      <button className="primary" onClick={get}>{limits.length ? 'See our example price' : 'Get my price'}<Icon name="right" /></button>
    </Actions>
  </>
}

// ---- The quote ----

function CoverDetails({ amount }: { amount: string }) {
  const row = (title: string, figure: string, text: string) => (
    <li><span className="yes"><Icon name="check" /></span><div><h3>{title}</h3><p>{text}</p></div><b>{figure}</b></li>
  )
  return (
    <section className="card">
      <h2>What is covered</h2>
      <ul className="terms">
        {row('Public liability', `Up to ${TERMS.liabilityLimit}`, 'For when someone is hurt, or their things are damaged, because of your business.')}
        {row('Business equipment', `£${amount} of cover`, 'For the things you use to do your work, like tools, machines or an oven.')}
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
      <Seal ink="black" answers={answers} from={changed ? { ...answers, employees: String(changed.employees) } : undefined} delay={450} />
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
    <div className="beside"><CoverDetails amount={answers.equipmentAmount} />
    <section className="card">
      <header><h2>Your other answers</h2><button className="quiet" onClick={() => dispatch({ type: 'openEdit', section: 'questions' })}>Edit<span className="sr"> your other answers</span></button></header>
      <Summary rows={[['Business activity', activityText(answers)], ...summary('questions', answers).filter(([k]) => k !== 'Employees')]} />
    </section></div>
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
            : <p className="in-short">{summary(step, draft).filter(([k, v]) => v && k !== 'Employees' && k !== 'Contact' && k !== 'Email').map(([k, v]) => k === 'Trading since' ? `since ${v}` : k === 'Yearly turnover' ? `${v} a year` : k === 'Past insurance claims' ? (v === 'None' ? 'no past claims' : 'past claims') : k === 'Cover starts' ? `from ${v}` : v).join(', ')}</p>}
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
        <header><h2>Cover</h2><button type="button" className="quiet" onClick={() => dispatch({ type: 'openEdit', section: 'employees' })}>Edit<span className="sr"> your answers</span></button></header>
        <Summary rows={[
          ['Business', `${state.answers.businessName}, ${addressText(state.answers)}`],
          ['Employees', String(quote.employees)],
          ['Cover dates', coverDates(state.answers)],
          ['Public liability', `Up to ${TERMS.liabilityLimit}`],
          ['Business equipment', `£${state.answers.equipmentAmount} of cover`],
          ['Equipment excess', `You pay the first ${TERMS.excess} of each equipment claim`],
          ['Not covered', 'Stock spoilage'],
        ]} />
      </section>
      <section className="card">
        <header><h2>Payments</h2></header>
        <ol className="schedule">
          <li><span>At checkout</span><b>£{quote.monthly}</b></li>
          <li><span>Then 11 monthly payments</span><b>£{quote.monthly} each</b></li>
          {before && before.monthly !== quote.monthly && <li className="why"><span>£{Math.abs(quote.monthly - before.monthly)} {quote.monthly > before.monthly ? 'more' : 'less'} than your first price, because employees changed from {before.employees} to {quote.employees}</span></li>}
          <li><span>Total for 12 equal payments, no extra fees</span><b>£{total}</b></li>
        </ol>
      </section>
      <div className="field card accept">
        <label className="agree">
          <input type="checkbox" checked={ticked} aria-invalid={!!problem} aria-describedby="agree-note" onChange={e => { setTicked(e.target.checked); setProblem(undefined) }} />
          <span>My answers are right, and I accept this quote: £{quote.monthly} a month for {people(quote.employees)}, with the cover shown above.</span>
        </label>
        <p className="hint">If you change an answer later, you will need to accept again.</p>
        <Note id="agree-note" problem={problem} />
      </div>
      <Actions back={{ go: () => dispatch({ type: 'go', screen: 'quote' }) }}>
        <Primary ready={ticked}>Accept and go to payment</Primary>
      </Actions>
    </form>
  )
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
      <Heading note={`First of 12 payments. Your cover starts on ${dateText(state.answers.startDate)}. The receipt is for ${state.answers.email}.`}>Pay £{quote.monthly} today</Heading>
      {state.failed === 'payment' && !busy && (
        <div className="banner bad" role="alert">
          <Icon name="alert" />
          <div><strong>The payment did not go through</strong><p>You have not been charged. Your accepted £{quote.monthly} quote and the test card details are still here, so you can try again.</p></div>
        </div>
      )}
      <div className="card due"><Summary rows={[['Due today', `£${quote.monthly}`], ['Then', `11 monthly payments of £${quote.monthly}`], ['Total', `£${quote.monthly * 12}, no extra fees`]]} /></div>
      <CardForm card={card} set={set} all={all} busy={busy} name={state.answers.contactName} onFill={() => setAll(false)} />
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
    <div className="slab bought">
      <div>
        <Heading note={`Thank you, ${a.contactName}. ${now ? 'Your demo policy is active and the' : 'The'} first payment went through.${now ? '' : ` Your cover starts on ${dateText(a.startDate)}.`}`}>{a.businessName} is covered</Heading>
        <div className="done-actions">
          <button className="primary" onClick={() => print()}>Print receipt</button>
          <button className="secondary" onClick={copy}><Copy aria-hidden="true" />{copied ? 'Copied' : 'Copy reference'}</button>
        </div>
      </div>
      <Seal answers={a} draw={1800} />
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

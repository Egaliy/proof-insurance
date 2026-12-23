import { useEffect, useRef, useState, type Dispatch, type FormEvent, type ReactNode, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { ArrowDown, Check, Copy, CreditCard, Printer, RotateCcw, X } from 'lucide-react'
import { FORM_STEPS, ROWS, STEP_CARDS, STEP_FIELDS, TERMS, TODAY, payments, activityText, addressText, coverDates, dateText, exampleFor, isComplete, people, pounds, premisesText, problemsIn, referenceOf, type Answers, type Field, type FormStep, type Problem, type Problems, type Row } from './answers'
import { coverOf, currentQuote, isAccepted, isStale, keyOf, previousQuote, type Action, type Card, type State, beforePrice } from './machine'
import { Excluded, StepForm } from './forms'
import { Actions, Autofill, Primary, Soft, Heading, Icon, Note, Price, Tick, calm, focusFirstProblem, follow, showFilled, Morph } from './ui'
import { enterGoesOn, stand, stopsIn } from './keys'
import { CardForm, REFUSALS, cardProblems } from './pay'
import { Eight, Lines, Solid } from './look'
import { useTilt } from './look/tilt'
import { WAIT } from './useJourney'

interface P { state: State; dispatch: Dispatch<Action> }

const NARROW = '(max-width: 860px)'
const usePhone = () => useSyncExternalStore(f => { const m = matchMedia(NARROW); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, () => matchMedia(NARROW).matches)

/** Show a problem once its field was left, or once Continue was pressed. */
function useProblems(step: FormStep, a: Answers, fields: Field[]) {
  const [touched, setTouched] = useState<Set<Field>>(new Set())
  const all = problemsIn(step, a)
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
  cover: ['What should we cover?', 'Choose one or both. You can change this later.'],
  questions: ['How does your business operate?', 'A few facts about the business. You can change any of them later.'],
}

export function FormScreen({ step, state, dispatch }: P & { step: FormStep }) {
  const quote = currentQuote(state), editing = !!state.draft, a = state.draft ?? state.answers, cards = STEP_CARDS[step], every = cards.length
  const [shown, setShown] = useState(() => {
    // Only the first step grows. The others are short enough to see at once.
    if (step !== 'details' || state.submitted.includes(step)) return every
    const first = cards.findIndex(c => c.some(f => problemsIn(step, a)[f]))
    return first < 0 ? every : first + 1
  })
  const { shown: problems, found, touch, check } = useProblems(step, a, cards.slice(0, shown).flat())
  const i = FORM_STEPS.indexOf(step)
  /** Brings in the card after number `n`. Focus moves only when the visitor asked to go on. */
  const reveal = (n: number, focus = false) => {
    if (n < shown || n >= every) return
    setShown(n + 1); follow(`[data-card="${n}"]`, focus ? `[data-card="${n}"] :is(input, button)` : '', n === 1 ? 560 : 0)
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    // Enter in an earlier card goes on to the newest one. It is too early to call that one wrong.
    const from = document.activeElement?.closest<HTMLElement>('[data-card]'), newest = `[data-card="${shown - 1}"]`
    if (from && +from.dataset.card! < shown - 1 && Object.keys(found).every(f => cards[shown - 1].includes(f as Field)) && Object.keys(found).length) return follow(newest, `${newest} :is(input, button)`)
    if (!check()) return
    if (shown < every) return reveal(shown, true)
    // Something may be left open in another step of a changed quote.
    const other = editing && FORM_STEPS.find(s => !isComplete(s, a))
    if (other) dispatch({ type: 'go', screen: other })
    else if (editing) dispatch({ type: 'saveEdit' })
    else dispatch({ type: 'submitStep', step })
  }
  // A card that has just been answered brings the next one. Typing gets a short pause first.
  const done = !Object.keys(found).length
  useEffect(() => {
    if (!done || shown >= every) return
    const t = setTimeout(() => reveal(shown), shown === 2 ? 700 : 0)
    return () => clearTimeout(t)
  }, [done, shown, a])
  const stuck = (id: string) => { const bad = id in found; if (bad) touch(id as Field); return bad }
  // For this demo: puts in example answers for this step.
  const fields = STEP_FIELDS[step], example = exampleFor(a.trade), filled = fields.every(f => a[f] === example[f])
  const bar = shown >= every, [floats, setFloats] = useState(false)
  const fill = () => {
    showFilled(); setShown(every)
    if (!bar) { setFloats(true); setTimeout(() => setFloats(false), 2600) }
    dispatch({ type: 'answer', patch: Object.fromEntries(fields.map(f => [f, example[f]])) as Partial<Answers> })
  }
  // On a phone Autofill stays under the thumb: alone at the bottom at first, then in one row with Back and the main button.
  // Alone, it lives outside the page that slides, so nothing moves it.
  const phone = usePhone(), [dock, setDock] = useState<Element | null>(null)
  useEffect(() => setDock(document.querySelector('main')), [])
  return (
    <form className="asks" aria-labelledby="step-title" onSubmit={submit} onKeyDown={e => enterGoesOn(e, stuck)} noValidate>
      <div className="heading-row">
        <Heading note={quote ? `Your current quote of ${pounds(quote.monthly)} won’t change until you save.` : STEP_COPY[step][1]}>{STEP_COPY[step][0]}</Heading>
        {!phone && !(filled && step === 'cover') && <Autofill fill={fill} />}
      </div>
      {phone && dock && (!bar || floats) && createPortal(<div className="fill-dock" data-gone={filled || undefined} data-above={bar || undefined}><Autofill fill={fill} /></div>, dock)}
      <StepForm step={step} a={a} set={patch => dispatch({ type: 'answer', patch })} problems={problems} found={problemsIn(step, a)} touch={touch} shown={shown} reveal={reveal} />
      {/* Answers bring the questions, so the button comes with the last of them. */}
      {bar && <Actions aid={phone && !editing && !floats && <span className="aid" data-gone={filled || undefined}><Autofill fill={fill} /></span>} back={editing ? { label: 'Cancel', go: () => dispatch({ type: 'cancelEdit' }) } : i > 0 ? { go: () => dispatch({ type: 'go', screen: FORM_STEPS[i - 1] }) } : undefined}>
        <Primary found={found}>{quote ? keyOf(a) === quote.key ? 'Back to my price' : 'Save and update price' : state.short ? step === 'questions' ? 'Get my price' : 'Continue' : state.submitted.length === FORM_STEPS.length ? 'Save and check' : step === 'questions' ? 'Check my answers' : 'Continue'}</Primary>
      </Actions>}
    </form>
  )
}

function Summary({ rows }: { rows: [string, string][] }) {
  return <dl className="rows">{rows.map(([k, v]) => <div key={k} data-long={v.length > 20 || undefined}><dt>{k}</dt><dd>{v.includes('@') ? <>{v.split('@')[0]}<wbr />@{v.split('@')[1]}</> : v}</dd></div>)}</dl>
}

// ---- Working out the price ----

/** No price this time. It is the page of the wait, and its line stops half way. Nothing is lost and the way on is right here. */
function Stopped({ title, note, again, back, children }: { title: string; note: string; again: () => void; back: () => void; children?: ReactNode }) {
  // What happened is said first. The next Tab leads to Try again, and Enter does it right from here.
  useEffect(() => { document.querySelector<HTMLElement>('main .stopped h1')?.focus({ preventScroll: true }) }, [])
  return (
    <div className="slab rating stopped" onKeyDown={e => { if (e.key === 'Enter' && !e.repeat && (e.target as HTMLElement).matches('h1')) { e.preventDefault(); again() } }}>
      <Lines plain />
      <div>
        <Heading note={note} told>{title}</Heading>
        {children}
        <div className="stopped-go">
          <button className="primary" onClick={again}><RotateCcw aria-hidden="true" />Try again</button>
          <button className="secondary" onClick={back}>Change my answers</button>
        </div>
        <p className="stopped-why">This is a test failure from Demo tools. It works on the next try.</p>
      </div>
      <Eight part={.58} />
    </div>
  )
}

export function RatingScreen({ state, dispatch }: P) {
  const ms = WAIT.quote, lines = ['Reading your answers', 'Adding your cover', `Working out a price for ${people(state.answers.employees)}`]
  const [at, setAt] = useState(0)
  useEffect(() => {
    if (!state.request) return
    setAt(0)
    const ts = [1, 2].map(i => setTimeout(() => setAt(i), (ms / 3) * i))
    return () => ts.forEach(clearTimeout)
  }, [state.request, ms])

  if (state.failed) return <Stopped title="We couldn’t get your price" note="Something went wrong. Your answers are saved, so you can try again without starting over."
    again={() => dispatch({ type: 'requestQuote' })} back={() => dispatch({ type: 'go', screen: beforePrice(state) })} />
  return (
    <div className="slab rating">
      <Lines plain run />
      <div>
        <Heading note="This takes a few seconds. Your answers are saved.">Working out your price</Heading>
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

// ---- The price: a receipt where every line can be changed ----

const LINES: { title: string; rows: Row[] }[] = [
  { title: 'Your cover', rows: ['cover'] },
  { title: 'How you work', rows: ['employees', 'premises', 'turnover', 'tradingSince', 'claims', 'startDate'] },
  { title: 'Your business', rows: ['trade', 'businessName', 'address', 'contact'] },
]
const NAMES: Record<Row, string> = { cover: 'Cover', employees: 'Employees', premises: 'Where you work', turnover: 'Annual turnover', tradingSince: 'Trading since', claims: 'Past insurance claims', startDate: 'Cover starts', trade: 'Business activity', businessName: 'Business name', address: 'Address', contact: 'Contact' }
const VALUES: Partial<Record<Row, (a: Answers) => string>> = {
  employees: a => a.employees, premises: premisesText, turnover: a => `£${a.turnover}`, tradingSince: a => a.tradingSince, claims: a => a.claims === 'none' ? 'None' : 'One or more',
  startDate: a => dateText(a.startDate), trade: activityText, businessName: a => a.businessName, address: addressText, contact: a => `${a.contactName}, ${a.email}`,
}

/** Everything said so far, read once before it is sent. Each part opens the step it came from. */
export function CheckScreen({ state, dispatch }: P) {
  const a = state.answers
  const parts: { title: string; step: FormStep; rows: [string, string][] }[] = [
    { title: 'Your business', step: 'details', rows: LINES[2].rows.map(r => [NAMES[r], r === 'contact' ? `${a.contactName}\n${a.email}` : VALUES[r]!(a)]) },
    { title: 'Your cover', step: 'cover', rows: [...(a.liability ? [['Public liability', `Up to ${TERMS.liabilityLimit}`] as [string, string]] : []), ...(a.equipment ? [['Business equipment', `£${a.equipmentAmount}`] as [string, string]] : [])] },
    { title: 'How you work', step: 'questions', rows: LINES[1].rows.map(r => [NAMES[r], VALUES[r]!(a)]) },
  ]
  return (
    <form className="check" aria-labelledby="step-title" onSubmit={e => { e.preventDefault(); dispatch({ type: 'requestQuote' }) }}>
      <Heading note="We use these answers to work out your price.">Is everything right?</Heading>
      {parts.map(p => <section className="card" key={p.step} aria-label={p.title} data-back={state.back === p.step || undefined}>
        <header><h2>{p.title}</h2><button type="button" className="secondary" onClick={() => dispatch({ type: 'go', screen: p.step })}>Change<span className="sr"> {p.title.toLowerCase()}</span></button></header>
        <Summary rows={p.rows} />
      </section>)}
      <Actions back={{ go: () => dispatch({ type: 'go', screen: 'questions' }) }}><Primary>Get my price</Primary></Actions>
    </form>
  )
}

/** What the answers are worth: the limits, the excess and the exclusion. */
function CoverTerms({ a }: { a: Answers }) {
  return <ul className="terms">
    {a.liability && <li><h3>Public liability</h3><b>Up to {TERMS.liabilityLimit}</b><p>Covers you if your business injures someone or damages their property.</p></li>}
    {a.equipment && <>
      <li><h3>Business equipment</h3><b>£{a.equipmentAmount} of cover</b><p>Covers the equipment you rely on, such as tools, machinery and computers.</p></li>
      <li><h3>What you pay on an equipment claim</h3><b>The first {TERMS.excess}</b><p>This is called an excess. For example, on a successful £1,000 equipment claim, you pay £250 and we pay £750.</p></li>
    </>}
  </ul>
}

/** One line, opened. It works on a copy, so the price stays as it is until the change is saved. */
function LineEditor({ row, state, dispatch }: P & { row: Row }) {
  const draft = state.draft ?? state.answers, { step, fields } = ROWS[row], quote = currentQuote(state)!
  const { shown, found, touch, check } = useProblems(step, draft, fields)
  const anything = keyOf(draft) !== quote.key
  const save = (e: FormEvent) => { e.preventDefault(); if (check()) dispatch({ type: 'saveEdit' }) }
  const cancel = () => { dispatch({ type: 'cancelEdit' }); requestAnimationFrame(() => document.getElementById(`change-${row}`)?.focus()) }
  useEffect(() => { requestAnimationFrame(() => { const form = document.querySelector('.line-editor'); if (form && matchMedia('(hover: hover)').matches) stand(stopsIn(form)[0]) }); follow('.line-editor', '') }, [])
  return <form className="line-editor reveal" onSubmit={save} onKeyDown={e => { if (e.key === 'Escape' && !e.defaultPrevented) cancel(); else enterGoesOn(e, id => { const bad = id in found; if (bad) touch(id as Field); return bad }) }} noValidate>
    <StepForm step={step} only={row} a={draft} set={patch => dispatch({ type: 'answer', patch })} problems={shown} found={shown} touch={touch} />
    <p className="hint">Your current quote of {pounds(quote.monthly)} won’t change until you save.</p>
    <div className="editor-end"><button type="button" className="secondary" onClick={cancel}>Cancel</button><button className="primary">{anything ? 'Save and update price' : 'Keep current quote'}</button></div>
  </form>
}

export function QuoteScreen({ state, dispatch }: P) {
  const quote = currentQuote(state)!, before = previousQuote(state), { answers } = state
  const open = state.screen === 'edit' ? state.editing : null
  const [ticked, setTicked] = useState(isAccepted(state)), [problem, setProblem] = useState<Problem>()

  const busy = state.request?.kind === 'recalc', hero = useTilt<HTMLElement>()
  // A new price is worked out right on the card, so the card comes into view.
  useEffect(() => { if (busy) { document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true }); scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); setTicked(false) } }, [busy])

  const walk = useRef<(e: globalThis.KeyboardEvent) => void>(() => {})
  useEffect(() => { const f = (e: globalThis.KeyboardEvent) => walk.current(e); document.addEventListener('keydown', f); return () => document.removeEventListener('keydown', f) }, [])
  const broken = isStale(state) && !open && !busy
  if (broken) return <Stopped title="We couldn’t update your price" note="Your changes are saved. Please try again before continuing to payment."
    again={() => dispatch({ type: 'saveEdit' })} back={() => dispatch({ type: 'openEdit', row: 'employees' })}>
    <dl className="stopped-prices">
      <div><dt className="first-up">{people(quote.employees)}, out of date</dt><dd><s>{pounds(quote.monthly)}</s></dd></div>
      <div><dt className="first-up">{people(answers.employees)}, no price yet</dt><dd aria-label="Not known">£?</dd></div>
    </dl>
  </Stopped>

  const changed = !busy && before && before.employees !== quote.employees ? before : null
  // The price depends on the count alone, but the cover may have been changed in the same go.
  const sameCover = !!changed && coverOf(changed) === coverOf(quote)
  const gap = changed ? quote.monthly - changed.monthly : 0
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!ticked) { setProblem({ kind: 'error', text: 'Tick the box to accept this quote.' }); focusFirstProblem(); return }
    dispatch({ type: 'accept' })
  }
  // Arrows walk from the heading through every answer to the box. Enter on the heading goes straight to the box.
  walk.current = e => {
    const el = e.target as HTMLElement
    if (e.defaultPrevented || open || busy) return
    const stops = [...document.querySelectorAll<HTMLElement>('main h1, main .answers .quiet, #agree, #accept .primary')], at = stops.indexOf(el), box = document.getElementById('agree')
    if (at < 0) return
    const to = e.key === 'ArrowDown' ? stops[at + 1] : e.key === 'ArrowUp' ? stops[at - 1] : e.key === 'Enter' && el.matches('h1') ? box : null
    if (to) { e.preventDefault(); to.focus({ preventScroll: true }); to.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }) }
    else if (e.key === 'Enter' && el === box) { e.preventDefault(); if (!e.repeat) box.click() }
  }
  const line = (row: Row) => <li key={row} data-open={open === row || undefined}>
    <h3 className={open === row && row !== 'cover' ? 'sr' : ''}>{NAMES[row]}</h3>
    {open === row ? <LineEditor row={row} state={state} dispatch={dispatch} /> : <>
      <div>{row === 'cover' ? <CoverTerms a={answers} /> : <p>{VALUES[row]!(answers)}{row === 'employees' && changed && <span className="tag">was {changed.employees}</span>}</p>}</div>
      {!open && !busy && <button className="quiet" id={`change-${row}`} onClick={() => dispatch({ type: 'openEdit', row })}>Change<span className="sr"> {NAMES[row].toLowerCase()}</span></button>}
    </>}
  </li>
  const toEnd = () => { const el = document.querySelector<HTMLElement>('#accept h2'); el?.focus({ preventScroll: true }); el?.closest('#accept')?.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }) }
  return <>
    <Heading note={`For ${answers.businessName}, ${addressText(answers)}`}>{busy ? 'Updating your price' : changed ? 'Your new price is ready' : 'Your price is ready'}</Heading>
    <section className="card hero leans" ref={hero} data-long={quote.monthly > 999 || undefined} data-busy={busy || undefined} aria-busy={busy}>
      <span className="hero-bg" aria-hidden="true"><Lines plain run /><span className="glare" /></span>
      <Soft className="hero-in">
        <p className="amount"><Price value={quote.monthly} /> <small>a month</small></p>
        {/* The count decides the price, so a wrong one has to catch the eye here, not further down. */}
        <p className="based"><span>{busy ? 'Previous price, for' : 'Based on'} {people(quote.employees)}</span>{!open && !busy && <> <button type="button" onClick={() => dispatch({ type: 'openEdit', row: 'employees' })}>Change<span className="sr"> how many people the price is for</span></button></>}</p>
        {busy ? <p className="working" role="status"><Eight spin />Working it out for {people(answers.employees)}</p> : changed ? <>
          <p className="was"><span>Before</span> <strong>{pounds(changed.monthly)} a month</strong> <span className="delta">{gap > 0 ? '+' : '−'}{pounds(Math.abs(gap))}</span></p>
          <p className="reason"><strong>You updated your employee count from {changed.employees.toLocaleString('en-GB')} to {quote.employees.toLocaleString('en-GB')}.</strong> This {gap > 0 ? 'increased' : 'reduced'} your monthly price by {pounds(Math.abs(gap))}.{sameCover && ' Your cover hasn’t changed.'}</p>
          {/* On a phone the acceptance is several screens down. The visitor has read the rest once already. */}
          {!open && <button type="button" className="to-end" onClick={toEnd}>Review payments and accept<ArrowDown aria-hidden="true" /></button>}
        </> : <p className="reason">{before ? `Your answers are updated. The price is still ${pounds(quote.monthly)} a month.` : 'Paid monthly for 12 months, with no extra fees.'}</p>}
      </Soft>
      <Solid />
    </section>
    <div className="beside">
      <section className="card lines-card" aria-label="What this price is for">
        {LINES.map(({ title, rows }) => <div key={title}><h2>{title}</h2><ul className="answers">{rows.map(line)}</ul>{title === 'Your cover' && <Excluded />}</div>)}
      </section>
      <form id="accept" className="to-pay" data-busy={busy || undefined} onSubmit={submit} noValidate>
        <section className="card">
          <h2 tabIndex={-1}>What you pay</h2>
          <ol className="schedule">
            <li><span>Today</span><b>{pounds(quote.monthly)}</b></li>
            <li><span>Then {payments(quote.monthly).left} monthly payments</span><b>{pounds(quote.monthly)} each</b></li>
            <li><span>Total, no extra fees</span><b>{pounds(quote.monthly * TERMS.payments)}</b></li>
          </ol>
          <p className="hint">Covered from {coverDates(answers)}.</p>
        </section>
        {!open && !busy && <div className="field card accept">
          <label className="agree">
            <span className="tick"><input id="agree" type="checkbox" checked={ticked} aria-invalid={!!problem} aria-describedby="agree-note" onChange={e => { setTicked(e.target.checked); setProblem(undefined) }} /><Tick /></span>
            <span>I confirm that my answers are correct, and I accept this quote of {pounds(quote.monthly)} a month for {people(quote.employees)}, with the cover shown here.</span>
          </label>
          <p className="hint">If you change an answer later, you’ll need to accept again.</p>
          <Note id="agree-note" problem={problem} />
        </div>}
        {!open && !busy && <Actions><Primary ready={ticked}>Accept and go to payment</Primary></Actions>}
      </form>
    </div>
  </>
}

// ---- Checkout ----

export function CheckoutScreen({ state, dispatch }: P) {
  const quote = currentQuote(state)!, due = payments(quote.monthly)
  const busy = !!state.request
  const { card } = state
  const [all, setAll] = useState(false)
  const found = cardProblems(card), refused = REFUSALS[state.refusal ?? 'system'](pounds(quote.monthly))
  const set = (patch: Partial<Card>) => dispatch({ type: 'card', patch })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    // The same card would be refused again, so the button leads to what has to change.
    if (fixing) return fix()
    if (Object.keys(found).length) { setAll(true); focusFirstProblem(); return }
    dispatch({ type: 'pay' })
  }
  // What happened to the money comes first: the message stands above the button and takes the focus.
  const news = useRef<HTMLDivElement>(null), sad = state.failed === 'payment' && !busy, fixing = sad && state.refusal !== 'system'
  const fix = () => { const el = document.querySelector<HTMLInputElement>(state.refusal === 'code' ? '#cardCvc' : '#cardNumber'); el?.focus({ preventScroll: true }); el?.select(); el?.closest('.pay')?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }) }
  useEffect(() => { if (sad) { news.current?.focus({ preventScroll: true }); news.current?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }) } }, [sad])
  return (
    <form className="asks" aria-labelledby="step-title" onSubmit={submit} noValidate aria-busy={busy}>
      <Heading note={`The first of 12 payments.`}>Pay {pounds(quote.monthly)} today</Heading>
      <div className="card due"><Summary rows={[['Due today', pounds(due.today)], ['Cover starts', state.answers.startDate === TODAY ? `Today, ${dateText(TODAY)}` : dateText(state.answers.startDate)], ['Then', `${due.left} monthly payments of ${pounds(due.each)}`], ['Total', `${pounds(due.year)}, no extra fees`]]} /></div>
      <CardForm card={card} set={set} all={all} busy={busy} refusal={busy ? null : state.refusal} name={state.answers.contactName} onFill={() => setAll(false)} broken={state.failNext.payment} setBroken={on => dispatch({ type: 'failNext', kind: 'payment', on })} />
      {sad && (
        <div className="banner bad" ref={news} tabIndex={-1} role="group" aria-labelledby="pay-news" aria-describedby="pay-news-text"
          onKeyDown={e => { if (e.key !== 'Enter' || e.target !== e.currentTarget) return; e.preventDefault(); if (state.refusal === 'system') e.currentTarget.closest('form')!.requestSubmit(); else fix() }}>
          <span className="bad-icon" aria-hidden="true"><CreditCard /><X /></span>
          <div><strong id="pay-news">{refused[0]}</strong><p id="pay-news-text">{refused[1]}</p></div>
        </div>
      )}
      <p className="sr" role="status">{busy ? 'Processing your test payment' : ''}</p>
      <Actions back={busy ? undefined : { go: () => dispatch({ type: 'go', screen: 'quote' }) }}>
        <Primary found={found} busy={busy}>{busy ? <><Eight spin />Processing payment</> : fixing ? state.refusal === 'code' ? 'Correct the code' : 'Use another card' : state.refusal === 'system' ? `Retry payment of ${pounds(quote.monthly)}` : `Pay ${pounds(quote.monthly)} (test payment)`}</Primary>
      </Actions>
    </form>
  )
}

// ---- Confirmation ----

/** Dr Alex Morgan is Alex. */
const firstName = (name: string) => name.trim().replace(/^(mr|mrs|ms|miss|mx|dr|prof)\.?\s+(?=\S)/i, '').split(/\s+/)[0]

export function DoneScreen({ state, dispatch }: P) {
  const p = state.policy!
  const [copied, setCopied] = useState(false)
  useEffect(() => { if (!copied) return; const t = setTimeout(() => setCopied(false), 2400); return () => clearTimeout(t) }, [copied])
  const copy = () => { navigator.clipboard?.writeText(referenceOf(state.answers)).then(() => setCopied(true), () => {}) }
  const a = state.answers, now = a.startDate === TODAY, paid = useTilt<HTMLElement>()
  return <>
    <div className="slab bought">
      <div>
        <p className="went"><svg viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="36" /><path d="M21 37.5L32 48L52 26" pathLength={1} /></svg><span>{pounds(p.paid)} paid</span></p>
        <Heading note={`Thank you, ${firstName(a.contactName)}. Your payment was successful${now ? ' and your demo policy is now active.' : `. Your cover starts on ${dateText(a.startDate)}.`}`}>{a.businessName} {now ? 'is' : 'will be'} covered</Heading>
        <div className="done-actions">
          <button className="primary" onClick={() => print()}><Printer aria-hidden="true" />Print receipt</button>
          <button className="secondary copy" aria-disabled={copied} onClick={() => { if (!copied) copy() }}><Morph id={copied ? 'copied' : 'copy'}>{copied ? <><Check aria-hidden="true" />Copied</> : <><Copy aria-hidden="true" />Copy reference</>}</Morph></button>
        </div>
      </div>
      <Lines ways plain /><div className="glow"><Lines ways plain run /></div>
    </div>
    <article className="receipt" aria-label="Demo policy and receipt">
      <header className="on-paper"><b>{a.businessName}</b><p>{addressText(a)}</p><p>Policy reference {referenceOf(a)}</p><p>This is a demo made as a design assignment. No real policy exists and no money was taken.</p></header>
      <section className="card">
        <header><h2>Demo policy</h2><span className="tag active"><Icon name="check" />{now ? 'Active' : `Starts ${dateText(a.startDate)}`}</span></header>
        <Summary rows={[
          ['Policy reference', referenceOf(a)],
          ['Business activity', activityText(a)],
          ['Cover dates', coverDates(a)],
          ['Employees', String(p.employees)],
          ...a.liability ? [['Public liability', `Up to ${TERMS.liabilityLimit}`] as [string, string]] : [],
          ...a.equipment ? [['Business equipment', `£${a.equipmentAmount}, you pay the first ${TERMS.excess} of each claim`] as [string, string]] : [],
          ['Not covered', 'Stock spoilage'],
        ]} />
      </section>
      <section className="card paid leans" data-long={p.paid > 999 || undefined} ref={paid}>
        <span className="hero-bg" aria-hidden="true"><Lines plain run /><span className="glare" /></span>
        <Solid />
        <header><h2>Payment receipt</h2></header>
        <p className="amount">{pounds(p.paid)} <small><Icon name="check" />paid</small></p>
        <Summary rows={[
          ['Date', dateText(TODAY)],
          ['Card', `Test card ending ${p.cardEnding}`],
          ['Agreed price', `${pounds(p.monthly)} a month`],
          ['Still to pay', `${payments(p.monthly).left} monthly payments of ${pounds(p.monthly)}`],
          ['Total for the year', `${pounds(payments(p.monthly).year)}, no extra fees`],
        ]} />
      </section>
    </article>
    <p className="plain end-note"><span>This is a demo. No real policy exists, no money was taken and no email was sent.</span> <button className="quiet" onClick={() => dispatch({ type: 'reset' })}>Start a new demo</button></p>
  </>
}

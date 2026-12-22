import { useEffect, useRef, useState, type Dispatch } from 'react'
import { FORM_STEPS, PRICES, isComplete, type FormStep } from './answers'
import { allowed, currentQuote, isStale, previousQuote, reducer, type Action, type Screen, type State } from './machine'
import { AcceptScreen, CheckScreen, CheckoutScreen, DoneScreen, EditScreen, FormScreen, NoPriceScreen, QuoteScreen, RatingScreen } from './screens'
import { useJourney } from './useJourney'
import { Blur, PriceNow, useScreenFocus } from './ui'
import DemoTools from './DemoTools'
import { SiteFooter, SiteHeader, SitePage } from './Site'
import './look'

const STAGES: { name: string; screens: Screen[] }[] = [
  { name: 'Your business', screens: ['details'] },
  { name: 'Your cover', screens: ['cover'] },
  { name: 'More details', screens: ['questions'] },
  { name: 'Check', screens: ['check', 'rating', 'noprice'] },
]
const BUYING: { name: string; screens: Screen[] }[] = [
  { name: 'Your quote', screens: ['quote', 'edit', 'rating'] },
  { name: 'Accept', screens: ['accept'] },
  { name: 'Pay', screens: ['checkout'] },
]

/** The price from the first question on. Before the quote there is no number, so it says when there will be one. */
function priceNow(state: State) {
  const quote = currentQuote(state), before = previousQuote(state)
  if (state.request || state.policy || state.screen === 'rating') return null
  if (!quote) {
    if (state.screen === 'noprice') return <>No price <b>yet</b></>
    const left = FORM_STEPS.length - [...FORM_STEPS as Screen[], 'check'].indexOf(state.screen)
    return left ? <>Price in <b>{left + 1} steps</b></> : <>Your price is <b>next</b></>
  }
  if (isStale(state)) return <>Price <b>needs an update</b></>
  const typed = Number(state.draft?.employees)
  if (state.screen === 'edit' && typed in PRICES && typed !== quote.employees) return <><b>£{quote.monthly}</b> until you save</>
  return <><b>£{quote.monthly}</b> a month{before && before.monthly !== quote.monthly && <span className="was-now">, was £{before.monthly}</span>}</>
}

function Progress({ state, dispatch }: { state: State; dispatch: Dispatch<Action> }) {
  // The blur only shows once the page has moved under the steps.
  const nav = useRef<HTMLElement>(null)
  useEffect(() => {
    const look = () => nav.current?.toggleAttribute('data-stuck', scrollY > 0 && nav.current.getBoundingClientRect().top <= 0)
    look(); addEventListener('scroll', look, { passive: true })
    return () => removeEventListener('scroll', look)
  }, [state.screen])
  if (state.screen === 'done') return null
  const buying = !!state.quoteId
  const stages = buying ? BUYING : STAGES
  const at = stages.findIndex(s => s.screens.includes(state.screen))
  // What would be open if the finished page was sent now.
  const here = !buying && (FORM_STEPS as Screen[]).includes(state.screen) && isComplete(state.screen as FormStep, state.answers) ? state.screen as FormStep : null
  const ahead = here ? reducer(state, { type: 'submitStep', step: here }) : state
  const locked = !!state.request || state.screen === 'edit'
  return (
    <nav ref={nav} className="progress" aria-label="Steps">
      <Blur />
      <p>{buying ? 'Buying' : 'Quote'} step {at + 1} of {stages.length}<span className="sr">: {stages[at].name}</span></p>
      <p className="price-top">{priceNow(state)}</p>
      <ol>{stages.map((s, i) => {
        // Every step the visitor may enter is a link, back or forward. The next one opens together with the main button.
        const target = s.screens[0]
        const open = !locked && i !== at && allowed(ahead, target) === target
        const look = i === at ? 'now' : i < at ? 'done' : ''
        return <li key={s.name} className={look} aria-current={i === at ? 'step' : undefined}>
          {open ? <button onClick={() => { if (i > at && here) dispatch({ type: 'submitStep', step: here }); dispatch({ type: 'go', screen: target }) }}><span className="sr">Go to </span>{s.name}</button> : <span>{s.name}</span>}
        </li>
      })}</ol>
    </nav>
  )
}

export default function App() {
  const { state, dispatch: send, resumed, dismissResumed } = useJourney()
  const [run, setRun] = useState(0), [page, setPage] = useState<string | null>(null)
  const dispatch: Dispatch<Action> = a => { send(a); if (a.type === 'reset') { setRun(r => r + 1); dismissResumed() } }
  const p = { state, dispatch }
  const { screen } = state
  useScreenFocus(screen === 'rating' && state.failed ? 'rating-failed' : `${screen}${run}`)
  // The welcome back message belongs to the screen the visitor returned to.
  const landed = useRef(screen)
  useEffect(() => { if (screen !== landed.current) dismissResumed() })
  const isForm = (FORM_STEPS as Screen[]).includes(screen)

  return (
    <PriceNow value={priceNow(state)}><div className="app">
      <div className="demo-strip"><div className="wide"><p>Design assignment, not real insurance</p><DemoTools {...p} /></div></div>
      <SiteHeader open={setPage} />
      <div className="column">
        <main>
          <Progress {...p} />
          {resumed && screen !== 'done' && screen !== 'rating' && (
            <div className="banner" role="status">
              <div><strong>Welcome back</strong><p>We kept your answers and brought you to where you left off.</p></div>
              <button className="quiet" onClick={() => { dismissResumed(); document.querySelector<HTMLElement>('main h1')?.focus() }}>Close<span className="sr"> message</span></button>
            </div>
          )}
          <div className="screen" key={`${screen}${run}`}>
            {isForm && <FormScreen step={screen as FormStep} {...p} />}
            {screen === 'check' && <CheckScreen {...p} />}
            {screen === 'rating' && <RatingScreen {...p} />}
            {screen === 'noprice' && <NoPriceScreen {...p} />}
            {screen === 'quote' && <QuoteScreen {...p} />}
            {screen === 'edit' && <EditScreen {...p} />}
            {screen === 'accept' && <AcceptScreen {...p} />}
            {screen === 'checkout' && <CheckoutScreen {...p} />}
            {screen === 'done' && <DoneScreen {...p} />}
          </div>
        </main>
      </div>
      <SiteFooter open={setPage}>{screen === 'details' && <> Address search uses postcodes.io and <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>, and gets only the address you type.</>}</SiteFooter>
      <SitePage id={page} close={() => setPage(null)} />
    </div></PriceNow>
  )
}

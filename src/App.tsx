import { useEffect, useRef, useState, type Dispatch } from 'react'
import { FORM_STEPS, pounds, wholeNumber, allComplete, isComplete, type FormStep, people } from './answers'
import { coverOf, SHORT, allowed, currentQuote, isAccepted, isStale, nextUnfinished, previousQuote, reducer, type Action, type Screen, type State } from './machine'
import { CheckScreen, CheckoutScreen, DoneScreen, FormScreen, QuoteScreen, RatingScreen } from './screens'
import { useJourney } from './useJourney'
import { Blur, PriceNow, useScreenFocus } from './ui'
import DemoTools from './DemoTools'
import { SiteHeader } from './Header'
import { SiteFooter, SitePage } from './Site'
import { Policy } from './Policy'
import { Slide } from './Slide'

/** The whole way, from the first question to the payment. */
const STAGES: { name: string; screens: Screen[] }[] = [
  { name: 'Your business', screens: ['details'] },
  { name: 'Your cover', screens: ['cover'] },
  { name: 'How you work', screens: ['questions'] },
  ...(SHORT ? [] : [{ name: 'Check', screens: ['check'] as Screen[] }]),
  { name: 'Your price', screens: ['quote', 'rating', 'edit'] },
  { name: 'Payment', screens: ['checkout'] },
]
/** These use the full width. All others have the policy at their side. */
const WIDE: Screen[] = ['rating', 'quote', 'edit', 'done']

/** The price, once there is one. */
function priceNow(state: State) {
  const quote = currentQuote(state), before = previousQuote(state)
  if (state.request || state.policy || state.screen === 'rating') return null
  if (!quote) return null
  // The page itself says it there.
  if (isStale(state) && state.screen === 'quote') return null
  if (isStale(state)) return <span className="price-old">Price <b>needs an update</b></span>
  const typed = wholeNumber(state.draft?.employees ?? '')
  if (state.draft && typed !== null && typed !== quote.employees) return <>Current price: <b>{pounds(quote.monthly)}</b></>
  return <><b>{pounds(quote.monthly)}</b> a month{before && before.monthly !== quote.monthly && <span className="was-now">, was {pounds(before.monthly)}</span>}</>
}

function Progress({ state, dispatch }: { state: State; dispatch: Dispatch<Action> }) {
  // The blur only shows once the page has moved under the steps.
  const nav = useRef<HTMLElement>(null)
  useEffect(() => {
    const look = () => {
      const el = nav.current
      if (!el) return
      const top = el.getBoundingClientRect().top
      el.toggleAttribute('data-stuck', scrollY > 0 && top <= 0)
      // On a phone they step aside once, instead of being laid out again with every pixel.
      // Only one of the two ways moves them: a window made narrower drops the other.
      if (innerWidth <= 860) { el.style.removeProperty('--room'); el.toggleAttribute('data-near', scrollY > 0 && top <= 44); return }
      el.removeAttribute('data-near')
      // The steps make room for the logo exactly as fast as the page moves.
      const t = scrollY > 0 ? Math.max(0, Math.min(1, (74 - top) / 46)) : 0
      el.style.setProperty('--room', String(t * t * (3 - 2 * t)))
    }
    look(); addEventListener('scroll', look, { passive: true }); addEventListener('resize', look)
    return () => { removeEventListener('scroll', look); removeEventListener('resize', look) }
  }, [state.screen])
  if (state.screen === 'done') return null
  const quoted = !!currentQuote(state), stages = STAGES
  const at = stages.findIndex(s => s.screens.includes(state.screen))
  // What would be open if the finished page was sent now.
  const here = !quoted && !state.draft && (FORM_STEPS as Screen[]).includes(state.screen) && isComplete(state.screen as FormStep, state.answers) ? state.screen as FormStep : null
  const ahead = here ? reducer(state, { type: 'submitStep', step: here }) : state
  const sound = !!state.draft && allComplete(state.draft)
  /** What a press on this step does, or nothing when it cannot be entered yet. */
  const way = (i: number): Action[] | null => {
    if (state.request || i === at) return null
    const target = stages[i].screens[0], enter: Action = { type: 'go', screen: target }
    if (target === 'checkout') return quoted && !state.draft && isAccepted(state) ? [enter] : null
    // The check comes before the price. After it the answers stand next to the price.
    if (target === 'check' && quoted) return null
    if (target === 'check' && state.draft) return sound ? [{ type: 'saveEdit' }] : null
    // With a price every step stays open. What was changed there is saved on the way back.
    if (quoted) return target !== 'quote' ? [enter] : !state.draft ? [enter] : sound ? [{ type: 'saveEdit' }] : null
    const send: Action[] = here ? [{ type: 'submitStep', step: here }] : []
    if (target === 'quote') return nextUnfinished(ahead) || !(state.short || state.screen === 'check') ? null : [...send, { type: 'requestQuote' }]
    return i < at ? [enter] : allowed(ahead, target) === target ? [...send, enter] : null
  }
  return (
    <nav ref={nav} className="progress" aria-label="Steps">
      <Blur />
      <p>Step {at + 1} of {stages.length}<span className="sr">: {stages[at].name}</span></p>
      <p className="price-top">{priceNow(state)}</p>
      <ol>{stages.map((s, i) => {
        // Every step the visitor may enter is a link, back or forward. The next one opens together with the main button.
        const open = way(i)
        const look = i === at ? 'now' : i < at ? 'done' : ''
        return <li key={s.name} className={look} aria-current={i === at ? 'step' : undefined}>
          {open ? <button onClick={() => open.forEach(dispatch)}><span className="sr">Go to </span>{s.name}</button> : <span>{s.name}</span>}
        </li>
      })}</ol>
    </nav>
  )
}

/** What a screen reader hears when a price arrives: the whole result, once. The rolling digits are never read. */
function useNews(state: State) {
  const [news, setNews] = useState(''), was = useRef(state.request)
  useEffect(() => {
    const before = was.current, now = currentQuote(state); was.current = state.request
    if (state.request) return setNews('')
    if (!before || before.kind === 'payment' || state.failed || !now) return
    const old = before.kind === 'recalc' ? previousQuote(state) : null, gap = old ? now.monthly - old.monthly : 0
    setNews(!old ? `Your price is ${pounds(now.monthly)} a month for ${people(now.employees)}.`
      : !gap ? `Quote updated. The price is still ${pounds(now.monthly)} a month.`
      : `Quote updated. ${pounds(now.monthly)} a month, ${gap > 0 ? 'up' : 'down'} ${pounds(Math.abs(gap))} from ${pounds(old.monthly)}, because you changed the number of employees from ${old.employees} to ${now.employees}.${coverOf(old) === coverOf(now) ? ' Your cover hasn’t changed.' : ''}`)
  }, [state.request])
  return news
}

export default function App() {
  const { state, dispatch: send, resumed, dismissResumed } = useJourney()
  const [run, setRun] = useState(0), [page, setPage] = useState<string | null>(null)
  const dispatch: Dispatch<Action> = a => { send(a); if (a.type === 'reset') { setRun(r => r + 1); dismissResumed() } }
  const p = { state, dispatch }, news = useNews(state)
  const { screen } = state
  useScreenFocus(screen === 'rating' && state.failed ? 'rating-failed' : screen === 'edit' ? `quote${run}` : `${screen}${run}`)
  // The welcome back message belongs to the screen the visitor returned to.
  const landed = useRef(screen)
  useEffect(() => { if (screen !== landed.current) dismissResumed() })
  // A line that opens on the price page does not make it another page.
  const view = `${screen === 'edit' ? 'quote' : screen}${run}`
  // Nothing pulls away from the screen where money is at stake.
  const calm = screen === 'checkout', wide = WIDE.includes(screen)
  const isForm = (FORM_STEPS as Screen[]).includes(screen)

  return (
    <PriceNow value={priceNow(state)}><div className="app">
      <p className="sr" role="status" aria-atomic="true" id="news">{news}</p>
      <div className="demo-strip"><div className="wide"><p>Design assignment, not real insurance</p><a className="strip-link" href="./tour.html" target="_blank" rel="noopener">Design walkthrough</a><DemoTools {...p} /></div></div>
      <div className="sheet">
      <SiteHeader open={setPage} calm={calm} />
      <div className="column" data-wide={wide || undefined} data-screen={screen}>
        <Progress {...p} />
        <main>
          {resumed && screen !== 'done' && screen !== 'rating' && (
            <div className="banner" role="status">
              <div><strong>Welcome back</strong><p>We kept your answers and brought you to where you left off.</p></div>
              <button className="quiet" onClick={() => { dismissResumed(); document.querySelector<HTMLElement>('main h1')?.focus() }}>Close<span className="sr"> message</span></button>
            </div>
          )}
          <Slide key={view} screen={screen}>
            {isForm && <FormScreen step={screen as FormStep} {...p} />}
            {screen === 'check' && <CheckScreen {...p} />}
            {screen === 'rating' && <RatingScreen {...p} />}
            {(screen === 'quote' || screen === 'edit') && <QuoteScreen {...p} />}
            {screen === 'checkout' && <CheckoutScreen {...p} />}
            {screen === 'done' && <DoneScreen {...p} />}
          </Slide>
        </main>
        {!wide && <Policy state={state} />}
      </div>
      </div>
      <SiteFooter open={setPage} calm={calm}>{screen === 'details' && <> Address search uses postcodes.io and <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>, and gets only the address you type.</>}</SiteFooter>
      <SitePage id={page} close={() => setPage(null)} />
    </div></PriceNow>
  )
}

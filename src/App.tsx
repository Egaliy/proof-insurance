import { useEffect, useRef, useState, type Dispatch } from 'react'
import { FORM_STEPS, type FormStep } from './answers'
import { allowed, type Action, type Screen, type State } from './machine'
import { AcceptScreen, CheckScreen, CheckoutScreen, DoneScreen, EditScreen, FormScreen, QuoteScreen, RatingScreen } from './screens'
import { useJourney } from './useJourney'
import { Blur, useScreenFocus } from './ui'
import DemoTools from './DemoTools'
import './look'

const STAGES: { name: string; screens: Screen[] }[] = [
  { name: 'What you do', screens: ['activity'] },
  { name: 'Your business', screens: ['details'] },
  { name: 'Your cover', screens: ['cover'] },
  { name: 'More details', screens: ['questions'] },
  { name: 'Check', screens: ['check', 'rating'] },
]
const BUYING: { name: string; screens: Screen[] }[] = [
  { name: 'Your quote', screens: ['quote', 'edit', 'rating'] },
  { name: 'Accept', screens: ['accept'] },
  { name: 'Pay', screens: ['checkout'] },
]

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
  const locked = !!state.request || state.screen === 'edit'
  return (
    <nav ref={nav} className="progress" aria-label="Steps">
      <Blur />
      <p>{buying ? 'Buying' : 'Quote'} step {at + 1} of {stages.length}<span className="sr">: {stages[at].name}</span></p>
      <ol>{stages.map((s, i) => {
        // Any step that is already open can be reached with one click.
        const target = s.screens[0]
        const open = !locked && i !== at && allowed(state, target) === target
        const look = i === at ? 'now' : i < at ? 'done' : ''
        return <li key={s.name} className={look} aria-current={i === at ? 'step' : undefined}>
          {open ? <button onClick={() => dispatch({ type: 'go', screen: target })}><span className="sr">Go to </span>{s.name}</button> : <span>{s.name}</span>}
        </li>
      })}</ol>
    </nav>
  )
}

export default function App() {
  const { state, dispatch: send, resumed, dismissResumed } = useJourney()
  const [run, setRun] = useState(0)
  const dispatch: Dispatch<Action> = a => { send(a); if (a.type === 'reset') { setRun(r => r + 1); dismissResumed() } }
  const p = { state, dispatch }
  const { screen } = state
  useScreenFocus(screen === 'rating' && state.failed ? 'rating-failed' : `${screen}${run}`)
  // The welcome back message belongs to the screen the visitor returned to.
  const landed = useRef(screen)
  useEffect(() => { if (screen !== landed.current) dismissResumed() })
  const isForm = (FORM_STEPS as Screen[]).includes(screen)

  return (
    <div className="app">
      <div className="column">
        <header className="top">
          <p className="logo">Proof</p>
          <DemoTools {...p} />
        </header>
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
            {screen === 'quote' && <QuoteScreen {...p} />}
            {screen === 'edit' && <EditScreen {...p} />}
            {screen === 'accept' && <AcceptScreen {...p} />}
            {screen === 'checkout' && <CheckoutScreen {...p} />}
            {screen === 'done' && <DoneScreen {...p} />}
          </div>
        </main>
        <footer className="foot">Design assignment. Proof is not a real insurer, and nothing here is real cover.</footer>
      </div>
    </div>
  )
}

import { useEffect, useRef, useState, type Dispatch } from 'react'
import { FORM_STEPS, type FormStep } from './answers'
import { nextUnfinished, type Action, type Screen, type State } from './machine'
import { AcceptScreen, CheckScreen, CheckoutScreen, DoneScreen, EditScreen, FormScreen, QuoteScreen, RatingScreen } from './screens'
import { useJourney } from './useJourney'
import { useScreenFocus } from './ui'
import DemoTools from './DemoTools'
import Scene from './Scene'

const STAGES: { name: string; screens: Screen[] }[] = [
  { name: 'What you do', screens: ['activity'] },
  { name: 'Your business', screens: ['details'] },
  { name: 'Your cover', screens: ['cover'] },
  { name: 'About the shop', screens: ['questions'] },
  { name: 'Check answers', screens: ['check', 'rating'] },
]
const BUYING: { name: string; screens: Screen[] }[] = [
  { name: 'Your quote', screens: ['quote', 'edit', 'rating'] },
  { name: 'Accept', screens: ['accept'] },
  { name: 'Pay', screens: ['checkout'] },
]

/** Each step is a piece of dough. It rises when the step is finished. */
function Progress({ state }: { state: State }) {
  if (state.screen === 'done') return null
  const buying = !!state.quoteId
  const stages = buying ? BUYING : STAGES
  const at = stages.findIndex(s => s.screens.includes(state.screen))
  const reached = buying ? at : FORM_STEPS.indexOf(nextUnfinished(state) as FormStep)
  return (
    <div className="progress">
      <div className="buns" aria-hidden="true">
        {stages.map((s, i) => <span key={s.name} className={`${i === at ? 'now' : ''} ${i < at || (!buying && i !== at && (reached < 0 || i < reached)) ? 'risen' : ''}`} />)}
      </div>
      <p>{buying ? 'Buying' : 'Quote'} step {at + 1} of {stages.length}: <strong>{stages[at].name}</strong></p>
    </div>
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
    <div className={`app ${screen === 'done' ? 'evening' : ''}`}>
      <div className="column">
        <header className="top">
          <p className="logo"><span className="sr">Proof</span><span aria-hidden="true">Pr<i>o</i><i>o</i>f</span></p>
          <DemoTools {...p} />
        </header>
        <main>
          <Progress state={state} />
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
      <Scene state={state} />
    </div>
  )
}

// The design system in six rules. Each sample is made of the real parts and tokens.
import { useRef, useState } from 'react'
import { ArrowRight, Check, Play } from 'lucide-react'
import { Eight, Lines, Solid, Wordmark } from '../look'
import { useTilt } from '../look/tilt'
import { calm } from '../ui'

const COLOURS: [name: string, token: string, hex: string, job: string, share: number, light?: boolean][] = [
  ['Paper', '--page', '#F5F4EF', 'The page. It stays quiet, so the cards can speak.', 5],
  ['White', '--card', '#FFFFFF', 'Cards and fields. If it’s white, it holds your answers.', 4],
  ['Yellow', '--yellow', '#FFD60A', 'What you chose, what it costs, and the way forward.', 3],
  ['Black', '--text', '#161616', 'Words, and the line that draws the eight.', 2, true],
  ['Red', '--bad', '#CF2A1E', 'Mistakes, and nothing else.', 1, true],
  ['Green', '--good', '#0E7A43', 'Checked and active, and nothing else.', 1, true],
]

/** The wider the stripe, the more of it there is on a screen. */
function Colours() {
  const [at, setAt] = useState(2), [name, , hex, job] = COLOURS[at]
  return <>
    <div className="l-stripes" role="group" aria-label="Colours">{COLOURS.map(([n, token, , , share, light], i) =>
      <button key={n} type="button" aria-pressed={i === at} aria-label={n} data-light={light || undefined} style={{ background: `var(${token})`, flexGrow: share + (i === at ? 3 : 0) }} onClick={() => setAt(i)}><Check aria-hidden="true" /></button>)}</div>
    <p className="l-job" role="status"><strong>{name}</strong><span>{hex}</span>{job}</p>
  </>
}

function Curve() {
  const dot = useRef<HTMLElement>(null), side = useRef(false)
  const go = () => {
    const el = dot.current!, room = el.parentElement!.clientWidth - el.offsetWidth - 16, from = side.current ? room : 0
    side.current = !side.current
    el.animate({ transform: [`translateX(${from}px)`, `translateX(${room - from}px)`] }, { duration: calm() ? 0 : 900, easing: 'cubic-bezier(.2, .8, .3, 1)', fill: 'forwards' })
  }
  return <button type="button" className="l-curve" onClick={go}><i ref={dot} aria-hidden="true"><Play /></i><span className="sr">Play the movement</span></button>
}

const REASONS = [
  ['Made for one business', 'Your answers, your team, your price. The card only appears once we’ve worked it out for you.'],
  ['You can almost pick it up', 'It leans towards you, light slides across it, and the eight throws a shadow. On a phone it turns as you scroll.'],
  ['It stays with you', 'You pay on a card too, with the code on its back. Then the yellow one returns as your receipt, marked paid.'],
]
/** The price as a thing made for one person. The same card as in the quote. */
export function Certificate() {
  const card = useTilt<HTMLElement>()
  return <div className="l-cert">
    <section className="card hero leans" ref={card} aria-label="Example price for Willow Bakery">
      <span className="hero-bg" aria-hidden="true"><Lines plain run /><span className="glare" /></span>
      <div className="hero-in"><p className="l-for">For Willow Bakery</p><p className="amount">£65 <small>a month</small></p><p className="reason">Worked out for 2 employees at 24 Willow Lane, Bristol</p></div>
      <Solid />
    </section>
    <ul>{REASONS.map(([t, text]) => <li key={t}><h3>{t}</h3><p>{text}</p></li>)}</ul>
  </div>
}

export function Look() {
  return <>
    <div className="l-grid">
      <section className="l-line"><div className="l-uses">
        <div className="l-y"><Wordmark /></div><div className="l-k"><Lines plain /></div><div className="l-w"><Eight part={.62} /></div><div className="l-y l-solid"><Solid /></div>
      </div><h3>One line</h3><p>The two letters o, the pattern behind the page, the loading and the big eight on your price. It’s the same line every time, so you’d know a screen is ours with the logo covered.</p></section>
      <section className="l-colours"><Colours /><h3>Six colours, one job each</h3><p>The wider the stripe, the more of it you see. Press one to read its job.</p></section>
      <section className="l-type"><p className="l-sizes" aria-hidden="true"><b>£82</b><strong>Your price is ready</strong><span>Paid monthly for 12 months</span></p><h3>One typeface</h3><p>Plus Jakarta Sans. The one thing that matters is huge and tight. Everything around it speaks in a normal voice.</p></section>
      <section className="l-shape"><div className="l-corners" aria-hidden="true"><div><i /><i /><b /></div></div><h3>Round corners</h3><p>18 for a field, 28 for a card, and buttons are round all the way. No heavy borders. A card is simply white on paper.</p></section>
      <section className="l-move"><Curve /><h3>One movement</h3><p>Quick to start, soft to land. Cards, menus and buttons share it, and nothing jumps out of its place. Press it.</p></section>
      <section className="l-words"><ul><li>You haven’t been charged.</li><li>Working out your price</li><li>Seven figures. That’s a milestone!</li></ul><h3>One voice</h3><p>Short, calm and human. First what’s safe, then what to do next. A joke only where nothing is at stake.</p></section>
    </div>
    <a className="t-other" href="./system.html">Open the whole system<ArrowRight aria-hidden="true" /></a>
  </>
}

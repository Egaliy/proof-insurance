// The presentation: everything in the quote that is easy to miss. All parts are the real ones, nothing here is a picture.
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { ArrowDown, ArrowRight, ArrowUp, Check, Copy, CornerDownLeft, Printer, RotateCcw } from 'lucide-react'
import { SAMPLE, isGiven, people, pounds, priceFor, problemsIn, wholeNumber, type Answers, type Problems } from '../answers'
import { Employees, StepForm, turnoverNote } from '../forms'
import { Eight, Lines, Solid, Wordmark } from '../look'
import { useTilt } from '../look/tilt'
import { TEST_CARD, bankSays, initial, type Card, type Refusal } from '../machine'
import { CardForm, REFUSALS, cardProblems } from '../pay'
import { Policy } from '../Policy'
import { Autofill, Icon, Morph, NumberField, Price, Primary, Soft, TextField, Tick, calm } from '../ui'
import { Certificate } from './Look'
import { SCENES, put } from './scenes'
import { Tested } from './Tested'

const quiet = { problems: {} as Problems, found: {} as Problems, touch: () => {} }

/** Types into a field the way a person does, letter by letter. */
function useTyping() {
  const timer = useRef(0)
  useEffect(() => () => clearInterval(timer.current), [])
  return (id: string, text: string) => {
    clearInterval(timer.current)
    const el = document.getElementById(id) as HTMLInputElement | null
    if (!el) return
    const write = (v: string) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })) }
    el.focus({ preventScroll: true })
    if (calm()) return write(text)
    let n = 0; write('')
    timer.current = window.setInterval(() => { write(text.slice(0, ++n)); if (n >= text.length) clearInterval(timer.current) }, 62)
  }
}

function Part({ id, title, text, children, className = '' }: { id: string; title: string; text: ReactNode; children: ReactNode; className?: string }) {
  return <section id={id} className={`t-part ${className}`} aria-labelledby={`${id}-title`}><header><h2 id={`${id}-title`}>{title}</h2><p>{text}</p></header>{children}</section>
}
const Tries = ({ label, children }: { label: string; children: ReactNode }) => <div className="t-tries" role="group" aria-label={label}>{children}</div>
const Try = ({ on, go, children }: { on?: boolean; go: () => void; children: ReactNode }) => <button type="button" aria-pressed={on} onClick={go}>{children}</button>

/** Move across it and the line follows. */
function Draw() {
  const [part, setPart] = useState(calm() ? 1 : 0), box = useRef<HTMLDivElement>(null), own = useRef(false)
  useEffect(() => {
    if (calm()) return
    let frame = 0
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      seen.disconnect(); const from = performance.now()
      const tick = (now: number) => { if (own.current) return; const t = Math.min(1, (now - from) / 2600); setPart(t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2); if (t < 1) frame = requestAnimationFrame(tick) }
      frame = requestAnimationFrame(tick)
    }, { threshold: .4 })
    seen.observe(box.current!)
    return () => { seen.disconnect(); cancelAnimationFrame(frame) }
  }, [])
  const move = (e: PointerEvent) => { own.current = true; const r = box.current!.getBoundingClientRect(); setPart(Math.max(0, Math.min(1, (e.clientX - r.left - r.width * .08) / (r.width * .84)))) }
  return <div className="t-draw" ref={box} onPointerMove={move}>
    <Eight part={part} />
  </div>
}

const NAMES = ['Bo', 'Willow Bakery', 'The Very Reasonable Umbrella Repair Company']
function Paper() {
  const [name, setName] = useState('Willow Bakery'), type = useTyping()
  return <div className="t-paper">
    <div>
      <div className="card"><TextField id="t-name" label="Business name" value={name} onChange={setName} valid={!!name.trim()} /></div>
      <Tries label="Names to try">{NAMES.map(n => <Try key={n} on={n === name} go={() => type('t-name', n)}>{n}</Try>)}</Tries>
      <p className="t-note">Change one letter in the middle. The others stay where they are.</p>
    </div>
    <Policy state={{ ...initial, answers: { ...SAMPLE, businessName: name } }} />
  </div>
}

const SALES = ['400', '180,000', '2,000,000', '20,000,000', '200,000,000']
function Jokes() {
  const [a, setA] = useState<Answers>({ ...SAMPLE, turnover: '2,000,000' }), note = turnoverNote(wholeNumber(a.turnover))
  return <div className="t-jokes">
    <blockquote aria-live="polite"><Morphing text={note} /></blockquote>
    <div>
      <div className="card"><StepForm step="questions" only="turnover" a={a} set={p => setA(x => ({ ...x, ...p }))} {...quiet} /></div>
      <Tries label="Turnovers to try">{SALES.map(s => <Try key={s} on={a.turnover === s} go={() => setA(x => ({ ...x, turnover: s }))}>£{s}</Try>)}</Tries>
    </div>
  </div>
}
/** New words come up one after another. While only the amount in them changes, the words stay and the amount turns. */
function Morphing({ text }: { text: string }) {
  return <span key={text.replace(/[\d,]+/g, '0')}>{text.split(' ').map((w, i) => <span key={i} style={{ '--i': i } as CSSProperties}>{/^£[\d,]+$/.test(w) ? <Price value={wholeNumber(w.slice(1))!} /> : w} </span>)}</span>
}

function Sum() {
  const [a, setA] = useState<Answers>({ ...SAMPLE, employees: '4' }), hero = useTilt<HTMLElement>()
  const n = wholeNumber(a.employees), known = n !== null && isGiven(n), last = useRef(4)
  if (known) last.current = n
  const price = priceFor(last.current)
  return <div className="t-sum">
    <section className="card hero leans" ref={hero} data-long={price > 999 || undefined} aria-label="Example price">
      <span className="hero-bg" aria-hidden="true"><Lines plain run /><span className="glare" /></span>
      <Soft className="hero-in"><p className="amount"><Price value={price} /> <small>a month</small></p>
        <p className="reason">{last.current === 4 ? `${pounds(priceFor(4) - priceFor(2))} more than for 2 employees. The cover is exactly the same.` : `${people(2)}, paid monthly for 12 months, with no extra fees.`}</p></Soft>
      <Solid />
    </section>
    <div>
      <div className="card"><Employees a={a} set={p => setA(x => ({ ...x, ...p }))} {...quiet} /></div>
      <Tries label="Team sizes to try">{['2', '4'].map(s => <Try key={s} on={a.employees === s} go={() => setA(x => ({ ...x, employees: s }))}>{s} employees</Try>)}</Tries>
    </div>
  </div>
}

const Cell = ({ name, text, tone = '', children }: { name: string; text: string; tone?: string; children: ReactNode }) =>
  <li className={tone}><div>{children}</div><h3>{name}</h3><p>{text}</p></li>
function Buttons() {
  const [ready, setReady] = useState(false), [pay, setPay] = useState<'' | 'busy' | 'paid'>(''), [copied, setCopied] = useState(false), [on, setOn] = useState(false), [ok, setOk] = useState(false)
  useEffect(() => { if (!pay) return; const t = setTimeout(() => setPay(pay === 'busy' ? 'paid' : ''), pay === 'busy' ? 2200 : 2600); return () => clearTimeout(t) }, [pay])
  useEffect(() => { if (!copied) return; const t = setTimeout(() => setCopied(false), 2400); return () => clearTimeout(t) }, [copied])
  return <ul className="t-buttons">
    <Cell tone="wide" name="It wakes up" text="Pale until the step is ready. Then yellow runs in from the left and the arrow arrives. Press it early and it shows what is missing.">
      <Primary ready={ready}>Continue</Primary><label className="flip"><input type="checkbox" role="switch" checked={ready} onChange={e => setReady(e.target.checked)} /><span className="track" aria-hidden="true" /><span><strong>Step finished</strong></span></label>
    </Cell>
    <Cell name="It works while you wait" text="The words change, the button grows to fit them, and the eight runs inside. A second press does nothing.">
      <span onClick={() => { if (!pay) setPay('busy') }}><Primary busy={!!pay}>{pay === 'busy' ? <><Eight spin />Processing payment</> : pay === 'paid' ? 'Paid' : 'Pay £82'}</Primary></span>
    </Cell>
    <Cell tone="dark" name="It steps back" text="After a copy it becomes an outline and can’t be pressed twice.">
      <span className="done-actions"><button type="button" className="secondary copy" aria-disabled={copied} onClick={() => { if (!copied) navigator.clipboard?.writeText('DEMO-WB-001').then(() => setCopied(true), () => {}) }}><Morph id={copied ? 'copied' : 'copy'}>{copied ? <><Check aria-hidden="true" />Copied</> : <><Copy aria-hidden="true" />Copy reference</>}</Morph></button></span>
    </Cell>
    <Cell name="It has a wand" text="Reviewers are busy people. The wand waves, the button fills up, and a tick says it is done.">
      <Autofill fill={() => {}} />
    </Cell>
    <Cell name="The icons do their job" text="Point at them. The arrow turns back, the printer prints.">
      <button type="button" className="secondary"><RotateCcw aria-hidden="true" />Start again</button><button type="button" className="secondary"><Printer aria-hidden="true" />Print receipt</button>
    </Cell>
    <Cell name="The tick is drawn" text="Like with a pen, from left to right. The switch slides.">
      <span className="accept"><label className="agree"><span className="tick"><input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} /><Tick /></span><span>I accept</span></label></span>
      <label className="flip"><input type="checkbox" role="switch" checked={on} onChange={e => setOn(e.target.checked)} /><span className="track" aria-hidden="true" /><span><strong>{on ? 'On' : 'Off'}</strong></span></label>
    </Cell>
  </ul>
}

function Forgives() {
  const [a, setA] = useState<Answers>({ ...SAMPLE, trade: '' }), [b, setB] = useState<Answers>({ ...SAMPLE, contactName: '', email: '' }), type = useTyping()
  // In the quote the search takes the focus. Here it is one of many.
  useEffect(() => (document.activeElement as HTMLElement | null)?.blur(), [])
  const find = (t: string) => { setA(x => ({ ...x, trade: '' })); requestAnimationFrame(() => type('trade', t)) }
  return <div className="t-forgives">
    <div>
      <Tries label="Businesses to try">{['hairdreser', 'cofee', 'dog', 'lighthouse keeper'].map(t => <Try key={t} go={() => find(t)}>{t}</Try>)}</Tries>
      <StepForm step="details" only="trade" a={a} set={p => setA(x => ({ ...x, ...p }))} {...quiet} />
      <p className="t-note">Two misspellings, a vague one, and a job we don’t have on the list. It takes them all.</p>
    </div>
    <div>
      <Tries label="Contacts to try"><Try go={() => type('email', 'alex@gmial.com')}>alex@gmial.com</Try><Try go={() => type('contactName', 'alex morgan')}>alex morgan</Try></Tries>
      <StepForm step="details" only="contact" a={b} set={p => setB(x => ({ ...x, ...p }))} {...quiet} found={problemsIn('details', b)} />
      <p className="t-note">It asks before it corrects your email. Leave the name field and the capitals come by themselves.</p>
    </div>
  </div>
}

function Pay() {
  const [card, setCard] = useState<Card>({ ...TEST_CARD, number: '4000 0000 0000 0002' }), [busy, setBusy] = useState(false), [end, setEnd] = useState<Refusal | 'paid' | null>(null), [all, setAll] = useState(false), [broken, setBroken] = useState(false), found = cardProblems(card)
  const send = () => {
    if (busy) return
    if (Object.keys(found).length) return setAll(true)
    setEnd(null); setBusy(true); setTimeout(() => { setBusy(false); setEnd(broken ? 'system' : bankSays(card) ?? 'paid'); setBroken(false) }, 1800)
  }
  const said = end && end !== 'paid' ? REFUSALS[end]('£82') : null
  return <form className="t-pay" onSubmit={e => { e.preventDefault(); send() }} noValidate>
    <CardForm card={card} set={p => { setCard(c => ({ ...c, ...p })); setEnd(null) }} all={all} busy={busy} name="Alex Morgan" broken={broken} setBroken={setBroken} refusal={said ? end as Refusal : null} onFill={() => { setAll(false); setEnd(null) }} />
    <div className="t-answer" role="status">
      <h3 key={`${end}${busy}`}>{busy ? 'Asking the bank' : said ? said[0] : end ? 'Paid. That was the boring one.' : 'Pick a card and pay'}</h3>
      <p>{busy ? 'The eight runs while we wait.' : said ? said[1] : end ? 'One payment, one policy, even if you press twice.' : 'Eight cards, eight endings. Seven of them are bad news, told kindly.'}</p>
      <Primary found={found} busy={busy}>{busy ? <><Eight spin />Processing payment</> : 'Pay £82'}</Primary>
    </div>
  </form>
}

function Keys() {
  const [v, setV] = useState('15,000'), [down, setDown] = useState<Set<string>>(new Set()), box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = box.current!, press = (e: KeyboardEvent) => setDown(d => new Set(d).add(e.key)), up = (e: KeyboardEvent) => setDown(d => { const n = new Set(d); n.delete(e.key); return n }), none = () => setDown(new Set())
    el.addEventListener('keydown', press); addEventListener('keyup', up); addEventListener('blur', none)
    return () => { el.removeEventListener('keydown', press); removeEventListener('keyup', up); removeEventListener('blur', none) }
  }, [])
  const step = (by: number) => { setV(x => Math.max(1000, (wholeNumber(x) ?? 0) + by).toLocaleString('en-GB')); document.getElementById('t-amount')?.focus({ preventScroll: true }) }
  const key = (k: string, name: ReactNode, what: string, go?: () => void) => <li><button type="button" tabIndex={go ? 0 : -1} data-down={down.has(k) || undefined} data-plain={!go || undefined} onClick={go}>{name}</button><span>{what}</span></li>
  return <div className="t-keys" ref={box}>
    <div className="card"><NumberField id="t-amount" label="Equipment cover amount" prefix="£" commas step={1000} min={1000} first={15000} digits={7} slider={{ min: 1000, max: 50000, step: 1000 }} ends={['£1,000', '£50,000 and up']} less="£1,000 less" more="£1,000 more" value={v} onChange={setV} hint={<><span className="t-desk">Press here, then use the keys.</span><span className="t-phone">Here, use the buttons or the slider.</span></>} /></div>
    <ul>
      {key('ArrowUp', <ArrowUp aria-label="Up" />, '£1,000 more', () => step(1000))}
      {key('ArrowDown', <ArrowDown aria-label="Down" />, '£1,000 less', () => step(-1000))}
      {key('Shift', 'Shift', 'Hold it, and every step is ten times bigger')}
      {key('Enter', <CornerDownLeft aria-label="Enter" />, 'On to the next question, and then to the next page')}
    </ul>
  </div>
}

function Scenes() {
  return <ol className="t-scenes">{SCENES.map(s => <li key={s.id} data-bad={s.bad || undefined}><a href="./index.html" target="_blank" rel="noopener" onClick={() => put(s)} onAuxClick={() => put(s)}><i aria-hidden="true">{s.bad ? <Icon name="cross" /> : null}</i><strong>{s.title}</strong><span>{s.text}</span><ArrowRight aria-hidden="true" /></a></li>)}</ol>
}

const THOUGHTS = [
  ['What we noticed', 'The hard moment is the second price. An owner finds a wrong answer, corrects it, and has to pay more. Showing only the updated price can make the increase feel unexpected and undermine trust.', 'The wrong answer is also easy to miss. People often skim the answers they have just entered.'],
  ['What we decided', 'A price always says how many people it is based on, and the change is one press away. After a change the old price, the difference and the one reason stand together.', 'The answers are read once before the price, and they stay next to it afterwards. If any answer changes, the acceptance is gone.', 'Facts about the business are never guessed for the owner.'],
  ['What it cost', 'The check is one more page before the price. There is a second way without it, where the answers first appear next to the price.', 'The big price card gives Proof its face, and takes most of the first screen on a phone. So the number of people stands right on it.', 'There are prices for 2 and 4 people only. The number rolls back to one of them, because an invented price would be worse than none.'],
  ['What comes next', 'The next step would be to test it with small business owners, and to see how they respond to a price increase.', 'Go through it with people who use a screen reader every day.', 'Prices for every team size, and a person to call when there is no price.'],
]

export default function Tour() {
  return <div className="tour">
    <header className="t-hero"><Lines plain run />
      <div className="t-top"><a href="./index.html" aria-label="Proof, open the quote"><Wordmark /></a><p>Design assignment, made as part of a recruitment process. Proof is not a real insurer.</p></div>
      <h1>You may have missed a few things</h1>
      <div className="t-lead"><p>Proof is an insurance form for small businesses. Much of the work sits in places you pass in half a second. Here they are, slowed down, and all of them work.</p>
        <div><a className="t-go" href="#price">Show me<ArrowDown aria-hidden="true" /></a><a className="t-go t-second" href="#thinking">What we were thinking</a><a className="t-go t-second" href="./index.html">Open the quote</a></div></div>
    </header>
    <main>
      <Part id="price" title="One wrong answer, £17 more" text="This is the hard moment of the quote, so the reason always stands next to the price. Drag the ruler as far as you like. There are only prices for 2 and 4 people, so the count rolls back to one of them.">
        <Sum />
      </Part>
      <Part id="pay" title="Eight ways a payment can end" text="The form is the card itself. Pick a test card below it and see what the bank says.">
        <Pay />
      </Part>
      <Part id="paper" title="Your policy writes itself" text="It stands next to the form and fills in as you answer. Letters land one by one, and a long name makes room for itself.">
        <Paper />
      </Part>
      <Part id="certificate" className="t-black" title="A price made out to you" text="A quote is usually a number in a table. We worked this one out for your business alone, so you get it like a certificate: a real thing, with weight, light and a shadow.">
        <Certificate />
      </Part>
      <Part id="typing" title="It forgives your typing" text="Nobody should fail a form because of one letter.">
        <Forgives />
      </Part>
      <Part id="keys" title="No mouse needed" text={<><span className="t-phone">This one is only for a computer. </span>The whole quote works from the keyboard, from the first question to the payment.</>}>
        <Keys />
      </Part>
      <Part id="jokes" className="t-yellow" title="Unusual numbers get an answer" text="Normal answers get a useful fact. Strange ones get a joke. There’s never a joke next to a mistake, a price or a payment.">
        <Jokes />
      </Part>
      <Part id="buttons" title="Every button moves in its own way" text="Each movement says something: ready, busy, done, not now.">
        <Buttons />
      </Part>
      <Part id="eight" className="t-black" title={"Two letters\u00a0o, one\u00a0line"} text="Tie the two in Proof together and you get an eight. It draws itself while your price is worked out, runs inside the button when you pay, and grows with every digit of your card number. Move across it.">
        <Draw />
      </Part>
      <Part id="scenes" title="Walk into any moment" text="Every state of the quote, good and bad. Pick one and it opens in a new tab, ready to try. It replaces the quote you have open in this browser.">
        <Scenes />
      </Part>
      <Part id="testing" className="t-black" title="We pressed Pay twice" text="Then we refreshed the page halfway through the payment. You can try both here. The button runs the same payment rules as the quote.">
        <Tested />
      </Part>
      <Part id="thinking" title="What we were thinking" text="The choices behind the quote, what they cost, and what is still missing.">
        <div className="t-think">{THOUGHTS.map(([title, ...lines]) => <section className="card" key={title}><h3>{title}</h3>{lines.map(l => <p key={l}>{l}</p>)}</section>)}</div>
        <a className="t-other" href="./?short">Try the second way<ArrowRight aria-hidden="true" /></a>
      </Part>
      <Part id="scratch" className="t-yellow t-scratch" title="It started with an empty page" text="">
        <div><p className="t-big"><span>No moodboard.</span> <span>No template.</span> <span>Just two letters o.</span></p>
          <div><p>We didn’t start from any other site or any other insurer. The name, the eight, the lines, the cards, the jokes and every movement were made up for this quote. We borrowed two things, a typeface and a set of small icons, and drew the rest ourselves.</p><p>If you have seen another one like it, we’d love the link.</p><a className="t-go" href="./index.html">Now try to break it<ArrowRight aria-hidden="true" /></a></div></div>
      </Part>
    </main>
    <footer><a href="./system.html">The design system behind it</a>Design assignment, made as part of a recruitment process. Proof is a fictional insurer. No real insurance cover is provided.</footer>
  </div>
}

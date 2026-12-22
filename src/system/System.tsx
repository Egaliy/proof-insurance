// The design system. Every sample is the component the journey uses, not a drawing of it.
import { useEffect, useState, type ReactNode } from 'react'
import { Printer, ShieldCheck, WandSparkles, Wrench } from 'lucide-react'
import { SAMPLE, type Answers, type Problems } from '../answers'
import { DateField, YearField } from '../dates'
import { Employees, Excluded, StepForm } from '../forms'
import { Crew, Helmet, Logo, Shop, type ShopProps } from '../look'
import { Choices, Icon, NumberField, Price, Primary, TextField } from '../ui'

const PARTS = ['Idea', 'The shop', 'Colour', 'Type', 'Buttons', 'Fields', 'Numbers', 'Dates', 'Choices', 'Messages', 'Steps', 'Price', 'Space', 'Words']
const slug = (t: string) => t.toLowerCase().replace(/\s/g, '-')

function Part({ name, text, children }: { name: string; text: ReactNode; children: ReactNode }) {
  return <section className="part" id={slug(name)}><header><h2>{name}</h2><p>{text}</p></header><div className="body">{children}</div></section>
}
const Sample = ({ name, children }: { name: string; children: ReactNode }) => <div className="sample"><p>{name}</p>{children}</div>

const COLOURS: [name: string, token: string, hex: string, use: string][] = [
  ['Green', '--brand', '#1FD160', 'Protection: the helmet, the price, the way forward'],
  ['Mint', '--tint', '#D2F6DC', 'What the customer chose, and the shop’s side'],
  ['Black', '--text', '#161616', 'Text, contrast, and the shop’s side once it is covered'],
  ['Milk', '--page', '#FBFAF7', 'The page behind the form'],
  ['White', '--card', '#FFFFFF', 'Cards and fields'],
  ['Quiet fill', '--field-hover', '#F4F2ED', 'Quick answers, plus and minus'],
  ['Quiet text', '--soft', '#5D5A54', 'Hints and labels'],
  ['Red', '--bad', '#D3281C', 'Mistakes only'],
]
const TYPE: [name: string, spec: string, sample: ReactNode][] = [
  ['Price', '148 / 0.92, weight 800, tracking -7%', <p className="amount t-price" key="p">£82</p>],
  ['Page title', '37 / 1.08, weight 750, tracking -3.4%', <p className="t-title" key="t">What should we cover?</p>],
  ['Card title', '18 / 1.35, weight 700', <p className="t-card" key="c">What is covered</p>],
  ['Answer', '17 / 1.5, weight 500, even-width figures', <p className="t-answer" key="a">24 Willow Lane, BS1 4QA</p>],
  ['Body', '16 / 1.5, weight 450', <p key="b">You only enter this once. We reuse it for your quote and payment.</p>],
  ['Hint', '14 / 1.4, weight 450, quiet text', <p className="hint" key="h">Count full and part time.</p>],
]

function Steps() {
  const names = ['Your business', 'Your cover', 'More details', 'Check']
  const [at, setAt] = useState(2)
  return <nav className="progress" aria-label="Sample steps"><ol>{names.map((n, i) => (
    <li key={n} className={i === at ? 'now' : i < at ? 'done' : ''} aria-current={i === at ? 'step' : undefined}><button onClick={() => setAt(i)}>{n}</button></li>
  ))}</ol></nav>
}

export default function System() {
  const [people, setPeople] = useState(2), [drops, setDrops] = useState(0), [hat, setHat] = useState<ShopProps['helmet']>('none'), [busy, setBusy] = useState(false)
  const [a, setA] = useState<Answers>({ ...SAMPLE }), [trade, setTrade] = useState<Answers>({ ...SAMPLE, trade: '', businessName: '', street: '', town: '', postcode: '', contactName: '', email: '' })
  const [name, setName] = useState('Willow Bakery'), [mail, setMail] = useState('alex@'), [empty, setEmpty] = useState('')
  const [amount, setAmount] = useState('15,000'), [claims, setClaims] = useState<'' | 'none' | 'some'>('none'), [agree, setAgree] = useState(true)
  const [since, setSince] = useState('2023'), [start, setStart] = useState('2026-12-14'), [here, setHere] = useState('idea')
  const form = { problems: {} as Problems, found: {} as Problems, touch: () => {} }
  // The search takes focus in the journey. Here it is only a sample.
  useEffect(() => (document.activeElement as HTMLElement | null)?.blur(), [])
  useEffect(() => {
    const seen = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && setHere(e.target.id)), { rootMargin: '-20% 0px -70%' })
    document.querySelectorAll('.part').forEach(p => seen.observe(p))
    return () => seen.disconnect()
  }, [])
  useEffect(() => { if (!busy) return; const t = setTimeout(() => setBusy(false), 2200); return () => clearTimeout(t) }, [busy])

  return (
    <div className="system">
      <aside><a className="logo" href="./index.html" aria-label="Proof, open the journey"><Logo /></a>
        <nav aria-label="Contents">{PARTS.map(p => <a key={p} href={`#${slug(p)}`} aria-current={here === slug(p) ? 'true' : undefined}>{p}</a>)}</nav></aside>
      <main>
        <header className="cover-page"><h1>Proof design system</h1><p>Everything on this page works. These are the same parts as in the quote, so what you see here is what a customer gets.</p><a className="secondary" href="./index.html">Open the quote</a><Shop name="Willow Bakery" trade="retail" team={2} guest guestSafe goodsSafe helmet="on" /></header>

        <Part name="Idea" text="Things fall on small businesses. Proof is the helmet. If something wears one, it is covered. If it does not, it is not.">
          <div className="idea">
            <div><div className="idea-pic"><svg viewBox="-80 -84 160 100"><Helmet r={62} /></svg></div><h3>The helmet</h3><p>Means covered. It is never put on anything else.</p></div>
            <div><div className="idea-pic"><Crew n={3} /></div><h3>The team</h3><p>One figure for each employee. They set the price.</p></div>
            <div><div className="idea-pic logo-pic"><Logo /></div><h3>The name</h3><p>Two eyes under a helmet. Always lowercase in the logo.</p></div>
          </div>
        </Part>

        <Part name="The shop" text="It is the customer’s own business, built from their answers. The big helmet arrives with the price and lands only after the payment.">
          <div className="stage-sample" data-look={hat === 'on' ? 'covered' : undefined} onClick={() => setDrops(d => d + 1)}><Shop key={hat} name={name} trade={trade.trade || 'retail'} team={people} guest guestSafe={hat !== 'none'} goodsSafe={hat !== 'none'} stock helmet={hat} drops={drops} /></div>
          <div className="row controls"><div className="switch">{([['none', 'No cover'], ['above', 'Price ready'], ['on', 'Covered']] as const).map(([k, t]) => <label key={k}><input type="radio" name="hat" checked={hat === k} onChange={() => { setDrops(0); setHat(k) }} />{t}</label>)}</div>
            <div className="switch">{[1, 2, 4, 6, 12].map(n => <label key={n}><input type="radio" name="team" checked={people === n} onChange={() => setPeople(n)} />{n}</label>)}</div>
            <button className="secondary" onClick={() => setDrops(d => d + 1)}>Drop something</button></div>
        </Part>

        <Part name="Colour" text="One bright colour and black. Green always means protection or the way forward. It is never used for text on white, because it cannot be read there.">
          <ul className="swatches">{COLOURS.map(([n, token, hex, use]) => <li key={n}><span style={{ background: `var(${token})` }} /><div><strong>{n}</strong><p>{use}</p></div><b>{hex}</b></li>)}</ul>
        </Part>

        <Part name="Type" text="Plus Jakarta Sans in all sizes. Headlines are very heavy and tight, everything else is calm. No capital-letter labels.">
          <div className="types">{TYPE.map(([n, spec, sample]) => <div key={n}><div><strong>{n}</strong><p>{spec}</p></div>{sample}</div>)}</div>
        </Part>

        <Part name="Buttons" text="One green button per screen, always on the right. It stays pale until the step is ready. Pressing it early shows what is missing.">
          <div className="grid2">
            <Sample name="Ready"><Primary>Continue</Primary></Sample>
            <Sample name="Not ready yet"><Primary ready={false}>Continue</Primary></Sample>
            <Sample name="Working, press it"><span onClick={() => setBusy(true)}><Primary busy={busy}>{busy ? <><span className="spinner" aria-hidden="true" />Processing payment</> : 'Pay £82'}</Primary></span></Sample>
            <Sample name="Second choice"><button className="secondary"><Printer aria-hidden="true" />Print receipt</button></Sample>
            <Sample name="Quiet"><button className="quiet back"><Icon name="left" />Back</button></Sample>
            <Sample name="Demo helper"><button className="autofill"><WandSparkles aria-hidden="true" />Autofill</button></Sample>
          </div>
        </Part>

        <Part name="Fields" text="The label is always visible. A tick appears when the answer is good. A mistake says how to fix it, and what you typed stays.">
          <div className="card grid2 top">
            <TextField id="s-empty" label="Empty, press to focus" value={empty} onChange={setEmpty} hint="As it appears on your sign." />
            <TextField id="s-name" label="Good answer" value={name} onChange={setName} valid={!!name.trim()} />
            <TextField id="s-mail" label="Mistake" value={mail} onChange={setMail} valid={/.@.+\../.test(mail)} problem={/.@.+\../.test(mail) ? undefined : { kind: 'error', text: 'Enter a full email, like alex@example.com.' }} />
            <TextField id="s-off" label="Locked while paying" value="4242 4242 4242 4242" onChange={() => {}} disabled />
          </div>
          <Sample name="Search, type or pick"><StepForm step="details" a={trade} set={p => setTrade(t => ({ ...t, ...p }))} {...form} /></Sample>
        </Part>

        <Part name="Numbers" text="Type it, press plus and minus, hold them, use the arrow keys, or drag the ruler.">
          <div className="card">
            <NumberField id="s-amount" label="Equipment cover amount" prefix="£" commas step={1000} min={1000} first={15000} digits={7} slider={{ min: 1000, max: 50000, step: 1000 }} ends={['£1,000', '£50,000']}
              less="£1,000 less" more="£1,000 more" quick={[5000, 10000, 15000, 25000]} value={amount} onChange={setAmount} hint="Roughly what it would cost to replace all of it." />
            <Employees a={a} set={p => setA(x => ({ ...x, ...p }))} {...form} />
          </div>
        </Part>

        <Part name="Dates" text="Type it or pick it. Recent years are one press away, and days that cannot be chosen are pale.">
          <div className="card"><YearField id="s-since" label="Trading since" value={since} onChange={setSince} onBlur={() => {}} /><DateField id="s-start" label="Start date" value={start} onChange={setStart} onBlur={() => {}} /></div>
        </Part>

        <Part name="Choices" text="A chosen answer turns mint with a black edge. For two short answers there is a switch.">
          <div className="tiles covers">
            {([['liability', ShieldCheck, 'Public liability', 'Up to £1 million', 'For when someone is hurt, or their things are damaged, because of your business.'], ['equipment', Wrench, 'Business equipment', '£15,000 of cover', 'For the things you use to do your work, like tools, machines or an oven.']] as const).map(([k, I, t, sum, text]) => (
              <label key={k}><input type="checkbox" checked={a[k]} onChange={e => setA(x => ({ ...x, [k]: e.target.checked }))} /><I className="tile-icon" aria-hidden="true" /><span className="cover-text"><strong>{t}</strong><b>{sum}</b><small>{text}</small></span><span className="ok"><Icon name="check" /></span></label>
            ))}
          </div>
          <Excluded />
          <div className="card"><Choices id="s-claims" legend="Past insurance claims" look="switch" value={claims} onChange={setClaims} options={[{ value: 'none', label: 'None' }, { value: 'some', label: 'One or more' }]} /></div>
          <div className="field card accept"><label className="agree"><input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} /><span>I accept this quote: £82 a month for 4 employees, with the cover shown above.</span></label></div>
        </Part>

        <Part name="Messages" text="Say what happened, what is safe, and what to do next. Never blame the customer.">
          <div className="banner bad"><Icon name="alert" /><div><strong>The payment did not go through</strong><p>You have not been charged. Your accepted £82 quote and the test card details are still here, so you can try again.</p></div></div>
          <div className="banner"><div><strong>Welcome back</strong><p>We kept your answers and brought you to where you left off.</p></div><button className="quiet">Close</button></div>
          <div className="row"><span className="tag active"><Icon name="check" />Active</span><span className="delta">+£17</span></div>
        </Part>

        <Part name="Steps" text="Only the step you are on has a name, so it is easy to find. In the quote only finished steps can be pressed."><Steps /></Part>

        <Part name="Price" text="The only large green surface in the quote. It is a ticket: the price on top, and what it depends on below the tear line. A change always shows the old price, the difference and the one reason for it.">
          <section className="card hero" key={a.employees === '4' ? 4 : 2}>
            <Crew n={a.employees === '4' ? 4 : 2} />
            <p className="amount">{a.employees === '4' ? <Price value={82} from={65} /> : '£65'} <small>a month</small></p>
            {a.employees === '4' ? <><p className="was"><span>Before</span> <strong>£65 a month</strong> <span className="delta">+£17</span></p><p className="reason"><strong>You changed employees from 2 to 4.</strong> That is the only reason the price went up by £17 a month. Your cover is exactly the same.</p></> : <p className="reason">Paid monthly for 12 months, with no extra fees.</p>}
            <div className="basis"><div><h2>{a.employees === '4' ? 4 : 2} employees</h2><p>Your price is based on this.</p></div><button className="secondary" onClick={() => setA(x => ({ ...x, employees: x.employees === '4' ? '2' : '4' }))}>Change to {a.employees === '4' ? 2 : 4}</button></div>
          </section>
        </Part>

        <Part name="Space" text="The form is one column, 592 wide. Most distances come from this short list.">
          <ul className="spaces">{[[8, 'Label to field'], [14, 'Between cards'], [22, 'Inside a card, between fields'], [24, 'Heading to form'], [56, 'Height of a field']].map(([n, t]) => <li key={t}><i style={{ width: `${+n * 4}px` }} /><b>{n}</b><span>{t}</span></li>)}</ul>
          <ul className="corners">{[[16, 'Field'], [26, 'Card'], [30, 'Button']].map(([r, t]) => <li key={t}><i style={{ borderTopLeftRadius: `${+r * 1.5}px` }} /><strong>{t}</strong><span>Corner {r}</span></li>)}</ul>
        </Part>

        <Part name="Words" text="Short, plain and calm. A joke is welcome next to an unusual number. It never appears near a mistake, a price or a payment.">
          <div className="words">{[['How many people work for you?', 'Please specify your headcount'], ['You have not been charged.', 'Transaction error 402'], ['Not covered: stock spoilage', 'Exclusions may apply'], ['Seven figures. Congratulations, the drinks are on you.', 'Oops! Something went wrong']].map(([yes, no]) => <div key={yes}><p><Icon name="check" />{yes}</p><p><Icon name="cross" />{no}</p></div>)}</div>
        </Part>
        <footer className="foot">Design assignment. Proof is not a real insurer, and nothing here is real cover.</footer>
      </main>
    </div>
  )
}

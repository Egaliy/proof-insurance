// How it was tested. The button runs the real payment rules of the quote, so anyone can try to pay twice.
import { useEffect, useReducer, useRef, useState } from 'react'
import { ArrowUpRight, Plus, RotateCcw } from 'lucide-react'
import { parse, reducer, serialise } from '../machine'
import { Eight } from '../look'
import { Primary } from '../ui'
import { READY_TO_PAY } from './scenes'

const WAIT = 2000

function PayTwice() {
  const [s, send] = useReducer(reducer, READY_TO_PAY), [presses, setPresses] = useState(0), [loads, setLoads] = useState(0)
  const later = useRef<number[]>([]), latest = useRef(s)
  latest.current = s
  const stop = () => { later.current.forEach(clearTimeout); later.current = [] }
  useEffect(() => stop, [])
  // The same stand-in for a server as in the quote. After a refresh it is asked again, with the same key.
  const { request } = s
  useEffect(() => { if (!request) return; const t = setTimeout(() => send({ type: 'settled', key: request.key }), WAIT); return () => clearTimeout(t) }, [request])
  const press = () => { setPresses(n => n + 1); send({ type: 'pay' }) }
  // What a refresh does: everything in memory is gone, and the page starts from what the browser has saved.
  const refresh = () => { const saved = parse(serialise(latest.current)); if (saved) send({ type: 'hydrate', state: saved }); setLoads(n => n + 1) }
  const again = () => { stop(); send({ type: 'hydrate', state: READY_TO_PAY }); setPresses(0); setLoads(0) }
  const five = () => { again(); for (let i = 0; i < 5; i++) later.current.push(window.setTimeout(press, 260 + i * 230)) }
  const halfway = () => { again(); later.current.push(window.setTimeout(press, 260), window.setTimeout(refresh, 1300)) }
  const done = !!s.policy, count = (n: number, name: string) => <div data-on={n > 0 || undefined}><dd><span key={n}>{n}</span></dd><dt>{name}</dt></div>
  return <div className="t-twice">
    <div>
      <div className="t-press" key={loads} data-again={loads || undefined} onClick={e => { if ((e.target as Element).closest('.primary')) press() }}>
        <Primary busy={!!request || done}>{request ? <><Eight spin />Processing payment</> : done ? 'Paid' : 'Pay £82'}</Primary>
      </div>
      <div className="t-tries" role="group" aria-label="Ways to break the payment">
        <button type="button" onClick={five}>Press it five times</button><button type="button" onClick={halfway}>Refresh halfway</button><button type="button" onClick={again}><RotateCcw aria-hidden="true" />Start again</button>
      </div>
      <p className="t-note" role="status">{request ? loads ? 'The page came back and asked about the same payment, not a new one.' : 'Keep pressing. It’s one payment until the answer comes.' : done ? 'One payment, one policy. Press it again if you like.' : 'It’s a test card. Press Pay as many times as you want.'}</p>
    </div>
    <dl>{count(presses, presses === 1 ? 'press' : 'presses')}{count(s.charges.length, 'payment')}{count(done ? 1 : 0, 'policy')}</dl>
  </div>
}

const CAUGHT = [
  ['£83', 'A price that never existed', 'We recorded the price change frame by frame. For a moment the header said £82 and the big digits looked like £83. Now both amounts change together.'],
  ['.org', 'An email without its end', 'A long address lost its last four characters and still looked valid. Now the field keeps every letter, and says so when there are too many.'],
  ['1,084', 'Two tabs that argued', 'An old tab and a new one kept overwriting each other, 1,084 times in one second. You couldn’t even remove a café. Now a tab saves only its own changes.'],
  ['Alex', 'A name that stayed behind', 'We changed the contact, and the payment form still showed the old one. Now the card follows the contact, until you type a name yourself.'],
]

const CHECKED = [
  ['From the first question to the receipt', 'We went through the whole quote, back and forward, with a draft left halfway. Then from 2 people to 4, back to 2 and up to 4 again. Every new price has to be accepted again, and £82 today with 11 more payments comes to £984.'],
  ['When something fails', 'We made the quote, the new price and the payment fail, and refreshed the page in the middle of each. Your answers stay, and an old price can’t be used to buy cover.'],
  ['Real typing', 'Names of 100 characters, a turnover of £999,999,999, half an employee, an empty field. A mistake is named next to the field, with a way to fix it.'],
  ['Without a mouse', 'We bought a policy with the keyboard alone, and with Reduce Motion on. We checked focus, contrast, labels, wider text spacing and what a screen reader is told about the new price. WCAG 2.2 AA was our guide.'],
  ['Browsers and screens', 'Chrome, Firefox and WebKit, the engine behind Safari, from 320 pixels wide to a large desktop. Phones were mostly emulated.'],
  ['The code', 'The rules for prices, consent and payment live apart from the screens, so they can be tested without a browser. TypeScript runs in strict mode.'],
]

export function Tested() {
  return <>
    <PayTwice />
    <h3 className="t-sub">What we caught</h3>
    <ul className="t-caught">{CAUGHT.map(([what, title, text]) => <li key={what}><b aria-hidden="true">{what}</b><h4>{title}</h4><p>{text}</p></li>)}</ul>
    <h3 className="t-sub">What we checked</h3>
    <div className="t-checked">
      <dl><div><dd>77</dd><dt>unit tests</dt></div><div><dd>375</dd><dt>checks in a real browser</dt></div><div><dd>3</dd><dt>browser engines</dt></div></dl>
      <div>{CHECKED.map(([title, text]) => <details key={title}><summary>{title}<Plus aria-hidden="true" /></summary><p>{text}</p></details>)}
        <a className="t-go" href="https://github.com/Egaliy/proof-insurance/tree/main/tests" target="_blank" rel="noopener">Read the tests<ArrowUpRight aria-hidden="true" /></a></div>
    </div>
  </>
}

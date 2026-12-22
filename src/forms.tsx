import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import {
  Anchor, BedDouble, Bell, Bird, BookOpen, Briefcase, Calculator, Camera, Car, Castle, Coffee, Croissant, Crown, Dumbbell, Factory, Fish, Flame, Flower2, Gem, GraduationCap, Hammer, HeartPulse, Hexagon, House,
  Landmark, Laptop, MoonStar, Package, PartyPopper, PawPrint, PenTool, Pencil, Sailboat, Scissors, Search, ShieldCheck, ShieldHalf, ShoppingBag, Sparkles, SprayCan, Sprout, TrainFront, TreeDeciduous, TreePine,
  Truck, Waves, Wheat, Wrench, X, type LucideIcon,
} from 'lucide-react'
import { dateText, wholeNumber, type Answers, type Field, type FormStep, type Problems } from './answers'
import { KNOWN, addresses, areaOf, emailTypo, emails, formatPostcode, nameCase, postcodeFor, postcodeRest, towns, type Place } from './suggest'
import { POPULAR, findTrades, own, plain, tradeOf, type Trade } from './trades'
import { Choices, Icon, Note, NumberField, TextField, calm, refuse, showFilled } from './ui'

export interface FormProps {
  a: Answers
  set: (patch: Partial<Answers>) => void
  /** Problems to show now. */
  problems: Problems
  /** Every problem, shown or not. A field without one gets a tick. */
  found: Problems
  /** Called when the visitor leaves a field, so it can be checked. */
  touch: (f: Field) => void
}

const TODAY = '2026-12-07'
const ICONS: Record<string, LucideIcon> = {
  BedDouble, Briefcase, Calculator, Camera, Car, Coffee, Croissant, Dumbbell, Factory, Flower2, Gem, GraduationCap, Hammer, HeartPulse, House, Laptop, Package,
  PartyPopper, PawPrint, PenTool, Pencil, Scissors, ShoppingBag, Sparkles, SprayCan, Sprout, Truck,
}
const EXAMPLES = ['Retail bakery', 'Dog groomer', 'Escape room', 'Honey producer', 'Lighthouse keeper', 'Tattoo studio']

/** Types examples into an empty search, one after another. */
function useExample(on: boolean) {
  const [text, setText] = useState(calm() ? EXAMPLES[0] : '')
  useEffect(() => {
    if (!on || calm()) return
    let which = 0, at = 0, t = 0
    const tick = () => {
      const word = EXAMPLES[which], cycle = word.length * 2 + 26
      setText(word.slice(0, at < word.length + 26 ? at : cycle - at))
      if (++at > cycle) { at = 0; which = (which + 1) % EXAMPLES.length }
      t = window.setTimeout(tick, 65)
    }
    tick()
    return () => clearTimeout(t)
  }, [on])
  return text
}

function Match({ label, typed }: { label: string; typed: string }) {
  const q = plain(typed).trim(), at = q ? plain(label).indexOf(q) : -1
  return at < 0 ? <>{label}</> : <>{label.slice(0, at)}<mark>{label.slice(at, at + q.length)}</mark>{label.slice(at + q.length)}</>
}

/** One question. The search comes first; a few common businesses wait below until something is typed. */
function Activity({ a, set, problems }: FormProps) {
  const [typed, setTyped] = useState('')
  const [active, setActive] = useState(-1)
  const input = useRef<HTMLInputElement>(null)
  const chosen = tradeOf(a.trade), q = typed.trim()
  const list: Trade[] = chosen ? [chosen] : q ? findTrades(q) : POPULAR
  // Any business is welcome: the visitor's own words are always the last choice.
  if (!chosen && q.length > 1 && !list.some(t => plain(t.label) === plain(q))) list.push(own(q))
  const example = useExample(!chosen && !typed)
  // With a keyboard at hand, the first question is ready to type into.
  useEffect(() => { if (!a.trade && matchMedia('(hover: hover)').matches) input.current?.focus({ preventScroll: true }) }, [])
  const pick = (id: string) => { set({ trade: id }); setTyped(''); setActive(-1) }
  const clear = () => { pick(''); input.current?.focus() }
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!chosen) setActive(i => (i + (e.key === 'ArrowDown' ? 1 : i < 0 ? 0 : -1) + list.length) % list.length)
    } else if (e.key === 'Enter' && !chosen && list.length && (active >= 0 || q)) {
      e.preventDefault(); pick(list[Math.max(active, 0)].id)
    } else if (e.key === 'Escape' && (chosen || typed)) clear()
  }
  return (
    <div className="card">
      <div className="field">
        <label htmlFor="trade">Type your business</label>
        <div className={`control search ${problems.trade ? problems.trade.kind : ''}`}>
          <Search className="icon" aria-hidden="true" />
          <input ref={input} id="trade" name="trade" autoComplete="off" spellCheck={false} maxLength={40} role="combobox" aria-expanded="true" aria-controls="trade-list" aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? `trade-${active}` : undefined} aria-invalid={!!problems.trade} aria-describedby="trade-note"
            value={chosen ? chosen.label : typed} onChange={e => { setTyped(e.target.value.replace(/^\s+/, '')); setActive(-1); if (a.trade) set({ trade: '' }) }} onKeyDown={keys} />
          {!chosen && !typed && <span className="rest" aria-hidden="true">{example}</span>}
          {(chosen || typed) && <button type="button" className="clear" aria-label="Clear" onClick={clear}><X aria-hidden="true" /></button>}
        </div>
        <Note id="trade-note" problem={problems.trade} onFix={set} />
        {!chosen && !q && <p className="or">Or start with one of these</p>}
        <div className={`tiles trades ${chosen ? 'one' : q ? 'found' : 'popular'}`} id="trade-list" role="listbox" aria-label="Businesses">
          {list.map((t, i) => {
            const I = ICONS[t.icon] ?? Briefcase
            return (
              <div key={t.id} id={`trade-${i}`} role="option" aria-selected={!!chosen} className={`pick ${i === active ? 'active' : ''}`}
                onMouseDown={e => e.preventDefault()} onClick={() => chosen ? clear() : pick(t.id)}>
                <I className="tile-icon" aria-hidden="true" /><span><Match label={t.label} typed={chosen ? '' : typed} />{(chosen || q) && <small>{t.group}</small>}</span><span className="ok"><Icon name="check" /></span>
              </div>
            )
          })}
        </div>
        <p className="sr" role="status">{q && !chosen ? `${list.length} choices` : ''}</p>
      </div>
    </div>
  )
}

/** Our own small signs, each after something the town is known for. Not the official arms. */
const SIGNS: Record<string, LucideIcon> = {
  Aberdeen: Castle, Bath: Waves, Belfast: Bell, Birmingham: Hammer, Bradford: Crown, Brighton: Fish, Bristol: Sailboat, Cambridge: BookOpen, Cardiff: Flame, Coventry: Castle, Derby: TreePine,
  Dundee: Flower2, Edinburgh: Castle, Exeter: Castle, Glasgow: Fish, Gloucester: ShieldHalf, Hull: Crown, Leeds: Bird, Leicester: Flower2, Liverpool: Bird, London: Crown, Manchester: Hexagon,
  'Milton Keynes': TreeDeciduous, 'Newcastle upon Tyne': Castle, Norwich: Castle, Nottingham: TreePine, Oxford: BookOpen, Plymouth: Anchor, Portsmouth: MoonStar, Reading: Landmark, Sheffield: Wheat,
  Southampton: Anchor, Swansea: Waves, Swindon: TrainFront, York: Crown,
}
function Crest({ town }: { town: string }) {
  const I = Object.entries(SIGNS).find(([t]) => t.toLowerCase() === town.trim().toLowerCase())?.[1]
  if (!I) return null
  return <span className="crest" key={town} aria-hidden="true"><svg viewBox="0 0 28 32"><path d="M2 3.5C6 3.5 10.500 3 14 1c3.500 2 8 2.500 12 2.500V17c0 7-5.500 11.500-12 14C7.500 28.500 2 24 2 17Z" /></svg><I /></span>
}

function Details({ a, set, problems, found, touch }: FormProps) {
  const text = (f: 'businessName' | 'street' | 'town' | 'postcode' | 'contactName' | 'email') =>
    ({ id: f, value: a[f], onChange: (v: string) => set({ [f]: v }), problem: problems[f], valid: !found[f], onBlur: () => { if (a[f].trim()) touch(f) } })
  // One pick fills the whole address and moves on to the first thing we cannot know.
  const use = (k: Place & { businessName?: string }) => { showFilled(a.contactName ? 'main .primary' : '#contactName'); set(k) }
  const line = (k: Place) => `${k.town}, ${k.postcode}`
  const typed = a.businessName.trim().toLowerCase()
  const businesses = KNOWN.filter(k => k.businessName.toLowerCase().startsWith(typed) && a.postcode !== k.postcode)
    .map(k => ({ key: k.street, label: k.businessName, detail: `${k.street}, ${line(k)}`, icon: <Crest town={k.town} />, pick: () => use(k) }))
  const mine = !a.street && KNOWN.find(k => k.businessName.toLowerCase() === typed)
  const places = (mine ? [mine] : addresses(a.street, a.town)).map(({ street, town, postcode }) =>
    ({ key: street + town, label: street, detail: line({ street, town, postcode }), icon: <Crest town={town} />, pick: () => use({ street, town, postcode }) }))
  const postcode = !a.postcode || !a.postcode.includes(' ') ? postcodeFor(a.street, a.town) : ''
  const typo = emailTypo(a.email)
  // A town we know brings the postcode with it, unless there already is one.
  const pickTown = (town: string) => {
    const code = postcodeFor(a.street, town)
    if (code) { showFilled('#contactName'); set({ town, postcode: code }) }
    else { set({ town, postcode: a.postcode || areaOf(town) }); document.getElementById(a.street ? 'postcode' : 'street')?.focus() }
  }
  return <>
    <div className="card">
      <TextField label="Business name" autoComplete="organization" suggest={businesses} source="Example business for this demo" {...text('businessName')} />
      <TextField label="Building and street" autoComplete="off" suggest={places} source="Example addresses for this demo" hint="Pick your address and we fill in the town and postcode." {...text('street')} />
      <div className="pair">
        <TextField label="Town or city" autoComplete="off" only={/[\p{L}\s'.-]/u} max={40} lead={<Crest town={a.town} />} {...text('town')}
          suggest={towns(a.town, a.postcode).map(t => ({ key: t.town, label: t.town, detail: t.area && `Postcodes start with ${t.area}`, icon: <Crest town={t.town} />, pick: () => pickTown(t.town) }))} />
        <TextField label="Postcode" autoComplete="postal-code" max={12} rest={postcodeRest(a.postcode, a.town)}
          suggest={postcode ? [{ key: postcode, label: postcode, detail: `For ${a.street.trim()}`, pick: () => { set({ postcode }); document.getElementById('contactName')?.focus() } }] : []}
          {...text('postcode')} onChange={v => { const f = formatPostcode(v); if (f.replace(' ', '').length < v.replace(/\s/g, '').length) refuse(document.getElementById('postcode')); set({ postcode: f }) }} />
      </div>
    </div>
    <div className="card">
      <TextField label="Your name" autoComplete="name" only={/[\p{L}\s'’.-]/u} max={60} {...text('contactName')} onBlur={() => { if (a.contactName.trim()) { set({ contactName: nameCase(a.contactName) }); touch('contactName') } }} />
      <TextField label="Email" type="email" inputMode="email" autoComplete="email" hint="For your quote and policy. This demo sends nothing." {...text('email')}
        suggest={emails(a.email).map(e => ({ key: e, label: e, pick: () => set({ email: e }) }))} />
      {typo && <p className="typo reveal" role="status">Did you mean <button type="button" onClick={() => set({ email: typo })}>{typo}</button>?</p>}
    </div>
  </>
}

function Cover({ a, set, problems, touch }: FormProps) {
  const option = (on: boolean, change: (v: boolean) => void, I: LucideIcon, name: string, amount: string, text: string) => (
    <label>
      <input type="checkbox" checked={on} onChange={e => change(e.target.checked)} />
      <I className="tile-icon" aria-hidden="true" />
      <span className="cover-text"><strong>{name}</strong><b>{amount}</b><small>{text}</small></span>
      <span className="ok"><Icon name="check" /></span>
    </label>
  )
  return <>
    <fieldset className="field" aria-describedby="coverChoice-note">
      <legend className="sr">Cover you need</legend>
      <div className="tiles covers">
        {option(a.liability, liability => set({ liability }), ShieldCheck, 'Public liability', 'Up to £1 million',
          'For when someone is hurt, or their things are damaged, because of your business.')}
        {option(a.equipment, equipment => set({ equipment }), Wrench, 'Business equipment', wholeNumber(a.equipmentAmount) ? `£${a.equipmentAmount} of cover` : 'You choose the amount',
          'For the things you use to do your work, like tools, machines or an oven.')}
      </div>
      <Note id="coverChoice-note" problem={problems.coverChoice} onFix={set} />
    </fieldset>
    {a.equipment && (
      <div className="card reveal">
        <NumberField id="equipmentAmount" label="Equipment cover amount" hint="Roughly what it would cost to replace all of it." prefix="£" commas
          step={1000} min={1000} first={15000} slider={{ min: 1000, max: 50000, step: 1000 }} less="£1,000 less" more="£1,000 more"
          digits={7} ends={['£1,000', '£50,000']} value={a.equipmentAmount} onChange={equipmentAmount => set({ equipmentAmount })} problem={problems.equipmentAmount} onBlur={() => touch('equipmentAmount')} quick={[5000, 10000, 15000, 25000]} onFix={set} />
      </div>
    )}
    <Excluded />
  </>
}

export function Excluded() {
  return (
    <div className="excluded">
      <span className="no"><Icon name="cross" /></span>
      <div><strong>Not covered: stock spoilage</strong>
        <p>If goods you sell go bad, this insurance does not pay for them. For example, a fridge breaks and the food inside spoils.</p></div>
    </div>
  )
}

export function Employees({ a, set, problems, touch, hint }: FormProps & { hint?: string }) {
  const n = wholeNumber(a.employees)
  return <NumberField id="employees" label="Employees" hint={hint ?? 'Affects your price. Count full and part time.'} step={1} first={1} max={9999} digits={4} loose
    slider={{ min: 1, max: 20, step: 1 }} ends={['1', n && n > 20 ? `${n.toLocaleString('en-GB')}, off the scale` : '20']}
    less="One fewer employee" more="One more employee" value={a.employees} onChange={employees => set({ employees })}
    problem={problems.employees} onFix={set} onBlur={() => a.employees && touch('employees')} />
}

/** Dry facts for normal numbers, a smile for the unusual ones. */
function turnoverNote(n: number | null) {
  if (!n) return 'Total sales in a year, before costs.'
  if (n < 1000) return 'Everyone starts somewhere. Is this for the whole year?'
  if (n >= 100_000_000) return 'With that you could buy the insurer. Worth counting the zeros again.'
  if (n >= 10_000_000) return 'Still calling it a small business? We admire that.'
  if (n >= 1_000_000) return 'Seven figures. Congratulations, the drinks are on you.'
  return `Before costs. That is about £${Math.round(n / 12).toLocaleString('en-GB')} a month.`
}
function yearNote(y: number | null) {
  if (!y || y < 1800 || y > 2026) return 'The year you started.'
  const years = 2026 - y
  return years === 0 ? 'Started this year. Good luck!' : years >= 100 ? `${years} years in business. Longer than sliced bread.` : `About ${years} ${years === 1 ? 'year' : 'years'} in business.`
}

function Questions({ hideEmployees, ...p }: FormProps & { hideEmployees?: boolean }) {
  const { a, set, problems, touch } = p
  const [other, setOther] = useState(!!a.startDate && a.startDate !== TODAY)
  const later = other && a.startDate !== TODAY
  const sales = wholeNumber(a.turnover), year = wholeNumber(a.tradingSince)
  return <>
    <div className="card">
      <Choices id="premises" legend="Where do you work from?" value={a.premises} onChange={premises => set({ premises })} problem={problems.premises} onFix={set}
        options={[
          { value: 'leased', label: 'One leased shop', detail: 'Equipment is kept on site' },
          { value: 'other', label: 'Something else', detail: 'Owned, or more than one' },
        ]} />
    </div>
    <div className="card">
      <NumberField id="turnover" label="Yearly turnover" hint={turnoverNote(sales)} prefix="£" commas
        step={10000} min={0} first={100000} max={999_999_999} digits={9} slider={{ min: 0, max: 1_000_000, step: 5000 }} ends={['£0', '£1 million and up']} less="£10,000 less" more="£10,000 more"
        value={a.turnover} onChange={turnover => set({ turnover })} problem={problems.turnover} onBlur={() => a.turnover && touch('turnover')} quick={[50000, 100000, 250000, 500000]} />
      {!hideEmployees && <Employees {...p} />}
      <div>
        <NumberField id="tradingSince" label="Trading since" step={1} min={1800} max={2026} first={2026} less="One year earlier" more="One year later"
          digits={4} slider={{ min: 2000, max: 2026, step: 1 }} ends={['2000 or earlier', '2026']} hint={yearNote(year)}
          value={a.tradingSince} onChange={tradingSince => set({ tradingSince })} problem={problems.tradingSince} onBlur={() => a.tradingSince && touch('tradingSince')} />
      </div>
    </div>
    <div className="card">
      <Choices id="claims" legend="Past insurance claims" look="switch" value={a.claims} onChange={claims => set({ claims })} problem={problems.claims} onFix={set}
        options={[{ value: 'none', label: 'None' }, { value: 'some', label: 'One or more' }]} />
      <Choices id="start" legend="When should cover start?" look="switch" value={later ? 'later' : a.startDate === TODAY ? 'today' : ''}
        onChange={v => { setOther(v === 'later'); set({ startDate: v === 'today' ? TODAY : '' }) }} problem={later && problems.startDate?.kind === 'error' ? undefined : problems.startDate} onFix={set}
        options={[{ value: 'today', label: `Today, ${dateText(TODAY)}` }, { value: 'later', label: 'Another date' }]}>
        {later && <div className="reveal date"><TextField id="startDate" label="Start date" type="date" min={TODAY} value={a.startDate}
          onChange={startDate => set({ startDate })} problem={problems.startDate?.kind === 'error' ? problems.startDate : undefined} onBlur={() => a.startDate && touch('startDate')} /></div>}
      </Choices>
    </div>
  </>
}

export function StepForm({ step, hideEmployees, ...p }: FormProps & { step: FormStep; hideEmployees?: boolean }) {
  switch (step) {
    case 'activity': return <Activity {...p} />
    case 'details': return <Details {...p} />
    case 'cover': return <Cover {...p} />
    case 'questions': return <Questions {...p} hideEmployees={hideEmployees} />
  }
}

import { useRef, useState, type KeyboardEvent } from 'react'
import { Briefcase, Calculator, Camera, Car, Coffee, Croissant, Dumbbell, Flower2, Hammer, PawPrint, PenTool, Scissors, Search, ShieldCheck, ShoppingBag, SprayCan, Sprout, Wrench, X, Zap, type LucideIcon } from 'lucide-react'
import { TRADES, dateText, findTrades, tradeLabel, wholeNumber, type Answers, type Field, type FormStep, type Problems } from './answers'
import { areaOf, emailTypo, emails, formatPostcode, KNOWN, nameCase, postcodeRest, towns } from './suggest'
import { Choices, Icon, Note, NumberField, Team, TextField, showFilled } from './ui'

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
const TRADE_ICONS: Record<string, LucideIcon> = {
  retail: Croissant, cafe: Coffee, salon: Scissors, florist: Flower2, shop: ShoppingBag, builder: Hammer, plumber: Wrench, electrician: Zap,
  cleaner: SprayCan, gardener: Sprout, garage: Car, gym: Dumbbell, pets: PawPrint, photo: Camera, accountant: Calculator, design: PenTool,
}

/** One question: type a trade or pick it from the list. The list is always open and gets shorter while typing. */
function Activity({ a, set, problems }: FormProps) {
  const [typed, setTyped] = useState('')
  const [active, setActive] = useState(-1)
  const input = useRef<HTMLInputElement>(null)
  const found = a.trade ? TRADES.filter(t => t.id === a.trade) : findTrades(typed)
  const list = found.length ? found : TRADES.filter(t => t.id === 'other')
  const pick = (id: string) => { set({ trade: id }); setTyped(''); setActive(-1) }
  const clear = () => { pick(''); input.current?.focus() }
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!a.trade) setActive(i => (i + (e.key === 'ArrowDown' ? 1 : i < 0 ? 0 : -1) + list.length) % list.length)
    } else if (e.key === 'Enter' && !a.trade && (active >= 0 || typed.trim())) {
      e.preventDefault(); pick(list[Math.max(active, 0)].id)
    } else if (e.key === 'Escape' && (a.trade || typed)) clear()
  }
  return (
    <div className="card">
      <div className="field">
        <label htmlFor="trade">Type your trade, or pick one below</label>
        <div className={`control search ${problems.trade ? problems.trade.kind : ''}`}>
          <Search className="icon" aria-hidden="true" />
          <input ref={input} id="trade" name="trade" autoComplete="off" spellCheck={false} role="combobox" aria-expanded="true" aria-controls="trade-list" aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? `trade-${list[active]?.id}` : undefined} aria-invalid={!!problems.trade} aria-describedby="trade-note"
            value={a.trade ? tradeLabel(a.trade) : typed} onChange={e => { setTyped(e.target.value); setActive(-1); if (a.trade) set({ trade: '' }) }} onKeyDown={keys} />
          {(a.trade || typed) && <button type="button" className="clear" aria-label="Clear" onClick={clear}><X aria-hidden="true" /></button>}
        </div>
        <Note id="trade-note" problem={problems.trade} onFix={set} />
        {!found.length && <p className="hint" role="status">We do not know that one yet. You can still carry on with this.</p>}
        <div className="tiles trades" id="trade-list" role="listbox" aria-label="Trades">
          {list.map((t, i) => {
            const I = TRADE_ICONS[t.id] ?? Briefcase
            return (
              <div key={t.id} id={`trade-${t.id}`} role="option" aria-selected={a.trade === t.id} className={`pick ${i === active ? 'active' : ''}`}
                onMouseDown={e => e.preventDefault()} onClick={() => a.trade ? clear() : pick(t.id)}>
                <I className="tile-icon" aria-hidden="true" /><span>{t.label}{t.detail && <small>{t.detail}</small>}</span><span className="ok"><Icon name="check" /></span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function Details({ a, set, problems, found, touch }: FormProps) {
  const text = (f: 'businessName' | 'street' | 'town' | 'postcode' | 'contactName' | 'email') =>
    ({ id: f, value: a[f], onChange: (v: string) => set({ [f]: v }), problem: problems[f], valid: !found[f], onBlur: () => { if (a[f].trim()) touch(f) } })
  const starts = (full: string, typed: string) => typed.trim().length > 1 && full.toLowerCase().startsWith(typed.trim().toLowerCase())
  // One pick fills the whole address and moves on to the first thing we cannot know.
  const use = (k: typeof KNOWN[number]) => { showFilled(a.contactName ? 'main .primary' : '#contactName'); set(k) }
  const done = (k: typeof KNOWN[number]) => a.street === k.street && a.postcode === k.postcode
  const place = (k: typeof KNOWN[number]) => `${k.street}, ${k.town}, ${k.postcode}`
  const businesses = KNOWN.filter(k => !done(k) && starts(k.businessName, a.businessName))
    .map(k => ({ key: k.street, label: k.businessName, detail: `${place(k)}. Fills in the address too`, pick: () => use(k) }))
  const addresses = KNOWN.filter(k => !done(k) && (starts(place(k), a.street) || starts(place(k).replace(/^\d+ /, ''), a.street) || (!a.street && k.businessName === a.businessName.trim())))
    .map(k => ({ key: k.street, label: k.street, detail: `${k.town}, ${k.postcode}`, pick: () => use({ ...k, businessName: a.businessName || k.businessName }) }))
  const typo = emailTypo(a.email)
  const area = areaOf(a.town)
  return <>
    <div className="card">
      <TextField label="Business name" autoComplete="organization" suggest={businesses} {...text('businessName')} />
      <TextField label="Building and street" autoComplete="address-line1" suggest={addresses} hint="Start typing. If we know the address, you can pick it." {...text('street')} />
      <div className="pair">
        <TextField label="Town or city" autoComplete="address-level2" {...text('town')}
          suggest={towns(a.town, a.postcode).map(t => ({ key: t.town, label: t.town, detail: t.area && `Postcodes start with ${t.area}`, pick: () => { set({ town: t.town }); document.getElementById('postcode')?.focus() } }))} />
        <TextField label="Postcode" autoComplete="postal-code" rest={postcodeRest(a.postcode, a.town)} hint={area && !a.postcode ? `In ${a.town.trim()} it starts with ${area}.` : undefined}
          {...text('postcode')} onChange={v => set({ postcode: formatPostcode(v) })} />
      </div>
    </div>
    <div className="card">
      <TextField label="Your name" autoComplete="name" {...text('contactName')} onBlur={() => { if (a.contactName.trim()) { set({ contactName: nameCase(a.contactName) }); touch('contactName') } }} />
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
          value={a.equipmentAmount} onChange={equipmentAmount => set({ equipmentAmount })} problem={problems.equipmentAmount} onBlur={() => touch('equipmentAmount')} quick={[5000, 10000, 15000, 25000]} onFix={set} />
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
  return <NumberField id="employees" label="Employees" hint={hint ?? 'Affects your price. Count full and part time.'} step={1} first={1} max={999}
    less="One fewer employee" more="One more employee" value={a.employees} onChange={employees => set({ employees })}
    problem={problems.employees} onFix={set} onBlur={() => a.employees && touch('employees')}>
    <Team value={a.employees} onPick={employees => { set({ employees }); touch('employees') }} />
  </NumberField>
}

function Questions({ hideEmployees, ...p }: FormProps & { hideEmployees?: boolean }) {
  const { a, set, problems, touch } = p
  const [other, setOther] = useState(!!a.startDate && a.startDate !== TODAY)
  const later = other && a.startDate !== TODAY
  const year = wholeNumber(a.tradingSince)
  const monthly = Math.round((wholeNumber(a.turnover) ?? 0) / 12)
  const years = year && year >= 1800 && year <= 2026 ? 2026 - year : null
  return <>
    <div className="card">
      <Choices id="premises" legend="Where do you work from?" value={a.premises} onChange={premises => set({ premises })} problem={problems.premises} onFix={set}
        options={[
          { value: 'leased', label: 'One leased shop', detail: 'Equipment is kept on site' },
          { value: 'other', label: 'Something else', detail: 'Owned, or more than one' },
        ]} />
    </div>
    <div className="card">
      <NumberField id="turnover" label="Yearly turnover" hint={monthly ? `Total sales in a year, before costs. That is about £${monthly.toLocaleString('en-GB')} a month.` : 'Total sales in a year, before costs.'} prefix="£" commas
        step={10000} min={0} first={100000} slider={{ min: 0, max: 500000, step: 5000 }} less="£10,000 less" more="£10,000 more"
        value={a.turnover} onChange={turnover => set({ turnover })} problem={problems.turnover} onBlur={() => a.turnover && touch('turnover')} quick={[50000, 100000, 250000, 500000]} />
      {!hideEmployees && <Employees {...p} />}
      <div>
        <NumberField id="tradingSince" label="Trading since" step={1} min={1800} max={2026} first={2026} less="One year earlier" more="One year later"
          hint={years === null ? 'The year you started.' : years === 0 ? 'Started this year.' : `About ${years} ${years === 1 ? 'year' : 'years'} in business.`}
          value={a.tradingSince} onChange={tradingSince => set({ tradingSince })} problem={problems.tradingSince} onBlur={() => a.tradingSince && touch('tradingSince')} quick={[2026, 2025, 2024, 2023]} />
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

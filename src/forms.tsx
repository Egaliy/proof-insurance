import { useState } from 'react'
import { CakeSlice, Coffee, CookingPot, Croissant, Scissors, ShieldCheck, Store, Wheat } from 'lucide-react'
import { dateText, wholeNumber, type Answers, type Field, type FormStep, type Problems, type Product } from './answers'
import { Choices, Icon, Note, NumberField, TextField } from './ui'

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
const PRODUCTS: { id: Product; label: string; icon: typeof Wheat }[] = [
  { id: 'bread', label: 'Bread', icon: Wheat }, { id: 'cakes', label: 'Cakes', icon: CakeSlice }, { id: 'pastries', label: 'Pastries', icon: Croissant },
]

function Activity({ a, set, problems }: FormProps) {
  return (
    <div className="card">
      <Choices id="trade" legend="Type of business" value={a.trade} onChange={trade => set({ trade })} problem={problems.trade}
        options={[
          { value: 'retail', label: 'Retail bakery', icon: Croissant },
          { value: 'cafe', label: 'Café or restaurant', icon: Coffee },
          { value: 'salon', label: 'Hair or beauty salon', icon: Scissors },
          { value: 'other', label: 'Something else', icon: Store },
        ]} />
      {a.trade === 'retail' && (
        <fieldset className="field reveal" aria-describedby="products-note">
          <legend>What do you sell? <span className="hint">Choose all that apply</span></legend>
          <div className="tiles three">
            {PRODUCTS.map(p => (
              <label key={p.id}>
                <input type="checkbox" checked={a.products.includes(p.id)}
                  onChange={e => set({ products: e.target.checked ? [...a.products, p.id] : a.products.filter(x => x !== p.id) })} />
                <p.icon className="tile-icon" aria-hidden="true" /><span>{p.label}</span><span className="ok"><Icon name="check" /></span>
              </label>
            ))}
          </div>
          <Note id="products-note" problem={problems.products} />
        </fieldset>
      )}
    </div>
  )
}

function Details({ a, set, problems, found, touch }: FormProps) {
  const text = (f: 'businessName' | 'street' | 'town' | 'postcode' | 'contactName' | 'email') =>
    ({ id: f, value: a[f], onChange: (v: string) => set({ [f]: v }), problem: problems[f], valid: !found[f], onBlur: () => { if (a[f].trim()) touch(f) } })
  return <>
    <div className="card">
      <TextField label="Business name" autoComplete="organization" {...text('businessName')} />
      <TextField label="Building and street" autoComplete="address-line1" {...text('street')} />
      <div className="pair">
        <TextField label="Town or city" autoComplete="address-level2" {...text('town')} />
        <TextField label="Postcode" autoComplete="postal-code" {...text('postcode')} onChange={v => set({ postcode: v.toUpperCase() })} />
      </div>
    </div>
    <div className="card">
      <TextField label="Your name" autoComplete="name" {...text('contactName')} />
      <TextField label="Email" type="email" inputMode="email" autoComplete="email" hint="For your quote and policy. This demo sends nothing." {...text('email')} />
    </div>
  </>
}

function Cover({ a, set, problems, touch }: FormProps) {
  const option = (on: boolean, change: (v: boolean) => void, I: typeof Wheat, name: string, amount: string, text: string) => (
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
          'If a customer or passer-by is hurt, or their things are damaged, because of your business. For example, someone slips on your shop floor.')}
        {option(a.equipment, equipment => set({ equipment }), CookingPot, 'Business equipment', '£15,000 of cover',
          'For the things you use to run the shop, like your oven and mixer. You pay the first £250 of each equipment claim.')}
      </div>
      <Note id="coverChoice-note" problem={problems.coverChoice} />
    </fieldset>
    {a.equipment && (
      <div className="card reveal">
        <NumberField id="equipmentAmount" label="Equipment cover amount" hint="Roughly what it would cost to replace all of it." prefix="£" commas
          step={1000} min={1000} first={15000} slider={{ min: 1000, max: 50000, step: 1000 }} less="£1,000 less" more="£1,000 more"
          value={a.equipmentAmount} onChange={equipmentAmount => set({ equipmentAmount })} problem={problems.equipmentAmount} onBlur={() => touch('equipmentAmount')} />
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
        <p>Bread, cakes, ingredients or other stock that goes off. For example, a fridge breaks and the cream spoils.</p></div>
    </div>
  )
}

export function Employees({ a, set, problems, touch, hint }: FormProps & { hint?: string }) {
  return <NumberField id="employees" label="Employees" hint={hint ?? 'Everyone you employ, full or part time.'} step={1} first={1} max={999}
    less="One fewer employee" more="One more employee" value={a.employees} onChange={employees => set({ employees })}
    problem={problems.employees} onBlur={() => a.employees && touch('employees')} />
}

function Questions({ hideEmployees, ...p }: FormProps & { hideEmployees?: boolean }) {
  const { a, set, problems, touch } = p
  const [other, setOther] = useState(!!a.startDate && a.startDate !== TODAY)
  const later = other && a.startDate !== TODAY
  const year = wholeNumber(a.tradingSince)
  const years = year && year >= 1800 && year <= 2026 ? 2026 - year : null
  return <>
    <div className="card">
      <Choices id="premises" legend="Premises" value={a.premises} onChange={premises => set({ premises })} problem={problems.premises}
        options={[
          { value: 'leased', label: 'One leased shop', detail: 'Equipment is kept on site' },
          { value: 'other', label: 'Something else', detail: 'Owned, or more than one' },
        ]} />
    </div>
    <div className="card">
      <NumberField id="turnover" label="Yearly turnover" hint="Total sales in a year, before costs." prefix="£" commas
        step={10000} min={0} first={100000} slider={{ min: 0, max: 500000, step: 5000 }} less="£10,000 less" more="£10,000 more"
        value={a.turnover} onChange={turnover => set({ turnover })} problem={problems.turnover} onBlur={() => a.turnover && touch('turnover')} />
      <div className={hideEmployees ? '' : 'pair'}>
        {!hideEmployees && <Employees {...p} />}
        <NumberField id="tradingSince" label="Trading since" step={1} min={1800} max={2026} first={2026} less="One year earlier" more="One year later"
          hint={years === null ? 'The year you started.' : years === 0 ? 'Started this year.' : `About ${years} ${years === 1 ? 'year' : 'years'} in business.`}
          value={a.tradingSince} onChange={tradingSince => set({ tradingSince })} problem={problems.tradingSince} onBlur={() => a.tradingSince && touch('tradingSince')} />
      </div>
    </div>
    <div className="card">
      <Choices id="claims" legend="Past insurance claims" look="switch" value={a.claims} onChange={claims => set({ claims })} problem={problems.claims}
        options={[{ value: 'none', label: 'None' }, { value: 'some', label: 'One or more' }]} />
      <Choices id="start" legend="When should cover start?" look="switch" value={later ? 'later' : a.startDate === TODAY ? 'today' : ''}
        onChange={v => { setOther(v === 'later'); set({ startDate: v === 'today' ? TODAY : '' }) }} problem={later ? undefined : problems.startDate}
        options={[{ value: 'today', label: `Today, ${dateText(TODAY)}` }, { value: 'later', label: 'Another date' }]}>
        {later && <div className="reveal date"><TextField id="startDate" label="Start date" type="date" min={TODAY} value={a.startDate}
          onChange={startDate => set({ startDate })} problem={problems.startDate} onBlur={() => a.startDate && touch('startDate')} /></div>}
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

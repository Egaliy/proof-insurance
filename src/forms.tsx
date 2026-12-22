import { wholeNumber, type Answers, type Field, type FormStep, type Problems, type Product } from './answers'
import { Choices, Icon, Note, TextField } from './ui'

export interface FormProps {
  a: Answers
  set: (patch: Partial<Answers>) => void
  problems: Problems
  /** Called when the visitor leaves a field, so it can be checked. */
  touch: (f: Field) => void
}

const PRODUCTS: Product[] = ['bread', 'cakes', 'pastries']

function Activity({ a, set, problems }: FormProps) {
  return <>
    <Choices id="trade" legend="Type of business" value={a.trade} onChange={trade => set({ trade })} problem={problems.trade}
      options={[
        { value: 'retail', label: 'Retail bakery', detail: 'Customers buy from your shop' },
        { value: 'wholesale', label: 'Wholesale bakery', detail: 'You bake for other businesses' },
        { value: 'home', label: 'Home bakery', detail: 'You bake at home and deliver' },
      ]} />
    <fieldset className="field" aria-describedby="products-note">
      <legend>What do you sell?</legend>
      <p className="hint">Choose everything that applies.</p>
      <div className="toggles">
        {PRODUCTS.map(p => (
          <label key={p} className="toggle">
            <input type="checkbox" checked={a.products.includes(p)}
              onChange={e => set({ products: e.target.checked ? [...a.products, p] : a.products.filter(x => x !== p) })} />
            <span className="mark" aria-hidden="true"><Icon name="check" /></span>
            {p[0].toUpperCase() + p.slice(1)}
          </label>
        ))}
      </div>
      <Note id="products-note" problem={problems.products} />
    </fieldset>
  </>
}

function Details({ a, set, problems, touch }: FormProps) {
  const text = (f: 'businessName' | 'street' | 'town' | 'postcode' | 'contactName' | 'email') =>
    ({ id: f, value: a[f], onChange: (v: string) => set({ [f]: v }), problem: problems[f], onBlur: () => touch(f) })
  return <>
    <TextField label="Business name" autoComplete="organization" {...text('businessName')} />
    <TextField label="Building and street" autoComplete="address-line1" {...text('street')} />
    <div className="pair">
      <TextField label="Town or city" autoComplete="address-level2" {...text('town')} />
      <TextField label="Postcode" autoComplete="postal-code" {...text('postcode')} />
    </div>
    <TextField label="Your name" autoComplete="name" {...text('contactName')} />
    <TextField label="Email" type="email" inputMode="email" autoComplete="email" hint="We use this for your quote and policy. This demo sends nothing." {...text('email')} />
  </>
}

function Cover({ a, set, problems, touch }: FormProps) {
  return <>
    <fieldset className="field" aria-describedby="coverChoice-note">
      <legend className="sr">Cover you need</legend>
      <div className="covers">
        <div className="cover-choice">
          <label>
            <input type="checkbox" checked={a.liability} onChange={e => set({ liability: e.target.checked })} />
            <span className="mark" aria-hidden="true"><Icon name="check" /></span>
            <span className="cover-name">Public liability</span>
            <span className="cover-limit">Up to £1 million</span>
          </label>
          <p>For when a customer or passer-by is hurt, or their things are damaged, because of your business. For example, someone slips on your shop floor.</p>
        </div>
        <div className="cover-choice">
          <label>
            <input type="checkbox" checked={a.equipment} onChange={e => set({ equipment: e.target.checked })} />
            <span className="mark" aria-hidden="true"><Icon name="check" /></span>
            <span className="cover-name">Business equipment</span>
            <span className="cover-limit">£15,000 of cover</span>
          </label>
          <p>For the things you use to run the shop, like your oven and mixer. You pay the first £250 of each equipment claim.</p>
          {a.equipment && (
            <TextField id="equipmentAmount" label="Equipment cover amount" hint="Roughly what it would cost to replace all of it." prefix="£" inputMode="numeric" width="200px"
              value={a.equipmentAmount} onChange={equipmentAmount => set({ equipmentAmount })} problem={problems.equipmentAmount} onBlur={() => touch('equipmentAmount')} />
          )}
        </div>
      </div>
      <Note id="coverChoice-note" problem={problems.coverChoice} />
    </fieldset>
    <Excluded />
  </>
}

export function Excluded() {
  return (
    <div className="excluded">
      <span className="excluded-mark"><Icon name="cross" /></span>
      <div>
        <strong>Not covered: stock spoilage</strong>
        <p>Bread, cakes, ingredients or other stock that goes off. For example, a fridge breaks and the cream spoils.</p>
      </div>
    </div>
  )
}

export function Employees({ a, set, problems, touch, hint }: FormProps & { hint?: string }) {
  const n = wholeNumber(a.employees)
  const step = (by: number) => { set({ employees: String(Math.max(0, (n ?? 0) + by)) }); touch('employees') }
  return (
    <TextField id="employees" label="Employees" hint={hint ?? 'Count everyone you employ, full or part time.'} inputMode="numeric" width="110px" autoComplete="off"
      value={a.employees} onChange={employees => set({ employees })} problem={problems.employees} onBlur={() => a.employees && touch('employees')}
      after={<>
        <button type="button" className="step" aria-label="One fewer employee" onClick={() => step(-1)} disabled={n === 0}><Icon name="minus" /></button>
        <button type="button" className="step" aria-label="One more employee" onClick={() => step(1)}><Icon name="plus" /></button>
      </>} />
  )
}

function Questions({ hideEmployees, ...p }: FormProps & { hideEmployees?: boolean }) {
  const { a, set, problems, touch } = p
  return <>
    <Choices id="premises" legend="Premises" value={a.premises} onChange={premises => set({ premises })} problem={problems.premises}
      options={[
        { value: 'leased', label: 'One leased shop', detail: 'Equipment is kept on site' },
        { value: 'other', label: 'Something else', detail: 'You own it, or have more than one' },
      ]} />
    <div className="pair">
      <TextField id="tradingSince" label="Trading since" hint="The year you started." inputMode="numeric" value={a.tradingSince} onChange={tradingSince => set({ tradingSince })}
        problem={problems.tradingSince} onBlur={() => a.tradingSince && touch('tradingSince')} />
      <TextField id="turnover" label="Yearly turnover" hint="Total sales before costs." prefix="£" inputMode="numeric" value={a.turnover} onChange={turnover => set({ turnover })}
        problem={problems.turnover} onBlur={() => a.turnover && touch('turnover')} />
    </div>
    {!hideEmployees && <Employees {...p} />}
    <Choices id="claims" legend="Past insurance claims" value={a.claims} onChange={claims => set({ claims })} problem={problems.claims}
      options={[{ value: 'none', label: 'None' }, { value: 'some', label: 'One or more' }]} />
    <TextField id="startDate" label="When should cover start?" hint="In this demo, today is 7 December 2026." type="date" min="2026-12-07" width="220px"
      value={a.startDate} onChange={startDate => set({ startDate })} problem={problems.startDate} onBlur={() => a.startDate && touch('startDate')}
      after={a.startDate !== '2026-12-07' && <button type="button" className="quiet" onClick={() => set({ startDate: '2026-12-07' })}>Start today</button>} />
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

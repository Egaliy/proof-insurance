import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import {
  Anchor, BedDouble, Bell, Bird, BookOpen, Briefcase, Calculator, Camera, Car, Castle, Coffee, Croissant, Crown, Dumbbell, Factory, Fish, Flame, Flower2, Gem, GraduationCap, Hammer, HeartPulse, Hexagon, House,
  Landmark, Laptop, MoonStar, Music, Package, PartyPopper, PawPrint, PenTool, Pencil, Sailboat, Scissors, Search, ShieldCheck, ShieldHalf, ShoppingBag, Sparkles, SprayCan, Sprout, TrainFront, TreeDeciduous, TreePine,
  Building2, CalendarCheck, CalendarDays, DoorOpen, FileClock, KeyRound, MapPin, ShieldOff, Store, Truck, Waves, Wheat, Wrench, X, type LucideIcon,
} from 'lucide-react'
import { TERMS, TODAY, wholeNumber, type Answers, type Field, type FormStep, type Problems, type Row } from './answers'
import { areaOf, emailTypo, emails, formatPostcode, nameCase, postcodeRest, same, towns } from './suggest'
import { example, findAddresses, findCodes, findTown, findTowns, useLive, type Found } from './lookup'
import { leasedLabel, placesFor } from './work'
import { POPULAR, findTrades, own, plain, tradeOf, type Trade } from './trades'
import { withKeys } from './keys'
import { DateField, YearField } from './dates'
import { Choices, Fold, Icon, Note, NumberField, TextField, calm, follow, refuse, showFilled } from './ui'

export interface FormProps {
  /** Every team size has a price, not just 2 and 4. */
  any?: boolean
  a: Answers
  set: (patch: Partial<Answers>) => void
  /** Problems to show now. */
  problems: Problems
  /** Every problem, shown or not. A field without one gets a tick. */
  found: Problems
  /** Called when the visitor leaves a field, so it can be checked. */
  touch: (f: Field) => void
  /** Just this one line of the price page. */
  only?: Row
  /** How many cards are on the page. All of them when this is left out. */
  shown?: number
  /** Brings in the card with this number. */
  reveal?: (n: number) => void
}

const ICONS: Record<string, LucideIcon> = {
  BedDouble, Briefcase, Calculator, Camera, Car, Coffee, Croissant, Dumbbell, Factory, Flower2, Gem, GraduationCap, Hammer, HeartPulse, House, Laptop, Package,
  PartyPopper, PawPrint, PenTool, Pencil, Scissors, ShoppingBag, Sparkles, SprayCan, Sprout, Truck,
}
const WORK = {
  leased: { label: 'One leased shop', icon: Store }, owned: { label: 'My own premises', icon: KeyRound }, several: { label: 'Several places', icon: Building2 },
  home: { label: 'Home', icon: House }, clients: { label: 'At customers’ premises', icon: MapPin }, market: { label: 'Market or van', icon: Truck },
}
const EXAMPLES = ['Dog groomer', 'Escape room', 'Florist', 'Honey producer', 'Lighthouse keeper', 'Tattoo studio']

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
function Activity({ a, set, problems, reveal }: FormProps) {
  const [typed, setTyped] = useState('')
  const [active, setActive] = useState(-1)
  const input = useRef<HTMLInputElement>(null)
  const chosen = tradeOf(a.trade), q = typed.trim()
  const list: Trade[] = chosen ? [] : q ? findTrades(q) : POPULAR
  // Any business is welcome: the visitor's own words are always the last choice.
  if (!chosen && q.length > 1 && !list.some(t => plain(t.label) === plain(q))) list.push(own(q))
  const Mark = ICONS[chosen?.icon ?? ''] ?? Briefcase
  const example = useExample(!chosen && !typed)
  // With a keyboard at hand, the first question is ready to type into.
  useEffect(() => { if (!a.trade && matchMedia('(hover: hover)').matches) input.current?.focus({ preventScroll: true }) }, [])
  const flight = useRef<{ icon: DOMRect; text: DOMRect; label: HTMLElement } | null>(null)
  const pick = (id: string) => {
    const tile = [...document.querySelectorAll<HTMLElement>('#trade-list .pick')][list.findIndex(t => t.id === id)]
    if (tile && !calm()) {
      const label = tile.querySelector<HTMLElement>('span')!
      flight.current = { icon: tile.querySelector('.tile-icon')!.getBoundingClientRect(), text: label.getBoundingClientRect(), label: label.cloneNode(true) as HTMLElement }
      // It leaves the list, so its place there is empty at once.
      tile.animate([{ opacity: 0 }, { opacity: 0 }], 900)
    }
    set({ trade: id }); setTyped(''); setActive(-1); reveal?.(1)
    if (!a.businessName) follow('[data-card="1"]', '#businessName', 560)
  }
  // The sign and the name fly from the list up into the field.
  useLayoutEffect(() => {
    const f = flight.current, el = input.current!, control = el.closest<HTMLElement>('.control')!, sign = control.querySelector('.chosen')
    flight.current = null
    if (!f || !sign) return
    const box = control.getBoundingClientRect(), to = sign.getBoundingClientRect(), look = getComputedStyle(el), at = el.getBoundingClientRect(), timing = { duration: 620, easing: 'cubic-bezier(.5, 0, .1, 1)' }
    const mid = (r: DOMRect) => [r.left + r.width / 2, r.top + r.height / 2], [ax, ay] = mid(f.icon), [bx, by] = mid(to), k = f.icon.width / 24
    sign.animate([{ transform: `translate(${ax - bx}px, ${ay - by}px) scale(${k})`, backgroundColor: '#ffd60a00' }, { backgroundColor: '#ffd60a', offset: .5 }, { transform: 'none' }], timing)
    const name = f.label; name.querySelector('small')?.remove(); name.className = 'flying'; name.setAttribute('aria-hidden', 'true')
    const left = at.left + parseFloat(look.paddingLeft) - box.left; name.style.left = `${left}px`
    control.append(name)
    const n = name.getBoundingClientRect(), [cx, cy] = mid(f.text), [dx, dy] = mid(n), size = f.text.width / Math.max(1, n.width)
    name.animate([{ transform: `translate(${cx - dx}px, ${cy - dy}px) scale(${Math.min(1, size)})` }, { transform: 'none' }], timing).finished.finally(() => name.remove())
    el.animate([{ color: 'transparent' }, { color: 'transparent' }], timing.duration)
  }, [a.trade])
  const clear = () => { set({ trade: '' }); setTyped(''); setActive(-1); input.current?.focus() }
  const keys = (e: KeyboardEvent) => {
    // The common businesses stand in rows, so there all four arrows work. A list of matches only has up and down.
    const tiles = [...document.querySelectorAll<HTMLElement>('#trade-list .pick')], across = q ? 1 : tiles.filter(t => t.offsetTop === tiles[0].offsetTop).length || 1
    const by = { ArrowDown: across, ArrowUp: -across, ...(q ? {} : { ArrowRight: 1, ArrowLeft: -1 }) }[e.key as 'ArrowDown']
    if (by) {
      e.preventDefault()
      if (!chosen) setActive(i => i < 0 ? by > 0 ? 0 : list.length - 1 : (i + by + list.length) % list.length)
    } else if (e.key === 'Enter' && !chosen && list.length && (active >= 0 || q)) {
      e.preventDefault(); pick(list[Math.max(active, 0)].id)
    } else if (e.key === 'Escape' && (chosen || typed)) clear()
  }
  return (
    <div className="card" data-card="0">
      <div className="field">
        <label htmlFor="trade">Search for your business activity</label>
        <div className={`control search ${problems.trade ? problems.trade.kind : ''}`}>
          {chosen ? <Mark className="icon chosen" aria-hidden="true" key={chosen.id} /> : <Search className="icon" aria-hidden="true" />}
          <input ref={input} id="trade" name="trade" autoComplete="off" spellCheck={false} maxLength={40} role="combobox" aria-expanded={!chosen} aria-controls="trade-list" aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? `trade-${active}` : undefined} aria-invalid={!!problems.trade} aria-describedby="trade-note"
            value={chosen ? chosen.label : typed} onChange={e => { setTyped(e.target.value.replace(/^\s+/, '')); setActive(-1); if (a.trade) set({ trade: '' }) }} onKeyDown={keys} />
          {!chosen && !typed && <span className="rest" aria-hidden="true">{example}</span>}
          {(chosen || typed) && <button type="button" className="clear" aria-label="Clear" onClick={clear}><X aria-hidden="true" /></button>}
        </div>
        <Note id="trade-note" problem={problems.trade} onFix={set} />
        <Fold open={!chosen}>
        {!q && <p className="or">Or start with one of these</p>}
        <div className={`tiles trades ${q ? 'found' : 'popular'}`} id="trade-list" role="listbox" aria-label="Businesses">
          {list.map((t, i) => {
            const I = ICONS[t.icon] ?? Briefcase
            return (
              <div key={t.id} id={`trade-${i}`} role="option" aria-selected={i === active} className={`pick ${i === active ? 'active' : ''}`} onMouseDown={e => e.preventDefault()} onClick={() => pick(t.id)}>
                <I className="tile-icon" aria-hidden="true" /><span><Match label={t.label} typed={typed} />{q && <small>{t.group}</small>}</span>
              </div>
            )
          })}
        </div>
        </Fold>
        <p className="sr" role="status">{q && !chosen ? `${list.length} choices` : ''}</p>
      </div>
    </div>
  )
}

/** Our own small signs, each after something the town is known for. Not the official arms. */
const SIGNS: Record<string, LucideIcon> = {
  Aberdeen: Castle, Bath: Waves, Belfast: Bell, Birmingham: Hammer, Bradford: Crown, Brighton: Fish, Bristol: Sailboat, Cambridge: BookOpen, Cardiff: Flame, Coventry: Castle, Derby: TreePine,
  Dundee: Flower2, Edinburgh: Castle, Exeter: Castle, Glasgow: Fish, Gloucester: ShieldHalf, Hull: Crown, Leeds: Bird, Leicester: Flower2, Liverpool: Music, London: Crown, Manchester: Hexagon,
  'Milton Keynes': TreeDeciduous, 'Newcastle upon Tyne': Castle, Norwich: Castle, Nottingham: TreePine, Oxford: BookOpen, Plymouth: Anchor, Portsmouth: MoonStar, Reading: Landmark, Sheffield: Wheat,
  Southampton: Anchor, Swansea: Waves, Swindon: TrainFront, York: Crown,
}
function Crest({ town, plain }: { town: string; plain?: boolean }) {
  const I = Object.entries(SIGNS).find(([t]) => t.toLowerCase() === town.trim().toLowerCase())?.[1]
  if (!I) return plain ? <MapPin className="pin" aria-hidden="true" /> : null
  return <span className="crest" key={town} aria-hidden="true"><svg viewBox="0 0 28 32"><path d="M2 3.5C6 3.5 10.500 3 14 1c3.500 2 8 2.500 12 2.500V17c0 7-5.500 11.500-12 14C7.500 28.500 2 24 2 17Z" /></svg><I /></span>
}

function Details({ shown = 9, only, ...p }: FormProps) {
  const has = (r: Row) => !only || only === r
  const { a, set, problems, found, touch } = p
  const text = (f: 'businessName' | 'street' | 'town' | 'postcode' | 'contactName' | 'email') =>
    ({ id: f, value: a[f], onChange: (v: string) => set({ [f]: v }), problem: problems[f], valid: !found[f], onBlur: () => { if (a[f].trim()) touch(f) } })
  const [on, setOn] = useState('')
  const whole = a.postcode.length > 4 && !found.postcode
  // A finished address no longer narrows the search, so another one can be typed over it.
  const near = whole ? '' : a.town.trim(), typed = a.street.trim()
  const asks = typed.length > 2 && (on === 'street' || (on === 'postcode' && !whole))
  const live = useLive(asks ? `${typed}|${near}` : '', signal => findAddresses(typed, near, signal))
  const [townTyped, setTownTyped] = useState(false)
  const farTowns = useLive(on === 'town' && townTyped && a.town.trim().length > 1 ? a.town.trim() : '', signal => findTowns(a.town, signal))

  // One pick fills all it can and moves on to the first thing we cannot know.
  const use = (k: Found) => {
    const { street, town, postcode, lacks } = k, whole = postcode.length > 4
    if (!lacks) { showFilled(a.contactName ? 'main .primary' : '#contactName'); set({ street, town, postcode }); return p.reveal?.(2) }
    set({ street: lacks === 'number' ? ` ${street}` : street, town, postcode })
    const next = document.getElementById(lacks === 'postcode' && !whole ? 'postcode' : 'street') as HTMLInputElement
    // The number goes in front of the street, the rest of the postcode after its letters.
    next.focus(); requestAnimationFrame(() => { const at = lacks === 'number' ? 0 : next.value.length; next.setSelectionRange(at, at) })
  }
  const mine = example(a.street)
  const places = [...mine, ...live.found].filter(k => !(same(k.street, a.street) && same(k.town, a.town) && (k.lacks || k.postcode === a.postcode))).slice(0, 8).map(k => ({
    key: `${k.street}|${k.town}|${k.postcode}`, label: k.street || k.postcode, icon: <Crest town={k.town} plain />, pick: () => use(k), stay: !!k.lacks,
    detail: k.lacks === 'street' ? `${k.town}, add your street` : k.lacks ? `${k.town}, add your ${k.lacks}` : `${k.town}, ${k.postcode}`,
  }))
  const status = !asks || places.length ? '' : live.state === 'looking' ? 'Looking for addresses' : live.state === 'failed' ? 'Street search is busy. Type your street, then the postcode finds the town.'
    : live.state === 'done' && !live.found.length ? 'We couldn’t find it. You can type your address instead.' : ''
  const codes = whole ? [] : [...new Set(live.found.filter(k => !k.lacks && same(k.street, a.street) && same(k.town, a.town)).map(k => k.postcode))]
  // A postcode alone knows its town. The first real ones are offered while it is being typed.
  const byCode = useLive(on === 'postcode' && whole && !a.town.trim() ? a.postcode : '', signal => findTown(a.postcode, signal))
  useEffect(() => { if (byCode.state === 'done' && byCode.found[0] && !a.town.trim()) set({ town: byCode.found[0] }) }, [byCode.state])
  const starts = useLive(on === 'postcode' && !whole && /^[A-Z]{1,2}\d/.test(a.postcode) ? a.postcode : '', signal => findCodes(a.postcode, signal))
  const real = !whole && !codes.length ? starts.found.filter(c => c.replace(' ', '').startsWith(a.postcode.replace(' ', ''))) : []
  const near10 = towns(a.town, a.postcode).map(t => ({ town: t.town, detail: t.area && `Postcodes start with ${t.area}`, area: areaOf(t.town) }))
  const allTowns = [...near10, ...farTowns.found.filter(t => !same(t.town, a.town) && !near10.some(n => same(n.town, t.town))).map(t => ({ town: t.town, detail: t.county, area: t.area }))].slice(0, a.town.trim() ? 6 : 10)
  // A town brings the first letters of its postcodes, unless the postcode has gone further already.
  const letters = (area: string) => /\d/.test(a.postcode) ? a.postcode : area
  const pickTown = (town: string, area: string) => {
    set({ town, postcode: letters(area) }); const next = document.getElementById(typed ? 'postcode' : 'street') as HTMLInputElement
    next.focus(); requestAnimationFrame(() => next.setSelectionRange(next.value.length, next.value.length))
  }
  const typo = emailTypo(a.email)
  return <>
    {has('trade') && <Activity {...p} />}
    {shown > 1 && (has('businessName') || has('address')) && <div className="card reveal" data-card="1">
      {has('businessName') && <TextField label="Business name" autoComplete="organization" {...text('businessName')} />}
      {has('address') && <div className="more" onFocus={e => setOn(e.target.id)} onBlur={() => { setOn(''); setTownTyped(false) }}>
      <TextField label="Building and street" autoComplete="off" suggest={places} status={status} source="Address search © OpenStreetMap contributors" hint="Type your street or postcode and pick your address." {...text('street')} />
      <div className="pair">
        <TextField label="Town or city" autoComplete="off" only={/[\p{L}\s'.-]/u} max={40} lead={<Crest town={a.town} />} {...text('town')}
          onChange={v => { setTownTyped(true); set({ town: v }) }} onBlur={() => { if (a.town.trim()) touch('town'); if (areaOf(a.town) && !a.postcode) set({ postcode: areaOf(a.town) }) }}
          suggest={allTowns.map(t => ({ key: t.town, label: t.town, detail: t.detail, icon: <Crest town={t.town} plain />, pick: () => pickTown(t.town, t.area) }))} />
        <TextField label="Postcode" autoComplete="postal-code" max={12} rest={postcodeRest(a.postcode, a.town)}
          suggest={[...codes, ...real].map(postcode => ({ key: postcode, label: postcode, detail: codes.length ? `For ${typed}` : undefined, pick: () => set({ postcode }) }))}
          {...text('postcode')} onChange={v => { const f = formatPostcode(v); if (f.replace(' ', '').length < v.replace(/\s/g, '').length) refuse(document.getElementById('postcode')); set({ postcode: f }) }} />
      </div>
      </div>}
    </div>}
    {shown > 2 && has('contact') && <div className="card reveal" data-card="2">
      <TextField label="Your name" autoComplete="name" only={/[\p{L}\s'’.-]/u} max={60} {...text('contactName')} onBlur={() => { if (a.contactName.trim()) { set({ contactName: nameCase(a.contactName) }); touch('contactName') } }} />
      <TextField label="Email" type="email" inputMode="email" autoComplete="email" hint="We’ll use this for your quote and policy. No emails will be sent in this demo." {...text('email')}
        suggest={emails(a.email).map(e => ({ key: e, label: e, pick: () => set({ email: e }) }))} />
      {typo && <p className="typo reveal" role="status">Did you mean <button type="button" onClick={() => set({ email: typo })}>{typo}</button>?</p>}
    </div>}
  </>
}

function Cover({ a, set, problems, touch, only }: FormProps) {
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
          'Covers you if your business injures someone or damages their property.')}
        {option(a.equipment, equipment => { set({ equipment }); if (equipment) follow('.amount-card', '', 140) }, Wrench, 'Business equipment', wholeNumber(a.equipmentAmount) ? `£${a.equipmentAmount} of cover` : 'You choose the amount',
          `Covers the equipment you rely on, such as tools, machinery and computers. You pay the first ${TERMS.excess} of each claim.`)}
      </div>
      <Note id="coverChoice-note" problem={problems.coverChoice} onFix={set} />
    </fieldset>
    <Fold open={a.equipment}>
      <div className="card amount-card">
        <NumberField id="equipmentAmount" label="Equipment cover amount" hint="We start you at £15,000. Change it to what it would cost to replace all your equipment." prefix="£" commas
          step={1000} min={1000} first={15000} slider={{ min: 1000, max: 50000, step: 1000 }} less="£1,000 less" more="£1,000 more"
          digits={7} ends={['£1,000', '£50,000 and up']} value={a.equipmentAmount} onChange={equipmentAmount => set({ equipmentAmount })} problem={problems.equipmentAmount} onBlur={() => touch('equipmentAmount')} quick={[5000, 10000, 15000, 25000]} onFix={set} />
      </div>
    </Fold>
    {!only && <Excluded />}
  </>
}

export function Excluded() {
  return (
    <div className="excluded">
      <ShieldOff aria-hidden="true" />
      <p><strong>Stock spoilage is not covered.</strong> This means you won’t be reimbursed for ingredients or products that spoil.</p>
    </div>
  )
}

export function Employees({ a, set, problems, touch, any }: FormProps) {
  const n = wholeNumber(a.employees)
  const rest = { value: a.employees, onChange: (employees: string) => set({ employees }), problem: problems.employees, onFix: set, onBlur: () => a.employees && touch('employees') }
  // Only two prices were given. The number can be pushed anywhere on the ruler, and rolls back to the nearest of the two.
  if (!any) return <NumberField id="employees" label="Employees" hint="This affects your price. In this demo, quotes are available for 2 or 4 employees." step={1} first={2} max={20} digits={4} loose
    rollsTo={(n, up) => n < 3 ? 2 : n > 3 ? 4 : up ? 4 : 2} slider={{ min: 0, max: 20, step: 1 }} ends={['Just me', '20']} less="Fewer employees" more="More employees" {...rest} />
  return <NumberField id="employees" label="Employees" hint={n === 0 ? 'Just you? That counts too.' : n && n >= 100 ? 'That’s a lot of names to remember.' : 'Include full-time and part-time employees. This affects your price.'} step={1} first={1} max={9999} digits={4} loose
    slider={{ min: 0, max: 20, step: 1 }} ends={['Just me', n && n > 20 ? `${n.toLocaleString('en-GB')}, off the scale` : '20']} less="One fewer employee" more="One more employee" {...rest} />
}

/** Dry facts for normal numbers, a smile for the unusual ones. */
export function turnoverNote(n: number | null) {
  if (!n) return 'Total sales in a year, before costs.'
  if (n < 1000) return 'Everyone starts somewhere. Is this for the whole year?'
  if (n >= 100_000_000) return 'That’s quite a few zeros. Worth a quick double-check.'
  if (n >= 10_000_000) return 'That’s an impressive turnover. Just double-check the figures.'
  if (n >= 1_000_000) return 'Seven figures. That’s a milestone!'
  return `Before costs, that’s about £${Math.round(n / 12).toLocaleString('en-GB')} a month.`
}
function Questions({ only, ...p }: FormProps) {
  const has = (r: Row) => !only || only === r
  const { a, set, problems, touch } = p
  const [other, setOther] = useState(!!a.startDate && a.startDate !== TODAY)
  const later = other
  const sales = wholeNumber(a.turnover)
  const fits = placesFor(a.trade), work = a.premises && !fits.includes(a.premises) ? [...fits, a.premises] : fits
  return <>
    {has('premises') && <div className="card" data-card="0">
      <Choices id="premises" legend="Where do you work from?" look="tiles icons row" value={a.premises} onChange={premises => set({ premises })} problem={problems.premises} onFix={set}
        options={work.map(value => ({ value, ...WORK[value], ...(value === 'leased' ? { label: leasedLabel(a.trade), ...(leasedLabel(a.trade) === 'One leased shop' ? {} : { icon: DoorOpen }) } : {}) }))} />
    </div>}
    {(has('turnover') || has('employees') || has('tradingSince')) && <div className="card" data-card="1">
      {has('turnover') && <NumberField id="turnover" label="Annual turnover" hint={turnoverNote(sales)} prefix="£" commas
        step={10000} min={0} first={100000} max={999_999_999} digits={9} slider={{ min: 0, max: 1_000_000, step: 5000 }} ends={['£0', '£1 million and up']} less="£10,000 less" more="£10,000 more"
        value={a.turnover} onChange={turnover => set({ turnover })} problem={problems.turnover} onBlur={() => a.turnover && touch('turnover')} quick={[50000, 100000, 250000, 500000]} />}
      {has('employees') && <Employees {...p} />}
      {has('tradingSince') && <YearField id="tradingSince" label="Trading since" value={a.tradingSince} onChange={tradingSince => set({ tradingSince })} problem={problems.tradingSince} onBlur={() => a.tradingSince && touch('tradingSince')} />}
    </div>}
    {(has('claims') || has('startDate')) && <div className="card" data-card="2">
      {has('claims') && <Choices id="claims" legend="Past insurance claims" look="switch" value={a.claims} onChange={claims => set({ claims })} problem={problems.claims} onFix={set}
        options={[{ value: 'none', label: 'None', icon: ShieldCheck }, { value: 'some', label: 'One or more', icon: FileClock }]}>
        <Fold open={a.claims === 'some'}><p className="hint claims-note">Thank you for telling us. In this demo it doesn’t change your price.</p></Fold>
      </Choices>}
      {has('startDate') && <Choices id="start" legend="When should cover start?" look="switch" value={later ? 'later' : a.startDate === TODAY ? 'today' : ''}
        onChange={v => { setOther(v === 'later'); set({ startDate: v === 'today' ? TODAY : '' }); if (v === 'later') follow('.date', withKeys() ? '' : '#startDate', 560) }} problem={later ? undefined : problems.startDate} onFix={set}
        options={[{ value: 'today', label: 'Today, 7 Dec', icon: CalendarCheck }, { value: 'later', label: 'Another date', icon: CalendarDays }]}>
        <Fold open={later}><div className="date"><DateField id="startDate" label="Start date" value={a.startDate}
          onChange={startDate => set({ startDate })} problem={problems.startDate} onBlur={() => a.startDate && touch('startDate')} /></div></Fold>
      </Choices>}
    </div>}
  </>
}

export function StepForm({ step, ...p }: FormProps & { step: FormStep }) {
  switch (step) {
    case 'details': return <Details {...p} />
    case 'cover': return <Cover {...p} />
    case 'questions': return <Questions {...p} />
  }
}

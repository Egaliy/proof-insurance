// The answers, how they are checked, and how they read back as text.

/** Trades the search knows. Only the retail bakery has a price. `find` holds other words people type. */
export const TRADES: { id: string; label: string; activity?: string; detail?: string; find?: string; common?: boolean }[] = [
  { id: 'retail', label: 'Retail bakery', activity: 'Retail bakery selling bread, cakes and pastries', detail: 'Makes or sells bread, cakes and pastries', find: 'baker cake shop patisserie', common: true },
  { id: 'cafe', label: 'Café or restaurant', find: 'cafe coffee shop food takeaway bar pub', common: true },
  { id: 'salon', label: 'Hair or beauty salon', find: 'hairdresser barber nails spa', common: true },
  { id: 'florist', label: 'Florist', find: 'flowers plants', common: true },
  { id: 'shop', label: 'Shop', find: 'store retail clothes gifts books', common: true },
  { id: 'builder', label: 'Builder', find: 'construction roofer plasterer' },
  { id: 'plumber', label: 'Plumber', find: 'heating gas' },
  { id: 'electrician', label: 'Electrician', find: 'wiring' },
  { id: 'cleaner', label: 'Cleaner', find: 'cleaning window' },
  { id: 'gardener', label: 'Gardener', find: 'landscaping' },
  { id: 'garage', label: 'Garage', find: 'car mechanic repair' },
  { id: 'gym', label: 'Gym or personal trainer', find: 'fitness yoga' },
  { id: 'pets', label: 'Pet groomer', find: 'dog walker' },
  { id: 'photo', label: 'Photographer', find: 'video film' },
  { id: 'accountant', label: 'Accountant', find: 'bookkeeper tax' },
  { id: 'design', label: 'Designer', find: 'graphic web studio' },
  { id: 'consultant', label: 'Consultant', find: 'office agency it' },
  { id: 'other', label: 'Something else', common: true },
]
const trade = (id: string) => TRADES.find(t => t.id === id)
export const tradeLabel = (id: string) => trade(id)?.label ?? ''

const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
/** Trades where every typed word starts a word of the name or its other names. */
export function findTrades(typed: string) {
  const words = plain(typed).split(/\s+/).filter(Boolean)
  if (!words.length) return TRADES.filter(t => t.common)
  return TRADES.filter(t => {
    const names = plain(`${t.label} ${t.find ?? ''}`).split(/\s+/)
    return t.id !== 'other' && words.every(w => names.some(n => n.startsWith(w)))
  })
}

export interface Answers {
  /** An id from TRADES, or empty. */
  trade: string
  businessName: string
  street: string
  town: string
  postcode: string
  contactName: string
  email: string
  liability: boolean
  equipment: boolean
  equipmentAmount: string
  premises: '' | 'leased' | 'other'
  tradingSince: string
  turnover: string
  employees: string
  claims: '' | 'none' | 'some'
  startDate: string
}

export type Field = keyof Answers | 'coverChoice'
export type FormStep = 'activity' | 'details' | 'cover' | 'questions'
export const FORM_STEPS: FormStep[] = ['activity', 'details', 'cover', 'questions']

export const EMPTY: Answers = {
  trade: '',
  businessName: '', street: '', town: '', postcode: '', contactName: '', email: '',
  liability: false, equipment: false, equipmentAmount: '15,000',
  premises: '', tradingSince: '', turnover: '', employees: '', claims: '', startDate: '',
}

export const SAMPLE: Answers = {
  trade: 'retail',
  businessName: 'Willow Bakery', street: '24 Willow Lane', town: 'Bristol', postcode: 'BS1 4QA',
  contactName: 'Alex Morgan', email: 'alex@willowbakery.example',
  liability: true, equipment: true, equipmentAmount: '15,000',
  premises: 'leased', tradingSince: '2023', turnover: '180,000', employees: '2', claims: 'none',
  startDate: '2026-12-07',
}

export const STEP_FIELDS: Record<FormStep, (keyof Answers)[]> = {
  activity: ['trade'],
  details: ['businessName', 'street', 'town', 'postcode', 'contactName', 'email'],
  cover: ['liability', 'equipment', 'equipmentAmount'],
  questions: ['premises', 'tradingSince', 'turnover', 'employees', 'claims', 'startDate'],
}

/** `error`: the answer is missing or wrong. `limit`: the answer is fine, but this demo has no price for it. */
export interface Problem { kind: 'error' | 'limit'; text: string; fix?: Fix[] }
/** One press that puts in an answer that works. */
export interface Fix { label: string; patch: Partial<Answers> }
export type Problems = Partial<Record<Field, Problem>>

const error = (text: string): Problem => ({ kind: 'error', text })
const limit = (text: string, ...fix: Fix[]): Problem => ({ kind: 'limit', text, fix })

/** Whole numbers only, commas and a pound sign allowed. Anything else is null. */
export function wholeNumber(raw: string): number | null {
  const s = raw.trim().replace(/^£\s*/, '')
  if (!/^(\d+|\d{1,3}(,\d{3})+)$/.test(s)) return null
  const n = Number(s.replaceAll(',', ''))
  return Number.isSafeInteger(n) ? n : null
}

/** The only two prices that exist. */
export const PRICES: Record<number, number> = { 2: 65, 4: 82 }

function checkEmployees(raw: string): Problem | undefined {
  const s = raw.trim()
  if (!s) return error('Enter how many people you employ.')
  if (/^[-−]\s*[\d.,]+$/.test(s)) return error('This cannot be a negative number. Enter a whole number, like 2.')
  if (/^\d*[.,]\d+$/.test(s) && wholeNumber(s) === null) return error('Enter a whole number. Count a part-time person as 1.')
  const n = wholeNumber(s)
  if (n === null) return error('Enter a whole number using digits, like 2.')
  if (!(n in PRICES)) return limit(`This demo only has prices for 2 or 4 employees, so it cannot price ${n}. Choose one to carry on.`, { label: 'Use 2', patch: { employees: '2' } }, { label: 'Use 4', patch: { employees: '4' } })
}

export function problemsIn(step: FormStep, a: Answers): Problems {
  const p: Problems = {}
  if (step === 'activity') {
    if (!a.trade) p.trade = error('Type your trade, or pick the closest one.')
    else if (a.trade !== 'retail') p.trade = limit('This demo only has prices for a retail bakery.', { label: 'Use Retail bakery', patch: { trade: 'retail' } })
  }
  if (step === 'details') {
    if (!a.businessName.trim()) p.businessName = error('Enter the name of your business.')
    if (!a.street.trim()) p.street = error('Enter the building number and street.')
    if (!a.town.trim()) p.town = error('Enter the town or city.')
    if (!a.postcode.trim()) p.postcode = error('Enter the postcode.')
    else if (!/^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i.test(a.postcode.trim())) p.postcode = error('Enter a full UK postcode, like BS1 4QA.')
    if (!a.contactName.trim()) p.contactName = error('Enter the name of the person we should contact.')
    if (!a.email.trim()) p.email = error('Enter an email address.')
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a.email.trim())) p.email = error('Enter a full email address, like name@shop.example.')
  }
  if (step === 'cover') {
    if (!a.liability && !a.equipment) p.coverChoice = error('Choose the cover you need.')
    else if (!a.liability || !a.equipment) p.coverChoice = limit('This demo only has a price for both covers together.', { label: 'Choose both', patch: { liability: true, equipment: true } })
    if (a.equipment) {
      const n = wholeNumber(a.equipmentAmount)
      if (!a.equipmentAmount.trim()) p.equipmentAmount = error('Enter how much equipment cover you need.')
      else if (n === null || n === 0) p.equipmentAmount = error('Enter an amount in whole pounds, like 15,000.')
      else if (n !== 15000) p.equipmentAmount = limit('This demo only has a price for £15,000 of equipment cover.', { label: 'Use £15,000', patch: { equipmentAmount: '15,000' } })
    }
  }
  if (step === 'questions') {
    if (!a.premises) p.premises = error('Choose the option that describes your premises.')
    else if (a.premises !== 'leased') p.premises = limit('This demo only has prices for one leased shop.', { label: 'Use One leased shop', patch: { premises: 'leased' } })
    const year = a.tradingSince.trim()
    if (!year) p.tradingSince = error('Enter the year you started trading.')
    else if (!/^\d{4}$/.test(year) || +year < 1800) p.tradingSince = error('Enter a year with four digits, like 2023.')
    else if (+year > 2026) p.tradingSince = error('This year is in the future. Enter 2026 or earlier.')
    if (!a.turnover.trim()) p.turnover = error('Enter your yearly turnover.')
    else if (!wholeNumber(a.turnover)) p.turnover = error('Enter an amount in whole pounds, like 180,000.')
    const e = checkEmployees(a.employees)
    if (e) p.employees = e
    if (!a.claims) p.claims = error('Choose whether you have made a claim.')
    else if (a.claims !== 'none') p.claims = limit('This demo only has prices for a business with no past claims.', { label: 'Use None', patch: { claims: 'none' } })
    if (!a.startDate) p.startDate = error('Enter the date you want cover to start.')
    else if (a.startDate !== '2026-12-07') p.startDate = limit('This demo can only start cover on 7 December 2026.', { label: 'Use 7 December', patch: { startDate: '2026-12-07' } })
  }
  return p
}

export const isComplete = (step: FormStep, a: Answers) => Object.keys(problemsIn(step, a)).length === 0
export const allComplete = (a: Answers) => FORM_STEPS.every(s => isComplete(s, a))

/** Trim and format, so the same answer always reads and compares the same way. */
export function tidy(a: Answers): Answers {
  const money = (s: string) => { const n = wholeNumber(s); return n === null ? s.trim() : n.toLocaleString('en-GB') }
  const pc = a.postcode.trim().toUpperCase().replace(/\s+/g, '')
  return {
    ...a,
    businessName: a.businessName.trim(), street: a.street.trim(), town: a.town.trim(),
    postcode: pc.length > 4 ? `${pc.slice(0, -3)} ${pc.slice(-3)}` : pc,
    contactName: a.contactName.trim(), email: a.email.trim(),
    equipmentAmount: money(a.equipmentAmount), turnover: money(a.turnover),
    tradingSince: a.tradingSince.trim(),
    employees: wholeNumber(a.employees) === null ? a.employees.trim() : String(wholeNumber(a.employees)),
  }
}

export const listWords = (w: string[]) => w.length < 2 ? w.join('') : `${w.slice(0, -1).join(', ')} and ${w.at(-1)}`
export const people = (n: number | string) => `${n} ${String(n) === '1' ? 'employee' : 'employees'}`

export const activityText = (a: Answers) => trade(a.trade)?.activity ?? tradeLabel(a.trade)
export const addressText = (a: Answers) => [a.street, a.town, a.postcode].filter(Boolean).join(', ')
export function dateText(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  return `${d} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${y}`
}

export const SECTION_TITLES: Record<FormStep, string> = {
  activity: 'What you do', details: 'Your business', cover: 'Your cover', questions: 'About the business',
}

export function summary(step: FormStep, a: Answers): [label: string, value: string][] {
  switch (step) {
    case 'activity': return [['Business activity', activityText(a)]]
    case 'details': return [
      ['Business name', a.businessName], ['Address', addressText(a)],
      ['Contact', a.contactName], ['Email', a.email]]
    case 'cover': return [
      ['Cover', listWords([a.liability && 'Public liability', a.equipment && 'business equipment'].filter(Boolean) as string[])],
      ['Equipment cover amount', `£${a.equipmentAmount}`]]
    case 'questions': return [
      ['Premises', a.premises === 'leased' ? 'One leased shop with equipment kept on site' : 'Something else'],
      ['Trading since', a.tradingSince], ['Yearly turnover', `£${a.turnover}`], ['Employees', a.employees],
      ['Past insurance claims', a.claims === 'none' ? 'None' : 'One or more'], ['Cover starts', dateText(a.startDate)]]
  }
}

export const TERMS = { liabilityLimit: '£1,000,000', excess: '£250', start: '7 December 2026', end: '6 December 2027', reference: 'DEMO-WB-001', payments: 12 }

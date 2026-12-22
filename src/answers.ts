// The answers, how they are checked, and how they read back as text.

import { asPostcode } from './suggest'
import { leasedLabel, placesFor, type Premises } from './work'
import { BAKERY, tradeOf } from './trades'

export const tradeLabel = (id: string) => tradeOf(id)?.label ?? ''

/** The day this demo happens on, and the last day cover can start. */
export const TODAY = '2026-12-07', LAST_START = '2027-12-06'

export const PREMISES: Record<Premises, string> = {
  leased: 'One leased shop with equipment kept on site', owned: 'A place the business owns', several: 'Several places',
  home: 'Home', clients: 'At customers', market: 'Market or van',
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
  premises: '' | Premises
  tradingSince: string
  turnover: string
  employees: string
  claims: '' | 'none' | 'some'
  startDate: string
}

export type Field = keyof Answers | 'coverChoice'
export type FormStep = 'details' | 'cover' | 'questions'
export const FORM_STEPS: FormStep[] = ['details', 'cover', 'questions']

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

/** What Autofill puts in. The trade someone has picked stays, and the rest fits it. */
export const exampleFor = (trade: string): Answers => !trade || trade === SAMPLE.trade ? SAMPLE
  : { ...SAMPLE, trade, businessName: 'Willow & Sons', email: 'alex@willow.example', premises: placesFor(trade)[0] }

export const STEP_FIELDS: Record<FormStep, (keyof Answers)[]> = {
  details: ['trade', 'businessName', 'street', 'town', 'postcode', 'contactName', 'email'],
  cover: ['liability', 'equipment', 'equipmentAmount'],
  questions: ['premises', 'tradingSince', 'turnover', 'employees', 'claims', 'startDate'],
}

/** Each step is one page. Its cards come one at a time, the next when the one before is answered. */
export const STEP_CARDS: Record<FormStep, Field[][]> = {
  details: [['trade'], ['businessName', 'street', 'town', 'postcode'], ['contactName', 'email']],
  cover: [['coverChoice', 'equipmentAmount']],
  questions: [['premises'], ['turnover', 'employees', 'tradingSince'], ['claims', 'startDate']],
}

/** An ordinary small business needs to change nothing. The cover and past claims stay open: those the visitor has to say. */
export function withTypical(a: Answers): Answers {
  return { ...a, premises: a.premises || placesFor(a.trade)[0], turnover: a.turnover || SAMPLE.turnover, employees: a.employees || SAMPLE.employees,
    tradingSince: a.tradingSince || SAMPLE.tradingSince, startDate: a.startDate || TODAY }
}

/** Answers that still are what we put in. An insurer has to ask about these again: the visitor signs for them. */
export const stillTypical = (row: Row, a: Answers) => (row === 'turnover' || row === 'employees' || row === 'tradingSince') && a[row] === SAMPLE[row]

/** One line of the price page. Each opens on its own, right where it stands. */
export type Row = 'trade' | 'businessName' | 'address' | 'contact' | 'cover' | 'premises' | 'turnover' | 'employees' | 'tradingSince' | 'claims' | 'startDate'
export const ROWS: Record<Row, { step: FormStep; fields: Field[] }> = {
  trade: { step: 'details', fields: ['trade'] }, businessName: { step: 'details', fields: ['businessName'] },
  address: { step: 'details', fields: ['street', 'town', 'postcode'] }, contact: { step: 'details', fields: ['contactName', 'email'] },
  cover: { step: 'cover', fields: ['coverChoice', 'equipmentAmount'] },
  premises: { step: 'questions', fields: ['premises'] }, turnover: { step: 'questions', fields: ['turnover'] }, employees: { step: 'questions', fields: ['employees'] },
  tradingSince: { step: 'questions', fields: ['tradingSince'] }, claims: { step: 'questions', fields: ['claims'] }, startDate: { step: 'questions', fields: ['startDate'] },
}

/** What is missing or wrong in an answer. */
export interface Problem { kind: 'error'; text: string; fix?: Fix[] }
/** One press that puts in an answer that works. */
export interface Fix { label: string; patch: Partial<Answers> }
export type Problems = Partial<Record<Field, Problem>>

const error = (text: string): Problem => ({ kind: 'error', text })

/** Whole numbers only, commas and a pound sign allowed. Anything else is null. */
export function wholeNumber(raw: string): number | null {
  const s = raw.trim().replace(/^£\s*/, '')
  if (!/^(\d+|\d{1,3}(,\d{3})+)$/.test(s)) return null
  const n = Number(s.replaceAll(',', ''))
  return Number.isSafeInteger(n) ? n : null
}

/** The two prices that were given. Nothing but the number of employees changes a price. */
export const PRICES: Record<number, number> = { 2: 65, 4: 82 }
/** Only for `any` team size, a switch for reviewers: the straight line through those two, £8.50 a person, in whole pounds. */
export const priceFor = (employees: number) => PRICES[employees] ?? Math.round(48 + 8.5 * employees)
export const isGiven = (employees: number) => employees in PRICES
/** 1020 becomes £1,020. */
export const pounds = (n: number) => `£${n.toLocaleString('en-GB')}`

function checkEmployees(raw: string, any: boolean): Problem | undefined {
  const s = raw.trim()
  if (!s) return error('Enter how many people you employ.')
  if (/^[-−]\s*[\d.,]+$/.test(s)) return error('This cannot be a negative number. Enter a whole number, like 2.')
  if (/^\d*[.,]\d+$/.test(s) && wholeNumber(s) === null) return error('Enter a whole number. Count a part-time person as 1.')
  const n = wholeNumber(s)
  if (n === null) return error('Enter a whole number using digits, like 2.')
  if (!any && !isGiven(n)) return error('This demo has a price for 2 and for 4 employees. Choose one of them.')
  if (n > 9999) return error('Enter a number up to 9,999.')
}

/** `any` lets every team size through. Without it there are two prices, for 2 and 4. */
export function problemsIn(step: FormStep, a: Answers, any = false): Problems {
  const p: Problems = {}
  if (step === 'details') {
    if (!tradeLabel(a.trade)) p.trade = error('Type what your business does, then pick it.')
    if (!a.businessName.trim()) p.businessName = error('Enter the name of your business.')
    if (!a.street.trim()) p.street = error('Enter the building number and street.')
    else if (asPostcode(a.street)) p.street = error('Pick your address from the list, or type the building and street.')
    if (!a.town.trim()) p.town = error('Enter the town or city.')
    if (!a.postcode.trim()) p.postcode = error('Enter the postcode.')
    else if (!/^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i.test(a.postcode.trim())) p.postcode = error('Enter a full UK postcode, like BS1 4QA.')
    if (!a.contactName.trim()) p.contactName = error('Enter the name of the person we should contact.')
    if (!a.email.trim()) p.email = error('Enter an email address.')
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a.email.trim())) p.email = error('Enter a full email address, like name@shop.example.')
  }
  if (step === 'cover') {
    if (!a.liability && !a.equipment) p.coverChoice = error('Choose the cover you need.')
    if (a.equipment) {
      const n = wholeNumber(a.equipmentAmount)
      if (!a.equipmentAmount.trim()) p.equipmentAmount = error('Enter how much equipment cover you need.')
      else if (n === null || n === 0) p.equipmentAmount = error('Enter an amount in whole pounds, like 15,000.')
    }
  }
  if (step === 'questions') {
    if (!a.premises) p.premises = error('Choose the option that describes your premises.')
    const year = a.tradingSince.trim()
    if (!year) p.tradingSince = error('Enter the year you started trading.')
    else if (!/^\d{4}$/.test(year) || +year < 1800) p.tradingSince = error('Enter a year with four digits, like 2023.')
    else if (+year > 2026) p.tradingSince = error('This year is in the future. Enter 2026 or earlier.')
    if (!a.turnover.trim()) p.turnover = error('Enter your yearly turnover.')
    else if (wholeNumber(a.turnover) === 0) p.turnover = error('Just starting? Enter what you expect to sell in the first year.')
    else if (!wholeNumber(a.turnover)) p.turnover = error('Enter an amount in whole pounds, like 180,000.')
    const e = checkEmployees(a.employees, any)
    if (e) p.employees = e
    if (!a.claims) p.claims = error('Choose whether you have made a claim.')
    if (!a.startDate) p.startDate = error('Enter the date you want cover to start.')
    else if (!/^\d{4}-\d\d-\d\d$/.test(a.startDate)) p.startDate = error(/^\d\d \/ \d\d \/ \d{4}$/.test(a.startDate) ? 'There is no such date. Check the day and month.' : 'Enter the full date, like 14 / 12 / 2026.')
    else if (a.startDate < TODAY) p.startDate = error('This date has passed. Choose today or later.')
    else if (a.startDate > LAST_START) p.startDate = error('Choose a date within the next 12 months.')
  }
  return p
}

export const isComplete = (step: FormStep, a: Answers, any = false) => Object.keys(problemsIn(step, a, any)).length === 0
export const allComplete = (a: Answers, any = false) => FORM_STEPS.every(s => isComplete(s, a, any))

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
export const people = (n: number | string) => String(n) === '0' ? 'just you' : `${wholeNumber(String(n))?.toLocaleString('en-GB') ?? n} ${String(n) === '1' ? 'employee' : 'employees'}`

export const activityText = (a: Answers) => a.trade === BAKERY.id ? 'Retail bakery selling bread, cakes and pastries' : tradeLabel(a.trade)
export const addressText = (a: Answers) => [a.street, a.town, a.postcode.replace(' ', '\u00a0')].filter(Boolean).join(', ')
export function dateText(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  return `${d} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${y}`
}

export const dayNumber = (iso: string) => Date.parse(`${iso}T00:00Z`) / 864e5
/** "14 / 12 / 2026" as 2026-12-14, or null when it is not finished or there is no such day. */
export function isoOf(text: string): string | null {
  const m = /^(\d\d) \/ (\d\d) \/ (\d{4})$/.exec(text)
  if (!m) return null
  const iso = `${m[3]}-${m[2]}-${m[1]}`, d = new Date(`${iso}T00:00Z`)
  return !Number.isNaN(+d) && d.toISOString().startsWith(iso) ? iso : null
}
/** Cover runs for a year: from the start date to the day before it comes round again. */
export function coverDates(a: Answers) {
  const [y, m, d] = a.startDate.split('-').map(Number)
  return `${dateText(a.startDate)} to ${dateText(new Date(Date.UTC(y + 1, m - 1, d - 1)).toISOString().slice(0, 10))}`
}

export const premisesText = (a: Answers) => !a.premises ? '' : a.premises === 'leased' && leasedLabel(a.trade) !== 'One leased shop' ? leasedLabel(a.trade) : PREMISES[a.premises]

export const TERMS = { liabilityLimit: '£1 million', excess: '£250', payments: 12 }
/** DEMO-WB-001 for Willow Bakery. Any other business gets its own letters. */
export function referenceOf(a: Answers) {
  const words = a.businessName.toUpperCase().match(/[A-Z]+/g) ?? ['PR']
  return `DEMO-${words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2)}-001`
}

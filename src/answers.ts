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

export const STEP_FIELDS: Record<FormStep, (keyof Answers)[]> = {
  details: ['trade', 'businessName', 'street', 'town', 'postcode', 'contactName', 'email'],
  cover: ['liability', 'equipment', 'equipmentAmount'],
  questions: ['premises', 'tradingSince', 'turnover', 'employees', 'claims', 'startDate'],
}

/** Each step is one page. Its cards come one at a time, the next when the one before is answered. */
export const STEP_CARDS: Record<FormStep, Field[][]> = {
  details: [['trade'], ['businessName'], ['street', 'town', 'postcode'], ['contactName', 'email']],
  cover: [['coverChoice', 'equipmentAmount']],
  questions: [['premises'], ['turnover', 'employees', 'tradingSince'], ['claims', 'startDate']],
}

/** An ordinary small business needs to change nothing. Only past claims stay open: that one the visitor has to say. */
export function withTypical(a: Answers): Answers {
  const cover = a.liability || a.equipment ? {} : { liability: true, equipment: true, equipmentAmount: a.equipmentAmount || SAMPLE.equipmentAmount }
  return { ...a, ...cover, premises: a.premises || placesFor(a.trade)[0], turnover: a.turnover || SAMPLE.turnover, employees: a.employees || SAMPLE.employees,
    tradingSince: a.tradingSince || SAMPLE.tradingSince, startDate: a.startDate || TODAY }
}

/** Answers that still are what we put in. An insurer has to ask about these again: the visitor signs for them. */
export function stillTypical(a: Answers): string[] {
  const names: [keyof Answers, string][] = [['turnover', 'yearly turnover'], ['employees', 'employees'], ['tradingSince', 'trading since']]
  return names.filter(([f]) => a[f] === SAMPLE[f]).map(([, n]) => n)
}

/** `error`: the answer is missing or wrong. `limit`: the answer is fine, but there is no price for it. */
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
}

export function problemsIn(step: FormStep, a: Answers): Problems {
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
    else if (!wholeNumber(a.turnover)) p.turnover = error('Enter an amount in whole pounds, like 180,000.')
    const e = checkEmployees(a.employees)
    if (e) p.employees = e
    if (!a.claims) p.claims = error('Choose whether you have made a claim.')
    if (!a.startDate) p.startDate = error('Enter the date you want cover to start.')
    else if (!/^\d{4}-\d\d-\d\d$/.test(a.startDate)) p.startDate = error(/^\d\d \/ \d\d \/ \d{4}$/.test(a.startDate) ? 'There is no such date. Check the day and month.' : 'Enter the full date, like 14 / 12 / 2026.')
    else if (a.startDate < TODAY) p.startDate = error('This date has passed. Choose today or later.')
    else if (a.startDate > LAST_START) p.startDate = error('Choose a date within the next 12 months.')
  }
  return p
}

/** A good answer that has no price. The brief of this demo has two prices only, so the rest is said openly and never made up. */
export interface Limit { step: FormStep; field: Field; name: string; answer: string; problem: Problem }
export function limitsIn(a: Answers): Limit[] {
  const n = wholeNumber(a.employees), amount = wholeNumber(a.equipmentAmount), out: Limit[] = []
  const add = (step: FormStep, field: Field, name: string, answer: string, text: string, ...fix: Fix[]) => out.push({ step, field, name, answer, problem: limit(text, ...fix) })
  if (a.trade && a.trade !== BAKERY.id) add('details', 'trade', 'Business', tradeLabel(a.trade), 'We only have prices for a retail bakery so far.', { label: 'Use Retail bakery', patch: { trade: BAKERY.id } })
  if (a.liability !== a.equipment) add('cover', 'coverChoice', 'Cover', a.liability ? 'Public liability only' : 'Business equipment only', 'We only have a price for both covers together.', { label: 'Use both covers', patch: { liability: true, equipment: true } })
  if (a.equipment && amount && amount !== 15000) add('cover', 'equipmentAmount', 'Equipment cover', `£${a.equipmentAmount}`, 'We only have a price for £15,000 of equipment cover.', { label: 'Use £15,000', patch: { equipmentAmount: '15,000' } })
  if (a.premises && a.premises !== 'leased') add('questions', 'premises', 'Where you work', PREMISES[a.premises], 'We only have prices for one leased shop.', { label: 'Use One leased shop', patch: { premises: 'leased' } })
  if (n !== null && !(n in PRICES)) add('questions', 'employees', 'Employees', n.toLocaleString('en-GB'), `We have no price for ${people(n.toLocaleString('en-GB'))} yet, only for 2 or 4.`, { label: 'Use 2', patch: { employees: '2' } }, { label: 'Use 4', patch: { employees: '4' } })
  if (a.claims === 'some') add('questions', 'claims', 'Past claims', 'One or more', 'We only have prices for a business with no past claims.', { label: 'Use None', patch: { claims: 'none' } })
  return out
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

export const SECTION_TITLES: Record<FormStep, string> = {
  details: 'Your business', cover: 'Your cover', questions: 'How you work',
}

export function summary(step: FormStep, a: Answers): [label: string, value: string][] {
  switch (step) {
    case 'details': return [
      ['Business activity', activityText(a)],
      ['Business name', a.businessName], ['Address', addressText(a)],
      ['Contact', a.contactName], ['Email', a.email]]
    case 'cover': return [
      ['Cover', listWords([a.liability && 'Public liability', a.equipment && 'business equipment'].filter(Boolean) as string[])],
      ...(a.equipment ? [['Equipment cover amount', `£${a.equipmentAmount}`] as [string, string]] : [])]
    case 'questions': return [
      ['Premises', !a.premises ? '' : a.premises === 'leased' && leasedLabel(a.trade) !== 'One leased shop' ? leasedLabel(a.trade) : PREMISES[a.premises]],
      ['Trading since', a.tradingSince], ['Yearly turnover', `£${a.turnover}`], ['Employees', a.employees],
      ['Past insurance claims', a.claims === 'none' ? 'None' : 'One or more'], ['Cover starts', dateText(a.startDate)]]
  }
}

export const TERMS = { liabilityLimit: '£1 million', excess: '£250', reference: 'DEMO-WB-001', payments: 12 }

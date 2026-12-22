// What the form can offer by itself while someone types. Live addresses are in lookup.ts.
import type { Answers } from './answers'
import { close } from './trades'

export interface Place { street: string; town: string; postcode: string }
/** The example business. Its address is made up, so no address service knows it. */
export const KNOWN: (Place & Pick<Answers, 'businessName'>)[] = [
  { businessName: 'Willow Bakery', street: '24 Willow Lane', town: 'Bristol', postcode: 'BS1 4QA' },
]

/** Towns with the letters their postcodes start with. London has several, so it has none here. */
const TOWNS: Record<string, string> = {
  Aberdeen: 'AB', Bath: 'BA', Belfast: 'BT', Birmingham: 'B', Bradford: 'BD', Brighton: 'BN', Bristol: 'BS', Cambridge: 'CB', Cardiff: 'CF', Coventry: 'CV',
  Derby: 'DE', Dundee: 'DD', Edinburgh: 'EH', Exeter: 'EX', Glasgow: 'G', Gloucester: 'GL', Hull: 'HU', Leeds: 'LS', Leicester: 'LE', Liverpool: 'L', London: '',
  Manchester: 'M', 'Milton Keynes': 'MK', 'Newcastle upon Tyne': 'NE', Norwich: 'NR', Nottingham: 'NG', Oxford: 'OX', Plymouth: 'PL', Portsmouth: 'PO',
  Reading: 'RG', Sheffield: 'S', Southampton: 'SO', Swansea: 'SA', Swindon: 'SN', York: 'YO',
}
export const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
export const isTown = (name: string) => Object.keys(TOWNS).some(t => same(t, name))
/** "BS1 4QA" starts with the letters BS. A street or a town always has them, so nobody needs to type them. */
export const lettersOf = (code: string) => /^[A-Z]{1,2}(?=\d)/.exec(code)?.[0] ?? ''
export const areaOf = (town: string) => Object.entries(TOWNS).find(([t]) => same(t, town))?.[1] ?? ''

/** Towns that start with what is typed. With nothing typed, the town that fits the postcode. */
const POPULAR_TOWNS = ['London', 'Birmingham', 'Manchester', 'Leeds', 'Glasgow', 'Liverpool', 'Bristol', 'Sheffield', 'Edinburgh', 'Cardiff']
export function towns(typed: string, postcode: string): { town: string; area: string }[] {
  const q = typed.trim().toLowerCase(), area = /^[A-Z]{1,2}(?=\d)/.exec(postcode.trim())?.[0]
  if (!q && !area) return POPULAR_TOWNS.map(town => ({ town, area: '' }))
  return Object.entries(TOWNS).map(([town, a]) => ({ town, area: a }))
    .filter(t => q ? t.town.toLowerCase().startsWith(q) && !same(t.town, q) : !!area && t.area === area).slice(0, 4)
}

export const FULL = /^[A-Z]{1,2}\d[A-Z\d]? \d[A-Z]{2}$/
/** A whole postcode, typed with or without the space. */
export function asPostcode(v: string) {
  const s = v.replace(/\s/g, '').toUpperCase(), p = `${s.slice(0, -3)} ${s.slice(-3)}`
  return FULL.test(p) ? p : ''
}

const PARTIAL = /^[A-Z]{1,2}(\d([A-Z\d])?)?( ?(\d[A-Z]{0,2})?)?$/
/** Only letters and digits that fit the pattern get in. Capitals and the space come by themselves. */
export function formatPostcode(v: string) {
  let s = ''
  for (const c of v.toUpperCase()) if (/[A-Z\d ]/.test(c) && PARTIAL.test(s + c) && !(c === ' ' && !/\d/.test(s))) s += c
  return /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(s) ? `${s.slice(0, -3)} ${s.slice(-3)}` : s
}
/** The rest of the mask: 0 is a digit, A is a letter. */
export function postcodeRest(v: string, town: string) {
  if (!v) return `${areaOf(town) || 'AA'}0 0AA`
  if (/^[A-Z]{1,2}$/.test(v)) return '0 0AA'
  if (/^[A-Z]{1,2}\d[A-Z\d]?$/.test(v)) return ' 0AA'
  const inward = /^[A-Z]{1,2}\d[A-Z\d]?(?: (\d?[A-Z]{0,2})|(\d[A-Z]))$/.exec(v)
  return inward ? '0AA'.slice((inward[1] ?? inward[2]).length) : ''
}

const MAIL = ['gmail.com', 'outlook.com', 'yahoo.com', 'icloud.com', 'hotmail.com']
export function emails(typed: string) {
  const [name, domain = '', extra] = typed.trim().split('@')
  if (!name || extra !== undefined || /\s/.test(name)) return []
  return MAIL.filter(m => m.startsWith(domain.toLowerCase()) && m !== domain.toLowerCase()).slice(0, 4).map(m => `${name}@${m}`)
}
/** alex@gmial.com is very likely alex@gmail.com: one letter off, or two swapped. */
export function emailTypo(typed: string) {
  const [name, d, extra] = typed.trim().toLowerCase().split('@')
  if (!name || !d || extra !== undefined || !d.includes('.') || MAIL.includes(d)) return null
  const m = MAIL.find(m => close(d, m))
  return m && !['ymail.com', 'gmail.co'].includes(d) ? `${typed.trim().split('@')[0]}@${m}` : null
}

/** alex morgan becomes Alex Morgan. Names typed with any capital are left alone. */
export const nameCase = (v: string) => v !== v.toLowerCase() ? v : v.replace(/(^|[\s'-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase())

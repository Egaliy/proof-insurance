// What the form can offer while someone types. Everything is local: nothing typed here leaves the browser.
import type { Answers } from './answers'

/** Stands in for a business register and an address search. This demo knows one business. */
export const KNOWN: Pick<Answers, 'businessName' | 'street' | 'town' | 'postcode'>[] = [
  { businessName: 'Willow Bakery', street: '24 Willow Lane', town: 'Bristol', postcode: 'BS1 4QA' },
]

/** Towns with the letters their postcodes start with. London has several, so it has none here. */
const TOWNS: Record<string, string> = {
  Aberdeen: 'AB', Bath: 'BA', Belfast: 'BT', Birmingham: 'B', Bradford: 'BD', Brighton: 'BN', Bristol: 'BS', Cambridge: 'CB', Cardiff: 'CF', Coventry: 'CV',
  Derby: 'DE', Dundee: 'DD', Edinburgh: 'EH', Exeter: 'EX', Glasgow: 'G', Gloucester: 'GL', Hull: 'HU', Leeds: 'LS', Leicester: 'LE', Liverpool: 'L', London: '',
  Manchester: 'M', 'Milton Keynes': 'MK', 'Newcastle upon Tyne': 'NE', Norwich: 'NR', Nottingham: 'NG', Oxford: 'OX', Plymouth: 'PL', Portsmouth: 'PO',
  Reading: 'RG', Sheffield: 'S', Southampton: 'SO', Swansea: 'SA', Swindon: 'SN', York: 'YO',
}
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
export const areaOf = (town: string) => Object.entries(TOWNS).find(([t]) => same(t, town))?.[1] ?? ''

/** Towns that start with what is typed. With nothing typed, the town that fits the postcode. */
export function towns(typed: string, postcode: string): { town: string; area: string }[] {
  const q = typed.trim().toLowerCase(), area = /^[A-Z]{1,2}(?=\d)/.exec(postcode.trim())?.[0]
  return Object.entries(TOWNS).map(([town, a]) => ({ town, area: a }))
    .filter(t => q ? t.town.toLowerCase().startsWith(q) && !same(t.town, q) : !!area && t.area === area).slice(0, 4)
}

/** Capitals, and the space in the right place once the postcode is complete. */
export function formatPostcode(v: string) {
  const s = v.toUpperCase().replace(/[^A-Z\d ]/g, '').replace(/\s+/g, ' ').trimStart()
  return /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(s) ? `${s.slice(0, -3)} ${s.slice(-3)}` : s.slice(0, 8)
}
/** The rest of the postcode pattern, shown faintly after what is typed. */
export function postcodeRest(v: string, town: string) {
  if (!v) return `${areaOf(town) || 'AB'}1 2CD`
  if (/^[A-Z]{1,2}$/.test(v)) return '1 2CD'
  if (/^[A-Z]{1,2}\d[A-Z\d]?$/.test(v)) return ' 2CD'
  const inward = /^[A-Z]{1,2}\d[A-Z\d]?(?: (\d?[A-Z]{0,2})|(\d[A-Z]))$/.exec(v)
  return inward ? '2CD'.slice((inward[1] ?? inward[2]).length) : ''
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
  const close = (a: string, b: string) => {
    let i = 0; while (i < a.length && a[i] === b[i]) i++
    const x = a.slice(i), y = b.slice(i)
    return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2))
  }
  const m = MAIL.find(m => close(d, m))
  return m && !['ymail.com', 'gmail.co'].includes(d) ? `${typed.trim().split('@')[0]}@${m}` : null
}

/** alex morgan becomes Alex Morgan. Names typed with any capital are left alone. */
export const nameCase = (v: string) => v !== v.toLowerCase() ? v : v.replace(/(^|[\s'-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase())

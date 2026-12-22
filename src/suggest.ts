// What the form can offer while someone types. Everything is local: nothing typed here leaves the browser.
import type { Answers } from './answers'
import { close } from './trades'

export interface Place { street: string; town: string; postcode: string }
/** Stands in for a business register. This demo knows one business. */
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
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
export const areaOf = (town: string) => Object.entries(TOWNS).find(([t]) => same(t, town))?.[1] ?? ''

/** Towns that start with what is typed. With nothing typed, the town that fits the postcode. */
const POPULAR_TOWNS = ['London', 'Birmingham', 'Manchester', 'Leeds', 'Glasgow', 'Liverpool', 'Bristol', 'Sheffield', 'Edinburgh', 'Cardiff']
export function towns(typed: string, postcode: string): { town: string; area: string }[] {
  const q = typed.trim().toLowerCase(), area = /^[A-Z]{1,2}(?=\d)/.exec(postcode.trim())?.[0]
  if (!q && !area) return POPULAR_TOWNS.map(town => ({ town, area: '' }))
  return Object.entries(TOWNS).map(([town, a]) => ({ town, area: a }))
    .filter(t => q ? t.town.toLowerCase().startsWith(q) && !same(t.town, q) : !!area && t.area === area).slice(0, 4)
}

const STREETS = ['High Street', 'Station Road', 'Church Street', 'Victoria Road', 'Park Road', 'Queen Street', 'King Street', 'Market Street', 'Mill Lane', 'New Street', 'Bridge Street', 'Castle Street',
  'London Road', 'Albert Road', 'York Road', 'George Street', 'Green Lane', 'Chapel Street', 'West Street', 'North Street', 'South Street', 'East Street', 'School Lane', 'Manor Road', 'Broad Street',
  'Baker Street', 'Harbour Road', 'Orchard Road', 'Springfield Road', 'Grove Road', 'Windsor Road', 'The Crescent', 'Union Street', 'Water Lane', 'Willow Lane', 'Elm Road', 'Oak Avenue', 'Kingsway', 'Princes Street', 'Duke Street']

/** Made up, but always the same for the same address, and right for the town. A live address service would go here. */
export function postcodeFor(street: string, town: string) {
  const known = KNOWN.find(k => same(k.street, street) && same(k.town, town))
  if (known) return known.postcode
  const area = same(town, 'London') ? 'SE' : areaOf(town)
  if (!area || !street.trim()) return ''
  let h = 7; for (const c of `${street.trim()} ${town.trim()}`.toLowerCase()) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const letters = 'ABDEFGHJLNPQRSTUWXYZ'
  return `${area}1 ${h % 9 + 1}${letters[(h >>> 4) % 20]}${letters[(h >>> 9) % 20]}`
}

const BIG = ['London', 'Bristol', 'Manchester', 'Birmingham', 'Leeds']
/** Full addresses for whatever is typed: "12 hi", "station road leeds", or nothing yet. */
export function addresses(typed: string, town: string, max = 5): Place[] {
  const [, num = '', rest] = /^\s*(\d+[a-z]?)?\s*(.*)$/i.exec(typed)!
  const q = rest.replace(/,/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase()
  const all = [...new Set([...KNOWN.map(k => k.street.replace(/^\d+ /, '')), ...STREETS])]
  let streets = all.filter(s => s.toLowerCase().startsWith(q)), into = ''
  if (q && !streets.length) { // the end of the text may already be a town
    const s = all.find(s => q.startsWith(`${s.toLowerCase()} `))
    if (s) { streets = [s]; into = q.slice(s.length + 1) }
  }
  const names = Object.keys(TOWNS), chosen = names.find(t => same(t, town))
  const where = into ? names.filter(t => t.toLowerCase().startsWith(into)) : chosen ? [chosen] : BIG
  const known = KNOWN.filter(k => `${k.street} ${k.town}`.toLowerCase().startsWith(`${num ? `${num} ` : ''}${q}`.toLowerCase()) || (!num && q && k.street.replace(/^\d+ /, '').toLowerCase().startsWith(q)))
    .filter(k => !chosen || same(k.town, chosen)).map(({ street, town, postcode }) => ({ street, town, postcode }))
  // Several streets in one town, or one street in several towns.
  const pairs = where.length === 1 ? streets.map(s => [s, where[0]]) : streets.length === 1 ? where.map(t => [streets[0], t]) : streets.map((s, i) => [s, where[i % where.length]])
  const more = pairs.map(([s, t], i) => { const street = `${num || i * 11 + 3} ${s}`; return { street, town: t, postcode: postcodeFor(street, t) } })
  return [...known, ...more.filter(m => !known.some(k => k.street === m.street && k.town === m.town))].filter(p => p.postcode && !same(p.street, typed) || (same(p.street, typed) && !same(p.town, town))).slice(0, max)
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

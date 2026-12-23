// Real British addresses while someone types, from two services that need no key.
// Postcodes and towns: postcodes.io, official open data. Streets and houses: OpenStreetMap through Photon, which may turn busy callers away.
// Only the address being typed is sent. When streets do not answer, a postcode still finds the town, and everything can be typed by hand.
import { useEffect, useState } from 'react'
import { FULL, KNOWN, asPostcode, isTown, lettersOf, same, type Place } from './suggest'

const PHOTON = 'https://photon.komoot.io', CODES = 'https://api.postcodes.io'
const BRITAIN = 'bbox=-8.7,49.8,1.8,60.9&lang=en'
interface Feature { geometry: { coordinates: [number, number] }; properties: { countrycode?: string; type?: string; name?: string; housenumber?: string; street?: string; district?: string; city?: string; county?: string; postcode?: string } }

/** An address to offer. `lacks` is what the visitor still has to add. */
export interface Found extends Place { lacks?: 'number' | 'postcode' | 'street' }

const SHORT: Record<string, string> = { rd: 'road', ln: 'lane', sq: 'square' }
const words = (s: string) => s.normalize('NFD').replace(/\p{M}|['’.]/gu, '').toLowerCase().split(/[^a-z\d]+/).filter(Boolean).map(w => SHORT[w] ?? w)
const split = (typed: string) => { const m = /^\s*(\d+[a-z]?(?:-\d+[a-z]?)?)\s+(.*)$/i.exec(typed); return { num: m?.[1] ?? '', rest: (m?.[2] ?? typed).trim() } }

/** Keeps what really matches the typed words, houses first, then streets. */
export function read(features: Feature[], typed: string, max = 5): Found[] {
  const { num, rest } = split(typed), code = asPostcode(typed), want = words(rest)
  const houses: Found[] = [], streets: Found[] = []
  for (const { properties: p } of features) {
    if (p.countrycode !== 'GB') continue
    const isStreet = p.type === 'street', road = isStreet ? p.name : p.street, town = p.city ?? p.district ?? ''
    if (!road || !town) continue
    const has = words([road, p.name, town, p.district, p.postcode].join(' '))
    if (code ? p.postcode !== code : !want.every(w => has.some(h => h.startsWith(w)))) continue
    // The road itself must match, not only a place on it: Deansgate never offers Hewitt Street with its Deansgate station.
    if (!code && !words(road).some(r => r.startsWith(want[0]))) continue
    const known = FULL.test(p.postcode ?? '')
    if (!isStreet && p.housenumber && known && (!num || p.housenumber.toLowerCase() === num.toLowerCase())) houses.push({ street: `${p.housenumber} ${road}`, town, postcode: p.postcode! })
    else if (num) streets.push({ street: `${num} ${road}`, town, postcode: lettersOf(p.postcode ?? ''), lacks: 'postcode' })
    else streets.push({ street: road, town, postcode: code || lettersOf(p.postcode ?? ''), lacks: 'number' })
  }
  const seen = new Set<string>(), done = new Set(houses.map(h => `${h.street}|${h.town}`.toLowerCase()))
  const others = streets.filter(s => !done.has(`${s.street}|${s.town}`.toLowerCase()))
  // Without a number, someone else's house is a poor guess, so the street comes first.
  return (num || code ? [...houses, ...others] : [...others, ...houses])
    .filter(f => { const k = `${f.street}|${f.town}|${f.postcode}`.toLowerCase(); return !seen.has(k) && !!seen.add(k) }).slice(0, max)
}

const kept = new Map<string, unknown>()
async function get<T>(url: string, signal: AbortSignal): Promise<T | null> {
  if (kept.has(url)) return kept.get(url) as T
  // Too slow or no longer wanted: either way the request itself is dropped.
  const own = new AbortController(), stop = () => own.abort(), late = setTimeout(stop, 4000)
  signal.addEventListener('abort', stop)
  if (signal.aborted) stop()
  try {
    const r = await fetch(url, { signal: own.signal, referrerPolicy: 'no-referrer' })
    if (!r.ok && r.status !== 404) throw new Error(`Address search answered ${r.status}`)
    const body = r.ok ? await r.json() as T : null
    kept.set(url, body)
    return body
  } finally { clearTimeout(late); signal.removeEventListener('abort', stop) }
}

/** After a refusal, streets are left alone for a minute. Asking again at once would only make it longer. */
let restUntil = 0
async function streets(path: string, signal: AbortSignal): Promise<Feature[]> {
  if (Date.now() < restUntil) throw new Error('Street search is resting')
  try { return (await get<{ features: Feature[] }>(`${PHOTON}/${path}`, signal))?.features ?? [] }
  catch (e) { if (!signal.aborted) restUntil = Date.now() + 60_000; throw e }
}
const search = (q: string, signal: AbortSignal) => streets(`api/?q=${encodeURIComponent(q)}&limit=20&${BRITAIN}`, signal)

interface Code { postcode: string; longitude: number | null; latitude: number | null; region: string | null; country: string; parish: string | null; admin_district: string | null }
/** The town people would write, out of the official names of the area. */
export function townOf(c: Pick<Code, 'region' | 'country' | 'parish' | 'admin_district'>) {
  if (c.region === 'London') return 'London'
  const district = (c.admin_district ?? '').replace(/^City of |, (City|County) of$/g, '')
  if (isTown(district)) return district
  return c.country === 'England' && c.parish && !c.parish.includes('unparished') ? c.parish : district
}
const codeInfo = async (code: string, signal: AbortSignal) => (await get<{ result: Code }>(`${CODES}/postcodes/${code.replace(' ', '')}`, signal))?.result ?? null
export async function findTown(code: string, signal: AbortSignal): Promise<string[]> {
  const c = await codeInfo(code, signal)
  return c ? [townOf(c)] : []
}
/** Real postcodes that start with what is typed. */
export const findCodes = async (typed: string, signal: AbortSignal): Promise<string[]> =>
  (await get<{ result: string[] | null }>(`${CODES}/postcodes/${encodeURIComponent(typed.replace(/\s/g, ''))}/autocomplete?limit=6`, signal))?.result ?? []

export async function findAddresses(typed: string, town: string, signal: AbortSignal): Promise<Found[]> {
  const code = asPostcode(typed)
  if (code) {
    const c = await codeInfo(code, signal)
    if (!c) return []
    const houses = c.longitude === null ? [] : await streets(`reverse?lon=${c.longitude}&lat=${c.latitude}&radius=0.2&limit=50&lang=en`, signal).then(f => read(f, code, 6), () => [])
    return [...houses, { street: '', town: houses[0]?.town ?? townOf(c), postcode: code, lacks: 'street' }]
  }
  const inTown = town ? read(await search(`${typed}, ${town}`, signal), typed, 20) : []
  const list = inTown.length ? inTown : read(await search(typed, signal), typed, 20)
  return (town ? list.filter(f => same(f.town, town)).concat(list.filter(f => !same(f.town, town))) : list).slice(0, 5)
}

const SIZE = ['City', 'Town', 'Village']
export async function findTowns(typed: string, signal: AbortSignal) {
  const q = words(typed).join(' '), seen = new Set<string>()
  const all = (await get<{ result: { name_1: string; local_type: string; outcode: string | null; county_unitary: string | null }[] }>(`${CODES}/places?q=${encodeURIComponent(typed.trim())}&limit=50`, signal))?.result ?? []
  return all.filter(p => SIZE.includes(p.local_type) && words(p.name_1).join(' ').startsWith(q)).sort((a, b) => SIZE.indexOf(a.local_type) - SIZE.indexOf(b.local_type))
    .filter(p => !seen.has(p.name_1) && !!seen.add(p.name_1))
    .map(p => ({ town: p.name_1, county: p.county_unitary?.split(' - ').pop() ?? '', area: lettersOf(p.outcode ?? '') }))
}

/** The one address this demo makes up: the bakery from the example. */
export const example = (typed: string): Found[] => KNOWN.filter(k => k.street.toLowerCase().startsWith(typed.trim().toLowerCase()) && typed.trim().length > 2)
  .map(({ street, town, postcode }) => ({ street, town, postcode }))

export type Live<T> = { state: 'idle' | 'looking' | 'done' | 'failed'; found: T[] }
/** Asks after a short pause in typing, and drops answers that come too late. */
export function useLive<T>(key: string, find: (signal: AbortSignal) => Promise<T[]>): Live<T> {
  const [live, setLive] = useState<Live<T> & { key: string }>({ key: '', state: 'idle', found: [] })
  useEffect(() => {
    if (!key) return
    const c = new AbortController()
    const t = setTimeout(() => {
      find(c.signal).then(found => { if (!c.signal.aborted) setLive({ key, state: 'done', found }) }, () => { if (!c.signal.aborted) setLive({ key, state: 'failed', found: [] }) })
    }, 350)
    return () => { clearTimeout(t); c.abort() }
  }, [key])
  // The last list stays while someone types on, so the menu does not blink. A different search starts empty.
  const goesOn = !!live.key && key.split('|')[0].startsWith(live.key.split('|')[0])
  return !key ? { state: 'idle', found: [] } : live.key === key ? live : { state: 'looking', found: goesOn ? live.found : [] }
}

// Real British addresses while someone types. They come from OpenStreetMap through Photon, which needs no key.
// Only the street and town being typed are sent. If the service does not answer, the form works by hand as before.
import { useEffect, useState } from 'react'
import { FULL, KNOWN, asPostcode, same, type Place } from './suggest'

const API = 'https://photon.komoot.io'
const BRITAIN = 'bbox=-8.7,49.8,1.8,60.9&lang=en'
interface Feature { geometry: { coordinates: [number, number] }; properties: { countrycode?: string; type?: string; name?: string; housenumber?: string; street?: string; district?: string; city?: string; county?: string; postcode?: string } }

/** An address to offer. `lacks` is what the visitor still has to add. */
export interface Found extends Place { lacks?: 'number' | 'postcode' }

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
    else if (num) streets.push({ street: `${num} ${road}`, town, postcode: '', lacks: 'postcode' })
    else streets.push({ street: road, town, postcode: code, lacks: 'number' })
  }
  const seen = new Set<string>(), done = new Set(houses.map(h => `${h.street}|${h.town}`.toLowerCase()))
  const others = streets.filter(s => !done.has(`${s.street}|${s.town}`.toLowerCase()))
  // Without a number, someone else's house is a poor guess, so the street comes first.
  return (num || code ? [...houses, ...others] : [...others, ...houses])
    .filter(f => { const k = `${f.street}|${f.town}|${f.postcode}`.toLowerCase(); return !seen.has(k) && !!seen.add(k) }).slice(0, max)
}

const kept = new Map<string, Feature[]>()
async function ask(path: string, signal: AbortSignal): Promise<Feature[]> {
  const had = kept.get(path)
  if (had) return had
  const slow = new Promise<never>((_, no) => setTimeout(() => no(new Error('Address search is too slow')), 5000))
  const r = await Promise.race([fetch(`${API}/${path}`, { signal, referrerPolicy: 'no-referrer' }), slow])
  if (!r.ok) throw new Error(`Address search answered ${r.status}`)
  const { features } = await r.json() as { features: Feature[] }
  kept.set(path, features)
  return features
}
const search = (q: string, signal: AbortSignal, more = '') => ask(`api/?q=${encodeURIComponent(q)}&limit=20&${BRITAIN}${more}`, signal)

export async function findAddresses(typed: string, town: string, signal: AbortSignal): Promise<Found[]> {
  const code = asPostcode(typed)
  if (code) {
    const at = (await search(code, signal)).find(f => f.properties.name === code)
    if (!at) return []
    const [lon, lat] = at.geometry.coordinates
    return read(await ask(`reverse?lon=${lon}&lat=${lat}&radius=0.2&limit=50&lang=en`, signal), code, 8)
  }
  const inTown = town ? read(await search(`${typed}, ${town}`, signal), typed, 20) : []
  const list = inTown.length ? inTown : read(await search(typed, signal), typed, 20)
  return (town ? list.filter(f => same(f.town, town)).concat(list.filter(f => !same(f.town, town))) : list).slice(0, 5)
}

export async function findTowns(typed: string, signal: AbortSignal) {
  const q = words(typed).join(' '), seen = new Set<string>()
  return (await search(typed, signal, '&layer=city')).map(f => f.properties)
    .filter(p => p.countrycode === 'GB' && p.name && words(p.name).join(' ').startsWith(q) && !seen.has(p.name) && !!seen.add(p.name))
    .map(p => ({ town: p.name!, county: p.county && !same(p.county, p.name!) ? p.county : '' }))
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
    }, 220)
    return () => { clearTimeout(t); c.abort() }
  }, [key])
  // The last list stays while the next one loads, so the menu does not blink.
  return !key ? { state: 'idle', found: [] } : live.key === key ? live : { state: 'looking', found: live.found }
}

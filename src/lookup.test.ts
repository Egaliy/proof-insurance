import { describe, expect, it } from 'vitest'
import { example, read } from './lookup'
import { asPostcode } from './suggest'
import { TRADES } from './trades'
import { leasedLabel, placesFor, strays } from './work'

const at = { coordinates: [0, 0] as [number, number] }
const f = (type: string, housenumber: string | undefined, street: string, city: string, postcode: string, countrycode = 'GB') =>
  ({ geometry: at, properties: type === 'street' ? { type, name: street, city, postcode, countrycode } : { type, housenumber, street, city, postcode, countrycode } })

describe('address search', () => {
  const list = [f('house', '10', 'Park Street', 'Bristol', 'BS1 5HR'), f('house', '10', 'Gloucester Street', 'Bristol', 'BS5 6QE'), f('street', undefined, 'Park Street', 'Bristol', 'BS1 5NT'),
    f('street', undefined, 'Park Street', 'Leeds', 'LS1 1AA'), f('house', '10', 'Park Street', 'Dublin', 'D01', 'IE')]
  it('keeps the road and number that were typed', () => {
    expect(read(list, '10 park st')).toEqual([{ street: '10 Park Street', town: 'Bristol', postcode: 'BS1 5HR' }, { street: '10 Park Street', town: 'Leeds', postcode: '', lacks: 'postcode' }])
  })
  it('never guesses a postcode for a number it does not know', () => {
    expect(read(list, '99 park street bristol')).toEqual([{ street: '99 Park Street', town: 'Bristol', postcode: '', lacks: 'postcode' }])
  })
  it('asks for the number when only the street is typed', () => {
    expect(read(list, 'park street leeds')).toEqual([{ street: 'Park Street', town: 'Leeds', postcode: '', lacks: 'number' }])
  })
  it('finds addresses by postcode', () => {
    expect(['bs15hr', 'BS1 5HR', 'bs1', '10 park'].map(asPostcode)).toEqual(['BS1 5HR', 'BS1 5HR', '', ''])
    expect(read(list, 'bs15hr')).toEqual([{ street: '10 Park Street', town: 'Bristol', postcode: 'BS1 5HR' }])
  })
  it('ignores a place that only shares the name', () => {
    expect(read([{ geometry: at, properties: { type: 'house', name: 'Deansgate', street: 'Hewitt Street', city: 'Manchester', postcode: 'M15 4GB', countrycode: 'GB' } }], 'deansgate')).toEqual([])
  })
  it('knows the example bakery', () => { expect(example('24 wil')[0].postcode).toBe('BS1 4QA'); expect(example('12 hi')).toEqual([]) })
})

describe('where a business works', () => {
  const of = (label: string) => placesFor(TRADES.find(t => t.label === label)!.id)
  it('offers only what makes sense', () => {
    expect(strays()).toEqual([])
    for (const shop of ['Retail bakery', 'Bookshop', 'Pub', 'Gym', 'Hotel', 'Dentist', 'Hair salon']) expect(of(shop)).not.toContain('home')
    expect(of('Retail bakery')).toEqual(['leased', 'owned', 'several', 'market'])
    for (const visits of ['Plumber', 'Cleaner', 'Mobile hairdresser', 'Dog walker', 'Accountant']) expect(of(visits)).toEqual(expect.arrayContaining(['clients', 'home']))
    expect(of('Software developer')).not.toContain('market')
    expect(of('Food truck')[0]).toBe('market')
    expect(placesFor('own:sock puppets')).toHaveLength(6)
    expect(TRADES.every(t => placesFor(t.id).length > 2)).toBe(true)
    expect([leasedLabel('retail'), leasedLabel('plumber')]).toEqual(['One leased shop', 'One leased place'])
  })
})

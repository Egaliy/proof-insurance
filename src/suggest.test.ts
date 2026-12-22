import { describe, expect, it } from 'vitest'
import { TRADES, findTrades, tradeOf } from './trades'
import { addresses, emailTypo, emails, formatPostcode, nameCase, postcodeRest, towns } from './suggest'

describe('suggestions', () => {
  it('formats postcodes', () => {
    expect(['bs14qa', 'BS1 4QA', 'sw1a1aa', 'm11ae', 'bs1'].map(formatPostcode)).toEqual(['BS1 4QA', 'BS1 4QA', 'SW1A 1AA', 'M1 1AE', 'BS1'])
  })
  it('keeps wrong characters out of a postcode', () => {
    expect(['1', 'BSX', 'bs1!4', 'BS1 4QA99', '£$%'].map(formatPostcode)).toEqual(['', 'BS', 'BS14', 'BS1 4QA', ''])
  })
  it('offers full addresses for anything typed', () => {
    expect(addresses('', '')[0]).toEqual({ street: '24 Willow Lane', town: 'Bristol', postcode: 'BS1 4QA' })
    expect(addresses('24 wil', '')[0].postcode).toBe('BS1 4QA')
    expect(addresses('12 hi', '').every(a => a.street === '12 High Street')).toBe(true)
    expect(addresses('12 high street le', '').map(a => a.town)).toEqual(['Leeds', 'Leicester'])
    expect(addresses('7 station', 'York')[0]).toMatchObject({ street: '7 Station Road', town: 'York', postcode: expect.stringMatching(/^YO1 \d[A-Z]{2}$/) })
    expect(addresses('zzz', '')).toEqual([])
  })
  it('knows hundreds of businesses and forgives typing mistakes', () => {
    expect(TRADES.length).toBeGreaterThan(500)
    expect(new Set(TRADES.map(t => t.id)).size).toBe(TRADES.length)
    const first = (q: string) => findTrades(q)[0]?.label
    expect(['bakery', 'bakry', 'cake', 'bees', 'cafe', 'undertaker', 'lighthouse', 'plumer', 'dog gro'].map(first)).toEqual(['Retail bakery', 'Retail bakery', 'Retail bakery', 'Honey producer', 'Café', 'Funeral director', 'Lighthouse keeper', 'Plumber', 'Dog groomer'])
    expect(findTrades('qqqq')).toEqual([])
    expect(tradeOf('own:sock puppets')?.label).toBe('Sock puppets')
  })
  it('shows the rest of the postcode', () => {
    expect(['', 'B', 'BS1', 'BS1 4', 'BS1 4QA'].map(v => postcodeRest(v, 'bristol'))).toEqual(['BS0 0AA', '0 0AA', ' 0AA', 'AA', ''])
    expect(postcodeRest('', 'Nowhere')).toBe('AA0 0AA')
  })
  it('offers towns by letters or by postcode', () => {
    expect(towns('bri', '').map(t => t.town)).toEqual(['Brighton', 'Bristol'])
    expect(towns('', 'BS1 4QA').map(t => t.town)).toEqual(['Bristol'])
    expect(towns('Bristol', '')).toEqual([])
    expect(towns('', '')).toHaveLength(10)
  })
  it('finishes emails and catches typos', () => {
    expect(emails('alex')[0]).toBe('alex@gmail.com')
    expect(emails('alex@y')).toEqual(['alex@yahoo.com'])
    expect(emails('alex@gmail.com')).toEqual([])
    expect(['a@gmial.com', 'a@gmal.com', 'a@yahooo.com', 'a@willowbakery.example', 'a@gmail.com'].map(emailTypo)).toEqual(['a@gmail.com', 'a@gmail.com', 'a@yahoo.com', null, null])
  })
  it('capitalises names only when typed in small letters', () => {
    expect(['alex morgan', "sean o'neil", 'Ana de Souza'].map(nameCase)).toEqual(['Alex Morgan', "Sean O'Neil", 'Ana de Souza'])
  })
})

import { describe, expect, it } from 'vitest'
import { emailTypo, emails, formatPostcode, nameCase, postcodeRest, towns } from './suggest'

describe('suggestions', () => {
  it('formats postcodes', () => {
    expect(['bs14qa', 'BS1 4QA', 'sw1a1aa', 'm11ae', 'bs1'].map(formatPostcode)).toEqual(['BS1 4QA', 'BS1 4QA', 'SW1A 1AA', 'M1 1AE', 'BS1'])
  })
  it('shows the rest of the postcode', () => {
    expect(['', 'B', 'BS1', 'BS1 4', 'BS1 4QA'].map(v => postcodeRest(v, 'bristol'))).toEqual(['BS1 2CD', '1 2CD', ' 2CD', 'CD', ''])
    expect(postcodeRest('', 'Nowhere')).toBe('AB1 2CD')
  })
  it('offers towns by letters or by postcode', () => {
    expect(towns('bri', '').map(t => t.town)).toEqual(['Brighton', 'Bristol'])
    expect(towns('', 'BS1 4QA').map(t => t.town)).toEqual(['Bristol'])
    expect(towns('Bristol', '')).toEqual([])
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

import { expect, test } from 'vitest'
import { SAMPLE, problemsIn } from './answers'

test('a long email is not cut, it is refused', () => {
  const long = `${'a'.repeat(250)}@shop.example.org`
  expect(problemsIn('details', { ...SAMPLE, email: long }).email?.text).toBe('Use 254 characters or fewer. You have 267.')
  expect(problemsIn('details', { ...SAMPLE, email: `${'a'.repeat(100)}@shop.example.org` }).email).toBeUndefined()
})
test('a long business name says how long it may be', () => {
  expect(problemsIn('details', { ...SAMPLE, businessName: 'W'.repeat(101) }).businessName?.text).toBe('Use 100 characters or fewer. You have 101.')
  expect(problemsIn('details', { ...SAMPLE, businessName: 'W'.repeat(100) }).businessName).toBeUndefined()
})

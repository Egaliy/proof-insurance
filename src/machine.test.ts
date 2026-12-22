import { describe, expect, it } from 'vitest'
import { SAMPLE, problemsIn } from './answers'
import { TEST_CARD, allowed, currentQuote, initial, isAccepted, isStale, nextUnfinished, parse, reducer, resume, serialise, type Action, type State } from './machine'

const run = (s: State, ...as: Action[]) => as.reduce(reducer, s)
const settle = (s: State) => reducer(s, { type: 'settled', key: s.request!.key })
const ready = run(initial, { type: 'answer', patch: SAMPLE },
  ...(['activity', 'details', 'cover', 'questions'] as const).map(step => ({ type: 'submitStep', step }) as Action))
const quoted = settle(run(ready, { type: 'requestQuote' }))
const editTo = (s: State, employees: string) => run(s, { type: 'openEdit', section: 'employees' }, { type: 'answer', patch: { employees } }, { type: 'saveEdit' })
const corrected = settle(editTo(quoted, '4'))
const atCheckout = run(corrected, { type: 'accept' }, { type: 'card', patch: TEST_CARD })

describe('employee count', () => {
  const check = (employees: string) => problemsIn('questions', { ...SAMPLE, employees }).employees
  it.each(['', ' ', '-2', '−2', '2.5', '2,5', '.5', 'two', '1e1', '--2'])('rejects %j', v => expect(check(v)?.kind).toBe('error'))
  it.each(['0', '1', '3', '5', '1,000'])('has no price for %j', v => expect(check(v)?.kind).toBe('limit'))
  it.each(['2', '4', ' 4 '])('accepts %j', v => expect(check(v)).toBeUndefined())
})

describe('quoting', () => {
  it('goes from answers to £65', () => {
    expect(ready.screen).toBe('check')
    expect(currentQuote(quoted)).toMatchObject({ employees: 2, monthly: 65 })
    expect(quoted.screen).toBe('quote')
  })
  it('makes one quote however often it is sent', () => {
    const s = run(ready, { type: 'requestQuote' }, { type: 'requestQuote' })
    const once = settle(s)
    expect(reducer(once, { type: 'settled', key: s.request!.key })).toBe(once)
    expect(run(once, { type: 'requestQuote' }).quotes).toHaveLength(1)
  })
  it('keeps answers on failure and shows no price until a retry works', () => {
    const failed = settle(run(ready, { type: 'failNext', kind: 'quote', on: true }, { type: 'requestQuote' }))
    expect(failed).toMatchObject({ failed: 'quote', quotes: [], answers: ready.answers })
    expect(settle(run(failed, { type: 'requestQuote' })).quotes).toHaveLength(1)
  })
  it('opens a draft saved before the products question was removed', () => {
    const old = JSON.parse(serialise(quoted)); old.answers.products = ['bread']
    const s = parse(JSON.stringify(old))!
    expect(s.answers).toEqual(quoted.answers)
    expect(currentQuote(s)).toMatchObject({ monthly: 65 })
  })
  it('resumes at the next unfinished step, even after going back', () => {
    const s = run(initial, { type: 'answer', patch: { trade: 'retail' } }, { type: 'submitStep', step: 'activity' }, { type: 'go', screen: 'activity' })
    expect(resume(parse(serialise(s))!).screen).toBe('details')
    expect(nextUnfinished(ready)).toBe('check')
  })
})

describe('correcting', () => {
  it('goes from £65 to £82 and keeps the other answers', () => {
    expect(currentQuote(corrected)).toMatchObject({ employees: 4, monthly: 82 })
    expect(corrected.answers).toEqual({ ...quoted.answers, employees: '4' })
    expect(corrected.previousId).toBe('Q1')
  })
  it('cancel changes nothing', () => {
    const s = run(quoted, { type: 'openEdit', section: 'employees' }, { type: 'answer', patch: { employees: '4' } }, { type: 'cancelEdit' })
    expect(s).toEqual(quoted)
  })
  it('failure keeps the new count and blocks checkout', () => {
    const s = settle(editTo(run(quoted, { type: 'failNext', kind: 'recalc', on: true }), '4'))
    expect(s.answers.employees).toBe('4')
    expect(isStale(s)).toBe(true)
    expect(run(s, { type: 'accept' }).screen).toBe('quote')
    expect(allowed(s, 'accept')).toBe('quote')
    expect(allowed(s, 'checkout')).toBe('quote')
    expect(currentQuote(settle(run(s, { type: 'saveEdit' })))!.monthly).toBe(82)
  })
  it('a later edit cancels acceptance', () => {
    expect(isAccepted(atCheckout)).toBe(true)
    const s = settle(editTo(atCheckout, '2'))
    expect(isAccepted(s)).toBe(false)
    expect(run(s, { type: 'pay' }).request).toBeNull()
    const back = settle(editTo(s, '4'))
    expect(isAccepted(back)).toBe(false)
    expect(back.quotes).toHaveLength(2)
  })
})

describe('paying', () => {
  it('charges once and issues one policy', () => {
    const s = settle(run(atCheckout, { type: 'pay' }, { type: 'pay' }))
    expect(s.charges).toEqual([{ key: 'Q2', amount: 82 }])
    expect(s.policy).toMatchObject({ employees: 4, monthly: 82, cardEnding: '4242' })
    expect(run(s, { type: 'pay' }, { type: 'openEdit', section: 'employees' })).toEqual(s)
    expect(allowed(s, 'checkout')).toBe('done')
  })
  it('failure keeps the quote and card, and a retry charges once', () => {
    const s = settle(run(atCheckout, { type: 'failNext', kind: 'payment', on: true }, { type: 'pay' }))
    expect(s).toMatchObject({ failed: 'payment', charges: [], policy: null, card: TEST_CARD })
    expect(isAccepted(s)).toBe(true)
    expect(settle(run(s, { type: 'pay' })).charges).toHaveLength(1)
  })
  it('never saves a card that is not the test card', () => {
    const s = run(atCheckout, { type: 'card', patch: { number: '5555 5555 5555 4444' } })
    expect(serialise(s)).not.toContain('5555')
  })
})

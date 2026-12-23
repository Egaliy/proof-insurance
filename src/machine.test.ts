import { TRADES } from './trades'
import { describe, expect, it } from 'vitest'
import { SAMPLE, STEP_FIELDS, exampleFor, coverDates, isoOf, problemsIn, withStart, priceFor, referenceOf } from './answers'
import { maskDate } from './dates'
import { addsUp } from './pay'
import { TEST_CARD, allowed, currentQuote, initial, isAccepted, isStale, nextUnfinished, parse, reducer, resume, serialise, type Action, type State } from './machine'

const run = (s: State, ...as: Action[]) => as.reduce(reducer, s)
const settle = (s: State) => reducer(s, { type: 'settled', key: s.request!.key })
const ready = run(initial, { type: 'answer', patch: SAMPLE },
  ...(['details', 'cover'] as const).map(step => ({ type: 'submitStep', step }) as Action))
const get: Action = { type: 'submitStep', step: 'questions' }, ask: Action = { type: 'requestQuote' }
const quoted = settle(run(ready, get, ask))
const any: Action = { type: 'anyTeam', on: true }
const editTo = (s: State, employees: string) => run(s, { type: 'openEdit', row: 'employees' }, { type: 'answer', patch: { employees } }, { type: 'saveEdit' })
const corrected = settle(editTo(quoted, '4'))
const atCheckout = run(corrected, { type: 'accept' }, { type: 'card', patch: TEST_CARD })

describe('employee count', () => {
  const check = (employees: string) => problemsIn('questions', { ...SAMPLE, employees }).employees
  it.each(['', ' ', '-2', '−2', '2.5', '2,5', '.5', 'two', '1e1', '--2'])('rejects %j', v => expect(check(v)?.kind).toBe('error'))
  it.each(['2', '4', ' 4 '])('has a price for %j', v => expect(check(v)).toBeUndefined())
  it.each(['0', '1', '3', '1,000'])('has a price for %j only when the switch is on', v => {
    expect(check(v)?.kind).toBe('error')
    expect(problemsIn('questions', { ...SAMPLE, employees: v }, true)).toEqual({})
    expect(editTo(quoted, v)).toMatchObject({ screen: 'edit', request: null })
    expect(editTo(run(quoted, any), v)).toMatchObject({ request: { kind: 'recalc' } })
  })
  it('keeps the two given prices and puts the rest on the line between them', () => {
    expect([2, 4].map(priceFor)).toEqual([65, 82])
    expect([0, 1, 3, 10].map(priceFor)).toEqual([48, 57, 74, 133])
    expect(currentQuote(settle(editTo(run(quoted, any), '1,000')))).toMatchObject({ employees: 1000, monthly: 8548 })
  })
})

describe('the switch for any team size', () => {
  const big = settle(editTo(run(quoted, any), '20')), off: Action = { type: 'anyTeam', on: false }
  it('asks for the count again when its price is no longer there', () => {
    const s = run(big, off)
    expect(s).toMatchObject({ screen: 'questions', quoteId: null, acceptedId: null, anyTeam: false })
    expect(run(s, get)).toMatchObject({ request: null })
    expect(currentQuote(settle(run(s, { type: 'answer', patch: { employees: '4' } }, get, ask)))).toMatchObject({ monthly: 82 })
  })
  it('leaves a price for 2 or 4 alone, and stays set after a reset', () => {
    expect(run(corrected, any, off)).toEqual(corrected)
    expect(run(corrected, any, { type: 'reset' }).anyTeam).toBe(true)
  })
  it('is off until somebody turns it on', () => {
    const old = JSON.parse(serialise(corrected)); delete old.anyTeam
    expect(corrected.anyTeam).toBe(false)
    expect(parse(JSON.stringify(old))!.anyTeam).toBe(false)
  })
})

describe('answers that depend on each other', () => {
  it('asks where a new kind of business works when the old place does not fit', () => {
    const from = run(quoted, { type: 'openEdit', row: 'trade' }, { type: 'answer', patch: { trade: 'accountant' } }, { type: 'saveEdit' })
    expect(from.screen === 'quote' || from.editing === 'premises').toBe(true)
    const market = settle(run(quoted, { type: 'openEdit', row: 'premises' }, { type: 'answer', patch: { premises: 'market' } }, { type: 'saveEdit' }))
    const s = run(market, { type: 'openEdit', row: 'trade' }, { type: 'answer', patch: { trade: 'restaurant' } }, { type: 'saveEdit' })
    expect(s).toMatchObject({ screen: 'edit', editing: 'premises', draft: { trade: 'restaurant', premises: '' }, answers: { trade: 'retail' } })
    expect(run(s, { type: 'cancelEdit' }).answers).toEqual(market.answers)
  })
  it('gives each business its own reference', () => {
    expect(['Willow Bakery', 'Bo', 'The Oak Studio', '42'].map(businessName => referenceOf({ ...SAMPLE, businessName }))).toEqual(['DEMO-WB-001', 'DEMO-BO-001', 'DEMO-TO-001', 'DEMO-PR-001'])
  })
  it('asks a new business for the turnover it expects', () => expect(problemsIn('questions', { ...SAMPLE, turnover: '0' }).turnover?.text).toContain('expect'))
})

describe('quoting', () => {
  it('goes from answers to £65', () => {
    expect(ready.screen).toBe('questions')
    expect(run(ready, get)).toMatchObject({ screen: 'check', request: null })
    expect(run(ready, get, ask)).toMatchObject({ screen: 'rating', request: { kind: 'quote' } })
    expect(currentQuote(quoted)).toMatchObject({ employees: 2, monthly: 65 })
    expect(quoted.screen).toBe('quote')
  })
  it('stops to check first, comes back there after one change, and asks again when a change opens a question', () => {
    const check = run(ready, get)
    expect(run(check, { type: 'go', screen: 'cover' }, { type: 'answer', patch: { equipmentAmount: '20,000' } }, { type: 'saveEdit' })).toMatchObject({ screen: 'check', answers: { equipmentAmount: '20,000' } })
    expect(run(quoted, { type: 'go', screen: 'check' }).screen).toBe('quote')
  })
  it('goes straight to the price on the short way', () => {
    const short = { ...ready, short: true }
    expect(run(short, get)).toMatchObject({ screen: 'rating', request: { kind: 'quote' } })
    expect(run(short, { type: 'go', screen: 'check' }).screen).toBe('questions')
  })
  it('makes one quote however often it is sent', () => {
    const s = run(ready, get, ask, { type: 'requestQuote' })
    const once = settle(s)
    expect(reducer(once, { type: 'settled', key: s.request!.key })).toBe(once)
    expect(run(once, { type: 'requestQuote' }).quotes).toHaveLength(1)
  })
  it('keeps answers on failure and shows no price until a retry works', () => {
    const failed = settle(run(ready, { type: 'failNext', kind: 'quote', on: true }, get, ask))
    expect(failed).toMatchObject({ failed: 'quote', quotes: [], answers: ready.answers })
    expect(settle(run(failed, { type: 'requestQuote' })).quotes).toHaveLength(1)
  })
  it('opens a draft saved before the products question was removed', () => {
    const old = JSON.parse(serialise(quoted)); old.answers.products = ['bread']
    const s = parse(JSON.stringify(old))!
    expect(s.answers).toEqual(quoted.answers)
    expect(currentQuote(s)).toMatchObject({ monthly: 65 })
  })
  it('prices any business and any team, and never a broken count', () => {
    const other = run(ready, { type: 'answer', patch: { trade: 'florist', equipment: false, premises: 'home', claims: 'some', employees: '4' } })
    expect(currentQuote(settle(run(other, get, ask)))).toMatchObject({ monthly: 82 })
    const broken = run(ready, { type: 'answer', patch: { employees: '2.5' } }, get)
    expect(broken).toMatchObject({ screen: 'questions', request: null, quotes: [], answers: { employees: '2.5' } })
  })
  it('fills in an example for every trade and keeps the trade', () => {
    for (const t of TRADES) {
      const a = exampleFor(t.id)
      expect(a.trade).toBe(t.id)
      for (const step of ['details', 'cover', 'questions'] as const) expect([t.id, problemsIn(step, a), STEP_FIELDS[step].every(f => a[f] !== '')]).toEqual([t.id, {}, true])
      if (t.id !== 'retail') expect(a.businessName + a.email).not.toMatch(/baker/i)
    }
  })
  it('never answers for the owner, only the start date is there', () => {
    const s = run(initial, { type: 'answer', patch: { ...SAMPLE, liability: false, equipment: false, premises: '', turnover: '', employees: '', tradingSince: '', claims: '', startDate: '' } }, { type: 'submitStep', step: 'details' })
    expect(s.answers).toMatchObject({ liability: false, equipment: false, premises: '', turnover: '', employees: '', tradingSince: '', claims: '' })
    expect(s.answers).toEqual(withStart(s.answers))
  })
  it('an edit with a broken count leaves the quote alone', () => {
    expect(editTo(quoted, '-7')).toMatchObject({ screen: 'edit', answers: { employees: '2' }, request: null })
  })
  it('opens a draft from when the first two steps were separate', () => {
    const old = { ...run(initial, { type: 'answer', patch: { trade: 'retail' } }), screen: 'activity', submitted: ['activity'], answers: { ...SAMPLE, premises: 'other' } }
    expect(resume(parse(JSON.stringify(old))!)).toMatchObject({ screen: 'details', submitted: [], answers: { premises: '' } })
  })
  it('opens a draft from when check and accept were pages of their own', () => {
    expect(resume(parse(JSON.stringify({ ...ready, submitted: ['details', 'cover', 'questions'], screen: 'check' }))!).screen).toBe('check')
    expect(resume(parse(JSON.stringify({ ...ready, submitted: ['details', 'cover', 'questions'], screen: 'noprice' }))!).screen).toBe('check')
    expect(resume(parse(JSON.stringify({ ...quoted, screen: 'accept' }))!).screen).toBe('quote')
    expect(parse(JSON.stringify({ ...quoted, screen: 'edit', draft: SAMPLE, editing: 'questions' }))!.editing).toBe('employees')
  })
  it('works out dates', () => {
    expect(coverDates(SAMPLE)).toBe('7 December 2026 to 6 December 2027')
    expect(coverDates({ ...SAMPLE, startDate: '2027-01-01' })).toBe('1 January 2027 to 31 December 2027')
    expect([isoOf('31 / 02 / 2027'), isoOf('14 / 12 / 2026'), isoOf('14 / 12')]).toEqual([null, '2026-12-14', null])
    const date = (startDate: string) => problemsIn('questions', { ...SAMPLE, startDate }).startDate?.text
    expect([date('2026-12-06'), date('2028-01-01'), date('31 / 02 / 2027'), date('14 / 1')].every(Boolean)).toBe(true)
    expect(date('2027-03-01')).toBeUndefined()
    let v = ''; for (const c of '7122026') v = maskDate(v + c, v)
    expect(v).toBe('07 / 12 / 2026')
    expect([maskDate('1/2/2027'), maskDate('07 / ', '07 / 1')]).toEqual(['01 / 02 / 2027', '07'])
  })
  it('resumes at the next unfinished step, even after going back', () => {
    const s = run(initial, { type: 'answer', patch: SAMPLE }, { type: 'submitStep', step: 'details' }, { type: 'go', screen: 'details' })
    expect(resume(parse(serialise(s))!).screen).toBe('cover')
    expect(nextUnfinished(ready)).toBe('questions')
    expect(nextUnfinished(quoted)).toBeNull()
  })
})

describe('correcting', () => {
  it('goes from £65 to £82 and keeps the other answers', () => {
    expect(currentQuote(corrected)).toMatchObject({ employees: 4, monthly: 82 })
    expect(corrected.answers).toEqual({ ...quoted.answers, employees: '4' })
    expect(corrected.previousId).toBe('Q1')
  })
  it('works the new price out on the price page', () => expect(editTo(quoted, '4')).toMatchObject({ screen: 'quote', request: { kind: 'recalc' }, acceptedId: null }))
  it('cancel changes nothing', () => {
    const s = run(quoted, { type: 'openEdit', row: 'employees' }, { type: 'answer', patch: { employees: '4' } }, { type: 'cancelEdit' })
    expect(s).toEqual(quoted)
  })
  it('any step can be opened from the price, and changed answers wait for saving', () => {
    const s = run(quoted, { type: 'go', screen: 'questions' }, { type: 'answer', patch: { employees: '4' } }, { type: 'go', screen: 'details' }, { type: 'answer', patch: { businessName: 'Oak' } })
    expect(s).toMatchObject({ screen: 'details', answers: { employees: '2', businessName: SAMPLE.businessName }, draft: { employees: '4', businessName: 'Oak' } })
    const saved = settle(run(s, { type: 'saveEdit' }))
    expect(currentQuote(saved)).toMatchObject({ monthly: 82 })
    expect(saved.answers.businessName).toBe('Oak')
    expect(run(quoted, { type: 'go', screen: 'cover' }, { type: 'saveEdit' })).toEqual(quoted)
  })
  it('starting again clears everything but the failure switches', () => {
    const s = run(quoted, { type: 'failNext', kind: 'payment', on: true }, { type: 'reset' })
    expect(s).toMatchObject({ quotes: [], quoteId: null, failNext: { quote: false, recalc: false, payment: true } })
  })
  it('failure keeps the new count and blocks checkout', () => {
    const s = settle(editTo(run(quoted, { type: 'failNext', kind: 'recalc', on: true }), '4'))
    expect(s.answers.employees).toBe('4')
    expect(isStale(s)).toBe(true)
    expect(run(s, { type: 'accept' }).screen).toBe('quote')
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
    expect(run(s, { type: 'pay' }, { type: 'openEdit', row: 'employees' })).toEqual(s)
    expect(allowed(s, 'checkout')).toBe('done')
  })
  it.each([['4000 0000 0000 0002', '123', 'refused'], ['4000 0000 0000 9995', '123', 'funds'], ['4000 0000 0000 0069', '123', 'expired'], ['4242 4242 4242 4242', '321', 'code'], ['5555 5555 5555 4444', '123', 'unknown']])('%s with %s is not charged: %s', (number, cvc, refusal) => {
    const s = settle(run(atCheckout, { type: 'card', patch: { number, cvc } }, { type: 'pay' }))
    expect(s).toMatchObject({ failed: 'payment', refusal, charges: [], policy: null, screen: 'checkout' })
    expect(isAccepted(s)).toBe(true)
    const paid = settle(run(s, { type: 'card', patch: TEST_CARD }, { type: 'pay' }))
    expect(paid).toMatchObject({ failed: null, refusal: null, screen: 'done' }); expect(paid.charges).toHaveLength(1)
  })
  it('keeps no number that is not a test card', () => {
    expect(serialise(run(atCheckout, { type: 'card', patch: { number: '5555 5555 5555 4444' } }))).not.toContain('5555')
  })
  it('the check sum finds a mistyped digit', () => {
    expect(['4242 4242 4242 4242', '4000 0000 0000 9995', '5555 5555 5555 4444'].every(addsUp)).toBe(true)
    expect(['4242 4242 4242 4243', '4242 4242 4242 2442', '4000 0000 0000 9959'].some(addsUp)).toBe(false)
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

it('broken saved data never opens a page it cannot show', () => {
  const base = JSON.parse(serialise(initial))
  for (const bad of [{ screen: 'zzz' }, { screen: 'done', policy: null }, { screen: 'checkout', quoteId: null }, { screen: 'quote', quotes: [] }]) expect(parse(JSON.stringify({ ...base, ...bad }))?.screen).toBe('details')
  const odd = parse(JSON.stringify({ ...base, submitted: 5, card: null, answers: { ...base.answers, businessName: 5, employees: {} } }))
  expect(odd?.answers.businessName).toBe('')
  expect(odd?.submitted).toEqual([])
  expect(odd?.card.number).toBe('')
})

describe('changing finished answers before the price', () => {
  const checked = run(ready, get), name = (businessName: string): Action => ({ type: 'answer', patch: { businessName } }), open: Action = { type: 'go', screen: 'details' }
  it('keeps the old answers until they are saved', () => {
    expect(checked).toMatchObject({ screen: 'check', draft: null })
    const s = run(checked, open, name('Willow Bakery Ltd'))
    expect(s.answers).toEqual(checked.answers)
    for (const leave of [{ type: 'cancelEdit' }, { type: 'go', screen: 'check' }] as Action[]) expect(run(s, leave)).toMatchObject({ screen: 'check', draft: null, back: 'details', answers: checked.answers })
    expect(run(s, { type: 'saveEdit' })).toMatchObject({ screen: 'check', draft: null, back: 'details', answers: { businessName: 'Willow Bakery Ltd' } })
  })
  it('does not save an unfinished change', () => { const s = run(checked, open, name('')); expect(run(s, { type: 'saveEdit' })).toBe(s) })
  it('survives a reload half way', () => { const s = run(checked, open, name('New')); expect(resume(parse(serialise(s))!)).toMatchObject({ screen: 'details', draft: { businessName: 'New' }, answers: checked.answers }) })
  it('asks again where a new kind of business works', () => {
    const market = run(ready, { type: 'answer', patch: { premises: 'market' } }, get)
    const s = run(market, open, { type: 'answer', patch: { trade: 'restaurant' } }, { type: 'saveEdit' })
    expect(s).toMatchObject({ screen: 'questions', draft: { trade: 'restaurant', premises: '' }, answers: market.answers })
    expect(run(s, { type: 'cancelEdit' })).toMatchObject({ screen: 'check', answers: market.answers })
  })
})

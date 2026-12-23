// Every moment of the journey, made by the same steps a customer takes. Opening one puts it into this browser and shows the quote there.
import { SAMPLE, type Answers } from '../answers'
import { STORAGE_KEY, TEST_CARD, initial, reducer, serialise, type Action, type Card, type State } from '../machine'

const run = (s: State, ...a: Action[]) => a.reduce(reducer, s)
const settle = (s: State) => s.request ? reducer(s, { type: 'settled', key: s.request.key }) : s
const four: Partial<Answers> = { employees: '4' }

const ready = run(initial, { type: 'answer', patch: SAMPLE }, { type: 'submitStep', step: 'details' }, { type: 'submitStep', step: 'cover' }, { type: 'submitStep', step: 'questions' })
const asked = run(initial, { type: 'answer', patch: SAMPLE }, { type: 'submitStep', step: 'details' }, { type: 'answer', patch: SAMPLE }, { type: 'submitStep', step: 'cover' }, { type: 'submitStep', step: 'questions' }, { type: 'requestQuote' })
const priced = settle(asked)
const editing = run(priced, { type: 'openEdit', row: 'employees' }, { type: 'answer', patch: four })
const changing = run(editing, { type: 'saveEdit' })
const changed = settle(changing)
const paying = run(changed, { type: 'accept' })
const card = (c: Partial<Card>) => run(paying, { type: 'card', patch: { ...TEST_CARD, ...c } })
const fail = (s: State, kind: 'quote' | 'recalc' | 'payment') => reducer(s, { type: 'failNext', kind, on: true })
const paid = run(card({}), { type: 'pay' })
/** An accepted quote with a good test card, one press before the payment. */
export const READY_TO_PAY = card({})

export interface Scene { id: string; title: string; text: string; state: State; bad?: boolean }
export const SCENES: Scene[] = [
  { id: 'start', title: 'The first question', text: 'Press Enter with nothing typed. It tells you what is missing and stays calm about it.', state: initial },
  { id: 'check', title: 'One look before the price', text: 'Every answer on one page, and a way back into each part.', state: ready },
  { id: 'wait', title: 'Waiting for the price', text: 'One line draws an eight. That’s the whole loading screen.', state: asked },
  { id: 'quote-fails', title: 'The price doesn’t come', text: 'The eight stops halfway. Your answers stay, and one press tries again.', state: fail(asked, 'quote'), bad: true },
  { id: 'price', title: 'Your price, £65', text: 'The price, the cover and every answer behind it, on one page.', state: priced },
  { id: 'edit', title: 'Two people become four', text: 'Nothing changes until you save. Press Cancel and the £65 is still yours.', state: editing },
  { id: 'update-fails', title: 'The new price doesn’t come', text: 'The old price is marked as out of date, and nobody can pay it by accident.', state: fail(changing, 'recalc'), bad: true },
  { id: 'changed', title: 'Why it is £82 now', text: 'The old price, the new price, the £17 between them and the one reason for it.', state: changed },
  { id: 'refused', title: 'The bank says no', text: 'The card shakes its head. You haven’t been charged, and your quote is still accepted.', state: run(card({ number: '4000 0000 0000 0002' }), { type: 'pay' }), bad: true },
  { id: 'code', title: 'The wrong security code', text: 'One press takes you to the three digits that are wrong.', state: run(card({ cvc: '321' }), { type: 'pay' }), bad: true },
  { id: 'our-fault', title: 'Something breaks on our side', text: 'We say it was us. The card details stay, so trying again is one press.', state: run(fail(card({}), 'payment'), { type: 'pay' }), bad: true },
  { id: 'closing', title: 'You reload while paying', text: 'Reload as often as you like. It’s still one payment and one policy.', state: paid },
  { id: 'done', title: 'Covered', text: 'The policy, the receipt and a reference to copy.', state: settle(paid) },
]

export function put(s: Scene) {
  try { localStorage.setItem(STORAGE_KEY, serialise(s.state)) } catch { /* private mode: the quote opens from its start */ }
}

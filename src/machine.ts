// The whole journey as one explicit state machine. The reducer is pure:
// timers and storage live outside it, so every rule here can be tested.
import { placesFor, type Premises } from './work'
import { EMPTY, FORM_STEPS, isGiven, priceFor, wholeNumber, ROWS, allComplete, isComplete, PREMISES, tidy, withStart, type Answers, type FormStep, type Row } from './answers'

/** Two ways through. The usual one stops to check the answers before the price. The short one, opened with ?short, shows them next to the price only. */
export const SHORT = typeof location !== 'undefined' && new URLSearchParams(location.search).has('short')

export type Screen = FormStep | 'check' | 'rating' | 'quote' | 'edit' | 'checkout' | 'done'
export type RequestKind = 'quote' | 'recalc' | 'payment'

export interface Quote { id: string; key: string; employees: number; monthly: number }
export interface Card { name: string; number: string; expiry: string; cvc: string }
export interface Policy { quoteId: string; paid: number; cardEnding: string; employees: number; monthly: number }

export interface State {
  version: 1
  screen: Screen
  short: boolean
  /** Form steps the visitor has pressed Continue on. */
  submitted: FormStep[]
  answers: Answers
  /** A separate copy while changing finished answers, from the check or with a price. Cancel simply drops it. */
  draft: Answers | null
  /** The part the visitor has just come back from. The check opens there. */
  back: FormStep | null
  /** The line that is open on the price page. */
  editing: Row | null
  quotes: Quote[]
  quoteId: string | null
  /** The quote shown before the latest recalculation, for the comparison. */
  previousId: string | null
  acceptedId: string | null
  card: Card
  request: { kind: RequestKind; key: string } | null
  failed: RequestKind | null
  refusal: Refusal | null
  /** One entry per completed charge. The key stops a second one. */
  charges: { key: string; amount: number }[]
  policy: Policy | null
  /** Reviewer switches. Each fails one attempt, then turns itself off. */
  failNext: Record<RequestKind, boolean>
  /** A price for every team size. Reviewers can switch it off, then there are only the two given prices, for 2 and 4. */
  anyTeam: boolean
}

export const TEST_CARD: Card = { name: 'Alex Morgan', number: '4242 4242 4242 4242', expiry: '12 / 30', cvc: '123' }
/** Published test numbers. The first one pays, each other one is refused in its own way. */
export const TEST_NUMBERS: Record<string, Refusal | 'pays'> = { '4242424242424242': 'pays', '4000000000000002': 'refused', '4000000000009995': 'funds', '4000000000000069': 'expired' }
/** Why a payment did not go through. `system` is a fault on our side, the rest is what the bank says. */
export type Refusal = 'system' | 'refused' | 'funds' | 'expired' | 'code' | 'unknown'
const digits = (v: string) => v.replace(/\D/g, '')
/** The answer of the pretend bank. */
export function bankSays(c: Card): Refusal | null {
  const known = TEST_NUMBERS[digits(c.number)]
  if (!known) return 'unknown'
  if (known !== 'pays') return known
  return digits(c.cvc) === TEST_CARD.cvc ? null : 'code'
}
const NO_CARD: Card = { name: '', number: '', expiry: '', cvc: '' }

export const initial: State = {
  version: 1, screen: 'details', short: SHORT, submitted: [], answers: EMPTY,
  draft: null, back: null, editing: null, quotes: [], quoteId: null, previousId: null, acceptedId: null,
  card: NO_CARD, request: null, failed: null, refusal: null, charges: [], policy: null,
  failNext: { quote: false, recalc: false, payment: false }, anyTeam: false,
}

export type Action =
  | { type: 'answer'; patch: Partial<Answers> }
  | { type: 'submitStep'; step: FormStep }
  | { type: 'go'; screen: Screen }
  | { type: 'requestQuote' }
  | { type: 'settled'; key: string }
  | { type: 'openEdit'; row: Row }
  | { type: 'cancelEdit' }
  | { type: 'saveEdit' }
  | { type: 'accept' }
  | { type: 'card'; patch: Partial<Card> }
  | { type: 'pay' }
  | { type: 'failNext'; kind: RequestKind; on: boolean }
  | { type: 'anyTeam'; on: boolean }
  | { type: 'reset' }
  | { type: 'hydrate'; state: State }

export const keyOf = (a: Answers) => JSON.stringify(tidy(a))
export const currentQuote = (s: State) => s.quotes.find(q => q.id === s.quoteId) ?? null
export const previousQuote = (s: State) => s.quotes.find(q => q.id === s.previousId) ?? null
/** What a quote covers, to tell whether only the price has changed. */
export const coverOf = (q: Quote) => { const { liability, equipment, equipmentAmount } = JSON.parse(q.key) as Answers; return `${liability} ${equipment} ${equipment && equipmentAmount}` }
/** A price is only current while it matches the saved answers exactly. */
export const isStale = (s: State) => { const q = currentQuote(s); return !!q && q.key !== keyOf(s.answers) }
export const isAccepted = (s: State) => !!s.quoteId && s.acceptedId === s.quoteId && !isStale(s)

/** The first step that still needs the visitor, or null when everything is there. */
export const nextUnfinished = (s: State): FormStep | null => FORM_STEPS.find(f => !s.submitted.includes(f) || !isComplete(f, s.answers, s.anyTeam)) ?? null

/** Where a finished questionnaire waits for its price. */
export const beforePrice = (s: State): Screen => s.short ? 'questions' : 'check'

/** A new kind of business may not work where the old one did. Then that question is asked again. */
const fitting = (s: State, a: Answers): Answers =>
  s.screen === 'details' && !s.draft && a.trade && a.trade !== s.answers.trade && a.premises && !placesFor(a.trade).includes(a.premises) ? { ...a, premises: '' } : a

const isForm = (x: Screen): x is FormStep => (FORM_STEPS as Screen[]).includes(x)

/** Where the visitor may actually land when they ask for a screen, for example with the browser back button. */
export function allowed(s: State, target: Screen): Screen {
  if (s.policy) return 'done'
  if (s.request) return s.screen
  if (currentQuote(s)) {
    if (target === 'edit' || isForm(target)) return target
    if (target === 'checkout') return isAccepted(s) ? 'checkout' : 'quote'
    return 'quote'
  }
  const next = nextUnfinished(s)
  return isForm(target) && (!next || FORM_STEPS.indexOf(target) <= FORM_STEPS.indexOf(next)) ? target : next ?? beforePrice(s)
}

export function reducer(s: State, a: Action): State {
  // The switches are set up for the next run, so starting again keeps them.
  if (a.type === 'reset') return { ...initial, failNext: s.failNext, anyTeam: s.anyTeam }
  if (a.type === 'hydrate') return a.state
  if (a.type === 'failNext') return { ...s, failNext: { ...s.failNext, [a.kind]: a.on } }
  if (a.type === 'settled') return settle(s, a.key)
  // While a request is running, or after the purchase, nothing else may change.
  if (s.request || s.policy) return s
  if (a.type === 'anyTeam') {
    const given = (n: string | number) => isGiven(wholeNumber(String(n)) ?? -1), quote = currentQuote(s)
    // A price for another team size cannot stay when only two are left. The count is asked again.
    if (!a.on && quote && !(given(quote.employees) && given(s.answers.employees)))
      return { ...s, anyTeam: false, screen: 'questions', quoteId: null, previousId: null, acceptedId: null, draft: null, editing: null, failed: null, refusal: null }
    const next = { ...s, anyTeam: a.on }
    return next.screen === 'check' ? { ...next, screen: nextUnfinished(next) ?? 'check' } : next
  }

  switch (a.type) {
    case 'answer':
      return s.draft
        ? { ...s, draft: { ...s.draft, ...a.patch } }
        : currentQuote(s) ? s : { ...s, answers: fitting(s, { ...s.answers, ...a.patch }), failed: null }

    case 'submitStep': {
      if (currentQuote(s) || s.draft || !isComplete(a.step, s.answers, s.anyTeam)) return s
      const next: State = {
        ...s, back: null, answers: a.step === 'details' ? withStart(tidy(s.answers)) : tidy(s.answers),
        submitted: s.submitted.includes(a.step) ? s.submitted : [...s.submitted, a.step],
      }
      const following = FORM_STEPS[FORM_STEPS.indexOf(a.step) + 1]
      if (s.short) return following ? { ...next, screen: following } : reducer(next, { type: 'requestQuote' })
      // Someone who came back to change one answer returns to the check, unless the change opened another question.
      return { ...next, screen: following && s.submitted.length < FORM_STEPS.length ? following : nextUnfinished(next) ?? 'check' }
    }

    case 'go': {
      const screen = allowed(s, a.screen)
      if (currentQuote(s) && (screen === 'edit' || isForm(screen)))
        return { ...s, screen, draft: s.draft ?? s.answers, editing: screen === 'edit' ? s.editing ?? 'employees' : null }
      // Finished answers are changed on a copy too. Leaving without saving, also with the browser button, keeps them as they were.
      if (!currentQuote(s) && !s.short && isForm(screen) && (s.draft || !nextUnfinished(s))) return { ...s, screen, draft: s.draft ?? s.answers, back: null, failed: null }
      return { ...s, screen, draft: null, editing: null, back: s.draft && screen === 'check' && isForm(s.screen) ? s.screen : null, failed: screen === 'quote' ? s.failed : null }
    }

    case 'requestQuote':
      if (currentQuote(s) || nextUnfinished(s)) return s
      return { ...s, screen: 'rating', failed: null, request: { kind: 'quote', key: keyOf(s.answers) } }

    case 'openEdit':
      if (!currentQuote(s)) return s
      return { ...s, screen: 'edit', draft: s.answers, editing: a.row }

    case 'cancelEdit':
      return currentQuote(s) ? { ...s, screen: 'quote', draft: null, editing: null } : s.draft ? reducer(s, { type: 'go', screen: 'check' }) : s

    case 'saveEdit': {
      // Also used to retry: after a failure there is no draft, only the saved answers.
      const answers = tidy(s.draft ?? s.answers)
      const quote = currentQuote(s)
      if (!(quote || s.draft) || !allComplete(answers, s.anyTeam)) return s
      // Another kind of business may not work from the old place. Then the visitor says where it does.
      if (answers.trade !== s.answers.trade && !placesFor(answers.trade).includes(answers.premises as Premises)) return { ...s, screen: quote ? 'edit' : 'questions', draft: { ...answers, premises: '' }, editing: quote ? 'premises' : null }
      if (!quote) return { ...s, answers, draft: null, screen: 'check', back: isForm(s.screen) ? s.screen : null }
      const base: State = { ...s, answers, draft: null, editing: null, failed: null }
      const key = keyOf(answers)
      if (key === quote.key) return { ...base, screen: 'quote' }
      // The price page stays: only the price on it is worked out again.
      return { ...base, screen: 'quote', acceptedId: null, request: { kind: 'recalc', key } }
    }

    case 'accept':
      return currentQuote(s) && !isStale(s) ? { ...s, draft: null, editing: null, acceptedId: s.quoteId, screen: 'checkout', card: { ...s.card, name: s.card.name || s.answers.contactName } } : s

    case 'card':
      // A changed card is a new try, so the old refusal is gone.
      return { ...s, card: { ...s.card, ...a.patch }, failed: s.failed === 'payment' ? null : s.failed, refusal: null }

    case 'pay':
      return isAccepted(s) ? { ...s, failed: null, refusal: null, request: { kind: 'payment', key: s.quoteId! } } : s
  }
}

/** The simulated server answering. `key` makes it safe to call twice. */
function settle(s: State, key: string): State {
  const r = s.request
  if (!r || r.key !== key) return s
  if (s.failNext[r.kind]) {
    return {
      ...s, request: null, failed: r.kind, refusal: r.kind === 'payment' ? 'system' : null, failNext: { ...s.failNext, [r.kind]: false },
      screen: r.kind === 'recalc' ? 'quote' : s.screen,
    }
  }
  if (r.kind === 'payment') {
    const refusal = bankSays(s.card)
    if (refusal) return { ...s, request: null, failed: 'payment', refusal }
    const q = currentQuote(s)!
    const charges = s.charges.some(c => c.key === key) ? s.charges : [...s.charges, { key, amount: q.monthly }]
    return {
      ...s, request: null, failed: null, charges, screen: 'done',
      policy: s.policy ?? { quoteId: q.id, paid: q.monthly, cardEnding: s.card.number.replace(/\D/g, '').slice(-4), employees: q.employees, monthly: q.monthly },
      card: NO_CARD,
    }
  }
  const employees = wholeNumber(s.answers.employees)!
  const known = s.quotes.find(q => q.key === key)
  const quote = known ?? { id: `Q${s.quotes.length + 1}`, key, employees, monthly: priceFor(employees) }
  return {
    ...s, request: null, failed: null, screen: 'quote', quoteId: quote.id,
    previousId: r.kind === 'recalc' ? s.quoteId : null,
    quotes: known ? s.quotes : [...s.quotes, quote],
  }
}

// ---- Saving in this browser ----

export const STORAGE_KEY = SHORT ? 'proof-demo-v3-short' : 'proof-demo-v3'

export function serialise(s: State): string {
  // Never keep anything that is not a published test card.
  const isTest = digits(s.card.number) in TEST_NUMBERS
  return JSON.stringify({ ...s, card: isTest ? s.card : { ...NO_CARD, name: s.card.name } })
}

/** Saved data can be old, cut short or edited by hand. Every answer keeps its own kind, or starts empty. */
function known(a: Partial<Answers>): Answers {
  const all = Object.fromEntries(Object.entries(EMPTY).map(([k, v]) => { const was = a[k as keyof Answers]; return [k, typeof was === typeof v && Array.isArray(was) === Array.isArray(v) ? was : v] })) as unknown as Answers
  return { ...all, premises: all.premises in PREMISES ? all.premises : '' }
}
/** Pages that are gone, and where their visitors belong now. */
const MOVED: Record<string, Screen> = { activity: 'details', ...(SHORT && { check: 'questions' as const }), noprice: 'questions', accept: 'quote' }
const SCREENS: Screen[] = [...FORM_STEPS, 'check', 'rating', 'quote', 'edit', 'checkout', 'done']
const isThing = (v: unknown): v is object => typeof v === 'object' && v !== null && !Array.isArray(v)

export function parse(raw: string | null): State | null {
  if (!raw) return null
  try {
    const s = JSON.parse(raw) as State
    if (s.version !== 1 || !isThing(s.answers) || !Array.isArray(s.quotes)) return null
    const screen = s.request?.kind === 'recalc' ? 'quote' : MOVED[s.screen] ?? s.screen
    const quote = s.quotes.find(q => q.id === s.quoteId)
    // A page that needs a quote or a policy cannot open without one.
    if (!SCREENS.includes(screen) || (screen === 'done' && !(s.policy && quote)) || ((screen === 'quote' || screen === 'edit' || screen === 'checkout') && !quote)) return { ...initial, answers: known(s.answers), anyTeam: s.anyTeam ?? false, screen: 'details' }
    return {
      ...initial, ...s, short: SHORT, anyTeam: s.anyTeam ?? false, screen,
      editing: s.editing && (s.editing in ROWS ? s.editing : 'employees'),
      submitted: Array.isArray(s.submitted) ? s.submitted.filter(x => FORM_STEPS.includes(x)) : [],
      answers: known(s.answers), draft: isThing(s.draft) ? known(s.draft) : null,
      card: { ...NO_CARD, ...s.card }, failNext: { ...initial.failNext, ...s.failNext }, charges: Array.isArray(s.charges) ? s.charges : [],
    }
  } catch { return null }
}

/** On return, an unfinished questionnaire opens at the next unfinished step. */
export function resume(s: State): State {
  if (s.request || s.policy || currentQuote(s) || (s.draft && isForm(s.screen))) return s
  if (s.screen === 'rating') return { ...s, screen: beforePrice(s), failed: null }
  return { ...s, screen: nextUnfinished(s) ?? beforePrice(s) }
}

export const hasProgress = (s: State) => JSON.stringify(s.answers) !== JSON.stringify(EMPTY)

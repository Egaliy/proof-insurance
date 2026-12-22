// The policy, next to the form. The eight on it draws itself as the questions are answered, and closes when there is a price.
import { FORM_STEPS, STEP_FIELDS, problemsIn, activityText, addressText, coverDates, people, TERMS, wholeNumber } from './answers'
import { currentQuote, isAccepted, isStale, type Screen, type State } from './machine'
import { Eight, Lines } from './look'

/** How much of the way to a price is done, from 0 to 1. */
export function shareDone(s: State) {
  if (currentQuote(s) || s.policy) return 1
  const step = FORM_STEPS.find(f => (f as Screen) === s.screen)
  if (!step) return .92
  const open = Object.keys(problemsIn(step, s.answers)).length, all = STEP_FIELDS[step].length
  return (FORM_STEPS.indexOf(step) + Math.max(0, 1 - open / all)) * .92 / FORM_STEPS.length
}

export function Policy({ state }: { state: State }) {
  const a = state.draft ?? state.answers, quote = currentQuote(state), stale = isStale(state)
  const paying = state.screen === 'checkout'
  const count = a.employees.trim(), n = wholeNumber(count)
  const changed = !!quote && n !== null && n !== quote.employees
  // Answers that are not in yet show as a quiet line, so the paper never jumps.
  const row = (name: string, value: string | false) => <div key={name} className={value ? '' : 'blank'}><dt>{name}</dt><dd key={value || ''}>{value || <span className="sr">not answered yet</span>}</dd></div>
  return (
    <aside className="policy" data-priced={!!quote || undefined} aria-label="Your policy so far">
      <div className="policy-in">
        <div className="poster"><Lines plain run /><Eight part={shareDone(state)} /><p className="policy-top"><span>{paying ? 'You are buying' : 'Your policy'}</span><span>{isAccepted(state) ? 'Accepted' : quote ? 'Quote ready' : 'Draft'}</span></p>
        </div><div className="policy-body">
        <p className="policy-name">{a.businessName.trim() || 'Your business'}</p>
        <p className="policy-what">{a.trade ? activityText(a) : 'It fills in as you answer.'}</p>
        <dl>
          {row('Address', addressText(a))}
          {row('Contact', a.contactName.trim())}
          {row('Public liability', a.liability && `Up to ${TERMS.liabilityLimit}`)}
          {row('Business equipment', a.equipment && !!wholeNumber(a.equipmentAmount) && `£${a.equipmentAmount}`)}
          {row('Team', n !== null && people(count))}
          {row('Cover', /^\d{4}-\d\d-\d\d$/.test(a.startDate) && coverDates(a))}
          {paying && quote && row('Total', `12 × £${quote.monthly} = £${quote.monthly * TERMS.payments}`)}
        </dl>
        <p className="policy-price">{quote
          ? <><b>£{quote.monthly}</b><span>{stale ? 'out of date' : changed ? 'until you save' : paying ? 'due today' : 'a month'}</span></>
          : <span>Your price goes here</span>}</p></div>
      </div>
    </aside>
  )
}

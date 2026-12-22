// The policy, next to the form. It fills in as the questions are answered, so what you get is always in view.
import { activityText, coverDates, people, TERMS, wholeNumber } from './answers'
import { currentQuote, isAccepted, isStale, type State } from './machine'
import { Seal } from './look'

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
        <p className="policy-top"><span>{paying ? 'You are buying' : 'Your policy'}</span><span>{isAccepted(state) ? 'Accepted' : quote ? 'Quote ready' : 'Draft'}</span></p>
        <Seal answers={a} ink={quote ? 'black' : 'yellow'} />
        <p className="policy-name">{a.businessName.trim() || 'Your business'}</p>
        <p className="policy-what">{a.trade ? activityText(a) : 'The seal is drawn from your answers.'}</p>
        <dl>
          {row('Public liability', a.liability && `Up to ${TERMS.liabilityLimit}`)}
          {row('Business equipment', a.equipment && !!wholeNumber(a.equipmentAmount) && `£${a.equipmentAmount}`)}
          {row('Team', n !== null && people(count))}
          {row('Cover', /^\d{4}-\d\d-\d\d$/.test(a.startDate) && coverDates(a))}
          {paying && quote && row('Total', `12 × £${quote.monthly} = £${quote.monthly * TERMS.payments}`)}
        </dl>
        <p className="policy-price">{quote
          ? <><b>£{quote.monthly}</b><span>{stale ? 'out of date' : changed ? 'until you save' : paying ? 'due today' : 'a month'}</span></>
          : <span>{state.screen === 'noprice' ? 'No price for these answers yet' : 'Your price goes here'}</span>}</p>
      </div>
    </aside>
  )
}

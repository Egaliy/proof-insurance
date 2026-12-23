// The policy, next to the form. The line of the brand moves over it.
import type { CSSProperties } from 'react'
import { activityText, addressText, coverDates, people, TERMS, wholeNumber, pounds } from './answers'
import { currentQuote, isAccepted, isStale, type State } from './machine'
import { Lines } from './look'
import { Written, sizeFor } from './look/written'

export function Policy({ state }: { state: State }) {
  const a = state.draft ?? state.answers, quote = currentQuote(state), stale = isStale(state)
  const name = a.businessName.trim().replace(/\s+/g, ' ')
  const paying = state.screen === 'checkout'
  const count = a.employees.trim(), n = wholeNumber(count)
  const changed = !!quote && n !== null && n !== quote.employees
  // Answers that are not in yet show as a quiet line, so the paper never jumps.
  const row = (name: string, value: string | false) => <div key={name} className={value ? '' : 'blank'}><dt>{name}</dt><dd>{value ? <Written text={value} /> : <span className="sr">not answered yet</span>}</dd></div>
  return (
    <aside className="policy" data-priced={!!quote || undefined} aria-label="Your policy so far">
      <div className="policy-in">
        <div className="poster"><Lines plain run /><p className="policy-top"><span>{paying ? 'You are buying' : 'Your policy'}</span><span>{isAccepted(state) ? 'Accepted' : quote ? 'Quote ready' : 'Draft'}</span></p>
        </div><div className="policy-body">
        <p className="policy-name" data-empty={!name || undefined} style={{ '--size': sizeFor(name || 'Your business') } as CSSProperties}>{name ? <Written text={name} caret /> : 'Your business'}</p>
        <p className="policy-what">{a.trade ? activityText(a) : 'Your answers will appear here as you go.'}</p>
        <dl>
          {row('Address', addressText(a))}
          {row('Contact', a.contactName.trim())}
          {row('Public liability', a.liability && `Up to ${TERMS.liabilityLimit}`)}
          {row('Business equipment', a.equipment && !!wholeNumber(a.equipmentAmount) && `£${a.equipmentAmount}`)}
          {row('Team', n !== null && people(count))}
          {row('Cover', /^\d{4}-\d\d-\d\d$/.test(a.startDate) && coverDates(a))}
          {paying && quote && row('Total', `12 × ${pounds(quote.monthly)} = ${pounds(quote.monthly * TERMS.payments)}`)}
        </dl>
        <p className="policy-price">{quote
          ? <><b>{pounds(quote.monthly)}</b><span>{stale ? 'out of date' : changed ? 'current price' : paying ? 'due today' : 'a month'}</span></>
          : <span>Your price will appear here</span>}</p></div>
      </div>
    </aside>
  )
}

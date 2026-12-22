// The visual layer: colour, type and the line.
import '@fontsource-variable/figtree/wght.css'
import './tokens.css'
import { Loops } from './line'

export { Logo, Loops, PageLine, Tangle } from './line'

/** The line draws one loop for each person while the price is worked out, and closes when it is ready. */
export function Waiting({ ms, people = 2 }: { ms: number; people?: number }) {
  return <div className="drawing"><Loops n={people} ms={ms} /></div>
}

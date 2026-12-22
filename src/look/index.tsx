// The visual layer: colour, type, and the one picture that shows waiting.
import '@fontsource-variable/plus-jakarta-sans/wght.css'
import './tokens.css'

/** Fills up while a price is worked out. */
export function Waiting({ ms }: { ms: number }) {
  return <div className="fill-bar" aria-hidden="true"><span style={{ animationDuration: `${ms}ms` }} /></div>
}

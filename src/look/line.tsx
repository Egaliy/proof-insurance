// Everything here is one line of one weight. It is drawn, never a picture.
import { useId, type CSSProperties } from 'react'

const W = 30, R = 51.5, D = 119, PHI = Math.acos((2 * R) / D), C = Math.cos(PHI) * R, S = Math.sin(PHI) * R
const ARC = R * (Math.PI - 2 * PHI), TURN = R * (2 * Math.PI - 2 * PHI), CROSS = 2 * Math.hypot(D / 2 - C, S)

/** The centre of a line that makes `n` loops and comes back to where it began. */
function chain(n: number, x0 = 0, y = 0) {
  if (n === 1) return { path: `M${x0 - R} ${y}a${R} ${R} 0 1 1 ${2 * R} 0a${R} ${R} 0 1 1 ${-2 * R} 0Z`, over: [] as { d: string; at: number }[] }
  const x = (i: number) => x0 + D * i, over: { d: string; at: number }[] = []
  const all = 2 * TURN + 2 * (n - 1) * CROSS + 2 * (n - 2) * ARC
  let side = -1, path = `M${x(0) + C} ${y - S}`, gone = 0
  for (let i = 0; i < n - 1; i++) {
    // A little longer than the crossing, so no seam shows where it meets the loops.
    const ex = (3 * (D - 2 * C)) / CROSS, ey = (3 * 2 * S * side) / CROSS
    over.push({ d: `M${x(i) + C - ex} ${y + side * S + ey}L${x(i + 1) - C + ex} ${y - side * S - ey}`, at: gone / all })
    path += `L${x(i + 1) - C} ${y - side * S}`; gone += CROSS; side = -side
    if (i < n - 2) { path += `A${R} ${R} 0 0 ${side > 0 ? 0 : 1} ${x(i + 1) + C} ${y + side * S}`; gone += ARC }
  }
  path += `A${R} ${R} 0 1 ${side > 0 ? 0 : 1} ${x(n - 1) - C} ${y - side * S}`
  for (let i = n - 2; i >= 0; i--) {
    path += `L${x(i) + C} ${y + side * S}`
    if (i) { path += `A${R} ${R} 0 0 ${side > 0 ? 1 : 0} ${x(i) - C} ${y + side * S}`; side = -side }
  }
  return { path: `${path}A${R} ${R} 0 1 ${side > 0 ? 1 : 0} ${x(0) + C} ${y - S}Z`, over }
}

function Chain({ n, x = 0, y = 0, ms }: { n: number; x?: number; y?: number; ms?: number }) {
  const id = useId(), { path, over } = chain(n, x, y)
  return <>
    <mask id={id} maskUnits="userSpaceOnUse" x={x - 90} y={y - 90} width={n * D + 180} height="180">
      <rect x={x - 90} y={y - 90} width={n * D + 180} height="180" fill="#fff" />
      {over.map(o => <path key={o.d} d={o.d} stroke="#000" strokeWidth={W + 14} />)}
    </mask>
    <g mask={`url(#${id})`}><path className={ms ? 'draws' : undefined} style={{ '--ms': `${ms}ms` } as CSSProperties} pathLength={1} d={path} /></g>
    {over.map(o => <path key={o.d} className={ms ? 'crosses' : undefined} style={{ animationDelay: `${o.at * (ms ?? 0)}ms` }} d={o.d} />)}
  </>
}

/** One loop for each person. Past six the loops stop being countable, so it is a single loop with the number inside. */
export function Loops({ n, ms, className = '' }: { n: number; ms?: number; className?: string }) {
  const many = n > 6, k = many ? 1 : Math.max(1, n)
  return (
    <svg className={`loops ${className}`} key={n} viewBox={`${-R - W / 2 - 1} ${-R - W / 2 - 1} ${(k - 1) * D + 2 * R + W + 2} ${2 * R + W + 2}`} aria-hidden="true">
      <Chain n={k} ms={ms} />
      {many && <text textAnchor="middle" dominantBaseline="central" fontSize={n > 99 ? 28 : 40}>{n}</text>}
    </svg>
  )
}

/** The name, with the two loops in the middle. */
export function Logo() {
  return (
    <svg className="wordmark" viewBox="111 113 581 207" role="img" aria-label="Proof">
      <path d="M127 319V177A32 32 0 0 1 159 145H179A49.500 49.500 0 0 1 179 244H154" />
      <path d="M266 319V240A37 37 0 0 1 303 203H325" />
      <Chain n={2} x={400} y={253} />
      <path d="M631 319V178A33 33 0 0 1 664 145H689M596 203H685" />
    </svg>
  )
}

/** The line in the margins. It grows with every step. */
export function PageLine({ at }: { at: number }) {
  const side = (from: number) => ({ '--left': 1 - Math.min(1, Math.max(0, (at - from) * 2)) }) as CSSProperties
  return (
    <div className="page-line" aria-hidden="true">
      <svg viewBox="0 0 372 900" preserveAspectRatio="xMaxYMid slice"><path pathLength={1} style={side(0)} d="M-40 800H140a85 85 0 0 0 0-170H110a85 85 0 0 1 0-170H210a85 85 0 0 0 0-170H-40" /></svg>
      <svg viewBox="0 0 372 900" preserveAspectRatio="xMinYMid slice"><path pathLength={1} style={side(.5)} d="M412 130H190a85 85 0 0 0 0 170H262a85 85 0 0 1 0 170H160a85 85 0 0 0 0 170H412" /></svg>
    </div>
  )
}

/** A piece of the line, large and cropped, for the black panel. */
export function Tangle() {
  return <svg className="tangle" viewBox="0 0 300 300" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">
    <path d="M60 -40V60a55 55 0 0 0 110 0a55 55 0 0 1 110 0V1200" /></svg>
}

// The brand: one line that ties the two letters o of Proof into an eight. The same line makes the pattern.
import { useId } from 'react'

/** Radius of a loop, distance between the loops, thickness of the line. All marks share them. */
const R = 83, D = 193, W = 48, GAP = 14
// Where the straight part of the line leaves a loop.
const sin = 2 * R / D, X = sin * R, Y = Math.sqrt(1 - sin * sin) * R
/** One closed line: round the left loop, up across the middle, round the right loop, back underneath. The crossing on top ends exactly halfway. */
const TOP = `M${X} ${-Y}A${R} ${R} 0 1 0 ${X} ${Y}L${D - X} ${-Y}`
const LINE = `${TOP}A${R} ${R} 0 1 1 ${D - X} ${Y}Z`

function Loops({ part = 1 }: { part?: number }) {
  const mask = useId(), dash = part < 1 ? { strokeDasharray: `${part} 2` } : undefined
  return <g className="line">
    <mask id={mask} maskUnits="userSpaceOnUse" x="-200" y="-200" width={D + 400} height="400">
      <rect x="-200" y="-200" width={D + 400} height="400" fill="#fff" />
      <path className="cut" d={`M${X + 2} ${Y - 3.4}L${D - X - 2} ${-Y + 3.4}`} stroke="#000" strokeWidth={W + GAP * 2} />
    </mask>
    <g mask={`url(#${mask})`}><path className="run" d={LINE} pathLength={1} style={dash} /></g>
    <path className="run" d={TOP} pathLength={.5} style={dash} />
  </g>
}

export function Wordmark({ className = '' }: { className?: string }) {
  return <svg className={`wordmark ${className}`} viewBox="194 209 900 306" role="img" aria-label="Proof">
    <g className="line"><path d="M218 512V273Q218 233 258 233H300A80 80 0 0 1 300 393H264" /><path d="M443 512V374Q443 326 491 326H538" /><path d="M1001 512V273Q1001 233 1041 233H1094M945 325H1089" /></g>
    <g transform="translate(643 408)"><Loops /></g>
  </svg>
}

/** The eight. `part` is how much of the line is there, `draw` draws it once in so many ms, `spin` lets it run while we wait. */
export function Eight({ part, draw, spin, className = '' }: { part?: number; draw?: number; spin?: boolean; className?: string }) {
  const pad = R + W / 2
  return <svg className={`eight ${draw ? 'draws' : ''} ${spin ? 'spins' : ''} ${className}`} style={draw ? { '--time': `${draw}ms` } as object : undefined} viewBox={`${-pad} ${-pad} ${D + pad * 2} ${pad * 2}`} aria-hidden="true">
    {part !== undefined && <g className="track"><Loops /></g>}<Loops part={part} />
  </svg>
}

/** Straight runs with round corners. */
function bend(points: number[][], r: number) {
  let d = `M${points[0]}`
  for (let i = 1; i < points.length - 1; i++) {
    const [p, q, s] = [points[i - 1], points[i], points[i + 1]], toward = (to: number[], t: number) => { const l = Math.hypot(to[0] - q[0], to[1] - q[1]); return [q[0] + (to[0] - q[0]) * t / l, q[1] + (to[1] - q[1]) * t / l] }
    const a = [p[0] - q[0], p[1] - q[1]], b = [s[0] - q[0], s[1] - q[1]], angle = Math.acos((a[0] * b[0] + a[1] * b[1]) / Math.hypot(...a) / Math.hypot(...b))
    const cut = Math.min(r / Math.tan(angle / 2), Math.hypot(...a) * .5, Math.hypot(...b) * .5), rr = cut * Math.tan(angle / 2)
    d += `L${toward(p, cut)}A${rr} ${rr} 0 0 ${a[0] * b[1] - a[1] * b[0] < 0 ? 1 : 0} ${toward(s, cut)}`
  }
  return `${d}L${points.at(-1)}`
}
/** The first two come in from the left. A pattern that has no edge there goes without them. */
const PATTERN = [
  [[-60, 300], [110, 100], [340, 210], [430, -60]],
  [[-60, 560], [130, 400], [230, 650], [70, 800], [190, 980]],
  [[400, 980], [430, 790], [690, 760], [780, 980]],
  [[640, -60], [740, 110], [980, 130], [1080, -60]],
  [[1270, 210], [1010, 300], [1110, 560], [880, 700], [1010, 980]],
].map(p => bend(p, 96))

/** The background: the line on a walk, with the eight in it unless it is `plain`. `run` keeps it moving. It uses the ink and the ground of its place. */
export function Lines({ draw, open, plain, run }: { draw?: boolean; open?: boolean; plain?: boolean; run?: boolean }) {
  return <svg className={`lines ${draw ? 'draws' : ''} ${run ? 'runs' : ''}`} viewBox="0 0 1200 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    {PATTERN.slice(open ? 2 : 0).map((d, i) => <g key={d} className="line" style={{ '--i': i } as object}><path className="ground" d={d} /><path className="run" d={d} pathLength={1} /></g>)}
    {!plain && <g transform="translate(600 450) rotate(-32) scale(1.5) translate(-96.5 0)" style={{ '--i': 2 } as object}><g className="line"><path className="ground" d={LINE} /></g><Loops /></g>}
  </svg>
}

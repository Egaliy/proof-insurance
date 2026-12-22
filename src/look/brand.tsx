// The brand: one line that ties the two letters o of Proof into an eight. The same line makes the pattern.
import { useEffect, useId, useRef } from 'react'

/** Radius of a loop, distance between the loops, thickness of the line. All marks share them. */
const R = 83, D = 193, W = 48, GAP = 14
// Where the straight part of the line leaves a loop.
const sin = 2 * R / D, X = sin * R, Y = Math.sqrt(1 - sin * sin) * R
/** One closed line: round the left loop, up across the middle, round the right loop, back underneath. It starts under the crossing, so its ends never show. */
const TOP = `M${D / 2} 0L${X} ${-Y}A${R} ${R} 0 1 0 ${X} ${Y}L${D - X} ${-Y}`
const LINE = `${TOP}A${R} ${R} 0 1 1 ${D - X} ${Y}Z`
/** How far along the line the strand on top ends. */
const HALF = (() => { const strand = Math.hypot(D - 2 * X, 2 * Y), loop = 2 * R * (Math.PI - Math.acos(sin)); return .5 + strand / 4 / (strand + loop) })()

// The gap runs on past the crossing, so both ends of the lower strand are cut in one straight line.
const LEN = Math.hypot(D - 2 * X, 2 * Y), U = [(D - 2 * X) / LEN, -2 * Y / LEN], SIDE = W / 2 + GAP / 2 + .2
const along = (t: number, off = 0) => `${D / 2 + U[0] * t + U[1] * off} ${U[1] * t - U[0] * off}`
const UNDER = `M${along(-LEN / 2 - 44)}L${along(LEN / 2 - 4)}`, EDGE = `M${along(-16, SIDE)}L${along(LEN / 2 + 44, SIDE)}`
/** The strand on top is a second layer over the first. While the line draws itself, only the first one may show the start, which comes out of the gap. Here the start is folded back over the loop, where a mask hides it. */
const back = (k: number) => `${D / 2 + (X - D / 2) * k} ${-Y * k}`
const OVER = TOP.replace(/^M[^L]+L/, `M${back(2)}L`), AWAY = `M${back(2.2)}L${back(.95)}`, STRAND = `M${along(-LEN / 2)}L${along(LEN / 2)}`

function Loops({ part, className = '' }: { part?: number; className?: string }) {
  const mask = useId(), top = useId(), dash = part === undefined ? undefined : { strokeDasharray: `${part < 1 ? part : 1.01} 2` } // Always a length, so that a jump to the whole line is drawn too.
  return <g className={`line ${className}`}>
    <mask id={mask} maskUnits="userSpaceOnUse" x="-200" y="-200" width={D + 400} height="400">
      <rect x="-200" y="-200" width={D + 400} height="400" fill="#fff" />
      <path className="cut" d={UNDER} /><path className="cut" d={EDGE} style={{ strokeWidth: GAP }} />
    </mask>
    <mask id={top} maskUnits="userSpaceOnUse" x="-200" y="-200" width={D + 400} height="400">
      <rect x="-200" y="-200" width={D + 400} height="400" fill="#fff" /><path className="cut" d={EDGE} style={{ strokeWidth: GAP }} /><path className="cut" d={AWAY} style={{ strokeWidth: W + 8 }} /><path className="cut" d={STRAND} style={{ stroke: '#fff', strokeWidth: W }} />
    </mask>
    <g mask={`url(#${mask})`}><path className="run" d={LINE} pathLength={1} style={dash} /></g>
    <g mask={`url(#${top})`}><path className="run" d={OVER} pathLength={HALF} style={dash} /></g>
  </g>
}

export function Wordmark({ className = '', live }: { className?: string; live?: boolean }) {
  return <svg className={`wordmark ${className}`} viewBox="194 209 900 306" role="img" aria-label="Proof">
    <g className="line"><path d="M218 512V273Q218 233 258 233H300A80 80 0 0 1 300 393H264" /><path d="M443 512V374Q443 326 491 326H538" /><path d="M1001 512V273Q1001 233 1041 233H1094M945 325H1089" /></g>
    <g transform="translate(643 408)"><Loops />{live && <Loops className="snake" />}</g>
  </svg>
}

/** The eight. `part` is how much of the line is there, `draw` draws it once in so many ms, `spin` lets it run while we wait. */
export function Eight({ part, draw, spin, className = '' }: { part?: number; draw?: number; spin?: boolean; className?: string }) {
  const pad = R + W / 2
  return <svg className={`eight ${draw ? 'draws' : ''} ${spin ? 'spins' : ''} ${className}`} style={draw ? { '--time': `${draw}ms` } as object : undefined} viewBox={`${-pad} ${-pad} ${D + pad * 2} ${pad * 2}`} aria-hidden="true">
    {part !== undefined && <g className="track"><Loops /></g>}<Loops part={part} />
  </svg>
}

/** Touch the logo and a yellow snake runs through the eight. It always gets to the end, and rests for three seconds before the next run. */
export function useSnake<T extends HTMLElement>() {
  const el = useRef<T>(null), over = useRef(false), resting = useRef(false), timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const run = () => {
    if (resting.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    resting.current = true
    el.current?.querySelectorAll('.snake .run').forEach(p => p.animate({ strokeDashoffset: [.34, -1.01] }, { duration: 1500, easing: 'cubic-bezier(.45, .05, .4, .95)' }))
    timer.current = window.setTimeout(() => { resting.current = false; if (over.current) run() }, 4500)
  }
  return { ref: el, onPointerEnter: () => { over.current = true; run() }, onPointerLeave: () => { over.current = false } }
}

/** The same eight as a picture, to cut the solid one with. */
const SHAPE = (() => {
  const pad = R + W / 2, cut = (d: string, w: number) => `<path d='${d}' stroke='#000' stroke-width='${w}'/>`, box = `x='-200' y='-200' width='${D + 400}' height='400'`
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${-pad} ${-pad} ${D + pad * 2} ${pad * 2}' fill='none'><mask id='a' maskUnits='userSpaceOnUse' ${box}><rect ${box} fill='#fff'/>${cut(UNDER, W + GAP * 2)}${cut(EDGE, GAP)}</mask><mask id='b' maskUnits='userSpaceOnUse' ${box}><rect ${box} fill='#fff'/>${cut(EDGE, GAP)}</mask><g stroke='#000' stroke-width='${W}'><path mask='url(#a)' d='${LINE}'/><path mask='url(#b)' d='${TOP}'/></g></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
})()
/** The eight with real thickness: grey slices stacked in depth, and a black face on both sides. Its shadow is the same shape with the same turns, pressed flat onto the card along the light, so it turns when the eight does. The card cuts it off. */
export function Solid() {
  return <><span className="floor" aria-hidden="true" style={{ '--shape': SHAPE } as object}><span className="shade">{[0, 1, 2, 3, 4].map(i => <i key={i} style={{ '--z': i } as object} />)}</span></span><span className="solid" aria-hidden="true" style={{ '--shape': SHAPE } as object}><span className="solid-in">
    {Array.from({ length: 12 }, (_, i) => <i key={i} style={{ '--z': i } as object} />)}<i className="face" />
  </span></span></>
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
/** The first two come in from the left. A pattern that has no edge there takes the paths of `OPEN`. */
const PATTERN = [
  [[-60, 300], [110, 100], [340, 210], [430, -60]],
  [[-60, 560], [130, 400], [230, 650], [70, 800], [190, 980]],
  [[400, 980], [430, 790], [690, 760], [780, 980]],
  [[640, -60], [740, 110], [980, 130], [1080, -60]],
  [[1270, 210], [1010, 300], [1110, 560], [880, 700], [1010, 980]],
].map(p => bend(p, 96))
const OPEN = [
  [[300, 980], [230, 640], [430, 380], [700, 420], [760, 640], [610, 980]],
  [[250, -60], [330, 130], [560, 190], [840, 110], [900, -60]],
  [[1270, 210], [1010, 300], [1110, 560], [880, 700], [1010, 980]],
].map(p => bend(p, 170))

/** The background: the line on a walk, with the eight in it unless it is `plain`. `run` keeps it moving, `ways` shows the whole path under it. It uses the ink and the ground of its place. */
export function Lines({ ways, plain, run }: { ways?: boolean; plain?: boolean; run?: boolean }) {
  const el = useRef<SVGSVGElement>(null)
  // It only moves while someone can see it.
  useEffect(() => {
    if (!run) return
    const seen = new IntersectionObserver(([e]) => el.current?.toggleAttribute('data-off', !e.isIntersecting))
    seen.observe(el.current!)
    return () => seen.disconnect()
  }, [run])
  return <svg ref={el} className={`lines ${ways ? 'ways' : ''} ${run ? 'runs' : ''}`} viewBox="0 0 1200 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    {(ways ? OPEN : PATTERN).map((d, i) => <g key={d} className="line" style={{ '--i': i } as object}><path className="ground" d={d} />{ways && <path className="way" d={d} />}<path className="run" d={d} pathLength={1} /></g>)}
    {!plain && <g transform="translate(600 450) rotate(-32) scale(1.5) translate(-96.5 0)" style={{ '--i': 2 } as object}><g className="line"><path className="ground" d={LINE} /></g><Loops /></g>}
  </svg>
}

// The seal: fine lines like the ones on certificates and banknotes, worked out from the answers.
// The same answers always give the same seal. Change one and it redraws.
import { wholeNumber, type Answers } from '../answers'

export const POINTS = 480
const RING = 30, CORE = 13, EDGE = 4
export const LINES = RING + CORE + EDGE

/** `reach` holds the distance from the middle, line by line. `seen` says how clearly each line shows. */
export interface Drawing { reach: Float32Array; seen: Float32Array }

const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0)!, 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0 }
const FIELDS: (keyof Answers)[] = ['trade', 'businessName', 'street', 'town', 'postcode', 'contactName', 'email', 'premises', 'tradingSince', 'turnover', 'employees', 'claims', 'startDate']

export function sealOf(a: Answers): Drawing {
  const reach = new Float32Array(LINES * POINTS), seen = new Float32Array(LINES)
  const known = FIELDS.filter(f => String(a[f]).trim()).length / FIELDS.length
  const team = Math.min(12, wholeNumber(a.employees) ?? 0)
  const name = hash(a.businessName.trim().toLowerCase()), trade = hash(a.trade)
  // It starts as a small knot and opens up with every answer.
  const size = a.trade ? .5 + .5 * known : .26
  const waves = 7 + (name % 6), turn = ((name >>> 8) % 628) / 100, petals = 5 + (trade % 5), twist = 2 + ((trade >>> 6) % 3)
  const lines = Math.round(10 + (RING - 10) * known)
  for (let k = 0; k < LINES; k++) {
    const ring = k < RING, core = !ring && k < RING + CORE, i = ring ? k : core ? k - RING : k - RING - CORE
    seen[k] = ring ? +(i < lines) : core ? +a.equipment : +a.liability
    const start = 2 * Math.PI * (ring ? (i % lines) / lines : core ? i / CORE : i / EDGE)
    for (let p = 0; p < POINTS; p++) {
      const t = 2 * Math.PI * p / POINTS
      // The team is the outline: one lobe for each person, on top of a round start.
      const lobe = team > 1 ? Math.cos(team * t) : 0
      reach[k * POINTS + p] = size * (ring
        ? .695 + .05 * lobe + (.185 + .02 * lobe + .035 * Math.cos(waves * 2 * t + turn)) * Math.cos(waves * t + start)
        : core ? .3 + .035 * Math.cos(petals * t) + (.105 + .03 * Math.cos(petals * t)) * Math.cos(petals * twist * t + start)
          : .965 + .022 * Math.cos(72 * t + start))
    }
  }
  return { reach, seen }
}

/** Puts a drawing on a canvas. `upTo` from 0 to 1 lets the lines arrive one after another. */
export function paint(canvas: HTMLCanvasElement, d: Drawing, ink: string, upTo = 1) {
  const box = canvas.clientWidth, dpr = Math.min(3, devicePixelRatio || 1), px = Math.round(box * dpr)
  if (!px) return
  if (canvas.width !== px) canvas.width = canvas.height = px
  const c = canvas.getContext('2d')!, half = px / 2, r = half * .985
  c.clearRect(0, 0, px, px); c.strokeStyle = ink; c.lineWidth = Math.max(.55, Math.min(1, box / 300)) * dpr
  const few = box < 80 ? 4 : box < 170 ? 2 : 1
  for (let k = 0; k < LINES; k += k < RING + CORE ? few : 1) {
    const show = d.seen[k] * Math.min(1, Math.max(0, upTo * (LINES + 1) - k))
    if (show < .01) continue
    c.globalAlpha = show * .82; c.beginPath()
    for (let p = 0; p < POINTS; p++) {
      const t = 2 * Math.PI * p / POINTS - Math.PI / 2, far = d.reach[k * POINTS + p] * r
      c[p ? 'lineTo' : 'moveTo'](half + Math.cos(t) * far, half + Math.sin(t) * far)
    }
    c.closePath(); c.stroke()
  }
}

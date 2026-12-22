// The visual layer: colour, type, and the seal that every policy gets.
import '@fontsource-variable/plus-jakarta-sans/wght.css'
import { useEffect, useRef } from 'react'
import type { Answers } from '../answers'
import { LINES, paint, sealOf, type Drawing } from './seal'
import './tokens.css'


const INK = { yellow: '#ffd60a', black: '#161616' }

/**
 * The seal of one policy. When the answers change it bends into its new shape.
 * `draw` lets the lines arrive one by one over that many milliseconds. `from` starts it at other answers.
 */
export function Seal({ answers, from, ink = 'yellow', draw, delay = 0, className = '' }: { answers: Answers; from?: Answers; ink?: keyof typeof INK; draw?: number; delay?: number; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null), now = useRef<Drawing | null>(null), arrived = useRef(!draw)
  const key = JSON.stringify(answers)
  useEffect(() => {
    const el = canvas.current!, to = sealOf(answers), still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = now.current ?? (from ? sealOf(from) : to)
    const first = !now.current, arriving = !arrived.current && !still
    const time = arriving ? draw! : 1000, wait = first ? delay : 0
    const at: Drawing = { reach: start.reach.slice(), seen: start.seen.slice() }
    let frame = 0, begun = 0, upTo = 1
    const show = () => paint(el, at, INK[ink], upTo)
    const tick = (t: number) => {
      begun ||= t
      const k = Math.min(1, Math.max(0, (t - begun - wait) / time)), e = 1 - (1 - k) ** 4
      if (arriving) upTo = k
      for (let i = 0; i < at.reach.length; i++) at.reach[i] = start.reach[i] + (to.reach[i] - start.reach[i]) * e
      for (let i = 0; i < LINES; i++) at.seen[i] = start.seen[i] + (to.seen[i] - start.seen[i]) * e
      show()
      if (k < 1) frame = requestAnimationFrame(tick); else arrived.current = true
    }
    now.current = at
    if (still || (start === to && !arriving)) { at.reach.set(to.reach); at.seen.set(to.seen); show() }
    else frame = requestAnimationFrame(tick)
    const size = new ResizeObserver(show); size.observe(el)
    return () => { cancelAnimationFrame(frame); size.disconnect() }
  }, [key, ink])
  return <canvas ref={canvas} className={`seal ${className}`} aria-hidden="true" />
}

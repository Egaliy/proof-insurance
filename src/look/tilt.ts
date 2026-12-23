// A card you can feel: it leans towards the pointer, and its foil catches the light from there.
import { useEffect, useRef } from 'react'

/** Sets --x and --y from -1 to 1 on the element, smoothly. It sways once as it arrives, then rests until the pointer moves. */
export function useTilt<T extends HTMLElement>() {
  const ref = useRef<T>(null), watch = useRef<((el: T | null) => void) | null>(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // Nothing hovers over a phone. There the card leans along a diagonal as the page scrolls, and rests when the page does.
    if (matchMedia('(hover: none)').matches) {
      let frame = 0, last = 0, now = NaN, to = 0
      const tick = (t: number) => {
        const el = ref.current
        now += (to - now) * (1 - Math.exp(-Math.min(.05, (t - last) / 1000) * 10)); last = t
        const there = Math.abs(to - now) < .002
        if (there) now = to
        el?.style.setProperty('--x', (now * .85).toFixed(3)); el?.style.setProperty('--y', (now * .7).toFixed(3))
        frame = there || !el ? 0 : requestAnimationFrame(tick)
      }
      const aim = () => {
        const el = ref.current
        if (!el) return
        const middle = (el.offsetParent?.getBoundingClientRect().top ?? 0) + el.offsetTop + el.offsetHeight / 2, at = (middle - innerHeight / 2) / (innerHeight / 2)
        if (Math.abs(at) > 2) return
        to = Math.max(-1, Math.min(1, at)); if (Number.isNaN(now)) now = to
        if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick) }
      }
      aim(); addEventListener('scroll', aim, { passive: true })
      return () => { cancelAnimationFrame(frame); removeEventListener('scroll', aim) }
    }
    let frame = 0, last = 0, shown = 0, el: T | null = null, seen = false
    const at = [0, 0, 0], to = [0, 0, 0]
    const move = (e: PointerEvent) => {
      if (!el || e.pointerType !== 'mouse') return
      // Something to press stands still under the pointer.
      if ((e.target as Element).closest?.('button, a, input, label') && el.contains(e.target as Element)) { to[0] = at[0]; to[1] = at[1]; to[2] = at[2] || .001; run(); return }
      // Measured on the parent's side: the card itself is leaning. It looks at the pointer wherever that is on the page.
      const home = el.offsetParent?.getBoundingClientRect(), cx = (home?.left ?? 0) + el.offsetLeft + el.offsetWidth / 2, cy = (home?.top ?? 0) + el.offsetTop + el.offsetHeight / 2
      to[0] = Math.max(-1, Math.min(1, (e.clientX - cx) / (innerWidth / 2))); to[1] = Math.max(-1, Math.min(1, (e.clientY - cy) / (innerHeight / 2))); to[2] = 1; run()
    }
    const leave = () => { to[2] = 0; run() }
    addEventListener('pointermove', move, { passive: true }); document.documentElement.addEventListener('pointerleave', leave)
    const said: Record<string, string> = {}
    /** Writes only what has changed: every write makes the browser work the look of the card out again. */
    const say = (name: string, v: number) => { const text = v.toFixed(3); if (said[name] !== text) el!.style.setProperty(name, said[name] = text) }
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const k = 1 - Math.exp(-Math.min(.05, (now - last) / 1000) * 9); last = now
      if (!el) return
      const t = (now - shown) / 1000, sway = Math.max(0, 1 - t / 2.4), rest = [Math.sin(t * 2.6) * .4 * sway, Math.sin(t * 1.9) * .3 * sway], was = [...at]
      at[0] += ((to[2] ? to[0] : rest[0]) - at[0]) * k; at[1] += ((to[2] ? to[1] : rest[1]) - at[1]) * k; at[2] += (to[2] - at[2]) * k
      say('--x', at[0]); say('--y', at[1]); say('--on', at[2])
      if (!sway && was.every((v, i) => Math.abs(v - at[i]) < .0004)) { cancelAnimationFrame(frame); frame = 0 }
    }
    // Nobody sees it below the edge of the window or in another tab, so there it stands still.
    const run = () => { const on = seen && !document.hidden; if (on && !frame) { last = performance.now(); frame = requestAnimationFrame(tick) } else if (!on) { cancelAnimationFrame(frame); frame = 0 } }
    const eye = new IntersectionObserver(all => { seen = all[all.length - 1].isIntersecting; run() }, { rootMargin: '60px' })
    watch.current = next => { if (next === el) return; if (el) eye.unobserve(el); el = next; shown = performance.now(); for (const k in said) delete said[k]; if (el) eye.observe(el); else { seen = false; run() } }
    watch.current(ref.current); document.addEventListener('visibilitychange', run)
    return () => { cancelAnimationFrame(frame); eye.disconnect(); watch.current = null; document.removeEventListener('visibilitychange', run); removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave) }
  }, [])
  useEffect(() => { watch.current?.(ref.current) })
  return ref
}

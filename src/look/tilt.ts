// A card you can feel: it leans towards the pointer, and its foil catches the light from there.
import { useEffect, useRef } from 'react'

/** Sets --x and --y from -1 to 1 on the element, smoothly. On its own the card barely moves, so the foil is alive before anyone touches it. */
export function useTilt<T extends HTMLElement>() {
  const ref = useRef<T>(null)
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
    let frame = 0, last = performance.now(), el: T | null = null
    const at = [0, 0, 0], to = [0, 0, 0]
    const move = (e: PointerEvent) => {
      if (!el || e.pointerType !== 'mouse') return
      // Measured on the parent's side: the card itself is leaning. It looks at the pointer wherever that is on the page.
      const home = el.offsetParent?.getBoundingClientRect(), cx = (home?.left ?? 0) + el.offsetLeft + el.offsetWidth / 2, cy = (home?.top ?? 0) + el.offsetTop + el.offsetHeight / 2
      to[0] = Math.max(-1, Math.min(1, (e.clientX - cx) / (innerWidth / 2))); to[1] = Math.max(-1, Math.min(1, (e.clientY - cy) / (innerHeight / 2))); to[2] = 1
    }
    const leave = () => { to[2] = 0 }
    addEventListener('pointermove', move, { passive: true }); document.documentElement.addEventListener('pointerleave', leave)
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      el = ref.current
      const k = 1 - Math.exp(-Math.min(.05, (now - last) / 1000) * 9); last = now
      if (!el || document.hidden) return
      const t = now / 1000, rest = [Math.sin(t * .7) * .28, Math.cos(t * .5) * .22]
      at[0] += ((to[2] ? to[0] : rest[0]) - at[0]) * k; at[1] += ((to[2] ? to[1] : rest[1]) - at[1]) * k; at[2] += (to[2] - at[2]) * k
      el.style.setProperty('--x', at[0].toFixed(4)); el.style.setProperty('--y', at[1].toFixed(4)); el.style.setProperty('--on', at[2].toFixed(3))
    }
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave) }
  }, [])
  return ref
}

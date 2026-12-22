// A card you can feel: it leans towards the pointer, and its foil catches the light from there.
import { useEffect, useRef } from 'react'

/** Sets --x and --y from -1 to 1 on the element, smoothly. On its own the card barely moves, so the foil is alive before anyone touches it. */
export function useTilt<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0, last = performance.now(), el: T | null = null, hold = 0
    const at = [0, 0, 0], to = [0, 0, 0]
    const move = (e: PointerEvent) => {
      if (!el) return
      // Measured on the parent's side: the card itself is leaning. It looks at the pointer wherever that is on the page.
      const home = el.offsetParent?.getBoundingClientRect(), cx = (home?.left ?? 0) + el.offsetLeft + el.offsetWidth / 2, cy = (home?.top ?? 0) + el.offsetTop + el.offsetHeight / 2
      to[0] = Math.max(-1, Math.min(1, (e.clientX - cx) / (innerWidth / 2))); to[1] = Math.max(-1, Math.min(1, (e.clientY - cy) / (innerHeight / 2))); to[2] = 1
      if (e.pointerType !== 'mouse') { clearTimeout(hold); hold = window.setTimeout(leave, 900) }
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
    return () => { cancelAnimationFrame(frame); clearTimeout(hold); removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave) }
  }, [])
  return ref
}

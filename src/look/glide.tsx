// One highlight for a whole group. It flows from the old place to the new one: the edge in front runs ahead, the one behind follows.
import { useLayoutEffect, useRef } from 'react'

/** Put it into a positioned box. It lies under whatever carries `data-at` there. */
export function Glide({ at }: { at: unknown }) {
  const el = useRef<HTMLElement>(null), was = useRef<number[] | null>(null)
  useLayoutEffect(() => {
    const me = el.current!, box = me.parentElement!
    const place = (still: boolean) => {
      const to = box.querySelector<HTMLElement>('[data-at]')
      if (!to) { was.current = null; me.style.opacity = '0'; return }
      const l = to.offsetLeft, t = to.offsetTop, now = [l, t, box.clientWidth - l - to.offsetWidth, box.clientHeight - t - to.offsetHeight], old = was.current
      const pace = (i: number) => !old || still ? '0s' : now[i] < old[i] ? '.26s' : '.5s'
      me.style.transitionDuration = `${pace(0)}, ${pace(1)}, ${pace(2)}, ${pace(3)}, .2s`
      ;['left', 'top', 'right', 'bottom'].forEach((side, i) => me.style.setProperty(side, `${now[i]}px`))
      me.style.opacity = '1'; was.current = now
    }
    place(false)
    let first = true
    const size = new ResizeObserver(() => { if (first) first = false; else place(true) })
    size.observe(box)
    return () => size.disconnect()
  }, [at])
  return <i className="glide" ref={el} aria-hidden="true" />
}

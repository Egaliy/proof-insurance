// How one step gives way to the next. The old page leaves the way you came from, the new one arrives from where you are going.
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import type { Screen } from './machine'
import { calm } from './ui'

const ORDER: Record<Screen, number> = { details: 0, cover: 1, questions: 2, check: 2.5, rating: 3, quote: 4, edit: 4, checkout: 5, done: 6 }
const EASE = 'cubic-bezier(.2, .8, .2, 1)', TURN = 'cubic-bezier(.7, 0, .15, 1)'
const PARTS = ':scope > *, :scope > form > *'
/** The page that has just left, and a still copy of it. */
let left: { el: HTMLElement; screen: Screen; button?: DOMRect; copy: HTMLElement } | null = null

function copyOf(el: HTMLElement, screen: Screen) {
  const box = el.getBoundingClientRect(), page = el.cloneNode(true) as HTMLElement, parts = [...page.querySelectorAll<HTMLElement>(PARTS)], stage = document.createElement('div')
  // Left before it had fully arrived: it goes on from the place it has got to.
  el.querySelectorAll<HTMLElement>(PARTS).forEach((e, i) => { if (e.getAnimations().length) { const { opacity, transform } = getComputedStyle(e); Object.assign(parts[i].style, { opacity, transform }) } })
  page.querySelectorAll('.actions, .clear-end').forEach(e => e.remove())
  page.querySelectorAll('[id]').forEach(e => { if (!e.closest('svg')) e.removeAttribute('id') })
  page.querySelectorAll('[name]').forEach(e => e.removeAttribute('name'))
  stage.className = 'leaving'; stage.inert = true; stage.setAttribute('aria-hidden', 'true'); stage.dataset.screen = screen
  stage.style.cssText = `left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px`
  stage.append(page)
  // A copy has no React behind it, so its form must never send itself.
  stage.addEventListener('submit', e => e.preventDefault())
  return stage
}

/** Render with a `key` that changes with the page. */
export function Slide({ screen, children }: { screen: Screen; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null), now = useRef(screen)
  now.current = screen
  useLayoutEffect(() => {
    const el = root.current!, was = left
    left = null
    if (was && was.el !== el && !calm()) {
      const way = Math.sign(ORDER[screen] - ORDER[was.screen]) || 1
      // Only one page leaves at a time.
      document.querySelectorAll('.app > .leaving').forEach(e => e.remove())
      document.querySelector('.app')!.append(was.copy)
      const slab = el.querySelector<HTMLElement>('.rating'), oldSlab = was.copy.querySelector<HTMLElement>('.rating'), hero = el.querySelector<HTMLElement>('.hero')
      let out: Animation
      // The page was scrolled, the new one starts at the top: nothing may run over the header.
      if (!oldSlab) was.copy.style.clipPath = `inset(${Math.max(0, el.getBoundingClientRect().top + scrollY - parseFloat(was.copy.style.top))}px -100vmax 0)`
      if (slab && was.button) {
        // The wait grows out of the button that started it.
        const b = was.button, s = slab.getBoundingClientRect(), at = `at ${b.left + b.width / 2 - s.left}px ${b.top + b.height / 2 - s.top - scrollY}px`
        slab.animate([{ clipPath: `circle(0px ${at})` }, { clipPath: `circle(${Math.hypot(innerWidth, innerHeight) * 1.1}px ${at})` }], { duration: 760, easing: TURN })
        out = was.copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, delay: 260, fill: 'both' })
      } else if (oldSlab && hero) {
        // And it closes in on the price.
        const s = oldSlab.getBoundingClientRect(), h = hero.getBoundingClientRect(), y = h.top + scrollY
        oldSlab.animate([{ clipPath: `inset(${-s.top}px ${s.right - innerWidth}px ${s.bottom - innerHeight}px ${-s.left}px round 0px)` }, { clipPath: `inset(${y - s.top}px ${s.right - h.right}px ${s.bottom - y - h.height}px ${h.left - s.left}px round 36px)` }], { duration: 720, easing: TURN, fill: 'both' })
        oldSlab.querySelectorAll(':scope > *').forEach(e => e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'both' }))
        out = was.copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, delay: 640, fill: 'both' })
      } else out = was.copy.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${way * -24}px)` }], { duration: 150, easing: 'ease-in', fill: 'both' })
      out.finished.finally(() => was.copy.remove())
      // The main button stays where it is: only what is above it moves.
      if (!slab) [...el.querySelectorAll<HTMLElement>(PARTS)].filter(e => !e.matches('form:not(.to-pay), .actions, .clear-end, .hero, .sr')).forEach((e, i) =>
        e.animate([{ opacity: 0, transform: `translateX(${way * 36}px)` }, { opacity: 1, transform: 'none' }], { duration: 360, delay: (oldSlab ? 380 : 140) + Math.min(i, 5) * 35, easing: EASE, fill: 'backwards' }))
    }
    return () => {
      // Runs just before React takes the page away, so it can still be copied.
      if (!calm()) left = { el, screen: now.current, button: el.querySelector('.primary')?.getBoundingClientRect(), copy: copyOf(el, now.current) }
    }
  }, [])
  return <div className="screen" ref={root}>{children}</div>
}

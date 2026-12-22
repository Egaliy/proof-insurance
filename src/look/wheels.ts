// A counter with number wheels, like an old adding machine. Going up, the old digit leaves at the bottom and the new one comes from above.
interface Wheel { el: HTMLElement; a: HTMLElement; b: HTMLElement; at: number; goal: number; wide: number; full: number }
const mod = (n: number) => ((n % 10) + 10) % 10
/** The digits sit on a drum: `off` is how far one has turned away, -1 above and 1 below. They stay near their place, so nothing has to be cut off. */
const turnTo = (e: HTMLElement, off: number) => { e.style.transform = `perspective(4em) translateY(${off * 58}%) rotateX(${off * -78}deg)`; e.style.opacity = String(Math.max(0, 1 - (Math.abs(off) * 1.3) ** 2)) }
const make = (tag: string, parent: HTMLElement, text = '') => { const e = document.createElement(tag); e.textContent = text; parent.append(e); return e }

/**
 * Lies exactly on top of the number inside `host` while the wheels turn, then gives way to the real text.
 * The first child of `host` is where the number starts.
 */
export class Wheels {
  private box?: HTMLElement; private row!: HTMLElement; private wheels: Wheel[] = []; private commas: { el: HTMLElement; wide: number; full: number }[] = []
  private left = 0; private sign?: HTMLElement; private signWide = 0; private digit = 0; private comma = 0; private value = 0; private frame = 0; private last = 0
  constructor(private host: HTMLElement, private prefix = '', private commasOn = false, private pull = 13, /** The host is as wide as the wheels, so words after it move along. */ private fit = false) {}

  private open(from: number) {
    this.box = make('span', this.host); this.box.className = 'wheels'; this.box.setAttribute('aria-hidden', 'true')
    this.row = make('span', this.box); this.wheels = []; this.commas = []
    this.sign = this.prefix ? make('span', this.row, this.prefix) : undefined
    // A field keeps one pixel free before its text.
    if (this.sign && this.host.querySelector('input')) this.sign.style.marginRight = '1px'
    this.measure()
    this.host.dataset.rolling = ''
    this.value = from; this.left = NaN
    this.aim(from, true)
  }
  /** How wide a digit is now. The number may change its size while it turns. */
  private measure() {
    const before = this.digit
    const probe = make('span', this.row, '0000000000'); this.digit = probe.getBoundingClientRect().width / 10 / this.scale()
    probe.textContent = '0,0,0,0,0,0,0,0,0,0,'; this.comma = probe.getBoundingClientRect().width / 10 / this.scale() - this.digit; probe.remove() // Between digits, because a comma stands closer there.
    this.signWide = this.sign ? this.sign.getBoundingClientRect().width / this.scale() : 0
    if (before && before !== this.digit) for (const w of [...this.wheels, ...this.commas]) w.wide *= this.digit / before
  }
  private scale() { return this.host.offsetWidth ? this.host.getBoundingClientRect().width / this.host.offsetWidth : 1 }
  private aim(n: number, at_once = false) {
    const text = String(n), up = n >= this.value
    while (this.wheels.length < text.length) {
      const k = this.wheels.length
      if (this.commasOn && k && k % 3 === 0) { const el = make('span', this.row, ','); this.row.insertBefore(el, this.wheels[k - 1].el); this.commas.push({ el, wide: at_once ? this.comma : 0, full: this.comma }) }
      const el = make('b', this.row); this.row.insertBefore(el, k ? (this.commasOn && k % 3 === 0 ? this.commas.at(-1)!.el : this.wheels[k - 1].el) : null)
      this.wheels.push({ el, a: make('i', el), b: make('i', el), at: 0, goal: 0, wide: at_once ? this.digit : 0, full: this.digit })
    }
    this.wheels.forEach((w, k) => {
      const on = k < text.length, d = on ? +text[text.length - 1 - k] : 0, now = mod(w.goal)
      w.full = on ? this.digit : 0
      if (d !== now) w.goal += up ? (d - now + 10) % 10 : -((now - d + 10) % 10)
      // A fast drag must not leave the wheel many turns behind.
      while (w.goal - w.at > 12) w.at += 10
      while (w.at - w.goal > 12) w.at -= 10
      if (at_once) { w.at = w.goal; w.wide = w.full }
    })
    this.commas.forEach((c, i) => { c.full = text.length > (i + 1) * 3 ? this.comma : 0 })
    this.value = n
  }
  /** Turns to `n`. `from` is only used when the wheels were at rest. */
  turn(from: number, n: number) {
    const rest = !this.box
    if (rest) this.open(from); else this.measure()
    this.aim(n)
    // The first turn is drawn at once. Without it the number would show for one frame at the left edge.
    if (rest) { this.last = performance.now(); this.tick(this.last) }
  }
  private size = ''
  private tick = (t: number) => {
    // The number may glide to another size while it turns. Its wheels follow.
    const size = getComputedStyle(this.host).fontSize
    if (size !== this.size) { if (this.size) { this.measure(); for (const w of this.wheels) if (w.full) w.full = this.digit; for (const c of this.commas) if (c.full) c.full = this.comma } this.size = size }
    const k = 1 - Math.exp(-Math.min(.05, (t - this.last) / 1000) * this.pull); this.last = t
    let busy = false
    const near = (v: number, to: number, least: number) => { if (Math.abs(to - v) < least) return to; busy = true; return v + (to - v) * k }
    for (const w of this.wheels) {
      w.at = near(w.at, w.goal, .006); w.wide = near(w.wide, w.full, .1)
      const f = Math.floor(w.at), part = w.at - f
      w.a.textContent = String(mod(f)); w.b.textContent = String(mod(f + 1))
      turnTo(w.a, part); turnTo(w.b, part - 1)
      w.el.style.width = `${w.wide}px`; w.el.style.opacity = String(Math.min(1, w.wide / this.digit))
    }
    for (const c of this.commas) { c.wide = near(c.wide, c.full, .1); c.el.style.width = `${c.wide}px`; c.el.style.opacity = String(Math.min(1, c.wide / this.comma)) }
    if (this.fit) this.host.style.width = `${[...this.wheels, ...this.commas].reduce((sum, w) => sum + w.wide, this.signWide)}px`
    // The number may get wider or narrower. The wheels glide to where the real text now stands.
    const first = this.host.firstElementChild!.getBoundingClientRect(), start = (first.left - this.host.getBoundingClientRect().left) / this.scale()
    // Without a sign the first child is the field itself, wider than its number, and the number stands in its middle.
    if (this.prefix) this.left = Number.isNaN(this.left) ? start : near(this.left, start, .05)
    else this.left = start + (first.width / this.scale() - [...this.wheels, ...this.commas].reduce((sum, w) => sum + w.wide, 0)) / 2
    this.row.style.transform = `translateX(${this.left}px)`
    if (busy) this.frame = requestAnimationFrame(this.tick); else this.stop()
  }
  stop() { cancelAnimationFrame(this.frame); this.box?.remove(); this.box = undefined; if (this.fit) this.host.style.width = ''; delete this.host.dataset.rolling }
  get turning() { return !!this.box }
}

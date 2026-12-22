import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/** A phone keeps the hover of the last thing touched. So every hover rule only counts where something can really hover. */
const realHover = {
  postcssPlugin: 'real-hover',
  Once(root: any, { AtRule }: any) {
    const found: any[] = []
    root.walkRules(/:hover/, (rule: any) => { found.push(rule) })
    for (const rule of found) {
      const hovers = rule.selectors.filter((s: string) => s.includes(':hover')), rest = rule.selectors.filter((s: string) => !s.includes(':hover'))
      // `:is(:hover, [aria-expanded=true])`: the second half still counts on a phone.
      for (const s of hovers) { const other = s.replace(/:is\(:hover, ?/g, ':is('); if (!other.includes(':hover')) rest.push(other) }
      const media = new AtRule({ name: 'media', params: '(hover: hover)' })
      media.append(rule.clone({ selectors: hovers }))
      rule.after(media)
      if (rest.length) rule.selectors = rest; else rule.remove()
    }
  },
}

export default defineConfig({ plugins: [react()], base: './', css: { postcss: { plugins: [realHover] } }, build: { rolldownOptions: { input: ['index.html', 'system.html', 'tour.html'] } } })

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Two pages: the journey, and the design system built from the same components.
export default defineConfig({ plugins: [react()], base: './', build: { rollupOptions: { input: ['index.html', 'system.html'] } } })

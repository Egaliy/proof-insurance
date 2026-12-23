import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { STORAGE_KEY, allowed, beforePrice, hasProgress, initial, parse, reducer, resume, serialise, type Screen, type State } from './machine'

export const WAIT = { quote: 2400, recalc: 1500, payment: 2000 }

const read = () => { try { return localStorage.getItem(STORAGE_KEY) } catch { return null } }
const write = (v: string) => { try { localStorage.setItem(STORAGE_KEY, v) } catch { /* private mode: the demo still works, it just cannot resume */ } }

/** Safari stops history writes that come too fast. The back button then misses a step, the page goes on. */
const mark = (how: 'push' | 'replace', at: { screen: Screen }) => { try { history[how === 'push' ? 'pushState' : 'replaceState'](at, '') } catch { /* too fast */ } }

export function useJourney() {
  const [state, dispatch] = useReducer(reducer, initial, s => { const saved = parse(read()); return saved ? resume(saved) : s })
  const [resumed, setResumed] = useState(() => hasProgress(state) && !state.policy)
  const latest = useRef(state)
  latest.current = state

  // Saved before the screen changes, so closing the tab right after paying loses nothing.
  // Only this tab's own changes are written. What it read or heard from another tab goes no further, or two tabs would answer each other for ever.
  const known = useRef(state)
  useLayoutEffect(() => { if (state !== known.current) { known.current = state; write(serialise(state)) } }, [state])

  // Another tab of the same browser: follow it, so two tabs cannot disagree.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return
      const other = parse(e.newValue)
      if (other) { known.current = other; dispatch({ type: 'hydrate', state: other }) }
    }
    addEventListener('storage', onStorage)
    return () => removeEventListener('storage', onStorage)
  }, [])

  // The simulated server. A reload in the middle asks again with the same key.
  const { request } = state
  useEffect(() => {
    if (!request) return
    const t = setTimeout(() => dispatch({ type: 'settled', key: request.key }), WAIT[request.kind])
    return () => clearTimeout(t)
  }, [request])

  // Browser back and forward move through the journey.
  useEffect(() => {
    if (state.screen === 'rating') return
    const at = (history.state as { screen?: Screen } | null)?.screen
    if (!at) mark('replace', { screen: state.screen })
    else if (at !== state.screen) mark('push', { screen: state.screen })
  }, [state.screen])

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const s: State = latest.current
      const asked = (e.state as { screen?: Screen } | null)?.screen
      if (!asked) return
      if (s.request) { // stay with the running request
        mark('push', { screen: s.request.kind === 'payment' ? 'checkout' : s.request.kind === 'recalc' ? 'quote' : beforePrice(s) })
        return
      }
      if (s.screen === 'rating') {
        mark('push', { screen: beforePrice(s) })
        dispatch({ type: 'go', screen: beforePrice(s) })
        return
      }
      mark('replace', { screen: allowed(s, asked) })
      dispatch({ type: 'go', screen: asked })
    }
    addEventListener('popstate', onPop)
    return () => removeEventListener('popstate', onPop)
  }, [])

  return { state, dispatch, resumed, dismissResumed: () => setResumed(false) }
}

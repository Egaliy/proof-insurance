// Text that is being typed somewhere else. Only the new letters move, the ones that are there stay still.
import { useEffect, useState, type CSSProperties } from 'react'

interface Letter { id: number; c: string; wait: number }
let last = 0
/** Keeps the letters both texts start and end with. The rest is new, and comes in one after another. */
function next(was: Letter[], text: string): Letter[] {
  const to = [...text]
  let a = 0, z = 0
  while (a < was.length && a < to.length && was[a].c === to[a]) a++
  while (z < was.length - a && z < to.length - a && was[was.length - 1 - z].c === to[to.length - 1 - z]) z++
  const fresh = to.slice(a, to.length - z), step = Math.min(34, 520 / fresh.length)
  return [...was.slice(0, a), ...fresh.map((c, i) => ({ id: ++last, c, wait: Math.round(i * step) })), ...was.slice(was.length - z)]
}

/** `caret` shows a bar behind the last letter while someone types. */
export function Written({ text, caret }: { text: string; caret?: boolean }) {
  const [now, setNow] = useState(() => ({ text, letters: next([], text).map(l => ({ ...l, wait: -1 })) })), [typing, setTyping] = useState(false)
  if (now.text !== text) { setNow({ text, letters: next(now.letters, text) }); setTyping(true) }
  useEffect(() => { if (!typing) return; const t = setTimeout(() => setTyping(false), 1100); return () => clearTimeout(t) }, [text, typing])
  // Words stay whole at the end of a line. Only a word longer than the line breaks.
  const words: Letter[][] = [[]]
  for (const l of now.letters) if (l.c === ' ') words.push([]); else words.at(-1)!.push(l)
  return <><span className="sr">{text}</span><span className="written" aria-hidden="true">{words.map((w, i) => <span key={i}>{i > 0 && ' '}<span className="word">
    {w.map(l => <i key={l.id} className={l.wait < 0 ? undefined : 'new'} style={l.wait > 0 ? { '--wait': `${l.wait}ms` } as CSSProperties : undefined}>{l.c}</i>)}
    {caret && i === words.length - 1 && <b className="caret" data-on={typing || undefined} />}</span></span>)}</span></>
}

/** A short name is set large, a long one smaller, so it always fills the card well. */
export function sizeFor(text: string) {
  const longest = Math.max(...text.split(' ').map(w => w.length))
  return [46, 38, 32].find(s => longest * s * .56 < 350 && text.length * s * .54 < 600) ?? 28
}

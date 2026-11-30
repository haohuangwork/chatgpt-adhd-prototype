import { useLayoutEffect, useState, type RefObject } from 'react'

/**
 * Simulated streaming: a new reply appears word by word, the way ChatGPT streams tokens.
 *
 * The prototype's replies are prepared, so the whole reply is rendered at once. This hook only
 * changes what is *shown*, without touching the text React owns:
 *   - text after the reveal point is made transparent with the CSS Custom Highlight API
 *     (`::highlight(stream-pending)` in index.css);
 *   - elements that come entirely after the reveal point get `data-stream-pending` (display: none),
 *     so the reply grows downwards like a real stream, and buttons or cards appear when reached.
 *
 * Each reply streams once per page session (keyed by message id). Reduced motion shows it at once.
 * Clicking or pressing a key inside the reply shows the rest immediately.
 */

const streamed = new Set<string>()
const PENDING = 'data-stream-pending'
const HIGHLIGHT = 'stream-pending'

type HighlightRegistry = { get(name: string): { add(r: Range): void; delete(r: Range): void } | undefined; set(name: string, h: unknown): void }

function highlightRegistry(): HighlightRegistry | null {
  const css = (globalThis as { CSS?: { highlights?: HighlightRegistry } }).CSS
  const H = (globalThis as { Highlight?: new () => unknown }).Highlight
  if (!css?.highlights || !H) return null
  if (!css.highlights.get(HIGHLIGHT)) css.highlights.set(HIGHLIGHT, new H())
  return css.highlights
}

function follows(cur: Node, el: Element) {
  return !el.contains(cur) && (cur.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
}

/** Pass `id: null` to show the content at once. Returns true while the reply is still streaming. */
export function useStreamReveal(ref: RefObject<HTMLElement | null>, id: string | null, onProgress?: () => void): boolean {
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const [streaming, setStreaming] = useState(() => id !== null && !streamed.has(id) && !reduced)

  useLayoutEffect(() => {
    const root = ref.current
    if (!root || !streaming || id === null) return
    streamed.add(id)

    // Visible text, in reading order (collapsed sections and other hidden text are skipped).
    const nodes: Text[] = []
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const t = n as Text
      if (t.data.trim() && t.parentElement && t.parentElement.getClientRects().length > 0) nodes.push(t)
    }
    if (!nodes.length) {
      const r = requestAnimationFrame(() => setStreaming(false))
      return () => cancelAnimationFrame(r)
    }
    const total = nodes.reduce((sum, t) => sum + t.data.length, 0)
    // About 400 characters a second, but never longer than ~4 seconds for a long reply.
    const speed = Math.max(0.4, total / 4000)

    const registry = highlightRegistry()
    const range = document.createRange()
    registry?.get(HIGHLIGHT)?.add(range)
    const pending = new Set<Element>()

    let index = 0
    let offset = 0
    let raf = 0
    let last = performance.now()
    let budget = 0

    const apply = () => {
      const cur = nodes[index]
      // Reveal elements that the reveal point has reached or passed.
      for (const el of pending) {
        if (!el.isConnected || !follows(cur, el)) {
          el.removeAttribute(PENDING)
          pending.delete(el)
        }
      }
      // Hide elements that come entirely after it, level by level along the path to the root.
      for (let a: Element | null = cur.parentElement; a && root.contains(a); a = a.parentElement) {
        for (const c of Array.from(a.children)) {
          if (!pending.has(c) && follows(cur, c)) {
            c.setAttribute(PENDING, '')
            pending.add(c)
          }
        }
        if (a === root) break
      }
      range.setStart(cur, offset)
      range.setEnd(root, root.childNodes.length)
      onProgress?.()
    }

    const finish = () => {
      cancelAnimationFrame(raf)
      for (const el of pending) el.removeAttribute(PENDING)
      pending.clear()
      registry?.get(HIGHLIGHT)?.delete(range)
      root.removeEventListener('pointerdown', finish)
      root.removeEventListener('keydown', finish)
      setStreaming(false)
      onProgress?.()
    }

    const tick = (now: number) => {
      budget += (now - last) * speed
      last = now
      while (budget >= 1 && index < nodes.length) {
        const text = nodes[index].data
        // Advance to the end of the next word.
        let next = offset
        while (next < text.length && /\s/.test(text[next])) next++
        while (next < text.length && !/\s/.test(text[next])) next++
        budget -= Math.max(1, next - offset)
        offset = next
        if (offset >= text.length) {
          index++
          offset = 0
        }
      }
      if (index >= nodes.length) return finish()
      apply()
      raf = requestAnimationFrame(tick)
    }

    apply()
    root.addEventListener('pointerdown', finish)
    root.addEventListener('keydown', finish)
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      for (const el of pending) el.removeAttribute(PENDING)
      registry?.get(HIGHLIGHT)?.delete(range)
      root.removeEventListener('pointerdown', finish)
      root.removeEventListener('keydown', finish)
    }
    // Runs once per reply; onProgress is read when called.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [streaming])

  return streaming
}

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { SectionId } from '../../content/types'
import { FROM_SELECTION, useConversation, type Excerpt } from '../../state/store'

interface Pending {
  excerpt: Excerpt
  rect: { top: number; left: number; bottom: number }
}

function closestPassage(node: Node | null): HTMLElement | null {
  const el = node instanceof HTMLElement ? node : node?.parentElement
  return el?.closest<HTMLElement>('[data-passage-id]') ?? null
}

/** Character offset of (container, offset) within the passage's text span. */
function offsetIn(passage: HTMLElement, container: Node, offset: number): number {
  const textEl = passage.querySelector('[data-passage-text]')
  if (!textEl) return 0
  const r = document.createRange()
  r.selectNodeContents(textEl)
  try {
    r.setEnd(container, offset)
  } catch {
    return 0
  }
  return r.toString().length
}

function readSelection(root: HTMLElement): Pending | null {
  const sel = window.getSelection()
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return null
  const range = sel.getRangeAt(0)
  if (!root.contains(range.commonAncestorContainer)) return null
  const raw = sel.toString()
  const text = raw.replace(/\s+/g, ' ').trim()
  if (text.length < 2) return null

  const startP = closestPassage(range.startContainer)
  const endP = closestPassage(range.endContainer)
  const passage = startP ?? endP
  if (!passage) return null
  const full = passage.querySelector('[data-passage-text]')?.textContent ?? ''

  let start = 0
  let end = full.length
  if (startP && startP === endP) {
    start = offsetIn(passage, range.startContainer, range.startOffset)
    end = offsetIn(passage, range.endContainer, range.endOffset)
  } else if (startP) {
    start = offsetIn(passage, range.startContainer, range.startOffset)
  } else {
    end = offsetIn(passage, range.endContainer, range.endOffset)
  }
  // Trim whitespace from the highlighted range.
  while (start < end && /\s/.test(full[start])) start++
  while (end > start && /\s/.test(full[end - 1])) end--
  if (end <= start) return null

  const b = range.getBoundingClientRect()
  return {
    excerpt: {
      passageId: passage.dataset.passageId!,
      sectionId: (passage.dataset.sectionId as SectionId) || undefined,
      text: text.length > 320 ? `${text.slice(0, 320)}…` : text,
      start,
      end,
    },
    rect: { top: b.top, bottom: b.bottom, left: b.left + b.width / 2 },
  }
}

/**
 * B3 entry point for pointer users: a small contextual toolbar above selected response text.
 * "Ask in Context" opens the side chat; "Ask ChatGPT" quotes the passage into the main composer
 * (the existing ChatGPT behaviour shown in the B3 concept). Esc dismisses the toolbar.
 */
export function SelectionToolbar({ rootRef, onQuote }: { rootRef: React.RefObject<HTMLElement | null>; onQuote(text: string): void }) {
  const { actions } = useConversation()
  const [pending, setPending] = useState<Pending | null>(null)
  const pointerDown = useRef(false)
  const toolbarRef = useRef<HTMLDivElement>(null)
  // Width follows the labels; measured after render so the toolbar can be centred and kept on screen.
  const [measured, setMeasured] = useState(240)
  useLayoutEffect(() => {
    const w = toolbarRef.current?.offsetWidth
    if (w) setMeasured((m) => (Math.abs(w - m) > 1 ? w : m))
  }, [pending])

  const update = useCallback(() => {
    const root = rootRef.current
    if (!root) return
    setPending(readSelection(root))
  }, [rootRef])

  useEffect(() => {
    const root = rootRef.current
    const onDown = (e: PointerEvent) => {
      if (toolbarRef.current?.contains(e.target as Node)) return
      pointerDown.current = true
      setPending(null)
    }
    const onUp = () => {
      pointerDown.current = false
      window.setTimeout(update, 0)
    }
    // Touch screens select with long-press and drag handles, which don't end in a pointerup on the text,
    // so a settled selection change also brings up the toolbar.
    let settle: number | undefined
    const onSelChange = () => {
      if (pointerDown.current) return
      const sel = window.getSelection()
      if (!sel || sel.isCollapsed) {
        setPending(null)
        return
      }
      window.clearTimeout(settle)
      settle = window.setTimeout(update, 300)
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPending(null)
        return
      }
      if (e.shiftKey) update()
    }
    const onScroll = () => setPending((p) => (p ? readSelection(rootRef.current!) : p))
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('pointerup', onUp)
    document.addEventListener('selectionchange', onSelChange)
    document.addEventListener('keyup', onKeyUp)
    root?.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.clearTimeout(settle)
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('pointerup', onUp)
      document.removeEventListener('selectionchange', onSelChange)
      document.removeEventListener('keyup', onKeyUp)
      root?.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [rootRef, update])

  if (!pending) return null

  const width = measured
  const above = pending.rect.top > 120
  const top = above ? pending.rect.top - 48 : pending.rect.bottom + 8
  const left = Math.min(Math.max(pending.rect.left - width / 2, 8), window.innerWidth - width - 8)

  const ask = () => {
    const p = pending
    setPending(null)
    window.getSelection()?.removeAllRanges()
    // The toolbar is gone once the side chat opens; on close, focus returns to the side chat's marker
    // (if kept) or the passage's own side-chat button.
    actions.openContext(p.excerpt, FROM_SELECTION)
  }
  const quote = () => {
    const p = pending
    setPending(null)
    window.getSelection()?.removeAllRanges()
    onQuote(p.excerpt.text)
  }

  return (
    <div
      ref={toolbarRef}
      role="toolbar"
      aria-label="Actions for selected text"
      style={{ top, left }}
      // 12px radius; text sits 12px from the edge (4px container + 8px button padding), no icons (design review).
      className="fixed z-30 flex h-10 animate-fade-in items-center gap-1 rounded-[12px] bg-surface p-1 shadow-float"
      onMouseDown={(e) => e.preventDefault()}
    >
      <button type="button" onClick={quote} className="flex h-8 items-center rounded-[8px] px-2 text-body-sm font-medium whitespace-nowrap text-ink hover:bg-hover">
        Ask ChatGPT
      </button>
      <span className="h-5 w-px bg-line" aria-hidden="true" />
      <button type="button" onClick={ask} className="flex h-8 items-center rounded-[8px] px-2 text-body-sm font-medium whitespace-nowrap text-ink hover:bg-hover">
        Start in side chat
      </button>
    </div>
  )
}

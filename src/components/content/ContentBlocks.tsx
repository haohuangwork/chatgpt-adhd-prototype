import type { ReactNode } from 'react'
import { MessageSquareQuote } from 'lucide-react'
import type { Block, Rich } from '../../content/types'
import { richToText } from '../../content/types'
import type { SectionId } from '../../content/types'
import { useConversation } from '../../state/store'
import { cx } from '../../lib/hooks'

/** Renders rich text, splitting segments so an optional [start, end) range is wrapped in <mark>. */
export function renderRich(rich: Rich, highlight?: [number, number] | null): ReactNode[] {
  const segs = (typeof rich === 'string' ? [rich] : rich).map((s) => (typeof s === 'string' ? { text: s, bold: false } : { text: s.b, bold: true }))
  const out: ReactNode[] = []
  let offset = 0
  segs.forEach((seg, i) => {
    const segStart = offset
    const segEnd = offset + seg.text.length
    offset = segEnd
    const parts: { text: string; marked: boolean }[] = []
    if (!highlight || highlight[1] <= segStart || highlight[0] >= segEnd) {
      parts.push({ text: seg.text, marked: false })
    } else {
      const a = Math.max(highlight[0], segStart) - segStart
      const b = Math.min(highlight[1], segEnd) - segStart
      if (a > 0) parts.push({ text: seg.text.slice(0, a), marked: false })
      parts.push({ text: seg.text.slice(a, b), marked: true })
      if (b < seg.text.length) parts.push({ text: seg.text.slice(b), marked: false })
    }
    parts.forEach((p, j) => {
      const content = seg.bold ? <strong className="font-semibold">{p.text}</strong> : p.text
      out.push(
        p.marked ? (
          <mark key={`${i}-${j}`} data-anchor-mark className="rounded-[3px] bg-highlight text-ink underline decoration-accent decoration-2 underline-offset-4">
            {content}
          </mark>
        ) : (
          <span key={`${i}-${j}`}>{content}</span>
        ),
      )
    })
  })
  return out
}

interface PassageProps {
  id: string
  rich: Rich
  as?: 'p' | 'li' | 'div'
  sectionId?: SectionId
  /** Whether to offer the keyboard "Ask in Context" button (off inside the side chat itself). */
  askable?: boolean
  className?: string
}

/**
 * A selectable unit of AI-generated text. Carries:
 *  - data-passage-id, used by the selection toolbar (B3) to locate the source of a selection
 *  - an "Ask in Context" button, the keyboard-accessible alternative to text selection
 *  - the anchor highlight while the side chat is open for this passage
 */
export function Passage({ id, rich, as: Tag = 'p', sectionId, askable = true, className }: PassageProps) {
  const { state, actions } = useConversation()
  const full = richToText(rich)
  const ex = state.context.excerpt
  const highlighted = state.context.open && ex?.passageId === id ? ([ex.start, ex.end] as [number, number]) : null
  const btnId = `ask-btn-${id}`
  const shortLabel = full.split(/\s+/).slice(0, 6).join(' ')

  if (!askable) return <Tag className={className}>{renderRich(rich)}</Tag>

  return (
    <Tag data-passage-id={id} data-section-id={sectionId} className={cx('group/passage relative pr-7', className)}>
      <span data-passage-text>{renderRich(rich, highlighted)}</span>
      {/* Zero-width inline anchor: the button floats after the last word without ever forcing a line wrap. */}
      <span className="relative inline-block h-[1em] w-0 align-baseline select-none">
        <button
          id={btnId}
          type="button"
          onClick={() => actions.openContext({ passageId: id, sectionId, text: full, start: 0, end: full.length }, btnId)}
          aria-label={`Ask in Context about: “${shortLabel}…”`}
          title="Ask in Context about this passage"
          className={cx(
            'absolute top-1/2 left-1 inline-flex size-6 -translate-y-[40%] items-center justify-center rounded-md text-ink-2',
            'opacity-0 transition-opacity group-hover/passage:opacity-100 focus-visible:opacity-100 hover:bg-hover hover:text-ink',
            '[@media(pointer:coarse)]:opacity-100',
            highlighted && 'text-accent opacity-100',
          )}
        >
          <MessageSquareQuote className="size-4" aria-hidden="true" />
        </button>
      </span>
    </Tag>
  )
}

interface BlocksProps {
  blocks: Block[]
  scope: string
  sectionId?: SectionId
  small?: boolean
  askable?: boolean
  className?: string
}

export function ContentBlocks({ blocks, scope, sectionId, small, askable = true, className }: BlocksProps) {
  return (
    <div className={cx('flex flex-col gap-3 text-ink', small ? 'text-body-sm' : 'text-body', className)}>
      {blocks.map((b, i) => {
        const pid = `${scope}.${i}`
        if (b.type === 'p') return <Passage key={pid} id={pid} rich={b.text} sectionId={sectionId} askable={askable} />
        if (b.type === 'tip')
          return (
            <div key={pid} className="rounded-xl bg-surface-2 px-4 py-3">
              <p className="mb-0.5 text-caption font-semibold tracking-wide text-ink-2 uppercase">{b.label}</p>
              <Passage id={pid} rich={b.text} sectionId={sectionId} askable={askable} />
            </div>
          )
        const List = b.type === 'ol' ? 'ol' : 'ul'
        return (
          <List key={pid} className={cx('flex flex-col gap-1.5 pl-6', b.type === 'ol' ? 'list-decimal' : 'list-disc', 'marker:text-ink-2')}>
            {b.items.map((it, j) => (
              <Passage key={`${pid}.${j}`} id={`${pid}.${j}`} as="li" rich={it} sectionId={sectionId} askable={askable} className="pl-1" />
            ))}
          </List>
        )
      })}
    </div>
  )
}

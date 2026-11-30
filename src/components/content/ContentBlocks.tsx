import { Fragment, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { MessageSquareQuote } from 'lucide-react'
import type { Block, Rich } from '../../content/types'
import { richToText } from '../../content/types'
import type { SectionId } from '../../content/types'
import { excerptKey, sideChatHasContent, useConversation } from '../../state/store'
import { cx } from '../../lib/hooks'
import commentIcon from '../../assets/figma/comment.svg'

/** A highlighted character range inside a passage. */
export interface TextMark {
  key: string
  start: number
  end: number
  /** Always tinted (the passage the open side chat is about). Otherwise tinted only while hovered. */
  active: boolean
}

interface MarkHandlers {
  hoverKey?: string | null
  onHover?: (key: string | null) => void
  /** Click on an asked excerpt (not the one currently open) reopens its side chat. */
  onActivate?: (key: string) => void
}

const MARK_ON = 'bg-mark-bg text-ink shadow-[inset_0_-1px_0_var(--color-mark-line)]'

/**
 * Renders rich text, splitting segments at every mark boundary. Marked pieces become <mark> elements
 * carrying data-mark-key, so the side chat's anchor and earlier asked passages can be found and styled.
 */
export function renderRich(rich: Rich, marks: TextMark[] = [], handlers: MarkHandlers = {}): ReactNode[] {
  const segs = (typeof rich === 'string' ? [rich] : rich).map((s) => (typeof s === 'string' ? { text: s, bold: false } : { text: s.b, bold: true }))
  const cuts = new Set<number>()
  for (const m of marks) {
    cuts.add(m.start)
    cuts.add(m.end)
  }
  const out: ReactNode[] = []
  let offset = 0
  segs.forEach((seg, i) => {
    const segStart = offset
    const segEnd = offset + seg.text.length
    offset = segEnd
    const points = [segStart, ...[...cuts].filter((c) => c > segStart && c < segEnd).sort((a, b) => a - b), segEnd]
    for (let j = 0; j < points.length - 1; j++) {
      const a = points[j]
      const b = points[j + 1]
      if (a === b) continue
      const text = seg.text.slice(a - segStart, b - segStart)
      const content = seg.bold ? <strong className="font-semibold">{text}</strong> : text
      // The open excerpt wins over earlier ones where they overlap.
      const covering = marks.filter((m) => m.start <= a && m.end >= b)
      const mark = covering.find((m) => m.active) ?? covering[0]
      if (!mark) {
        out.push(<span key={`${i}-${j}`}>{content}</span>)
        continue
      }
      const on = mark.active || handlers.hoverKey === mark.key
      out.push(
        <mark
          key={`${i}-${j}`}
          data-mark-key={mark.key}
          data-anchor-mark={mark.active || undefined}
          onMouseEnter={() => handlers.onHover?.(mark.key)}
          onMouseLeave={() => handlers.onHover?.(null)}
          onClick={
            !mark.active && handlers.onActivate
              ? () => {
                  // A drag to select text also ends in a click — only a plain click opens the side chat.
                  if (window.getSelection()?.isCollapsed !== false) handlers.onActivate!(mark.key)
                }
              : undefined
          }
          title={!mark.active && handlers.onActivate ? 'Open the side chat about this text' : undefined}
          className={cx(
            'rounded-[2px] text-inherit transition-colors',
            on ? MARK_ON : 'bg-transparent',
            !mark.active && handlers.onActivate && 'cursor-pointer',
          )}
        >
          {content}
        </mark>,
      )
    }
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
 *  - a keyboard-accessible button to start a side chat on the whole passage
 *  - the tinted anchor while the side chat is open for this passage
 *  - after the side chat closes: a comment icon in the margin for every excerpt the student asked about.
 *    Hovering the icon or the excerpt tints the excerpt; the icon reopens that side chat.
 */
export function Passage({ id, rich, as: Tag = 'p', sectionId, askable = true, className }: PassageProps) {
  const { state, actions } = useConversation()
  const ref = useRef<HTMLElement | null>(null)
  const [hoverKey, setHoverKey] = useState<string | null>(null)
  const [iconTops, setIconTops] = useState<Record<string, number>>({})
  const full = richToText(rich)
  const btnId = `ask-btn-${id}`
  const shortLabel = full.split(/\s+/).slice(0, 6).join(' ')

  const { open, excerpt, excerpts, threads } = state.context
  const activeKey = open && excerpt?.passageId === id ? excerptKey(excerpt) : null
  // Excerpts in this passage with a kept side chat: at least one message, or a non-blank draft.
  const asked = Object.entries(excerpts).filter(([key, e]) => e.passageId === id && sideChatHasContent(state.context, key))
  const marks: TextMark[] = asked.map(([key, e]) => ({ key, start: e.start, end: e.end, active: key === activeKey }))
  if (activeKey && excerpt && !marks.some((m) => m.key === activeKey)) marks.push({ key: activeKey, start: excerpt.start, end: excerpt.end, active: true })
  const askedSignature = asked.map(([k]) => k).join(',')

  // Place each comment icon on the line where its excerpt starts.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !askedSignature) return
    const measure = () => {
      const next: Record<string, number> = {}
      for (const key of askedSignature.split(',')) {
        const first = el.querySelector<HTMLElement>(`[data-mark-key="${CSS.escape(key)}"]`)
        if (first) next[key] = first.offsetTop
      }
      setIconTops((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [askedSignature])

  if (!askable) return <Tag className={className}>{renderRich(rich)}</Tag>

  return (
    <Tag
      ref={(node: HTMLElement | null) => {
        ref.current = node
      }}
      data-passage-id={id}
      data-section-id={sectionId}
      className={cx('group/passage relative pr-7', className)}
    >
      <span data-passage-text>
        {renderRich(rich, marks, {
          hoverKey,
          onHover: setHoverKey,
          // Same action as the margin icon (which is the keyboard-reachable version of this).
          onActivate: (key) => {
            const e = excerpts[key]
            if (e) actions.openContext(e, `asked-${key}`)
          },
        })}
      </span>
      {/* Keyboard alternative to selecting text: invisible to pointer users (design review removed the
          hover icon), it appears when reached with Tab. Zero-width anchor so it never forces a line wrap.
          It is visible on keyboard focus and clickable while focused (:focus, not :focus-visible), and a mouse press does not
          move focus away: before, pressing the mouse on it could drop its focus-visible state (Safari moves
          focus off buttons on mousedown), so it turned pointer-events:none mid-click and the click was lost. */}
      <span className="relative inline-block h-[1em] w-0 align-baseline select-none">
        <button
          id={btnId}
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => actions.openContext({ passageId: id, sectionId, text: full, start: 0, end: full.length }, btnId)}
          aria-label={`Start a side chat about: “${shortLabel}…”`}
          title="Start a side chat about this passage"
          className={cx(
            'absolute top-1/2 left-1 inline-flex size-6 -translate-y-[40%] items-center justify-center rounded-md text-ink-2',
            // Shown only for keyboard focus: after a mouse user closes a blank side chat, focus returns here
            // but the icon stays hidden. Clickability still follows :focus (see above).
            'pointer-events-none opacity-0 focus:pointer-events-auto focus-visible:bg-hover focus-visible:text-ink focus-visible:opacity-100',
          )}
        >
          <MessageSquareQuote className="size-4" aria-hidden="true" />
        </button>
      </span>
      {asked.map(([key, e], i) => {
        const top = iconTops[key]
        if (top === undefined) return null
        // Icons for excerpts starting on the same line sit side by side.
        const sameLineBefore = asked.slice(0, i).filter(([k]) => iconTops[k] === top).length
        const preview = e.text.length > 48 ? `${e.text.slice(0, 48)}…` : e.text
        const iconId = `asked-${key}`
        // A side chat with messages reopens as it was; one with only a draft resumes that draft.
        const hasMessages = (threads[key]?.length ?? 0) > 0
        const verb = hasMessages ? 'Reopen side chat' : 'Resume draft'
        return (
          <button
            key={key}
            id={iconId}
            type="button"
            onClick={() => actions.openContext(e, iconId)}
            onMouseEnter={() => setHoverKey(key)}
            onMouseLeave={() => setHoverKey(null)}
            onFocus={() => setHoverKey(key)}
            onBlur={() => setHoverKey(null)}
            aria-label={`${verb} about “${preview}”`}
            title={verb}
            style={{ top: top - 1, marginRight: sameLineBefore * 30 }}
            className={cx(
              // Inside the reserved right space on narrow screens; in the page margin when there is room (Figma 184:11664).
              'absolute right-0.5 inline-flex size-7 items-center justify-center rounded-md transition-colors select-none min-[900px]:-right-10',
              // Grey hover on the icon itself only; hovering the text does not restyle the icon.
              'hover:bg-row-hover-strong focus-visible:bg-row-hover-strong',
            )}
          >
            <img src={commentIcon} alt="" aria-hidden="true" width={24} height={24} draggable={false} className="size-6" />
          </button>
        )
      })}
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
        // Figma feedback: "Try this" no longer sits in its own grey box. It stays as the one concrete
        // suggestion each level offers, written as a bold-labelled sentence like "Next step".
        if (b.type === 'tip') {
          const body = typeof b.text === 'string' ? [b.text] : b.text
          return <Passage key={pid} id={pid} rich={[{ b: `${b.label}: ` }, ...body]} sectionId={sectionId} askable={askable} />
        }
        if (b.type === 'flow')
          return (
            <ol key={pid} aria-label={b.label} className="flex flex-wrap items-center gap-x-1.5 gap-y-2 text-body-sm">
              {b.steps.map((step, j) => (
                <li key={j} className="flex items-center gap-1.5">
                  <span className="rounded-full border border-line bg-surface px-3 py-1 text-ink">{step}</span>
                  {j < b.steps.length - 1 && (
                    <span aria-hidden="true" className="text-ink-2">
                      →
                    </span>
                  )}
                </li>
              ))}
            </ol>
          )
        if (b.type === 'glossary')
          return (
            <section key={pid} aria-label={b.label} className="rounded-xl border border-line px-4 py-3">
              <p className="pb-2 text-body-sm font-semibold text-ink">{b.label}</p>
              <dl className="grid grid-cols-1 gap-x-4 gap-y-1 text-body-sm sm:grid-cols-[140px_1fr]">
                {b.items.map(([term, meaning]) => (
                  <Fragment key={term}>
                    <dt className="font-medium text-ink">{term}</dt>
                    <dd className="mb-1.5 text-ink-2 sm:mb-1">{meaning}</dd>
                  </Fragment>
                ))}
              </dl>
            </section>
          )
        if (b.type === 'table')
          return (
            <div key={pid} className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full min-w-[420px] border-collapse text-left text-body-sm">
                <caption className="sr-only">{b.label}</caption>
                <thead className="bg-surface-2 text-ink-2">
                  <tr>
                    {b.head.map((h) => (
                      <th key={h} scope="col" className="px-3 py-2 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {b.rows.map((r, j) => (
                    <tr key={j} className="border-t border-line-soft">
                      {r.map((c, k) =>
                        k === 0 ? (
                          <th key={k} scope="row" className="px-3 py-2 font-medium text-ink">
                            {c}
                          </th>
                        ) : (
                          <td key={k} className="px-3 py-2 text-ink">
                            {c}
                          </td>
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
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

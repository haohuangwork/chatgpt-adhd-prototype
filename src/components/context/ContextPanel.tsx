import { useEffect, useRef, type ReactNode, type RefObject } from 'react'
import { ArrowUp } from 'lucide-react'
import { excerptKey, useConversation } from '../../state/store'
import { ContentBlocks } from '../content/ContentBlocks'
import { ThinkingIndicator } from '../chat/Messages'
import { IconButton } from '../ui/IconButton'
import { FigmaIcon } from '../ui/FigmaIcon'
import { cx, useMediaQuery } from '../../lib/hooks'
import { useStreamReveal } from '../../lib/useStreamReveal'
import sidebarIcon from '../../assets/figma/sidebar.svg'
import closeIcon from '../../assets/figma/close-x.svg'
import arrowCurvedRight from '../../assets/figma/arrow-curved-right.svg'
import composerPlus from '../../assets/figma/composer-plus.svg'
import composerMic from '../../assets/figma/composer-mic.svg'

/**
 * Width of the floating card: 385px as in Figma (184:11670), 340px below 1440px wide to cover less of the
 * reply. MainColumn uses the same value to slide the reply clear of the card.
 */
export function sideChatWidth(viewportWidth: number): number {
  return Math.min(viewportWidth >= 1440 ? 385 : 340, viewportWidth - 32)
}

/**
 * B3 — side chat (Figma 184:10913).
 * Desktop: a floating card on the right of the canvas. It does not split the page or reflow the reply.
 * Narrow screens (< 900px): a bottom sheet over a dimmed page, modal, closed with the close button, Esc or the backdrop.
 * Closing keeps a side chat that has messages or a draft (marker in the text) and discards a blank one.
 * Side-chat turns stay out of the main conversation unless the student picks "Continue in main chat".
 */
export function ContextPanel({ modal }: { modal: boolean }) {
  const { state, actions } = useConversation()
  const { excerpt, threads, drafts, thinking } = state.context
  useMediaQuery('(min-width: 1440px)') // re-render when crossing the width breakpoint
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const logRef = useRef<HTMLDivElement>(null)
  const thread = excerpt ? (threads[excerptKey(excerpt)] ?? []) : []
  const key = excerpt ? excerptKey(excerpt) : ''

  // The student explicitly opened the side chat, so move focus to its question field.
  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true })
  }, [key])

  // Keep the newest side-chat turn in view inside the card (does not move the main reply).
  useEffect(() => {
    const el = logRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [thread.length, thinking])

  if (!excerpt) return null

  const card = (
    <section
      role="dialog"
      aria-modal={modal || undefined}
      aria-labelledby="side-chat-title"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          actions.closeContext()
        }
      }}
      className={cx(
        'pointer-events-auto flex flex-col overflow-hidden border border-line bg-surface',
        modal
          ? 'h-[80dvh] w-full animate-sheet-up rounded-t-[28px] border-b-0 shadow-float'
          : 'h-[min(520px,calc(100dvh-160px))] animate-slide-in rounded-[32px] shadow-[0_0_0_0.5px_rgba(0,0,0,0.04),0_4px_16px_rgba(0,0,0,0.1)]',
      )}
      style={modal ? undefined : { width: sideChatWidth(window.innerWidth) }}
    >
      {/* Header */}
      <div className="border-b border-line-soft p-4">
        {modal && <div aria-hidden="true" className="mx-auto -mt-2 mb-2 h-1 w-9 rounded-full bg-surface-3" />}
        <div className="flex items-center gap-1">
          <img src={sidebarIcon} alt="" aria-hidden="true" width={24} height={24} className="size-6 shrink-0" draggable={false} />
          <h2 id="side-chat-title" className="min-w-0 flex-1 text-heading3 text-ink">
            Side Chat
          </h2>
          {/* Closing keeps a side chat that has messages or a draft; it can be reopened from the text. */}
          <IconButton
            label="Close side chat"
            onClick={actions.closeContext}
            className="text-ink"
            tooltip={{ text: 'Close side chat', placement: 'below', align: 'end' }}
          >
            <img src={closeIcon} alt="" aria-hidden="true" width={24} height={24} className="size-6" draggable={false} />
          </IconButton>
        </div>
        <p className="text-caption text-ink-2">Stays separate from the main conversation</p>
      </div>

      {/* Thread */}
      <div ref={logRef} role="log" aria-label="Side chat messages" className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {/* Starts empty (design review): the student simply asks a follow-up in the composer below. */}
        <div className="flex flex-col gap-4">
          {thread.map((m) =>
            m.role === 'user' ? (
              <div key={m.id} className="ml-auto max-w-[85%] rounded-bubble bg-surface-2 px-3.5 py-2 text-body break-words text-ink">
                <span className="sr-only">You asked: </span>
                {m.text}
              </div>
            ) : (
              <SideReply key={m.id} id={m.id} logRef={logRef}>
                <span className="sr-only">ChatGPT answered: </span>
                <ContentBlocks blocks={m.blocks ?? []} scope={m.id} askable={false} />
                {m.suggestion === 'moved' ? (
                  <p className="text-caption text-ink-2">Continued in the main chat.</p>
                ) : (
                  <button type="button" onClick={() => actions.continueInMain(m.id, m.question ?? '')} className={CHIP}>
                    Continue in main chat
                  </button>
                )}
              </SideReply>
            ),
          )}
          {thinking && <ThinkingIndicator />}
        </div>
      </div>

      {/* Composer with the quoted passage */}
      <div className="p-4 pt-2">
        <SideComposer quote={excerpt.text} value={drafts[key] ?? ''} onChange={actions.setDraft} onSend={actions.sendSide} inputRef={inputRef} />
      </div>
    </section>
  )

  if (modal)
    return (
      <div className="fixed inset-0 z-40 flex flex-col justify-end">
        {/* Backdrop: tapping it closes the sheet (the close button and Esc do the same). */}
        <div aria-hidden="true" onClick={actions.closeContext} className="absolute inset-0 animate-fade-in bg-black/30" />
        <div className="relative">{card}</div>
      </div>
    )

  return (
    <div className="pointer-events-none fixed top-[52px] right-6 bottom-0 z-30 flex items-center">
      {card}
    </div>
  )
}

const CHIP =
  'rounded-full border border-line bg-surface px-3 py-2 text-left text-body-sm text-ink transition-colors hover:border-line-strong hover:bg-surface-2'

/**
 * Side-chat composer from Figma (184:11688): quote banner on top, then + / text / mic / send.
 * The draft lives in the store per side chat, so closing or switching chats keeps it.
 * The quote is always shown: it is what the side chat is about.
 */
function SideComposer({
  quote,
  value,
  onChange,
  onSend,
  inputRef,
}: {
  quote: string
  value: string
  onChange(text: string): void
  onSend(text: string): void
  inputRef: RefObject<HTMLTextAreaElement | null>
}) {
  const hasText = value.trim().length > 0

  // The store clears the draft once the message is added to the thread.
  const submit = () => {
    if (hasText) onSend(value)
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
      className="rounded-[28px] border border-[rgba(13,13,13,0.15)] bg-surface shadow-[0_4px_16px_rgba(0,0,0,0.05)] transition-colors focus-within:border-[#000000]"
    >
      <div className="px-1.5 pt-1.5">
          <div className="flex h-11 items-center gap-3.5 rounded-t-[22px] rounded-b-[6px] bg-surface-2 pr-3 pl-3.5">
            <img src={arrowCurvedRight} alt="" aria-hidden="true" width={18} height={18} className="size-[18px] shrink-0" draggable={false} />
            <p className="min-w-0 flex-1 truncate text-body-sm font-medium text-ink" title={quote}>
              <span className="sr-only">Asking about: </span>
              {quote}
            </p>
          </div>
        </div>
      <div className="flex items-center gap-2.5 p-2.5">
        <IconButton label="Add files and more" inert className="size-[34px]">
          <img src={composerPlus} alt="" aria-hidden="true" width={20} height={20} className="size-5" draggable={false} />
        </IconButton>
        <label htmlFor="side-composer-input" className="sr-only">
          Ask a follow-up about the selected text
        </label>
        <textarea
          id="side-composer-input"
          ref={inputRef}
          rows={1}
          value={value}
          placeholder="Ask follow-up"
          aria-describedby="side-composer-hint"
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              submit()
            }
          }}
          className="max-h-32 min-w-0 flex-1 resize-none bg-transparent text-body leading-6 text-ink outline-none [field-sizing:content] placeholder:text-ink-placeholder"
        />
        <p id="side-composer-hint" className="sr-only">
          Press Enter to send. Press Escape to close the side chat and return to reading.
        </p>
        <IconButton label="Dictate" inert className="size-[34px]" tooltip={{ text: 'Dictate', placement: 'above' }}>
          <img src={composerMic} alt="" aria-hidden="true" width={20} height={20} className="size-5" draggable={false} />
        </IconButton>
        {hasText ? (
          <button type="submit" aria-label="Send question to side chat" className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-[#2559ad]">
            <ArrowUp className="size-[18px]" strokeWidth={2.25} aria-hidden="true" />
          </button>
        ) : (
          // Same blue voice button as the main composer (#2c67c5, white icon).
          <IconButton label="Start voice mode" inert className="bg-accent text-white" tooltip={{ text: 'Start voice', placement: 'above', align: 'end' }}>
            <FigmaIcon name="voice" />
          </IconButton>
        )}
      </div>
    </form>
  )
}

/** One side-chat answer. It streams in the first time it appears, keeping the newest text in view. */
function SideReply({ id, logRef, children }: { id: string; logRef: RefObject<HTMLDivElement | null>; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const streaming = useStreamReveal(ref, id, () => {
    const log = logRef.current
    if (log) log.scrollTop = log.scrollHeight
  })
  return (
    <div ref={ref} aria-busy={streaming || undefined} className="flex animate-fade-in flex-col items-start gap-2">
      {children}
    </div>
  )
}

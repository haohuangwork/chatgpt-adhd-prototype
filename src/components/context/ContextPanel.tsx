import { useEffect, useRef } from 'react'
import { ArrowLeft, ArrowUpRight, Locate, MessageSquareQuote, X } from 'lucide-react'
import { sideChatSuggestions } from '../../content/scenario'
import { excerptKey, useConversation } from '../../state/store'
import { ContentBlocks } from '../content/ContentBlocks'
import { Composer } from '../chat/Composer'
import { ThinkingIndicator } from '../chat/Messages'
import { IconButton } from '../ui/IconButton'
import { cx } from '../../lib/hooks'

/**
 * B3 — Ask in Context side chat.
 * Desktop: non-modal right-hand panel (~1/3 of the content area) beside the original response.
 * Narrow screens: modal full-height drawer with a visible "Back to reading" action.
 * Side-chat turns never get appended to the main conversation unless the student chooses
 * "Continue in main chat".
 */
export function ContextPanel({ modal }: { modal: boolean }) {
  const { state, actions, scrollRef } = useConversation()
  const { excerpt, threads, thinking } = state.context
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const logRef = useRef<HTMLDivElement>(null)
  const thread = excerpt ? (threads[excerptKey(excerpt)] ?? []) : []
  const key = excerpt ? excerptKey(excerpt) : ''

  // The student explicitly opened the panel, so move focus to its question field.
  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true })
  }, [key])

  // Keep the newest side-chat turn in view inside the panel (does not move the main response).
  useEffect(() => {
    const el = logRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [thread.length, thinking])

  if (!excerpt) return null

  const jumpToPassage = () => {
    const el = document.querySelector('[data-anchor-mark]') ?? document.querySelector(`[data-passage-id="${CSS.escape(excerpt.passageId)}"]`)
    // Scroll only the conversation (scrollIntoView would also shift the outer app frame).
    const sc = scrollRef.current
    if (!el || !sc) return
    const offset = el.getBoundingClientRect().top - sc.getBoundingClientRect().top
    // Instant jump: a smooth scroll could still be running when the side chat closes and fight the
    // reading-position restore. The highlighted passage shows where the jump landed.
    sc.scrollTo({ top: sc.scrollTop + offset - sc.clientHeight / 2, behavior: 'instant' })
  }
  const passageVisible = typeof document !== 'undefined' && !!document.querySelector(`[data-passage-id="${CSS.escape(excerpt.passageId)}"]`)
  const suggestions = sideChatSuggestions(excerpt.text)

  return (
    <aside
      role={modal ? 'dialog' : 'complementary'}
      aria-modal={modal || undefined}
      aria-labelledby="context-title"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          actions.closeContext()
        }
      }}
      className={cx(
        'flex flex-col bg-canvas',
        modal
          ? 'fixed inset-0 z-40 animate-slide-in sm:left-auto sm:w-[min(460px,100%)] sm:border-l sm:border-line sm:shadow-float'
          : 'w-[clamp(340px,33%,460px)] shrink-0 animate-slide-in p-3 pl-0',
      )}
    >
      <div className={cx('flex min-h-0 flex-1 flex-col bg-surface', modal ? '' : 'rounded-card border border-line shadow-canvas')}>
        {/* Header */}
        <div className="flex items-start gap-2 border-b border-line-soft px-4 pt-3 pb-3">
          {modal && (
            <button
              type="button"
              onClick={actions.closeContext}
              className="-ml-2 inline-flex h-9 items-center gap-1 rounded-full px-2 text-body-sm font-semibold text-ink hover:bg-hover"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to reading
            </button>
          )}
          <div className={cx('min-w-0 flex-1', modal && 'sr-only')}>
            <h2 id="context-title" className="flex items-center gap-2 text-heading3 text-ink">
              <MessageSquareQuote className="size-[18px] text-ink-2" aria-hidden="true" />
              Ask in Context
            </h2>
            <p className="text-caption text-ink-2">Side chat · stays separate from the main conversation</p>
          </div>
          {modal && <div className="flex-1" />}
          <IconButton label="Close side chat and return to reading" onClick={actions.closeContext} className="-mr-1.5">
            <X className="size-5" aria-hidden="true" />
          </IconButton>
        </div>

        {/* Source excerpt */}
        <figure className="mx-4 mt-3 rounded-xl border-l-[3px] border-accent bg-accent-soft px-3.5 py-2.5">
          <figcaption className="flex items-center justify-between gap-2 text-caption font-semibold tracking-wide text-ink-2 uppercase">
            Selected from the response
            {passageVisible && !modal && (
              <button
                type="button"
                onClick={jumpToPassage}
                className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-caption font-semibold tracking-normal text-accent normal-case hover:bg-surface"
              >
                <Locate className="size-3.5" aria-hidden="true" />
                Show in response
              </button>
            )}
          </figcaption>
          <blockquote className="mt-1 line-clamp-5 text-body-sm text-ink">“{excerpt.text}”</blockquote>
        </figure>

        {/* Thread */}
        <div ref={logRef} role="log" aria-label="Side chat messages" className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          {thread.length === 0 && !thinking && (
            <div className="flex flex-col gap-2">
              <p className="text-body-sm text-ink-2">Ask anything about this passage. You can close this side chat at any time — your place in the response is kept.</p>
              <ul className="flex flex-col items-start gap-1.5" aria-label="Suggested questions">
                {suggestions.map((s) => (
                  <li key={s}>
                    <button
                      type="button"
                      onClick={() => actions.sendSide(s)}
                      className="rounded-full border border-line bg-surface px-3 py-1.5 text-left text-body-sm text-ink hover:border-line-strong hover:bg-surface-2"
                    >
                      {s}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex flex-col gap-4">
            {thread.map((m) =>
              m.role === 'user' ? (
                <div key={m.id} className="ml-auto max-w-[85%] rounded-bubble bg-surface-2 px-3.5 py-2 text-body-sm break-words text-ink">
                  <span className="sr-only">You asked: </span>
                  {m.text}
                </div>
              ) : (
                <div key={m.id} className="animate-fade-in">
                  <span className="sr-only">ChatGPT answered: </span>
                  <ContentBlocks blocks={m.blocks ?? []} scope={m.id} small askable={false} />
                  {m.suggestion === 'shown' && (
                    <div className="mt-3 rounded-xl border border-line bg-canvas px-3.5 py-3">
                      <p className="text-body-sm text-ink">This sounds like a question about your whole assignment. Want to continue it in the main chat?</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => actions.continueInMain(m.id, m.question ?? '')}
                          className="inline-flex h-8 items-center gap-1 rounded-full bg-ink px-3 text-body-sm font-semibold text-white hover:bg-[#2b2b2b]"
                        >
                          Continue in main chat
                          <ArrowUpRight className="size-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => actions.keepSuggestion(m.id)}
                          className="inline-flex h-8 items-center rounded-full border border-line-strong px-3 text-body-sm font-semibold text-ink hover:bg-surface-2"
                        >
                          Keep it here
                        </button>
                      </div>
                    </div>
                  )}
                  {m.suggestion === 'moved' && <p className="mt-2 text-caption text-ink-2">Continued in the main chat.</p>}
                </div>
              ),
            )}
            {thinking && <ThinkingIndicator />}
          </div>
        </div>

        {/* Composer */}
        <div className="border-t border-line-soft px-3 pt-3 pb-3">
          <Composer
            id="side-composer-input"
            variant="side"
            label="Ask a question about the selected passage"
            placeholder="Ask about this passage…"
            onSend={actions.sendSide}
            inputRef={inputRef}
            hint="Press Enter to send. Press Escape to close the side chat and return to reading."
          />
          {!modal && (
            <button
              type="button"
              onClick={actions.closeContext}
              className="mt-2 inline-flex h-8 items-center gap-1 rounded-full px-2 text-body-sm font-semibold text-ink-2 hover:bg-hover hover:text-ink"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to reading
            </button>
          )}
        </div>
      </div>
    </aside>
  )
}

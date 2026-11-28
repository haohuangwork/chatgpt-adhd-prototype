import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { DEMOS } from '../../content/scenario'
import { useConversation } from '../../state/store'
import { useReducedMotion } from '../../lib/hooks'
import { Composer } from '../chat/Composer'
import { AssistantMessage, AttachmentChip, ThinkingIndicator, UserMessage } from '../chat/Messages'
import { ContentBlocks } from '../content/ContentBlocks'
import { SupportIntentPrompt } from '../a1/SupportIntentPrompt'
import { GuidanceResponse } from '../guidance/GuidanceResponse'
import { SelectionToolbar } from '../context/SelectionToolbar'

const COLUMN = 'mx-auto w-full max-w-[808px] px-5'

export function MainColumn({ inert }: { inert?: boolean }) {
  const { state, actions, scrollRef } = useConversation()
  const reduced = useReducedMotion()
  const mainInputRef = useRef<HTMLTextAreaElement | null>(null)
  const [attached, setAttached] = useState(true)

  /* ── B3: preserve the reading position when the side chat opens/closes, and restore focus on close ── */
  const prevOpen = useRef(state.context.open)
  useLayoutEffect(() => {
    const was = prevOpen.current
    prevOpen.current = state.context.open
    if (was === state.context.open) return
    const reading = state.context.reading
    const sc = scrollRef.current
    if (reading && sc) {
      const anchor =
        document.querySelector<HTMLElement>(`[data-passage-id="${CSS.escape(reading.anchorId)}"]`) ??
        (reading.sectionId ? document.getElementById(`section-${reading.sectionId}`) : null)
      // behavior 'instant' also cancels any smooth scroll still running (e.g. from "Show in response").
      if (anchor) {
        const now = anchor.getBoundingClientRect().top - sc.getBoundingClientRect().top
        sc.scrollTo({ top: sc.scrollTop + now - reading.offsetTop, behavior: 'instant' })
      } else {
        sc.scrollTo({ top: reading.scrollTop, behavior: 'instant' })
      }
    }
    if (!state.context.open) {
      const id = state.context.returnFocusId
      const target =
        (id && document.getElementById(id)) ||
        (reading?.sectionId ? document.getElementById(`section-btn-${reading.sectionId}`) : null) ||
        mainInputRef.current
      target?.focus({ preventScroll: true })
    }
  }, [state.context.open, state.context.reading, state.context.returnFocusId, scrollRef])

  /* ── Bring new content into view only after a user-initiated send ── */
  useEffect(() => {
    if (!state.scrollRequest) return
    const el = document.getElementById(state.scrollRequest.id)
    const sc = scrollRef.current
    if (!el || !sc) return
    const elTop = el.getBoundingClientRect().top - sc.getBoundingClientRect().top
    // Only scroll if the start of the new content is below the visible area.
    if (elTop > sc.clientHeight - 120 || elTop < 0) {
      sc.scrollTo({ top: sc.scrollTop + elTop - 24, behavior: reduced ? 'auto' : 'smooth' })
    }
  }, [state.scrollRequest, scrollRef, reduced])

  const send = (text: string) => {
    actions.sendMain(text, { attachment: !state.started && attached })
  }

  const quote = state.mainQuote ? { text: state.mainQuote, onClear: () => actions.setMainQuote(null) } : null

  if (!state.started) {
    return (
      <main inert={inert} className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex flex-1 flex-col items-center justify-center pb-[12vh]">
          <div className={COLUMN}>
            <h2 className="mb-6 text-center text-heading2 font-normal text-ink">What should we work on?</h2>
            <Composer
              id="main-composer-input"
              variant="main"
              label="Message ChatGPT"
              placeholder="Ask anything"
              onSend={send}
              inputRef={mainInputRef}
              attachment={attached ? <AttachmentChip onRemove={() => setAttached(false)} /> : undefined}
              onPlus={attached ? undefined : () => setAttached(true)}
              plusLabel={attached ? 'Add files and more' : 'Attach the sample assignment'}
            />
            <div className="mt-5">
              <p className="mb-2 text-center text-caption text-ink-2">Demo scenarios — same sample assignment, two kinds of request</p>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {DEMOS.map((d) => (
                  <li key={d.id} className="flex">
                    <button
                      type="button"
                      onClick={() => {
                        setAttached(true)
                        actions.sendMain(d.request, { attachment: true })
                      }}
                      className="flex w-full flex-col items-start gap-1 rounded-card border border-line bg-surface px-4 py-3 text-left shadow-thumb hover:border-line-strong hover:bg-surface-2/60"
                    >
                      <span className="text-caption font-semibold tracking-wide text-ink-2 uppercase">{d.label}</span>
                      <span className="text-body-sm text-ink">“{d.request}”</span>
                      <span className="mt-auto pt-1 text-caption text-ink-2">→ {d.outcome}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        <Footer />
      </main>
    )
  }

  return (
    <main inert={inert} className="relative flex min-h-0 min-w-0 flex-1 flex-col">
      <div ref={scrollRef} id="conversation" className="min-h-0 flex-1 overflow-y-auto [overflow-anchor:none]" tabIndex={-1}>
        <div className={`${COLUMN} flex flex-col gap-8 pt-6 pb-16`} data-selectable-root>
          {state.messages.map((m) => {
            if (m.role === 'user') return <UserMessage key={m.id} id={m.id} text={m.text} attachment={m.attachment} quote={m.quote} fromSideChat={m.fromSideChat} />
            if (m.kind === 'clarify')
              return (
                <AssistantMessage key={m.id} id={m.id} actions={false}>
                  <SupportIntentPrompt />
                </AssistantMessage>
              )
            if (m.kind === 'guidance')
              return (
                <AssistantMessage key={m.id} id={m.id}>
                  <GuidanceResponse />
                </AssistantMessage>
              )
            return (
              <AssistantMessage key={m.id} id={m.id}>
                <ContentBlocks blocks={m.blocks} scope={m.id} />
              </AssistantMessage>
            )
          })}
          {state.thinking && <ThinkingIndicator labels={state.thinkingLabels} />}
        </div>
      </div>
      <SelectionToolbar
        rootRef={scrollRef}
        onQuote={(text) => {
          actions.setMainQuote(text)
          mainInputRef.current?.focus()
        }}
      />
      <div className="relative shrink-0 bg-canvas pt-1">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-8 h-8 bg-linear-to-t from-canvas to-transparent" />
        <div className={COLUMN}>
          <Composer
            id="main-composer-input"
            variant="main"
            label="Message ChatGPT"
            placeholder={state.intent.status === 'pending' ? 'Ask ChatGPT…' : 'Ask anything'}
            onSend={send}
            quote={quote}
            inputRef={mainInputRef}
          />
        </div>
        <Footer />
      </div>
    </main>
  )
}

function Footer() {
  return (
    <p className="px-5 pt-2 pb-3 text-center text-caption text-ink-2">
      ChatGPT can make mistakes. <span className="whitespace-nowrap">This prototype uses prepared demo responses.</span>
    </p>
  )
}

import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useReducer, useRef, type ReactNode, type RefObject } from 'react'
import type { Block, Familiarity, Goal, GuidanceVariant, Level, SectionId } from '../content/types'
import { continuedReply, mainChatReply, sideChatReply } from '../content/scenario'
import { assessRequest, guidanceFor, type Assessment, type Extension } from '../content/assess'

/* ───────────── Types ───────────── */

export type IntentStatus = 'none' | 'pending' | 'editing' | 'answered' | 'skipped' | 'inferred'

export interface IntentState {
  goal: Goal | null
  customGoal: string
  familiarity: Familiarity | null
  skipped: boolean
  /** True when the goal was inferred from a specific first request rather than chosen in A1. */
  inferred: boolean
  status: IntentStatus
}

export type Message =
  | { id: string; role: 'user'; text: string; attachment?: boolean; quote?: string; continued?: ContinuedFrom }
  | { id: string; role: 'assistant'; kind: 'clarify' }
  | { id: string; role: 'assistant'; kind: 'guidance' }
  | { id: string; role: 'assistant'; kind: 'blocks'; blocks: Block[] }

/** What a question brought over from a side chat carries, so the main chat keeps its context. */
export interface ContinuedFrom {
  /** The quoted passage the side chat was about. */
  quote: string
  /** Earlier side-chat questions in that thread (the context an elliptical follow-up depends on). */
  earlier: string[]
}

export interface Excerpt {
  passageId: string
  sectionId?: SectionId
  text: string
  /** Character offsets of the highlight inside the passage's full text. */
  start: number
  end: number
}

export interface SideMessage {
  id: string
  role: 'user' | 'assistant'
  text?: string
  blocks?: Block[]
  /** For assistant replies to broad questions: state of the "Continue in main chat" suggestion. */
  suggestion?: 'shown' | 'kept' | 'moved'
  question?: string
}

export interface ReadingPosition {
  anchorId: string
  sectionId?: SectionId
  /** Anchor's distance from the top of the scroll container when the panel opened. */
  offsetTop: number
  scrollTop: number
}

export interface SectionState {
  expanded: boolean
  level: Level
}

export interface State {
  started: boolean
  initialRequest: string | null
  messages: Message[]
  thinking: boolean
  /** Step labels the thinking indicator walks through while a response is prepared. */
  thinkingLabels: ThinkingStep[]
  intent: IntentState
  /** Result of the simulated "assess before acting" step on the first request. */
  assessment: Assessment | null
  guidanceVariant: GuidanceVariant
  guidanceRevision: number
  sections: Record<SectionId, SectionState>
  context: {
    open: boolean
    excerpt: Excerpt | null
    /** Every excerpt the student has opened a side chat on, by excerptKey — used to mark asked passages. */
    excerpts: Record<string, Excerpt>
    threads: Record<string, SideMessage[]>
    /** Unsent text per side chat, by excerptKey. Kept only for this page session. */
    drafts: Record<string, string>
    thinking: boolean
    returnFocusId: string | null
    reading: ReadingPosition | null
  }
  mainQuote: string | null
  announcement: string
  scrollRequest: { id: string; nonce: number } | null
}

const initialSections: Record<SectionId, SectionState> = {
  topics: { expanded: false, level: 'standard' },
  question: { expanded: false, level: 'standard' },
  sources: { expanded: false, level: 'standard' },
  search: { expanded: false, level: 'standard' },
  screen: { expanded: false, level: 'standard' },
  save: { expanded: false, level: 'standard' },
}

const initialState: State = {
  started: false,
  initialRequest: null,
  messages: [],
  thinking: false,
  thinkingLabels: [],
  intent: { goal: null, customGoal: '', familiarity: null, skipped: false, inferred: false, status: 'none' },
  assessment: null,
  guidanceVariant: 'start',
  guidanceRevision: 0,
  sections: initialSections,
  context: { open: false, excerpt: null, excerpts: {}, threads: {}, drafts: {}, thinking: false, returnFocusId: null, reading: null },
  mainQuote: null,
  announcement: '',
  scrollRequest: null,
}

type Action =
  | { type: 'reset' }
  | { type: 'start'; request: string }
  | { type: 'addMessage'; message: Message }
  | { type: 'thinking'; value: boolean; labels?: ThinkingStep[] }
  | { type: 'expandSection'; id: SectionId }
  | { type: 'intent'; patch: Partial<IntentState> }
  | { type: 'bumpGuidance' }
  | { type: 'assessment'; assessment: Assessment }
  | { type: 'variant'; variant: GuidanceVariant }
  | { type: 'toggleSection'; id: SectionId }
  | { type: 'setAllSections'; expanded: boolean }
  | { type: 'setLevel'; id: SectionId; level: Level }
  | { type: 'openContext'; excerpt: Excerpt; returnFocusId: string | null; reading: ReadingPosition | null }
  | { type: 'closeContext'; returnFocusId?: string }
  | { type: 'addSide'; key: string; message: SideMessage }
  | { type: 'patchSide'; key: string; id: string; patch: Partial<SideMessage> }
  | { type: 'sideThinking'; value: boolean }
  | { type: 'setDraft'; key: string; text: string }
  | { type: 'mainQuote'; quote: string | null }
  | { type: 'announce'; text: string }
  | { type: 'scrollTo'; id: string }

export function excerptKey(e: Excerpt): string {
  return `${e.passageId}|${e.start}|${e.end}`
}

/** Return-focus id used by the selection toolbar, which is gone by the time the side chat closes. */
export const FROM_SELECTION = '@selection'

/**
 * A side chat is worth keeping once it has a message or a non-blank draft. Whitespace-only drafts and
 * drafts typed then deleted count as blank, so an empty side chat leaves nothing behind.
 */
export function sideChatHasContent(ctx: State['context'], key: string): boolean {
  return (ctx.threads[key]?.length ?? 0) > 0 || (ctx.drafts[key] ?? '').trim().length > 0
}

/** Drop a blank side chat (its excerpt and draft) so no marker is left in the text. */
function pruneIfBlank(ctx: State['context'], key: string | null): State['context'] {
  if (!key || sideChatHasContent(ctx, key)) return ctx
  const excerpts = { ...ctx.excerpts }
  const drafts = { ...ctx.drafts }
  delete excerpts[key]
  delete drafts[key]
  return { ...ctx, excerpts, drafts }
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'reset':
      return initialState
    case 'start':
      return { ...state, started: true, initialRequest: action.request }
    case 'addMessage':
      return { ...state, messages: [...state.messages, action.message] }
    case 'thinking':
      return { ...state, thinking: action.value, thinkingLabels: action.labels ?? (action.value ? THINKING_LABELS.reply : []) }
    case 'expandSection':
      return { ...state, sections: { ...state.sections, [action.id]: { ...state.sections[action.id], expanded: true } } }
    case 'intent':
      return { ...state, intent: { ...state.intent, ...action.patch } }
    case 'bumpGuidance':
      return { ...state, guidanceRevision: state.guidanceRevision + 1 }
    case 'assessment':
      return { ...state, assessment: action.assessment }
    case 'variant':
      return { ...state, guidanceVariant: action.variant }
    case 'toggleSection': {
      const s = state.sections[action.id]
      return { ...state, sections: { ...state.sections, [action.id]: { ...s, expanded: !s.expanded } } }
    }
    case 'setAllSections': {
      const next = { ...state.sections }
      for (const id of Object.keys(next) as SectionId[]) next[id] = { ...next[id], expanded: action.expanded }
      return { ...state, sections: next }
    }
    case 'setLevel':
      return { ...state, sections: { ...state.sections, [action.id]: { ...state.sections[action.id], level: action.level } } }
    case 'openContext': {
      const prevKey = state.context.open && state.context.excerpt ? excerptKey(state.context.excerpt) : null
      const nextKey = excerptKey(action.excerpt)
      // Switching to another side chat applies the same keep/discard rule to the one being left.
      const base = prevKey && prevKey !== nextKey ? pruneIfBlank(state.context, prevKey) : state.context
      return {
        ...state,
        context: {
          ...base,
          open: true,
          excerpt: action.excerpt,
          excerpts: { ...state.context.excerpts, [excerptKey(action.excerpt)]: action.excerpt },
          returnFocusId: action.returnFocusId,
          // Keep the original reading position if the panel is already open and the student picks another passage.
          reading: state.context.open && state.context.reading ? state.context.reading : action.reading,
        },
      }
    }
    case 'closeContext': {
      // Closing keeps a side chat with content (it gets a marker in the text) and discards a blank one.
      const e = state.context.excerpt
      const key = e ? excerptKey(e) : null
      const kept = key ? sideChatHasContent(state.context, key) : false
      let focusId = action.returnFocusId ?? state.context.returnFocusId
      if (e && (focusId === FROM_SELECTION || (!kept && focusId?.startsWith('asked-')))) {
        // Back to where the side chat lives in the text: its marker if kept, otherwise the passage's own button.
        focusId = kept ? `asked-${key}` : `ask-btn-${e.passageId}`
      }
      return {
        ...state,
        context: { ...pruneIfBlank(state.context, key), open: false, thinking: false, returnFocusId: focusId },
      }
    }
    case 'setDraft':
      return { ...state, context: { ...state.context, drafts: { ...state.context.drafts, [action.key]: action.text } } }
    case 'addSide': {
      const thread = state.context.threads[action.key] ?? []
      return { ...state, context: { ...state.context, threads: { ...state.context.threads, [action.key]: [...thread, action.message] } } }
    }
    case 'patchSide': {
      const thread = (state.context.threads[action.key] ?? []).map((m) => (m.id === action.id ? { ...m, ...action.patch } : m))
      return { ...state, context: { ...state.context, threads: { ...state.context.threads, [action.key]: thread } } }
    }
    case 'sideThinking':
      return { ...state, context: { ...state.context, thinking: action.value } }
    case 'mainQuote':
      return { ...state, mainQuote: action.quote }
    case 'announce':
      return { ...state, announcement: action.text }
    case 'scrollTo':
      return { ...state, scrollRequest: { id: action.id, nonce: (state.scrollRequest?.nonce ?? 0) + 1 } }
  }
}

/* ───────────── Provider + actions ───────────── */

let idCounter = 0
const uid = (p: string) => `${p}-${++idCounter}`

/**
 * How long each kind of response "thinks" before appearing. Long enough that content doesn't
 * pop in instantly (Figma feedback), short enough for a live demo. Reduced motion keeps it brief.
 */
const THINK_MS = { clarify: 1800, guidance: 2600, reply: 1600, side: 1400 } as const
type ThinkKind = keyof typeof THINK_MS
function thinkDelay(kind: ThinkKind = 'reply'): number {
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  return reduced ? 500 : THINK_MS[kind]
}

/**
 * Steps the thinking indicator walks through. Each step pairs a label with a Thinking Orbs state:
 * "thinking" while the request is being understood, "working" while a structured answer is built.
 */
export interface ThinkingStep {
  label: string
  orb: 'thinking' | 'working'
}
export const THINKING_LABELS: Record<'clarify' | 'guidance' | 'inferred' | 'reply', ThinkingStep[]> = {
  clarify: [
    { label: 'Reading your assignment', orb: 'thinking' },
    { label: 'Thinking about how to help', orb: 'thinking' },
  ],
  guidance: [
    { label: 'Thinking about what you need', orb: 'thinking' },
    { label: 'Organizing the guidance', orb: 'working' },
    { label: 'Writing', orb: 'working' },
  ],
  inferred: [
    { label: 'Reading your request', orb: 'thinking' },
    { label: 'Checking what you already told me', orb: 'thinking' },
    { label: 'Organizing the plan', orb: 'working' },
  ],
  reply: [{ label: 'Thinking', orb: 'thinking' }],
}

const VARIANT_SECTIONS: Record<GuidanceVariant, SectionId[]> = {
  start: ['topics', 'question', 'sources'],
  sourcesPlan: ['search', 'screen', 'save'],
}

export interface IntentDraft {
  goal: Goal | null
  customGoal: string
  familiarity: Familiarity | null
}

interface Actions {
  reset(): void
  sendMain(text: string, opts?: { attachment?: boolean }): void
  submitIntent(draft: IntentDraft): void
  skipIntent(): void
  followExtension(ext: Extension): void
  editIntent(): void
  cancelEditIntent(): void
  toggleSection(id: SectionId): void
  setAllSections(expanded: boolean): void
  setLevel(id: SectionId, level: Level): void
  openContext(excerpt: Excerpt, returnFocusId: string | null): void
  closeContext(): void
  setDraft(text: string): void
  sendSide(text: string): void
  keepSuggestion(messageId: string): void
  continueInMain(messageId: string, question: string): void
  setMainQuote(quote: string | null): void
}

interface Ctx {
  state: State
  actions: Actions
  scrollRef: RefObject<HTMLDivElement | null>
}

const ConversationContext = createContext<Ctx | null>(null)

export function ConversationProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  const stateRef = useRef(state)
  // Actions run from event handlers / timers after commit, so syncing after render is sufficient.
  useLayoutEffect(() => {
    stateRef.current = state
  }, [state])
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const timers = useRef<number[]>([])

  const later = useCallback((fn: () => void, ms = thinkDelay()) => {
    const t = window.setTimeout(fn, ms)
    timers.current.push(t)
  }, [])

  const respondWithGuidance = useCallback((opts?: { withSummary?: boolean }) => {
    const s = stateRef.current
    const existing = s.messages.find((m) => m.role === 'assistant' && 'kind' in m && m.kind === 'guidance')
    dispatch({ type: 'thinking', value: true, labels: opts?.withSummary ? THINKING_LABELS.inferred : THINKING_LABELS.guidance })
    dispatch({ type: 'announce', text: 'ChatGPT is preparing guidance.' })
    later(() => {
      dispatch({ type: 'thinking', value: false })
      // Open a section by default (Figma feedback) — unless the student already opened one in this response.
      // The open section is the one the "Next step" points to, so the two read as one instruction.
      const now = stateRef.current
      const ids = VARIANT_SECTIONS[now.guidanceVariant]
      const recommended = guidanceFor(now.guidanceVariant, now.intent, now.assessment).suggested
      if (!ids.some((id) => now.sections[id].expanded)) dispatch({ type: 'expandSection', id: recommended ?? ids[0] })
      if (existing) {
        dispatch({ type: 'bumpGuidance' })
        dispatch({ type: 'announce', text: 'Guidance updated for your new choice. Section states were kept.' })
      } else {
        const id = uid('guidance')
        // Inferred intent: show "Based on your message … Change" right above the guidance, in the same turn.
        if (opts?.withSummary) dispatch({ type: 'addMessage', message: { id: uid('clarify'), role: 'assistant', kind: 'clarify' } })
        dispatch({ type: 'addMessage', message: { id, role: 'assistant', kind: 'guidance' } })
        dispatch({ type: 'scrollTo', id })
        dispatch({ type: 'announce', text: 'Guidance ready: three collapsible sections. Open any section to read it.' })
      }
    }, thinkDelay('guidance'))
  }, [later])

  const actions = useMemo<Actions>(() => {
    const getExcerptRect = (passageId: string): ReadingPosition | null => {
      const scroller = scrollRef.current
      const el = document.querySelector<HTMLElement>(`[data-passage-id="${CSS.escape(passageId)}"]`)
      if (!scroller || !el) return null
      return {
        anchorId: passageId,
        offsetTop: el.getBoundingClientRect().top - scroller.getBoundingClientRect().top,
        scrollTop: scroller.scrollTop,
      }
    }

    const sendMainReply = (text: string) => {
      dispatch({ type: 'thinking', value: true })
      later(() => {
        const reply = mainChatReply(text)
        const id = uid('a')
        dispatch({ type: 'thinking', value: false })
        dispatch({ type: 'addMessage', message: { id, role: 'assistant', kind: 'blocks', blocks: reply.blocks } })
        dispatch({ type: 'announce', text: 'ChatGPT replied.' })
      })
    }

    return {
      reset() {
        timers.current.forEach((t) => window.clearTimeout(t))
        timers.current = []
        dispatch({ type: 'reset' })
      },

      sendMain(text, opts) {
        const s = stateRef.current
        const trimmed = text.trim()
        if (!trimmed) return
        const quote = s.mainQuote ?? undefined
        const userId = uid('u')
        dispatch({ type: 'addMessage', message: { id: userId, role: 'user', text: trimmed, attachment: opts?.attachment, quote } })
        dispatch({ type: 'mainQuote', quote: null })
        dispatch({ type: 'scrollTo', id: userId })

        if (!s.started) {
          dispatch({ type: 'start', request: trimmed })
          const a = assessRequest(trimmed)
          dispatch({ type: 'assessment', assessment: a })
          dispatch({ type: 'variant', variant: a.variant })
          if (a.ask) {
            dispatch({ type: 'thinking', value: true, labels: THINKING_LABELS.clarify })
            later(() => {
              dispatch({ type: 'thinking', value: false })
              // Pre-fill anything the message already revealed (e.g. "I'm new to this").
              dispatch({ type: 'intent', patch: { status: 'pending', familiarity: a.familiarity } })
              dispatch({ type: 'addMessage', message: { id: uid('clarify'), role: 'assistant', kind: 'clarify' } })
              dispatch({ type: 'announce', text: 'ChatGPT asked what would be most useful. Choose an option, write your own, or skip.' })
            }, thinkDelay('clarify'))
          } else {
            dispatch({
              type: 'intent',
              patch: { goal: a.goal, customGoal: a.customGoal, familiarity: a.familiarity, status: 'inferred', inferred: true },
            })
            respondWithGuidance({ withSummary: true })
          }
          return
        }

        // Typing in the main composer while the clarification is open counts as "Something else".
        if (s.intent.status === 'pending' || s.intent.status === 'editing') {
          dispatch({ type: 'intent', patch: { goal: 'other', customGoal: trimmed, skipped: false, inferred: false, status: 'answered' } })
          respondWithGuidance()
          return
        }
        sendMainReply(quote ? `${trimmed} ${quote}` : trimmed)
      },

      submitIntent(draft) {
        // Switching away from the inferred "find sources" need falls back to the getting-started guidance.
        const a = stateRef.current.assessment
        if (stateRef.current.guidanceVariant === 'sourcesPlan' && !(draft.goal === 'other' && draft.customGoal.trim() === a?.customGoal)) {
          dispatch({ type: 'variant', variant: 'start' })
        }
        dispatch({ type: 'intent', patch: { ...draft, skipped: false, inferred: false, status: 'answered' } })
        respondWithGuidance()
      },

      skipIntent() {
        dispatch({ type: 'variant', variant: 'start' })
        dispatch({ type: 'intent', patch: { skipped: true, inferred: false, status: 'skipped' } })
        respondWithGuidance()
      },

      followExtension(ext) {
        const userId = uid('u')
        dispatch({ type: 'addMessage', message: { id: userId, role: 'user', text: ext.prompt } })
        dispatch({ type: 'scrollTo', id: userId })
        dispatch({ type: 'thinking', value: true })
        later(() => {
          dispatch({ type: 'thinking', value: false })
          dispatch({ type: 'addMessage', message: { id: uid('a'), role: 'assistant', kind: 'blocks', blocks: ext.reply } })
          dispatch({ type: 'announce', text: 'ChatGPT replied.' })
        })
      },

      editIntent() {
        dispatch({ type: 'intent', patch: { status: 'editing' } })
      },

      cancelEditIntent() {
        const s = stateRef.current
        dispatch({ type: 'intent', patch: { status: s.intent.skipped ? 'skipped' : s.intent.inferred ? 'inferred' : 'answered' } })
      },

      toggleSection(id) {
        dispatch({ type: 'toggleSection', id })
      },
      setAllSections(expanded) {
        dispatch({ type: 'setAllSections', expanded })
      },
      setLevel(id, level) {
        dispatch({ type: 'setLevel', id, level })
      },

      openContext(excerpt, returnFocusId) {
        const r = getExcerptRect(excerpt.passageId)
        dispatch({ type: 'openContext', excerpt, returnFocusId, reading: r ? { ...r, sectionId: excerpt.sectionId } : null })
        dispatch({ type: 'announce', text: 'Ask in Context side chat opened. The main response stays where it is.' })
      },

      closeContext() {
        const s = stateRef.current
        const e = s.context.excerpt
        const kept = e ? sideChatHasContent(s.context, excerptKey(e)) : false
        dispatch({ type: 'closeContext' })
        dispatch({
          type: 'announce',
          text: kept
            ? 'Side chat closed. It is kept next to the text, so you can reopen it. Returned to your reading position.'
            : 'Side chat closed. Returned to your reading position.',
        })
      },

      setDraft(text) {
        const e = stateRef.current.context.excerpt
        if (e) dispatch({ type: 'setDraft', key: excerptKey(e), text })
      },

      sendSide(text) {
        const s = stateRef.current
        const excerpt = s.context.excerpt
        const trimmed = text.trim()
        if (!excerpt || !trimmed) return
        const key = excerptKey(excerpt)
        dispatch({ type: 'addSide', key, message: { id: uid('su'), role: 'user', text: trimmed } })
        // Clear this side chat's draft only once the message is in the thread.
        dispatch({ type: 'setDraft', key, text: '' })
        dispatch({ type: 'sideThinking', value: true })
        later(() => {
          const earlier = (stateRef.current.context.threads[key] ?? []).filter((m) => m.role === 'user' && m.text).map((m) => m.text!).slice(0, -1)
          const reply = sideChatReply(trimmed, excerpt.text, excerpt.sectionId, earlier)
          dispatch({ type: 'sideThinking', value: false })
          dispatch({
            type: 'addSide',
            key,
            // Every reply offers "Continue in main chat"; the student decides, not a guess about how broad the question is.
            message: { id: uid('sa'), role: 'assistant', blocks: reply.blocks, suggestion: 'shown', question: trimmed },
          })
          dispatch({
            type: 'announce',
            text: 'Side chat replied. You can continue in the main chat if you want to.',
          })
        }, thinkDelay('side'))
      },

      keepSuggestion(messageId) {
        const e = stateRef.current.context.excerpt
        if (!e) return
        dispatch({ type: 'patchSide', key: excerptKey(e), id: messageId, patch: { suggestion: 'kept' } })
      },

      continueInMain(messageId, question) {
        const s = stateRef.current
        const e = s.context.excerpt
        if (!e) return
        const key = excerptKey(e)
        const thread = s.context.threads[key] ?? []
        // The side-chat questions asked before this one: what an elliptical follow-up ("an example?") refers to.
        const replyIndex = thread.findIndex((m) => m.id === messageId)
        const askedBefore = thread.slice(0, replyIndex).filter((m) => m.role === 'user' && m.text).map((m) => m.text!)
        const earlier = askedBefore.slice(0, -1)
        // The side chat (and its history) stays; it is only closed, with its marker in the text.
        dispatch({ type: 'patchSide', key, id: messageId, patch: { suggestion: 'moved' } })
        dispatch({ type: 'closeContext', returnFocusId: 'main-composer-input' })
        const userId = uid('u')
        dispatch({ type: 'addMessage', message: { id: userId, role: 'user', text: question, continued: { quote: e.text, earlier } } })
        dispatch({ type: 'scrollTo', id: userId })
        dispatch({ type: 'announce', text: 'Question continued in the main chat, with the quoted text from the side chat.' })
        dispatch({ type: 'thinking', value: true })
        later(() => {
          const reply = continuedReply(question, e.text, e.sectionId, earlier)
          dispatch({ type: 'thinking', value: false })
          dispatch({ type: 'addMessage', message: { id: uid('a'), role: 'assistant', kind: 'blocks', blocks: reply.blocks } })
          dispatch({ type: 'announce', text: 'ChatGPT replied.' })
        })
      },

      setMainQuote(quote) {
        dispatch({ type: 'mainQuote', quote })
      },
    }
  }, [later, respondWithGuidance])

  const value = useMemo(() => ({ state, actions, scrollRef }), [state, actions])
  return <ConversationContext.Provider value={value}>{children}</ConversationContext.Provider>
}

export function useConversation(): Ctx {
  const ctx = useContext(ConversationContext)
  if (!ctx) throw new Error('useConversation must be used inside ConversationProvider')
  return ctx
}

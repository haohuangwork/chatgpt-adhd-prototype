import { Fragment, useEffect, useId, useRef, useState } from 'react'
import radioChecked from '../../assets/figma/radio-checked.svg'
import { FAMILIARITY_OPTIONS, GOAL_OPTIONS, familiarityLabel, goalLabel } from '../../content/scenario'
import type { Familiarity, Goal } from '../../content/types'
import { useConversation, type IntentDraft } from '../../state/store'
import { cx } from '../../lib/hooks'
import { RequestUnderstanding } from './RequestUnderstanding'

/**
 * A1 — Clarify Support Intent.
 * Lives inside the assistant's turn (not a modal).
 *  - Demo 1 (broad request): two short steps — the support goal, then an optional familiarity question.
 *  - Demo 2 (detailed request): no question; the interpretation is shown instead (RequestUnderstanding).
 * Afterwards, "Edit support preferences" reopens a single form for just those two preferences.
 */
export function SupportIntentPrompt() {
  const { state } = useConversation()
  const { intent, assessment } = state
  const open = intent.status === 'pending' || intent.status === 'editing'
  // Only move focus to the summary when it replaces a form the student was using —
  // never when an inferred summary first appears after a typed request.
  const [hadForm, setHadForm] = useState(open)
  if (open && !hadForm) setHadForm(true)
  // A request that was answered directly keeps its expandable "Understood…" line, also after edits.
  const answeredDirectly = !!assessment && !assessment.ask

  if (answeredDirectly && !open) return <RequestUnderstanding restoreFocus={hadForm} />

  const intro = answeredDirectly ? null : (
    <p className="text-body text-ink">
      I can see the sample assignment: choose a topic, develop a research question, and find peer-reviewed sources.
    </p>
  )

  // Refined Figma screens (184:3459): while the question is open it sits in one card with the intro;
  // once answered, the intro is plain reply text followed by a one-line summary.
  if (open)
    return (
      <div className="flex flex-col gap-3 rounded-[24px] border border-line-card bg-surface p-5">
        {intro}
        {intent.status === 'editing' ? <EditPreferencesForm /> : <TwoStepIntentForm />}
      </div>
    )

  return (
    <div className="flex flex-col gap-3">
      {intro}
      <IntentSummary restoreFocus={hadForm} />
    </div>
  )
}

/** 20px radio mark from the refined Figma screens (unchecked ring / checked asset). */
function RadioMark({ checked }: { checked: boolean }) {
  return checked ? (
    <img src={radioChecked} alt="" aria-hidden="true" width={20} height={20} className="block size-5 shrink-0" draggable={false} />
  ) : (
    <span aria-hidden="true" className="block size-5 shrink-0 rounded-full border border-line-strong bg-surface" />
  )
}

/** A support goal counts once it is chosen; "Other" also needs non-blank text. */
function goalIsValid(d: IntentDraft): boolean {
  return d.goal !== null && (d.goal !== 'other' || d.customGoal.trim().length > 0)
}

/** Why the continue button is disabled — shown next to it, so the hint and the button state always agree. */
function goalHint(d: IntentDraft): string {
  if (d.goal === null) return 'Choose an option to continue.'
  if (d.goal === 'other' && !d.customGoal.trim()) return 'Describe what you need in the Other field to continue.'
  return ''
}

function cleanDraft(d: IntentDraft): IntentDraft {
  return { ...d, customGoal: d.goal === 'other' ? d.customGoal.trim() : '' }
}

const BTN_SECONDARY =
  'inline-flex h-10 items-center rounded-full border border-line-strong bg-surface px-4 text-body-sm font-semibold text-ink transition-colors hover:bg-surface-2'
const BTN_PRIMARY =
  'inline-flex h-10 items-center rounded-full bg-ink px-5 text-body-sm font-semibold text-white transition-colors hover:bg-[#2b2b2b] disabled:cursor-not-allowed disabled:bg-[#a3a3a3] disabled:hover:bg-[#a3a3a3]'

/** Draft state shared by both forms, pre-filled from what is already saved. */
function useIntentDraft() {
  const { state } = useConversation()
  const { intent } = state
  return useState<IntentDraft>({
    goal: intent.skipped ? null : intent.goal,
    customGoal: intent.skipped ? '' : intent.customGoal,
    familiarity: intent.skipped ? null : intent.familiarity,
  })
}

/** Keep the action row clear of the composer area below the conversation. */
function useRevealActions(ref: React.RefObject<HTMLElement | null>, dep: unknown) {
  useEffect(() => {
    ref.current?.scrollIntoView({ block: 'nearest' })
  }, [ref, dep])
}

/** Demo 1: step 1 = support goal (Skip / Next), step 2 = optional familiarity (Back / Skip / Show guidance). */
function TwoStepIntentForm() {
  const { actions } = useConversation()
  const [draft, setDraft] = useIntentDraft()
  const [step, setStep] = useState<1 | 2>(1)
  const ids = { q: useId() }
  const headingRef = useRef<HTMLHeadingElement>(null)
  const actionsRef = useRef<HTMLDivElement>(null)
  const stepChanged = useRef(false)
  const valid = goalIsValid(draft)

  // Moving between steps puts focus on the new step's question.
  useEffect(() => {
    if (stepChanged.current) headingRef.current?.focus({ preventScroll: true })
    stepChanged.current = true
  }, [step])
  useRevealActions(actionsRef, step)

  const go = (next: 1 | 2) => {
    setStep(next)
  }

  return (
    <form
      aria-labelledby={ids.q}
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (step === 1) {
          if (valid) go(2)
        } else actions.submitIntent(cleanDraft(draft))
      }}
    >
      <div>
        <p className="text-caption font-semibold text-ink-2">Step {step} of 2</p>
        <h2 id={ids.q} ref={headingRef} tabIndex={-1} className="text-heading3 text-ink focus:outline-none">
          {step === 1 ? (
            'What would be most useful right now?'
          ) : (
            <>
              How familiar are you with this topic? <span className="font-normal text-ink-2">(optional)</span>
            </>
          )}
        </h2>
      </div>

      {step === 1 ? <GoalFieldset draft={draft} setDraft={setDraft} /> : <FamiliarityFieldset draft={draft} setDraft={setDraft} vertical />}

      <div ref={actionsRef} className="flex scroll-mb-16 flex-wrap items-center justify-end gap-2 pt-1">
        {/* Keyed per step so step 1's buttons are not reused (and colour-animated) as step 2's. */}
        {step === 1 ? (
          <Fragment key="step1">
            <button type="button" onClick={actions.skipIntent} className={BTN_SECONDARY}>
              Skip
            </button>
            <button type="submit" disabled={!valid} className={BTN_PRIMARY}>
              Next
            </button>
          </Fragment>
        ) : (
          <Fragment key="step2">
            <button type="button" onClick={() => go(1)} className={cx(BTN_SECONDARY, 'mr-auto')}>
              Back
            </button>
            <button
              type="button"
              onClick={() => actions.submitIntent(cleanDraft({ ...draft, familiarity: null }))}
              className={BTN_SECONDARY}
            >
              Skip
            </button>
            <button type="submit" className={BTN_PRIMARY}>
              Show guidance
            </button>
          </Fragment>
        )}
      </div>
    </form>
  )
}

/** "Edit support preferences": one form for the support goal and familiarity only. */
function EditPreferencesForm() {
  const { actions } = useConversation()
  const [draft, setDraft] = useIntentDraft()
  const ids = { q: useId(), help: useId(), hint: useId() }
  const formRef = useRef<HTMLFormElement>(null)
  const actionsRef = useRef<HTMLDivElement>(null)
  const valid = goalIsValid(draft)
  const hint = goalHint(draft)

  // The button that opened the form is gone — move focus to the selected (or first) option.
  useEffect(() => {
    if (document.activeElement && document.activeElement !== document.body && formRef.current?.contains(document.activeElement)) return
    const el =
      formRef.current?.querySelector<HTMLInputElement>('input[name=support-goal]:checked') ??
      formRef.current?.querySelector<HTMLInputElement>('input[name=support-goal]')
    el?.focus({ preventScroll: true })
  }, [])
  useRevealActions(actionsRef, null)

  return (
    <form
      ref={formRef}
      aria-labelledby={ids.q}
      aria-describedby={ids.help}
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (valid) actions.submitIntent(cleanDraft(draft))
      }}
    >
      <div>
        <h2 id={ids.q} className="text-heading3 text-ink">
          Edit support preferences
        </h2>
        <p id={ids.help} className="pt-0.5 text-body-sm text-ink-2">
          Change your support goal or how familiar you are. Your assignment requirements stay the same.
        </p>
      </div>

      <div>
        <p className="pb-2 text-body-sm font-semibold text-ink">What would be most useful right now?</p>
        <GoalFieldset draft={draft} setDraft={setDraft} />
      </div>
      <div>
        <p className="text-body-sm font-semibold text-ink">
          How familiar are you with this topic? <span className="font-normal text-ink-2">(optional)</span>
        </p>
        <FamiliarityFieldset draft={draft} setDraft={setDraft} />
      </div>

      <div ref={actionsRef} className="flex scroll-mb-16 flex-wrap items-center justify-end gap-2 pt-1">
        {!valid && (
          <p id={ids.hint} className="mr-auto text-caption text-ink-2">
            {hint}
          </p>
        )}
        <button type="button" onClick={actions.cancelEditIntent} className={BTN_SECONDARY}>
          Cancel
        </button>
        <button type="submit" disabled={!valid} aria-describedby={valid ? undefined : ids.hint} className={BTN_PRIMARY}>
          Update guidance
        </button>
      </div>
    </form>
  )
}

interface FieldsetProps {
  draft: IntentDraft
  setDraft: React.Dispatch<React.SetStateAction<IntentDraft>>
}

function GoalFieldset({ draft, setDraft }: FieldsetProps) {
  const otherId = useId()
  const otherInputRef = useRef<HTMLInputElement>(null)
  const focusOtherOnSelect = useRef(false)

  // Clicking "Other" with a pointer moves straight into its text field. Arrow-key navigation doesn't,
  // so keyboard users can move through the options without being pulled out of the group.
  useEffect(() => {
    if (draft.goal === 'other' && focusOtherOnSelect.current) otherInputRef.current?.focus()
    focusOtherOnSelect.current = false
  }, [draft.goal])

  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="sr-only">Support goal</legend>
      <div className="flex flex-col gap-2">
        {GOAL_OPTIONS.map((o) => {
          const selected = draft.goal === o.value
          const isOther = o.value === 'other'
          return (
            <div
              key={o.value}
              className={cx(
                'rounded-card border bg-surface transition-colors',
                'has-[input[type=radio]:focus-visible]:outline-2 has-[input[type=radio]:focus-visible]:outline-offset-2 has-[input[type=radio]:focus-visible]:outline-accent',
                selected ? 'border-ink' : 'border-line hover:border-line-strong',
              )}
            >
              <label
                className="flex items-start gap-3 px-4 py-3"
                onPointerUp={() => {
                  if (isOther) focusOtherOnSelect.current = true
                }}
              >
                <input
                  type="radio"
                  name="support-goal"
                  value={o.value}
                  checked={selected}
                  onChange={() => setDraft((d) => ({ ...d, goal: o.value as Goal }))}
                  className="sr-only"
                />
                <span className="block shrink-0 pt-0.5">
                  <RadioMark checked={selected} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-semibold text-ink">{o.title}</span>
                  {o.description && <span className="block text-body-sm text-ink-2">{o.description}</span>}
                </span>
              </label>
              {isOther && selected && (
                <div className="-mt-1.5 pr-3 pb-3 pl-12">
                  <label htmlFor={otherId} className="sr-only">
                    Describe what you need
                  </label>
                  <input
                    id={otherId}
                    ref={otherInputRef}
                    type="text"
                    value={draft.customGoal}
                    onChange={(e) => setDraft((d) => ({ ...d, customGoal: e.target.value }))}
                    placeholder="Describe what you need, e.g. help me plan my week"
                    className="h-10 w-full rounded-full border border-[rgba(13,13,13,0.15)] bg-surface px-4 text-body text-ink outline-none placeholder:text-ink-placeholder focus-visible:border-black focus-visible:ring-1 focus-visible:ring-black"
                  />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </fieldset>
  )
}

function FamiliarityFieldset({ draft, setDraft, vertical }: FieldsetProps & { vertical?: boolean }) {
  const { state } = useConversation()
  const fromMessage = state.assessment?.familiarity && draft.familiarity === state.assessment.familiarity
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="sr-only">Topic familiarity (optional)</legend>
      {fromMessage && <p className="pt-1 text-caption text-ink-2">Pre-selected from your message</p>}
      <div className={cx('pt-2', vertical ? 'flex flex-col gap-2' : 'flex flex-wrap items-center gap-x-4 gap-y-2')}>
        {FAMILIARITY_OPTIONS.map((o) => {
          const selected = draft.familiarity === o.value
          return (
            <label
              key={o.value}
              className={cx(
                'inline-flex items-center gap-2 text-body-sm text-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent',
                vertical
                  ? cx('rounded-card border px-4 py-3 text-body', selected ? 'border-ink' : 'border-line hover:border-line-strong')
                  : 'rounded-md',
              )}
            >
              <input
                type="radio"
                name="familiarity"
                value={o.value}
                checked={selected}
                onChange={() => setDraft((d) => ({ ...d, familiarity: o.value as Familiarity }))}
                className="sr-only"
              />
              <RadioMark checked={selected} />
              {/* Same weight when selected, so the options never shift. */}
              <span>{o.label}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

/** Record of the student's choice, with "Edit support preferences" to change it (as often as they like). */
function IntentSummary({ restoreFocus }: { restoreFocus: boolean }) {
  const { state, actions } = useConversation()
  const { intent } = state
  const skipped = intent.status === 'skipped'
  const ref = useRef<HTMLButtonElement>(null)

  // The form that had focus was replaced by this summary; keep keyboard users at the same point in the reply.
  useEffect(() => {
    if (!restoreFocus) return
    if (!document.activeElement || document.activeElement === document.body) ref.current?.focus({ preventScroll: true })
  }, [restoreFocus])

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-card border border-line bg-surface px-4 py-3 text-body text-ink">
      {skipped ? (
        <p>
          Clarification skipped <span className="text-ink-2">· showing general guidance</span>
        </p>
      ) : (
        <p>
          {intent.goal && <>Support goal: {goalLabel(intent.goal, intent.customGoal)}</>}
          {intent.goal && intent.familiarity && <span className="text-ink-2"> · </span>}
          {intent.familiarity && <>Familiarity: {familiarityLabel(intent.familiarity)}</>}
        </p>
      )}
      <button ref={ref} type="button" onClick={actions.editIntent} className={cx(BTN_SECONDARY, 'h-9')}>
        Edit support preferences
      </button>
    </div>
  )
}

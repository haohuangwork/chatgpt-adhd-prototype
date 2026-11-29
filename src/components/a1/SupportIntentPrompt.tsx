import { useEffect, useId, useRef, useState } from 'react'
import radioChecked from '../../assets/figma/radio-checked.svg'
import { FAMILIARITY_OPTIONS, GOAL_OPTIONS, familiarityLabel, goalLabel } from '../../content/scenario'
import type { Familiarity, Goal } from '../../content/types'
import { useConversation, type IntentDraft } from '../../state/store'
import { cx } from '../../lib/hooks'
import { RequestUnderstanding } from './RequestUnderstanding'

/**
 * A1 — Clarify Support Intent.
 * Lives inside the assistant's turn (not a modal). One decision at most: a support goal,
 * an optional secondary familiarity row, and an always-available Skip.
 */
export function SupportIntentPrompt() {
  const { state } = useConversation()
  const { intent } = state
  const open = intent.status === 'pending' || intent.status === 'editing'
  // Only move focus to the summary when it replaces a form the student was using —
  // never when an inferred summary first appears after a typed request.
  const [hadForm, setHadForm] = useState(open)
  if (open && !hadForm) setHadForm(true)

  // Nothing worth asking: show the interpretation instead of the question.
  if (intent.status === 'inferred' && state.assessment) return <RequestUnderstanding restoreFocus={hadForm} />

  const intro = (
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
        <IntentForm key={intent.status} />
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

function IntentForm() {
  const { state, actions } = useConversation()
  const { intent } = state
  const editing = intent.status === 'editing'
  const [draft, setDraft] = useState<IntentDraft>({
    goal: intent.skipped ? null : intent.goal,
    customGoal: intent.customGoal,
    familiarity: intent.skipped ? null : intent.familiarity,
  })
  const ids = { q: useId(), help: useId(), other: useId(), fam: useId(), submitHint: useId() }

  const formRef = useRef<HTMLFormElement>(null)
  const otherInputRef = useRef<HTMLInputElement>(null)
  const focusOtherOnSelect = useRef(false)

  // When reopened via "Edit answer", the button that opened it is gone — move focus to the selected (or first) option.
  useEffect(() => {
    if (!editing) return
    if (document.activeElement && document.activeElement !== document.body) return
    const el = formRef.current?.querySelector<HTMLInputElement>('input[name=support-goal]:checked') ?? formRef.current?.querySelector<HTMLInputElement>('input[name=support-goal]')
    el?.focus({ preventScroll: true })
  }, [editing])

  // Clicking "Other" with a pointer moves straight into its text field. Arrow-key navigation doesn't,
  // so keyboard users can move through the options without being pulled out of the group.
  useEffect(() => {
    if (draft.goal === 'other' && focusOtherOnSelect.current) otherInputRef.current?.focus()
    focusOtherOnSelect.current = false
  }, [draft.goal])

  // Submit becomes active once a support goal is chosen (familiarity is optional).
  const canSubmit = draft.goal !== null

  return (
    <form
      ref={formRef}
      aria-labelledby={ids.q}
      aria-describedby={ids.help}
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (canSubmit) actions.submitIntent({ ...draft, customGoal: draft.goal === 'other' ? draft.customGoal.trim() : '' })
      }}
    >
      <div>
        <h2 id={ids.q} className="text-heading3 text-ink">
          What would be most useful right now?
        </h2>
        <p id={ids.help} className="pt-0.5 text-body-sm text-ink-2">
          Choose one, describe it in your own words, or skip for now.
        </p>
      </div>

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
                    <label htmlFor={ids.other} className="sr-only">
                      Describe what you need (optional)
                    </label>
                    <input
                      id={ids.other}
                      ref={otherInputRef}
                      type="text"
                      value={draft.customGoal}
                      onChange={(e) => setDraft((d) => ({ ...d, customGoal: e.target.value }))}
                      placeholder="Describe what you need, e.g. help me plan my week"
                      className="h-10 w-full rounded-full border border-[rgba(13,13,13,0.15)] bg-surface px-4 text-body text-ink outline-none placeholder:text-ink-placeholder focus-visible:border-accent focus-visible:ring-1 focus-visible:ring-accent"
                    />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </fieldset>

      <fieldset className="m-0 border-0 p-0" aria-describedby={ids.fam}>
        <legend className="text-body-sm text-ink">
          <span className="font-semibold">How familiar are you with this topic?</span> <span className="text-ink-2">(optional)</span>
          {state.assessment?.familiarity && draft.familiarity === state.assessment.familiarity && (
            <span className="text-ink-2"> · pre-selected from your message</span>
          )}
        </legend>
        <p id={ids.fam} className="sr-only">
          Optional. You can submit without answering.
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2">
          {FAMILIARITY_OPTIONS.map((o) => {
            const selected = draft.familiarity === o.value
            return (
              <label
                key={o.value}
                className="inline-flex items-center gap-1.5 rounded-md text-body-sm text-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent"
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

      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        {editing && (
          <button type="button" onClick={actions.cancelEditIntent} className="h-10 px-3 text-body-sm text-ink-2 underline underline-offset-2 hover:text-ink">
            Cancel
          </button>
        )}
        <button
          type="button"
          onClick={actions.skipIntent}
          aria-label="Skip for now"
          className="inline-flex h-10 items-center rounded-full border border-line-strong bg-surface px-4 text-body-sm font-semibold text-ink transition-colors hover:bg-surface-2"
        >
          Skip
        </button>
        <button
          type="submit"
          disabled={!canSubmit}
          aria-describedby={canSubmit ? undefined : ids.submitHint}
          className="inline-flex h-10 items-center rounded-full bg-ink px-5 text-body-sm font-semibold text-white transition-colors hover:bg-[#2b2b2b] disabled:bg-[#a3a3a3] disabled:hover:bg-[#a3a3a3]"
        >
          Submit
        </button>
        <span id={ids.submitHint} className="sr-only">
          Choose an option above to enable Submit.
        </span>
      </div>
    </form>
  )
}

/**
 * Confirmation of what the student chose. Figma feedback questioned the need for "Edit answer" after
 * submitting, so this is a plain record: the choice can be changed before Submit, and afterwards the
 * student can simply say what they need in the chat.
 */
function IntentSummary({ restoreFocus }: { restoreFocus: boolean }) {
  const { state } = useConversation()
  const { intent } = state
  const skipped = intent.status === 'skipped'
  const inferred = intent.status === 'inferred'
  const ref = useRef<HTMLDivElement>(null)

  // The form that had focus was replaced by this summary; keep keyboard users at the same point in the reply.
  useEffect(() => {
    if (!restoreFocus) return
    if (!document.activeElement || document.activeElement === document.body) ref.current?.focus({ preventScroll: true })
  }, [restoreFocus])

  return (
    <div ref={ref} tabIndex={-1} className="rounded-card border border-line bg-surface px-4 py-3 text-body text-ink focus:outline-none focus-visible:outline-2 focus-visible:outline-accent">
      {skipped ? (
        <p>
          Clarification skipped <span className="text-ink-2">· showing general guidance</span>
        </p>
      ) : inferred ? (
        <p>
          <span className="text-ink-2">Based on your message:</span> {goalLabel(intent.goal, intent.customGoal)}
        </p>
      ) : (
        <p>
          {intent.goal && <>Support goal: {goalLabel(intent.goal, intent.customGoal)}</>}
          {intent.goal && intent.familiarity && <span className="text-ink-2"> · </span>}
          {intent.familiarity && <>Familiarity: {familiarityLabel(intent.familiarity)}</>}
        </p>
      )}
    </div>
  )
}

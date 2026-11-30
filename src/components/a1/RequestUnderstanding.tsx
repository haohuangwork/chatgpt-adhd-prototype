import { Fragment, useEffect, useId, useRef, useState } from 'react'
import chevronSmall from '../../assets/figma/chevron-small.svg'
import type { Assessment, UnderstoodItem } from '../../content/assess'
import { GOAL_OPTIONS } from '../../content/scenario'
import type { Familiarity } from '../../content/types'
import { useConversation, type IntentState } from '../../state/store'
import { cx } from '../../lib/hooks'

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

const FAMILIARITY_TEXT: Record<Familiarity, string> = {
  new: 'New to this topic',
  little: 'Knows a little',
  familiar: 'Familiar with the topic',
  unsure: 'Not sure how familiar yet',
}

/**
 * What ChatGPT understood, with the student's saved support preferences applied. Only the support goal
 * and familiarity can change; topic and requirements (source count, deadline) always come from the request.
 */
function currentUnderstanding(a: Assessment, intent: IntentState): UnderstoodItem[] {
  const goalUnchanged = intent.goal === a.goal && intent.customGoal === a.customGoal
  const need: UnderstoodItem | null = goalUnchanged
    ? (a.understood.find((u) => u.label === 'What you need') ?? null)
    : intent.goal
      ? { label: 'What you need', value: intent.goal === 'other' ? intent.customGoal : (GOAL_OPTIONS.find((g) => g.value === intent.goal)?.title ?? '') }
      : null
  const exp: UnderstoodItem | null =
    intent.familiarity === a.familiarity
      ? (a.understood.find((u) => u.label === 'Experience') ?? null)
      : intent.familiarity
        ? { label: 'Experience', value: FAMILIARITY_TEXT[intent.familiarity] }
        : null
  const keep = (label: string) => a.understood.find((u) => u.label === label) ?? null
  return [need, keep('Topic'), exp, keep('Requirements')].filter((u): u is UnderstoodItem => !!u)
}

/** "5 peer-reviewed sources, new to psychology, due Friday" — the parts a student can check at a glance. */
export function understandingSummary(a: Assessment, items: UnderstoodItem[] = a.understood): string {
  const parts: string[] = []
  const req = items.find((u) => u.label === 'Requirements')?.value
  const need = items.find((u) => u.label === 'What you need')?.value
  const exp = items.find((u) => u.label === 'Experience')?.value
  const topic = items.find((u) => u.label === 'Topic')?.value
  if (a.count && req) parts.push(req.split(' · ')[0])
  else if (need) parts.push(lower(need))
  if (exp) parts.push(lower(exp))
  if (a.deadline) parts.push(`due ${a.deadline}`)
  if (parts.length < 2 && topic) parts.push(lower(topic))
  return parts.join(', ')
}

/**
 * Shown instead of the A1 question when the simulated assessment finds nothing worth asking.
 * It is what the thinking orb's steps ("Reading your request → Checking what you already told me →
 * Organizing the plan") settle into: one collapsed line that already states the key understanding,
 * so a misunderstanding is visible without opening it. Expanding shows the same three steps in detail,
 * and "Edit support preferences" to change the support goal or familiarity (nothing else).
 */
export function RequestUnderstanding({ restoreFocus }: { restoreFocus: boolean }) {
  const { state, actions } = useConversation()
  const a = state.assessment
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const toggleRef = useRef<HTMLButtonElement>(null)

  // Returning from the Edit form: put keyboard focus back on this line.
  useEffect(() => {
    if (!restoreFocus) return
    if (!document.activeElement || document.activeElement === document.body) toggleRef.current?.focus({ preventScroll: true })
  }, [restoreFocus])

  if (!a) return null
  const items = currentUnderstanding(a, state.intent)
  // A gap the student has since filled in (e.g. familiarity) is no longer listed.
  const gaps = a.gaps.filter((g) => !(g.label === 'How familiar you are' && state.intent.familiarity))

  // Styles from Figma 184:12120.
  return (
    <div className="flex flex-col gap-2">
      <button
        ref={toggleRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="-mx-1 inline-flex max-w-full items-center gap-1 self-start rounded-lg px-1 py-0.5 text-left text-body-sm text-ink-2 transition-colors hover:bg-hover hover:text-ink"
      >
        <span className="min-w-0">
          Understood, {understandingSummary(a, items)}
          <span className="sr-only">. Show how ChatGPT understood your request.</span>
        </span>
        <img
          src={chevronSmall}
          alt=""
          aria-hidden="true"
          width={16}
          height={16}
          draggable={false}
          className={cx('size-4 shrink-0 transition-transform', !open && '-rotate-90')}
        />
      </button>

      <div id={panelId} hidden={!open} className="animate-fade-in rounded-card border border-line bg-canvas">
        <ol className="flex flex-col">
          <li className="px-4 pt-4 pb-2">
            <p className="text-body-sm font-semibold text-ink">Read your request</p>
            <dl className="grid grid-cols-1 gap-x-4 gap-y-1 pt-1.5 text-body-sm sm:grid-cols-[120px_1fr]">
              {items.map((u) => (
                <Fragment key={u.label}>
                  <dt className="text-ink-2">{u.label}</dt>
                  <dd className="mb-1.5 text-ink sm:mb-2">{u.value}</dd>
                </Fragment>
              ))}
            </dl>
          </li>
          {gaps.length > 0 && (
            <li className="px-4 py-2">
              <p className="text-body-sm font-semibold text-ink">Checked what you didn’t mention</p>
              <ul className="flex flex-col gap-1 pt-1 text-body-sm">
                {gaps.map((g) => (
                  <li key={g.label}>
                    <span className="text-ink">{g.label}:</span> <span className="text-ink-2">{g.handling}</span>
                  </li>
                ))}
              </ul>
            </li>
          )}
          <li className="px-4 py-2">
            <p className="text-body-sm font-semibold text-ink">Didn’t ask a question first</p>
            <p className="pt-1 text-body-sm text-ink-2">{a.reason}</p>
          </li>
          <li className="flex flex-wrap items-center justify-between gap-2 px-4 pt-2 pb-4">
            <p className="text-caption text-ink-2">Want different support? You can change your support goal or topic familiarity.</p>
            <button
              type="button"
              onClick={actions.editIntent}
              className="inline-flex h-10 items-center rounded-full border border-line-strong bg-surface px-4 text-body-sm font-semibold text-ink transition-colors hover:bg-surface-2"
            >
              Edit support preferences
            </button>
          </li>
        </ol>
      </div>
    </div>
  )
}

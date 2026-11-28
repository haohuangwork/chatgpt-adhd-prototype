import { Fragment, useEffect, useId, useRef } from 'react'
import { Pencil, ScanSearch } from 'lucide-react'
import { useConversation } from '../../state/store'

/**
 * Shown instead of the A1 question when the simulated assessment finds nothing worth asking.
 * Makes the system's interpretation visible — what it understood (with the student's own words
 * as evidence), what wasn't mentioned and how that was handled — and keeps a way to correct it.
 */
export function RequestUnderstanding({ restoreFocus }: { restoreFocus: boolean }) {
  const { state, actions } = useConversation()
  const a = state.assessment
  const titleId = useId()
  const changeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!restoreFocus) return
    if (!document.activeElement || document.activeElement === document.body) changeRef.current?.focus({ preventScroll: true })
  }, [restoreFocus])

  if (!a) return null

  return (
    <section aria-labelledby={titleId} className="rounded-card border border-line bg-surface">
      <div className="flex items-start gap-3 px-4 pt-3 pb-2">
        <ScanSearch className="mt-0.5 size-[18px] shrink-0 text-ink-2" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="text-body-sm font-semibold text-ink">
            How I understood your request
          </h2>
          <p className="text-caption text-ink-2">{a.reason} If I got something wrong, use Edit and the answer below will update.</p>
        </div>
        <button
          ref={changeRef}
          type="button"
          onClick={actions.editIntent}
          aria-label="Edit how ChatGPT understood your request"
          className="-mt-0.5 inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-body-sm font-semibold text-ink hover:bg-hover"
        >
          <Pencil className="size-3.5" aria-hidden="true" />
          Edit
        </button>
      </div>

      <dl className="grid grid-cols-1 gap-x-4 gap-y-2 px-4 pb-3 pl-[46px] text-body-sm sm:grid-cols-[120px_1fr]">
        {a.understood.map((u) => (
          <Fragment key={u.label}>
            <dt className="text-ink-2">{u.label}</dt>
            <dd className="-mt-1.5 font-semibold text-ink sm:mt-0">
              {u.value}
              {u.evidence && <span className="block text-caption font-normal text-ink-2">from “{u.evidence}”</span>}
            </dd>
          </Fragment>
        ))}
      </dl>

      {a.gaps.length > 0 && (
        <div className="border-t border-line-soft px-4 py-2.5 pl-[46px]">
          <p className="text-caption font-semibold tracking-wide text-ink-2 uppercase">Not in your message</p>
          <ul className="mt-1 flex flex-col gap-1 text-body-sm text-ink">
            {a.gaps.map((g) => (
              <li key={g.label}>
                <span className="font-semibold">{g.label}:</span> <span className="text-ink-2">{g.handling}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

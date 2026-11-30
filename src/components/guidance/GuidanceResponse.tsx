import { useLayoutEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import chevronRight from '../../assets/figma/chevron-right.svg'
import { guidanceFor, type Extension } from '../../content/assess'
import { LEVELS, type Level, type SectionContent } from '../../content/types'
import { useConversation } from '../../state/store'
import { ContentBlocks } from '../content/ContentBlocks'
import { SegmentedControl } from '../ui/SegmentedControl'
import { cx } from '../../lib/hooks'

/**
 * B2 + B1 — Adjustable Guidance.
 * Overview first: three collapsible sections with meaningful previews. Inside an opened section the
 * student picks Summary / Standard / Detailed for that section only.
 */
export function GuidanceResponse() {
  const { state, actions } = useConversation()
  const { title, lead, nextStep, suggested, sections, extensions } = guidanceFor(state.guidanceVariant, state.intent, state.assessment)
  const allOpen = sections.every((s) => state.sections[s.id].expanded)
  const openCount = sections.filter((s) => state.sections[s.id].expanded).length

  // Content appears in a short sequence after the thinking indicator, instead of all at once.
  const reveal = (i: number): { className: string; style: CSSProperties } => ({
    className: 'animate-reveal',
    style: { animationDelay: `${i * 140}ms` },
  })

  return (
    <div className="flex flex-col gap-4">
      {state.guidanceRevision > 0 && (
        <p className="text-caption text-ink-2" key={state.guidanceRevision}>
          Updated for your latest choice. Your open sections and detail levels were kept.
        </p>
      )}
      {/* Figma feedback: the separate "Suggested next step" callout added another component to parse.
          The next step is now part of the reply text — still one concrete action, no extra box. */}
      <div {...reveal(0)}>
        <ContentBlocks
          blocks={[
            { type: 'p', text: lead },
            { type: 'p', text: [{ b: 'Next step: ' }, nextStep] },
          ]}
          scope={`intro-r${state.guidanceRevision}`}
        />
      </div>

      <div {...reveal(1)} className={cx(reveal(1).className, 'mt-1 flex flex-wrap items-end justify-between gap-2')}>
        <div>
          <h2 className="text-heading3 text-ink">{title}</h2>
          <p className="text-body-sm text-ink-2">Open any section. Inside each one, choose how much detail you want.</p>
        </div>
        <button
          type="button"
          onClick={() => actions.setAllSections(!allOpen)}
          className="h-8 rounded-full px-3 text-body-sm font-semibold text-ink hover:bg-hover"
        >
          {allOpen ? 'Close all sections' : 'Open all sections'}
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        {openCount} of {sections.length} sections open
      </p>

      {/* Sections sit directly in the reply (no white card). Hairlines appear only around expanded sections,
          marking where an opened section's content starts and ends. */}
      <ul
        {...reveal(2)}
        className={cx(reveal(2).className, 'flex flex-col')}
        aria-label="Response sections"
      >
        {sections.map((s, i) => (
          <GuidanceSection
            key={s.id}
            section={s}
            index={i}
            suggested={suggested === s.id}
            prevExpanded={i > 0 && state.sections[sections[i - 1].id].expanded}
          />
        ))}
      </ul>

      <div {...reveal(3)}>
        <ExtensionOffer extensions={extensions} onFollow={actions.followExtension} />
      </div>
    </div>
  )
}

/**
 * Optional follow-ups for needs the student may have but didn't state.
 * Written as part of the reply — a sentence with inline links — not as a set of choices to pick from,
 * so the student can ignore it entirely.
 */
function ExtensionOffer({ extensions, onFollow }: { extensions: Extension[]; onFollow(e: Extension): void }) {
  if (!extensions.length) return null
  const link =
    'cursor-pointer rounded-sm font-medium text-ink underline decoration-line-strong decoration-1 underline-offset-4 hover:decoration-ink focus-visible:decoration-ink'
  return (
    <p className="text-body text-ink">
      If something else is getting in the way, I can also{' '}
      {extensions.map((e, i) => (
        <span key={e.id}>
          {/* An inline element (not <button>, which browsers render inline-block) so the phrase wraps like the rest of the sentence. */}
          <span
            role="button"
            tabIndex={0}
            className={link}
            onClick={() => onFollow(e)}
            onKeyDown={(ev) => {
              if (ev.key === 'Enter' || ev.key === ' ') {
                ev.preventDefault()
                onFollow(e)
              }
            }}
          >
            {e.phrase}
          </span>
          {i < extensions.length - 2 ? ', ' : i === extensions.length - 2 ? ', or ' : ''}
        </span>
      ))}
      . <span className="text-ink-2">Or just carry on — there’s nothing you need to choose.</span>
    </p>
  )
}

function GuidanceSection({
  section,
  index,
  suggested,
  prevExpanded,
}: {
  section: SectionContent
  index: number
  suggested: boolean
  prevExpanded: boolean
}) {
  const { state, actions, scrollRef } = useConversation()
  const { expanded, level } = state.sections[section.id]
  const headerRef = useRef<HTMLDivElement>(null)
  const pinned = useRef<number | null>(null)
  const buttonId = `section-btn-${section.id}`
  const regionId = `section-region-${section.id}`

  /** Keep the section header visually still when its own content changes height (no jumping). */
  const pin = () => {
    const el = headerRef.current
    const sc = scrollRef.current
    if (el && sc) pinned.current = el.getBoundingClientRect().top - sc.getBoundingClientRect().top
  }
  useLayoutEffect(() => {
    const el = headerRef.current
    const sc = scrollRef.current
    if (pinned.current === null || !el || !sc) return
    const now = el.getBoundingClientRect().top - sc.getBoundingClientRect().top
    sc.scrollTop += now - pinned.current
    pinned.current = null
  }, [expanded, level, scrollRef])

  return (
    <li
      id={`section-${section.id}`}
      // Lines only around an expanded section; when two open sections touch, they share one line.
      className={cx('py-2', expanded && 'border-b border-line', expanded && !prevExpanded && 'border-t')}
    >
      <div ref={headerRef} className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h3 className="min-w-0 flex-1 basis-[260px]">
          <button
            id={buttonId}
            type="button"
            aria-expanded={expanded}
            aria-controls={regionId}
            onClick={() => {
              pin()
              actions.toggleSection(section.id)
            }}
            className="group/row flex w-full items-start gap-2.5 rounded-xl px-2 py-1.5 text-left"
          >
            {/* Hover feedback sits on the chevron only (design review); the whole row stays clickable. */}
            <span className="-m-1 mt-0 shrink-0 rounded-md p-1 transition-colors group-hover/row:bg-row-hover-strong">
              <img
                src={chevronRight}
                alt=""
                aria-hidden="true"
                width={18}
                height={18}
                draggable={false}
                className={cx('size-[18px] transition-transform', expanded && 'rotate-90')}
              />
            </span>
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                <span className="w-5 text-heading3 text-ink tabular-nums">{index + 1}.</span>
                <span className="text-heading3 text-ink">{section.title}</span>
                {/* Refined Figma (184:8681): plain accent text instead of a badge. Matches the "Next step" above. */}
                {suggested && <span className="text-caption font-semibold text-accent">(Recommended)</span>}
              </span>
              {!expanded && <span className="block pt-0.5 text-body-sm font-normal text-ink-2">{section.preview}</span>}
            </span>
          </button>
        </h3>
        {expanded && (
          <SegmentedControl<Level>
            legend={`Detail level for ${section.title}`}
            options={LEVELS}
            value={level}
            size="sm"
            onChange={(l) => {
              pin()
              actions.setLevel(section.id, l)
            }}
            className="ml-9 sm:ml-0"
          />
        )}
      </div>
      <div id={regionId} role="region" aria-labelledby={buttonId} hidden={!expanded} className="pt-2 pb-3 pl-4 sm:pl-9">
        {expanded && (
          <div key={level} className="flex animate-fade-in flex-col gap-3">
            <ContentBlocks blocks={section.levels[level]} scope={`${section.id}-${level}`} sectionId={section.id} />
          </div>
        )}
      </div>
    </li>
  )
}

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown, Copy, FileText, ThumbsDown, ThumbsUp, X } from 'lucide-react'
import { ThinkingOrb } from 'thinking-orbs'
import { SAMPLE_ASSIGNMENT } from '../../content/scenario'
import { THINKING_LABELS, type ThinkingStep } from '../../state/store'
import { IconButton } from '../ui/IconButton'
import { cx } from '../../lib/hooks'

export function UserMessage({ id, text, attachment, quote, fromSideChat }: { id: string; text: string; attachment?: boolean; quote?: string; fromSideChat?: string }) {
  return (
    <article id={id} aria-label="You said" className="flex scroll-mt-4 flex-col items-end gap-2">
      {attachment && <AssignmentCard />}
      {quote && (
        <p className="max-w-[80%] border-l-2 border-line-strong pl-3 text-body-sm text-ink-2">
          <span className="sr-only">Quoting: </span>“{quote}”
        </p>
      )}
      {fromSideChat && (
        <p className="max-w-[80%] text-caption text-ink-2">
          From side chat · about “{fromSideChat.length > 70 ? `${fromSideChat.slice(0, 70)}…` : fromSideChat}”
        </p>
      )}
      <div className="max-w-[80%] rounded-bubble bg-surface-2 px-4 py-2.5 text-body break-words whitespace-pre-wrap text-ink">{text}</div>
    </article>
  )
}

/** Attached sample assignment, shown in the student's message. Expandable so the instructions can be read in place. */
export function AssignmentCard() {
  const [open, setOpen] = useState(false)
  return (
    <div className="w-full max-w-[360px] rounded-card border border-line bg-surface text-left">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="assignment-details"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-3 rounded-card px-3 py-2.5 text-left hover:bg-surface-2/60"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-white">
          <FileText className="size-[18px]" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body-sm font-semibold text-ink">{SAMPLE_ASSIGNMENT.fileName}</span>
          <span className="block text-caption text-ink-2">{SAMPLE_ASSIGNMENT.meta}</span>
        </span>
        <span className="flex items-center gap-1 text-caption text-ink-2">
          {open ? 'Hide' : 'View'}
          <ChevronDown className={cx('size-4 transition-transform', open && 'rotate-180')} aria-hidden="true" />
        </span>
      </button>
      <div id="assignment-details" hidden={!open} className="border-t border-line-soft px-4 pt-3 pb-4">
        <p className="text-body-sm font-semibold text-ink">{SAMPLE_ASSIGNMENT.title}</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-5 text-body-sm text-ink">
          {SAMPLE_ASSIGNMENT.items.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
        <p className="mt-2.5 text-caption text-ink-2">{SAMPLE_ASSIGNMENT.disclaimer}</p>
      </div>
    </div>
  )
}

/** Compact chip for the composer while the sample assignment is attached but not yet sent. */
export function AttachmentChip({ onRemove }: { onRemove(): void }) {
  return (
    <div className="mx-3 mt-3 inline-flex max-w-[calc(100%-24px)] items-center gap-2.5 rounded-xl border border-line bg-surface py-1.5 pr-1 pl-1.5">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-white">
        <FileText className="size-4" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-body-sm font-semibold text-ink">{SAMPLE_ASSIGNMENT.fileName}</span>
        <span className="block text-caption text-ink-2">{SAMPLE_ASSIGNMENT.meta}</span>
      </span>
      <IconButton label="Remove attached sample assignment" size="sm" onClick={onRemove}>
        <X className="size-4" aria-hidden="true" />
      </IconButton>
    </div>
  )
}

export function AssistantMessage({ id, children, label = 'ChatGPT said', actions = true }: { id: string; children: ReactNode; label?: string; actions?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  return (
    <article id={id} aria-label={label} className="scroll-mt-4 animate-fade-in">
      <div ref={ref}>{children}</div>
      {actions && <MessageActions getText={() => ref.current?.innerText ?? ''} />}
    </article>
  )
}

/** Action row under assistant messages (Reference B conversation pattern). Copy and rating work locally. */
function MessageActions({ getText }: { getText(): string }) {
  const [copied, setCopied] = useState(false)
  const [rating, setRating] = useState<'up' | 'down' | null>(null)
  return (
    <div className="mt-2 flex items-center gap-0.5 text-ink-2" role="group" aria-label="Response actions">
      <IconButton
        label={copied ? 'Copied' : 'Copy response'}
        size="sm"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(getText())
            setCopied(true)
            window.setTimeout(() => setCopied(false), 1500)
          } catch {
            /* clipboard unavailable */
          }
        }}
      >
        {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
      </IconButton>
      <IconButton label="Good response" size="sm" aria-pressed={rating === 'up'} onClick={() => setRating((r) => (r === 'up' ? null : 'up'))} className={cx(rating === 'up' && 'bg-hover text-ink')}>
        <ThumbsUp className="size-4" aria-hidden="true" fill={rating === 'up' ? 'currentColor' : 'none'} />
      </IconButton>
      <IconButton label="Bad response" size="sm" aria-pressed={rating === 'down'} onClick={() => setRating((r) => (r === 'down' ? null : 'down'))} className={cx(rating === 'down' && 'bg-hover text-ink')}>
        <ThumbsDown className="size-4" aria-hidden="true" fill={rating === 'down' ? 'currentColor' : 'none'} />
      </IconButton>
      <span className="sr-only" aria-live="polite">
        {copied ? 'Copied to clipboard' : ''}
      </span>
    </div>
  )
}

/**
 * Shown while a response is prepared: a Thinking Orbs animation (MIT, Jakub Antalik) plus step labels,
 * e.g. "Thinking about what you need" (thinking orb) → "Organizing the guidance" (working orb),
 * so content doesn't appear instantly. Decorative; the polite live region announces the state.
 * Reduced motion: the orb draws a single still frame (built into the package) and the shimmer stops.
 */
export function ThinkingIndicator({ steps = THINKING_LABELS.reply }: { steps?: ThinkingStep[] }) {
  const [step, setStep] = useState(0)
  // The indicator mounts fresh for each response, so step starts at 0.
  useEffect(() => {
    if (steps.length < 2) return
    const t = window.setInterval(() => setStep((i) => Math.min(i + 1, steps.length - 1)), 900)
    return () => window.clearInterval(t)
  }, [steps])
  const current = steps[step] ?? steps[0]

  return (
    <div className="flex animate-fade-in items-center gap-3 py-1" aria-hidden="true">
      {/* Both states are spheres: "searching" (dotted globe with a scanning meridian) for thinking,
          "working" (particles on tilted orbits) for working. 32px keeps the 3D form readable. */}
      <ThinkingOrb state={current.orb === 'working' ? 'working' : 'searching'} size={32} theme="light" aria-label={current.orb === 'working' ? 'Working…' : 'Thinking…'} className="shrink-0" />
      <span key={step} className="thinking-shimmer text-body-sm font-medium">
        {current.label}
      </span>
    </div>
  )
}

import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { ArrowUp, X } from 'lucide-react'
import { FigmaIcon } from '../ui/FigmaIcon'
import { IconButton } from '../ui/IconButton'
import { cx } from '../../lib/hooks'

interface Props {
  id: string
  label: string
  placeholder: string
  variant: 'main' | 'side'
  onSend(text: string): void
  /** Rendered above the text field (e.g. the attached sample assignment). */
  attachment?: ReactNode
  quote?: { text: string; onClear(): void } | null
  onPlus?: () => void
  plusLabel?: string
  inputRef?: RefObject<HTMLTextAreaElement | null>
  hint?: string
  /** Where the Dictate / Start voice tooltips open: below (start screen) or above (composer at the page bottom). */
  tooltipPlacement?: 'below' | 'above'
}

/**
 * Message composer modelled on Reference A ("Field Set", 179:469): white surface, 28px radius,
 * layered shadow, "+" at bottom-left, model label + dictate + blue voice/send button at bottom-right.
 * The side-chat variant is a compact single-row version of the same component.
 */
export function Composer({ id, label, placeholder, variant, onSend, attachment, quote, onPlus, plusLabel, inputRef, hint, tooltipPlacement = 'below' }: Props) {
  const [value, setValue] = useState('')
  const localRef = useRef<HTMLTextAreaElement | null>(null)
  const ref = inputRef ?? localRef
  const hasText = value.trim().length > 0
  const hintId = hint ? `${id}-hint` : undefined

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const fit = () => {
      el.style.height = 'auto'
      el.style.height = `${Math.min(el.scrollHeight, variant === 'main' ? 200 : 140)}px`
    }
    fit()
    // Re-measure when the field's width changes (layout settling, side chat opening, window resize).
    let lastWidth = el.clientWidth
    const ro = new ResizeObserver(() => {
      if (el.clientWidth !== lastWidth) {
        lastWidth = el.clientWidth
        fit()
      }
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [value, ref, variant])

  const submit = () => {
    if (!hasText) return
    onSend(value)
    setValue('')
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
      className={cx(
        'w-full bg-surface transition-shadow',
        // Active state: the composer's hairline ring turns solid #000000 (same as the side chat input).
        variant === 'main'
          ? 'rounded-composer pb-2 shadow-composer focus-within:shadow-[0_0_0_1px_#000000,0_2px_8px_0_rgba(0,0,0,0.04),0_4px_80px_8px_rgba(0,0,0,0.02)]'
          : 'rounded-[22px] border border-line pb-1.5 focus-within:border-[#000000]',
      )}
    >
      {quote && (
        <div className="mx-3 mt-3 flex items-start gap-2 rounded-xl bg-surface-2 px-3 py-2 text-body-sm text-ink-2">
          <span className="line-clamp-2 flex-1">
            <span className="sr-only">Quoting: </span>“{quote.text}”
          </span>
          <IconButton label="Remove quote" size="sm" onClick={quote.onClear} className="-my-1 -mr-1">
            <X className="size-4" aria-hidden="true" />
          </IconButton>
        </div>
      )}
      {attachment}
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <textarea
        id={id}
        ref={ref}
        rows={1}
        value={value}
        placeholder={placeholder}
        aria-describedby={hintId}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            submit()
          }
        }}
        className={cx(
          'block w-full resize-none bg-transparent text-body text-ink outline-none placeholder:text-ink-placeholder',
          variant === 'main' ? 'min-h-[52px] px-[18px] pt-[15px] pb-1' : 'min-h-[44px] px-4 pt-[11px] pb-0',
        )}
      />
      {hint && (
        <p id={hintId} className="sr-only">
          {hint}
        </p>
      )}
      <div className={cx('flex items-center', variant === 'main' ? 'px-2' : 'px-1.5')}>
        {variant === 'main' && (
          <IconButton label={plusLabel ?? 'Add files and more'} inert={!onPlus} onClick={onPlus} className="text-ink">
            <FigmaIcon name="plus" />
          </IconButton>
        )}
        <div className="flex-1" />
        {variant === 'main' && (
          <>
            <span className="mr-1 hidden items-center gap-1 px-2 text-body-sm whitespace-nowrap sm:flex" aria-hidden="true">
              <span className="text-ink">GPT-6.2 Sol</span>
              <span className="text-ink-2">Medium</span>
            </span>
            <IconButton label="Dictate" inert className="text-ink" tooltip={{ text: 'Dictate', placement: tooltipPlacement }}>
              <FigmaIcon name="dictate" />
            </IconButton>
          </>
        )}
        <div className={variant === 'main' ? 'pl-2' : ''}>
          {variant === 'main' && !hasText ? (
            <IconButton label="Start voice mode" inert className="bg-accent text-white" tooltip={{ text: 'Start voice', placement: tooltipPlacement }}>
              <FigmaIcon name="voice" />
            </IconButton>
          ) : (
            <button
              type="submit"
              disabled={!hasText}
              aria-label={variant === 'main' ? 'Send message' : 'Send question to side chat'}
              className={cx(
                'inline-flex items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-[#2559ad] disabled:bg-surface-3 disabled:text-ink-3',
                variant === 'main' ? 'size-9' : 'size-8',
              )}
            >
              <ArrowUp className="size-[18px]" strokeWidth={2.25} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </form>
  )
}

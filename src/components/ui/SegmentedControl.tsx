import { useId } from 'react'
import { cx } from '../../lib/hooks'

export interface SegmentOption<T extends string> {
  value: T
  label: string
  disabled?: boolean
  hint?: string
}

interface Props<T extends string> {
  legend: string
  /** Visually hide the legend (it is still announced). */
  hideLegend?: boolean
  options: SegmentOption<T>[]
  value: T
  onChange(value: T): void
  size?: 'md' | 'sm'
  className?: string
}

/**
 * Pill segmented control modelled on the Chat / Work "Composer mode" control in Reference A
 * (grey track, white raised thumb). Built on native radio inputs, so arrow keys move between
 * options and screen readers announce "radio, 2 of 3, selected".
 * Selected state is shown with the raised thumb, a border, and bold weight — not color alone.
 */
export function SegmentedControl<T extends string>({ legend, hideLegend = true, options, value, onChange, size = 'md', className }: Props<T>) {
  const name = useId()
  return (
    <fieldset className={cx('m-0 flex min-w-0 items-center gap-2 border-0 p-0', className)}>
      <legend className={hideLegend ? 'sr-only' : 'float-left mr-2 text-caption text-ink-2'}>{legend}</legend>
      <div className={cx('inline-flex items-center rounded-full bg-track p-px', size === 'md' ? 'h-9' : 'h-8')}>
        {options.map((o) => {
          const selected = o.value === value
          return (
            <label
              key={o.value}
              className={cx(
                'relative flex h-full items-center justify-center rounded-full border px-3.5 text-body-sm whitespace-nowrap transition-colors',
                'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent',
                selected ? 'border-line bg-surface font-semibold text-ink shadow-thumb' : 'border-transparent font-medium text-ink-2 hover:text-ink',
                o.disabled && 'cursor-not-allowed opacity-70 hover:text-ink-2',
                size === 'sm' && 'px-3',
              )}
            >
              <input
                type="radio"
                className="sr-only"
                name={name}
                value={o.value}
                checked={selected}
                disabled={o.disabled}
                onChange={() => onChange(o.value)}
              />
              {o.label}
              {o.hint && <span className="sr-only"> ({o.hint})</span>}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cx } from '../../lib/hooks'

export interface TooltipSpec {
  /** Short name shown in the pill, e.g. "Dictate". */
  text: string
  /** Optional keyboard shortcut chip, e.g. "⌃⇧D". */
  shortcut?: string
  /** Below the button (default, as in ChatGPT) or above it (inside a card that clips below). */
  placement?: 'below' | 'above'
  /** Centred on the button (default) or right-aligned with it, for buttons at a clipping edge. */
  align?: 'center' | 'end'
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  children: ReactNode
  /** Renders a control that is shown for visual fidelity but is not part of this prototype. */
  inert?: boolean
  size?: 'md' | 'sm'
  /** ChatGPT-style black pill tooltip on hover and keyboard focus. Replaces the native title tooltip. */
  tooltip?: TooltipSpec
}

export function IconButton({ label, children, inert, size = 'md', className, onClick, tooltip, ...rest }: Props) {
  return (
    <button
      type="button"
      aria-label={inert ? `${label} (not part of this prototype)` : label}
      title={tooltip ? undefined : inert ? `${label} — not part of this prototype` : label}
      aria-disabled={inert || undefined}
      onClick={inert ? undefined : onClick}
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-full text-ink-2 transition-colors',
        size === 'md' ? 'size-9' : 'size-8',
        inert ? 'cursor-default' : 'hover:bg-hover hover:text-ink',
        tooltip && 'group/tip relative',
        className,
      )}
      {...rest}
    >
      {children}
      {tooltip && (
        <span
          aria-hidden="true"
          className={cx(
            'pointer-events-none absolute z-40 flex items-center gap-2 rounded-full bg-ink py-1.5 pr-1.5 pl-3 text-body-sm font-semibold whitespace-nowrap text-white opacity-0 shadow-float transition-opacity duration-150',
            'group-hover/tip:opacity-100 group-focus-visible/tip:opacity-100',
            !tooltip.shortcut && 'pr-3',
            tooltip.placement === 'above' ? 'bottom-full mb-2' : 'top-full mt-2',
            tooltip.align === 'end' ? 'right-0' : 'left-1/2 -translate-x-1/2',
          )}
        >
          {tooltip.text}
          {tooltip.shortcut && <span className="rounded-full bg-white/20 px-1.5 text-caption font-semibold tracking-wider">{tooltip.shortcut}</span>}
        </span>
      )}
    </button>
  )
}

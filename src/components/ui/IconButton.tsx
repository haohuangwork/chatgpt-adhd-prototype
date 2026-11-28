import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cx } from '../../lib/hooks'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  children: ReactNode
  /** Renders a control that is shown for visual fidelity but is not part of this prototype. */
  inert?: boolean
  size?: 'md' | 'sm'
}

export function IconButton({ label, children, inert, size = 'md', className, onClick, ...rest }: Props) {
  return (
    <button
      type="button"
      aria-label={inert ? `${label} (not part of this prototype)` : label}
      title={inert ? `${label} — not part of this prototype` : label}
      aria-disabled={inert || undefined}
      onClick={inert ? undefined : onClick}
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-full text-ink-2 transition-colors',
        size === 'md' ? 'size-9' : 'size-8',
        inert ? 'cursor-default' : 'hover:bg-hover hover:text-ink',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}

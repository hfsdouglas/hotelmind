import * as React from 'react'
import { cn } from '../../lib/cn'

export interface SegmentedButtonOption<T extends string> {
  value: T
  label: React.ReactNode
  icon?: React.ReactNode
  disabled?: boolean
}

export interface SegmentedButtonProps<T extends string> {
  options: SegmentedButtonOption<T>[]
  value: T
  onValueChange: (value: T) => void
  'aria-label'?: string
  disabled?: boolean
  size?: 'sm' | 'md'
  variant?: 'default' | 'primary'
  className?: string
}

// Track is p-1 (4px each side): item height + 8px = track height.
const sizeClasses = {
  sm: 'h-7 text-sm gap-1.5 px-3',
  md: 'h-9 text-base gap-2 px-4',
} as const

const selectedClasses = {
  default: 'text-foreground font-semibold',
  primary: 'text-primary-foreground font-semibold',
} as const

const indicatorClasses = {
  default: 'bg-surface-tile shadow-sm',
  primary: 'bg-primary shadow-sm',
} as const

// Pulses the label (grow slightly, then back to normal) when it becomes selected.
function SegmentedButtonLabel({
  selected,
  icon,
  children,
}: {
  selected: boolean
  icon?: React.ReactNode
  children: React.ReactNode
}) {
  const ref = React.useRef<HTMLSpanElement>(null)

  React.useEffect(() => {
    const element = ref.current
    if (!selected || !element || typeof element.animate !== 'function') return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const animation = element.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.25)', offset: 0.4 },
        { transform: 'scale(1)' },
      ],
      { duration: 350, easing: 'ease-out' }
    )
    return () => animation.cancel()
  }, [selected])

  return (
    <span ref={ref} className="inline-flex items-center gap-[inherit]">
      {icon && (
        <span aria-hidden="true" className="inline-flex shrink-0">
          {icon}
        </span>
      )}
      {children}
    </span>
  )
}

export function SegmentedButton<T extends string>({
  options,
  value,
  onValueChange,
  'aria-label': ariaLabel,
  disabled,
  size = 'sm',
  variant = 'default',
  className,
}: SegmentedButtonProps<T>) {
  const count = Math.max(options.length, 1)
  const index = options.findIndex(option => option.value === value)

  return (
    <fieldset
      aria-label={ariaLabel}
      style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
      className={cn(
        'relative grid w-full min-w-0 items-center rounded-lg border-0 bg-muted p-1 m-0 text-muted-foreground',
        className
      )}
    >
      {index >= 0 && (
        <span
          aria-hidden="true"
          data-testid="segmented-indicator"
          style={{
            width: `calc((100% - 0.5rem) / ${count})`,
            transform: `translateX(${index * 100}%)`,
          }}
          className={cn(
            'pointer-events-none absolute bottom-1 left-1 top-1 rounded-md transition-transform duration-300 ease-out motion-reduce:transition-none',
            indicatorClasses[variant]
          )}
        />
      )}
      {options.map(option => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            disabled={disabled || option.disabled}
            onClick={() => onValueChange(option.value)}
            className={cn(
              'relative z-10 inline-flex min-w-0 items-center justify-center whitespace-nowrap rounded-md font-medium transition-colors duration-300 cursor-pointer',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ring-offset-background',
              'disabled:pointer-events-none disabled:opacity-50',
              sizeClasses[size],
              selected ? selectedClasses[variant] : 'hover:text-foreground'
            )}
          >
            <SegmentedButtonLabel selected={selected} icon={option.icon}>
              {option.label}
            </SegmentedButtonLabel>
          </button>
        )
      })}
    </fieldset>
  )
}

import { Minus, Plus } from 'lucide-react'
import { cn } from '../../lib/cn'

export interface QuantityStepperProps {
  value: number
  onValueChange: (value: number) => void
  min?: number
  max?: number
  disabled?: boolean
  decrementLabel?: string
  incrementLabel?: string
  className?: string
}

const stepClass =
  'inline-flex size-6 items-center justify-center rounded-sm border border-border bg-card transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50'

/** Compact `- 1 +` control for integer quantities. */
export function QuantityStepper({
  value,
  onValueChange,
  min = 1,
  max = 999,
  disabled,
  decrementLabel = 'Diminuir quantidade',
  incrementLabel = 'Aumentar quantidade',
  className,
}: QuantityStepperProps) {
  return (
    <div
      className={cn(
        'inline-flex items-center justify-center gap-1.5',
        className
      )}
    >
      <button
        type="button"
        className={stepClass}
        aria-label={decrementLabel}
        disabled={disabled || value <= min}
        onClick={() => onValueChange(Math.max(min, value - 1))}
      >
        <Minus className="size-3" aria-hidden="true" />
      </button>
      <output
        aria-live="polite"
        className="w-5 text-center text-mono-sm tabular-nums"
      >
        {value}
      </output>
      <button
        type="button"
        className={stepClass}
        aria-label={incrementLabel}
        disabled={disabled || value >= max}
        onClick={() => onValueChange(Math.min(max, value + 1))}
      >
        <Plus className="size-3" aria-hidden="true" />
      </button>
    </div>
  )
}

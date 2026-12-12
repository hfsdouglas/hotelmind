import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/cn'

const statusDotVariants = cva('inline-block size-2 shrink-0 rounded-full', {
  variants: {
    tone: {
      success: 'bg-success',
      warning: 'bg-warning',
      destructive: 'bg-destructive',
      info: 'bg-info',
      primary: 'bg-primary',
      muted: 'bg-muted-foreground',
    },
  },
  defaultVariants: { tone: 'muted' },
})

export interface StatusDotProps extends VariantProps<typeof statusDotVariants> {
  className?: string
}

/** Small colored dot that prefixes a status label (decorative). */
export function StatusDot({ tone, className }: StatusDotProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(statusDotVariants({ tone }), className)}
    />
  )
}

import * as React from 'react'
import { cn } from '../../lib/cn'

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        'flex min-h-[80px] w-full rounded-md border-0 bg-input-background text-foreground transition-colors placeholder:text-muted-foreground hover:bg-input-background-hover focus-visible:bg-input-background focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-50 px-3 py-2 text-sm',
        // Anel de foco desativado por ora; para reativar, descomente.
        // 'focus-visible:ring-2 focus-visible:ring-primary',
        className
      )}
      ref={ref}
      {...props}
    />
  )
})
Textarea.displayName = 'Textarea'

export { Textarea }

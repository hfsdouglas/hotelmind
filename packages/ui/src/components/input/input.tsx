import * as React from 'react'
import { cn } from '../../lib/cn'

const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        'flex h-9 w-full rounded-md border-0 bg-input-background text-foreground transition-colors placeholder:text-muted-foreground hover:bg-input-background-hover focus-visible:bg-input-background focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-50 px-3 py-1 text-sm file:border-0 file:bg-transparent file:text-sm file:font-medium [&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_var(--input-background)] [&:-webkit-autofill]:[-webkit-text-fill-color:var(--foreground)] [&:-webkit-autofill]:transition-[background-color] [&:-webkit-autofill]:duration-[5000s]',
        // Anel de foco desativado por ora; para reativar, descomente.
        // 'focus-visible:ring-2 focus-visible:ring-primary',
        className
      )}
      ref={ref}
      {...props}
    />
  )
})
Input.displayName = 'Input'

export { Input }

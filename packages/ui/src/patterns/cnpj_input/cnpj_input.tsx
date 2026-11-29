import { Loader2 } from 'lucide-react'
import * as React from 'react'
import { Input } from '../../components/input/input'
import { cn } from '../../lib/cn'
import { format_cnpj, strip_cnpj } from '../../lib/cnpj_mask'

const CNPJ_LENGTH = 14
const MASKED_LENGTH = 18

export interface CnpjInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'value' | 'defaultValue' | 'onChange' | 'type'
  > {
  /** CNPJ digits (up to 14); displayed with the 00.000.000/0000-00 mask. */
  value: string
  /** Called with the digits only (never masked). */
  onChange: (digits: string) => void
  /**
   * Called with the 14 digits when the user completes the CNPJ (typing or
   * pasting). Never called for an initial or externally set value.
   */
  onComplete?: (digits: string) => void
  /** Shows a spinner and sets `aria-busy`; the input stays editable. */
  loading?: boolean
}

/** Masked CNPJ input whose value is always the digits. */
export const CnpjInput = React.forwardRef<HTMLInputElement, CnpjInputProps>(
  ({ value, onChange, onComplete, loading, className, ...props }, ref) => {
    const previous_digits = strip_cnpj(value ?? '')

    function handle_change(event: React.ChangeEvent<HTMLInputElement>) {
      const digits = strip_cnpj(event.target.value)
      onChange(digits)
      if (digits.length === CNPJ_LENGTH && digits !== previous_digits) {
        onComplete?.(digits)
      }
    }

    return (
      <div className="relative">
        <Input
          ref={ref}
          type="text"
          inputMode="numeric"
          maxLength={MASKED_LENGTH}
          placeholder="00.000.000/0000-00"
          {...props}
          className={cn(loading && 'pr-9', className)}
          value={format_cnpj(value ?? '')}
          onChange={handle_change}
          aria-busy={loading || undefined}
        />
        {loading && (
          <Loader2
            aria-hidden="true"
            className="absolute top-2.5 right-3 h-4 w-4 animate-spin text-muted-foreground"
          />
        )}
      </div>
    )
  }
)
CnpjInput.displayName = 'CnpjInput'

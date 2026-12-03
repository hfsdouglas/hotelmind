import type { CnpjLookupResult } from '@hotelmind/contracts'
import { CnpjInput } from '@hotelmind/ui'
import { forwardRef, useRef } from 'react'
import { lookup_cnpj } from '@/api/cnpjs.service'
import { useCnpjLookup } from '@/hooks/use_cnpj_lookup'

export interface CnpjFieldProps {
  id?: string
  /** CNPJ digits (up to 14). */
  value: string
  onChange: (digits: string) => void
  /** Called with the lookup result when the user completes the CNPJ. */
  onCompanyFound: (result: CnpjLookupResult) => void
  onBlur?: () => void
  name?: string
  disabled?: boolean
  'aria-invalid'?: boolean
  'aria-describedby'?: string
  className?: string
}

/**
 * Masked CNPJ input (no label of its own) that looks the company up when the
 * user types the 14th digit. Opening a form with a saved CNPJ does not look
 * up, and answers for a CNPJ that is no longer in the field are discarded.
 */
export const CnpjField = forwardRef<HTMLInputElement, CnpjFieldProps>(
  ({ value, onChange, onCompanyFound, ...props }, ref) => {
    const { lookup, isLoading } = useCnpjLookup(lookup_cnpj)
    /** Latest CNPJ requested; answers for any other CNPJ are stale. */
    const latest_request = useRef<string | null>(null)

    function handle_change(digits: string) {
      if (digits !== latest_request.current) latest_request.current = null
      onChange(digits)
    }

    async function handle_complete(digits: string) {
      latest_request.current = digits
      const result = await lookup(digits)
      if (result && latest_request.current === digits) onCompanyFound(result)
    }

    return (
      <CnpjInput
        ref={ref}
        {...props}
        value={value ?? ''}
        onChange={handle_change}
        onComplete={digits => void handle_complete(digits)}
        loading={isLoading}
      />
    )
  }
)
CnpjField.displayName = 'CnpjField'

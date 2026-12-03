import type { CepLookupResult } from '@hotelmind/contracts'
import { Checkbox, cn, Input, Label } from '@hotelmind/ui'
import { Loader2 } from 'lucide-react'
import { type ChangeEvent, useRef } from 'react'
import { type CepFetcher, useCepLookup } from '@/hooks/use_cep_lookup'
import { mask_cep } from '@/hooks/use_cep_mask'
import { FOREIGN_POSTAL_CODE_MAX_LENGTH, format_cep } from '@/lib/address_cep'

export interface CepFieldProps {
  id: string
  /** Field value as typed (masked for a Brazilian CEP). */
  cep: string
  estrangeiro: boolean
  onCepChange: (value: string) => void
  onEstrangeiroChange: (value: boolean) => void
  /** Called with the lookup result when the 8th digit of a Brazilian CEP is typed. */
  onAddressFound: (result: CepLookupResult) => void
  fetcher: CepFetcher
  label?: string
  disabled?: boolean
  error?: string
  className?: string
}

/**
 * First row of every address form: CEP input followed by the "Estrangeiro"
 * checkbox. Brazilian CEPs are masked and looked up on the 8th digit; a
 * foreign postal code is free text (up to 10 characters) and never looked up.
 * Opening a form with a saved CEP does not look up.
 */
export function CepField({
  id,
  cep,
  estrangeiro,
  onCepChange,
  onEstrangeiroChange,
  onAddressFound,
  fetcher,
  label = 'CEP',
  disabled,
  error,
  className,
}: CepFieldProps) {
  const { lookup, isLoading } = useCepLookup(fetcher)
  /** Latest CEP requested; answers for any other CEP are stale. */
  const latest_request = useRef<string | null>(null)
  const checkbox_id = `${id}-estrangeiro`
  const error_id = `${id}-error`

  async function request_lookup(digits: string) {
    latest_request.current = digits
    const result = await lookup(digits)
    if (result && latest_request.current === digits) onAddressFound(result)
  }

  function handle_cep_change(event: ChangeEvent<HTMLInputElement>) {
    const value = event.target.value
    if (estrangeiro) {
      onCepChange(value.slice(0, FOREIGN_POSTAL_CODE_MAX_LENGTH))
      return
    }
    const masked = mask_cep(value)
    const digits = masked.replace(/\D/g, '')
    const previous = cep.replace(/\D/g, '')
    onCepChange(masked)
    if (digits.length === 8 && digits !== previous) {
      void request_lookup(digits)
    } else if (digits.length !== 8) {
      latest_request.current = null
    }
  }

  function handle_estrangeiro_change(checked: boolean | 'indeterminate') {
    const value = checked === true
    latest_request.current = null
    onEstrangeiroChange(value)
    if (!value && cep) onCepChange(mask_cep(cep))
  }

  return (
    <div className={cn('flex items-start gap-4', className)}>
      <div className="flex-1 space-y-2">
        <Label htmlFor={id}>{label}</Label>
        <div className="relative">
          <Input
            id={id}
            value={format_cep(cep, estrangeiro)}
            onChange={handle_cep_change}
            inputMode={estrangeiro ? 'text' : 'numeric'}
            maxLength={estrangeiro ? FOREIGN_POSTAL_CODE_MAX_LENGTH : 9}
            placeholder={estrangeiro ? 'Código postal' : '00000-000'}
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? error_id : undefined}
            aria-busy={isLoading || undefined}
          />
          {isLoading && (
            <Loader2
              aria-hidden="true"
              className="absolute top-2.5 right-3 h-4 w-4 animate-spin text-muted-foreground"
            />
          )}
        </div>
        {error && (
          <p id={error_id} className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}
      </div>
      <div className="mt-7 flex h-9 shrink-0 items-center gap-2">
        <Checkbox
          id={checkbox_id}
          checked={estrangeiro}
          onCheckedChange={handle_estrangeiro_change}
          disabled={disabled}
        />
        <Label htmlFor={checkbox_id} className="cursor-pointer font-normal">
          Estrangeiro
        </Label>
      </div>
    </div>
  )
}

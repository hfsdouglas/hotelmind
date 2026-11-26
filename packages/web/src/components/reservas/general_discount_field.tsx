import { Input, Label, SegmentedButton } from '@hotelmind/ui'
import { Tag } from 'lucide-react'
import type { GeneralDiscountType } from '@/hooks/use_daily_discount'
import { useNumericField } from '@/hooks/use_numeric_field'

interface GeneralDiscountFieldProps {
  type: GeneralDiscountType
  value: number
  onChangeType: (type: GeneralDiscountType) => void
  onChangeValue: (value: number) => void
  coupon: string
  onChangeCoupon: (coupon: string) => void
  disabled?: boolean
  error?: string | null
}

export function GeneralDiscountField({
  type,
  value,
  onChangeType,
  onChangeValue,
  coupon,
  onChangeCoupon,
  disabled,
  error,
}: GeneralDiscountFieldProps) {
  const field = useNumericField(value, onChangeValue)

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label htmlFor="general_discount">Desconto geral</Label>
        <div className="flex items-center gap-2">
          <SegmentedButton<GeneralDiscountType>
            aria-label="Tipo do desconto geral"
            className="w-auto shrink-0"
            variant="primary"
            disabled={disabled}
            value={type}
            onValueChange={onChangeType}
            options={[
              { value: 'valor', label: 'R$' },
              { value: 'percentual', label: '%' },
            ]}
          />
          <Input
            id="general_discount"
            type="number"
            step="any"
            inputMode="decimal"
            className="h-9"
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            value={field.text}
            onChange={event => field.onChangeText(event.target.value)}
          />
        </div>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="cupom_desconto">Cupom de desconto</Label>
        <div className="relative">
          <Tag className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            id="cupom_desconto"
            maxLength={50}
            placeholder="Ex.: PROMO10"
            className="h-9 pl-9 uppercase"
            value={coupon}
            onChange={event => onChangeCoupon(event.target.value)}
          />
        </div>
      </div>
    </div>
  )
}

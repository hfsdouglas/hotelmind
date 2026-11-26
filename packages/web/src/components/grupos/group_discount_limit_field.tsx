import { Input, Label } from '@hotelmind/ui'
import { useNumericField } from '@/hooks/use_numeric_field'

interface GroupDiscountLimitFieldProps {
  value: number
  onChange: (value: number) => void
  disabled?: boolean
  error?: string
}

export function GroupDiscountLimitField({
  value,
  onChange,
  disabled,
  error,
}: GroupDiscountLimitFieldProps) {
  const { text, onChangeText } = useNumericField(value, onChange)

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="discount_limit">Limite Desc. (%)</Label>
      <Input
        id="discount_limit"
        type="number"
        inputMode="decimal"
        step="any"
        value={text}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        onChange={event => onChangeText(event.target.value)}
      />
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  )
}

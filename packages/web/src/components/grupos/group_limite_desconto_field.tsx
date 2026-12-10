import { Input, Label } from '@hotelmind/ui'
import { useNumericField } from '@/hooks/use_numeric_field'

interface GroupLimiteDescontoFieldProps {
  value: number
  onChange: (value: number) => void
  disabled?: boolean
  error?: string
}

export function GroupLimiteDescontoField({
  value,
  onChange,
  disabled,
  error,
}: GroupLimiteDescontoFieldProps) {
  const { text, onChangeText } = useNumericField(value, onChange)

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="limite_desconto">Limite Desc. (%)</Label>
      <Input
        id="limite_desconto"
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

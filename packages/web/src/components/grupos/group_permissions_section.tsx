import { Checkbox, Label } from '@hotelmind/ui'

interface GroupPermissionsSectionProps {
  value: boolean
  onChange: (value: boolean) => void
  disabled?: boolean
}

export function GroupPermissionsSection({
  value,
  onChange,
  disabled,
}: GroupPermissionsSectionProps) {
  return (
    <section className="mt-8 border-t pt-6">
      <h2 className="mb-4 text-base font-semibold">Permissões</h2>
      <div className="flex items-center gap-2">
        <Checkbox
          id="permite_desconto_ilimitado"
          checked={value}
          disabled={disabled}
          onCheckedChange={checked => onChange(checked === true)}
        />
        <Label
          htmlFor="permite_desconto_ilimitado"
          className="cursor-pointer font-normal"
        >
          Os usuários podem conceder desconto ilimitado no orçamento e na
          reserva
        </Label>
      </div>
    </section>
  )
}

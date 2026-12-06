import {
  Checkbox,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
} from '@hotelmind/ui'
import type { Control } from 'react-hook-form'
import type { UserFormValues } from '@/schemas/users/user_schema'

const FIELDS = [
  { name: 'cep', label: 'CEP', max: 8, span: 'md:col-span-2' },
  { name: 'logradouro', label: 'Logradouro', max: 100, span: 'md:col-span-4' },
  { name: 'numero', label: 'Número', max: 10, span: 'md:col-span-2' },
  { name: 'complemento', label: 'Complemento', span: 'md:col-span-4' },
  { name: 'bairro', label: 'Bairro', max: 50, span: 'md:col-span-2' },
  { name: 'cidade', label: 'Cidade', max: 50, span: 'md:col-span-3' },
  { name: 'estado', label: 'Estado (UF)', max: 2, span: 'md:col-span-1' },
  { name: 'pais', label: 'País', max: 50, span: 'md:col-span-6' },
] as const

export function UserAddressFields({
  control,
}: {
  control: Control<UserFormValues>
}) {
  return (
    <section className="mt-8 space-y-4 border-t pt-6">
      <div className="space-y-1">
        <h2 className="text-base font-semibold">Endereço</h2>
        <p className="text-sm text-muted-foreground">
          O endereço ainda não é salvo.
        </p>
      </div>

      <FormField
        control={control}
        name="endereco.estrangeiro"
        render={({ field }) => (
          <FormItem className="flex items-center gap-2 space-y-0">
            <FormControl>
              <Checkbox
                checked={field.value}
                onCheckedChange={checked => field.onChange(checked === true)}
              />
            </FormControl>
            <FormLabel>Endereço no exterior</FormLabel>
          </FormItem>
        )}
      />

      <div className="grid gap-4 md:grid-cols-6">
        {FIELDS.map(item => (
          <FormField
            key={item.name}
            control={control}
            name={`endereco.${item.name}`}
            render={({ field }) => (
              <FormItem className={item.span}>
                <FormLabel>{item.label}</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    maxLength={'max' in item ? item.max : undefined}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
      </div>
    </section>
  )
}

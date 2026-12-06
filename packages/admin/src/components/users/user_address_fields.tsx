import {
  Checkbox,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
} from '@hotelmind/ui'
import { useRef } from 'react'
import { type UseFormReturn, useWatch } from 'react-hook-form'
import { lookup_cep } from '@/api/ceps.service'
import { useCepLookup } from '@/hooks/use_cep_lookup'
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
  form,
}: {
  form: UseFormReturn<UserFormValues>
}) {
  const { control, setValue, getValues } = form
  const foreign = useWatch({ control, name: 'endereco.estrangeiro' })
  const { lookup, isLoading } = useCepLookup(lookup_cep)
  /** Latest CEP requested; answers for any other CEP are stale. */
  const latest_cep = useRef('')

  async function fill_address(cep: string) {
    latest_cep.current = cep
    if (cep.length !== 8 || getValues('endereco.estrangeiro')) return
    const found = await lookup(cep)
    if (!found || latest_cep.current !== cep) return
    for (const name of ['logradouro', 'bairro', 'cidade', 'estado'] as const) {
      const value = found[name]
      if (value) setValue(`endereco.${name}`, value, { shouldDirty: true })
    }
  }

  return (
    <section className="mt-8 space-y-4 border-t pt-6">
      <h2 className="text-base font-semibold">Endereço</h2>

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
                    aria-busy={(item.name === 'cep' && isLoading) || undefined}
                    onChange={event => {
                      if (item.name !== 'cep' || foreign) {
                        field.onChange(event)
                        return
                      }
                      const digits = event.target.value.replace(/\D/g, '')
                      field.onChange(digits)
                      if (digits !== field.value) void fill_address(digits)
                    }}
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

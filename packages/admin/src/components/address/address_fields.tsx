import {
  Checkbox,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
} from '@hotelmind/ui'
import { Fragment, useRef } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { lookup_cep } from '@/api/ceps.service'
import { useCepLookup } from '@/hooks/use_cep_lookup'
import { mask_cep, unmask_cep } from '@/hooks/use_cep_mask'
import type { AddressFormData } from '@/schemas/address/address_schema'

// 12-column grid. The first row holds only the CEP and the "abroad" checkbox.
const FIELDS = [
  { name: 'cep', label: 'CEP', max: 8, span: 'md:col-span-4' },
  { name: 'logradouro', label: 'Logradouro', max: 100, span: 'md:col-span-9' },
  { name: 'numero', label: 'Número', max: 10, span: 'md:col-span-3' },
  { name: 'complemento', label: 'Complemento', span: 'md:col-span-6' },
  { name: 'bairro', label: 'Bairro', max: 50, span: 'md:col-span-6' },
  { name: 'cidade', label: 'Cidade', max: 50, span: 'md:col-span-6' },
  { name: 'estado', label: 'Estado (UF)', max: 2, span: 'md:col-span-2' },
  { name: 'pais', label: 'País', max: 50, span: 'md:col-span-4' },
] as const

/** "Endereço" section of any `<Form>` whose values hold an `endereco`. */
export function AddressFields() {
  const { control, setValue, getValues } = useFormContext<{
    endereco: AddressFormData
  }>()
  const foreign = useWatch({ control, name: 'endereco.estrangeiro' })
  const { lookup, isLoading } = useCepLookup(lookup_cep)
  /** Latest CEP requested; answers for any other CEP are stale. */
  const latest_cep = useRef('')

  function change_foreign(checked: boolean) {
    // Drops the answer of a lookup still in flight.
    latest_cep.current = ''
    setValue('endereco.cmun', '')
    if (checked) return
    // A Brazilian CEP holds digits only.
    setValue('endereco.cep', unmask_cep(getValues('endereco.cep')))
  }

  async function fill_address(cep: string) {
    latest_cep.current = cep
    // The saved IBGE code belongs to the previous CEP.
    setValue('endereco.cmun', '')
    if (cep.length !== 8 || getValues('endereco.estrangeiro')) return
    const found = await lookup(cep)
    if (!found || latest_cep.current !== cep) return
    setValue('endereco.cmun', found.cmun ?? '')
    for (const name of ['logradouro', 'bairro', 'cidade', 'estado'] as const) {
      const value = found[name]
      if (value) setValue(`endereco.${name}`, value, { shouldDirty: true })
    }
  }

  const foreign_checkbox = (
    <FormField
      control={control}
      name="endereco.estrangeiro"
      render={({ field }) => (
        // The top margin aligns the checkbox with the inputs, below labels.
        <FormItem className="flex h-9 items-center gap-2 space-y-0 md:col-span-8 md:mt-[1.875rem]">
          <FormControl>
            <Checkbox
              checked={field.value}
              onCheckedChange={checked => {
                field.onChange(checked === true)
                change_foreign(checked === true)
              }}
            />
          </FormControl>
          <FormLabel>Endereço no exterior</FormLabel>
        </FormItem>
      )}
    />
  )

  return (
    <section className="mt-8 space-y-4 border-t pt-6">
      <h2 className="text-base font-semibold">Endereço</h2>

      <div className="grid items-start gap-4 md:grid-cols-12">
        {FIELDS.map(item => (
          <Fragment key={item.name}>
            <FormField
              control={control}
              name={`endereco.${item.name}`}
              render={({ field }) => {
                const is_br_cep = item.name === 'cep' && !foreign
                return (
                  <FormItem className={item.span}>
                    <FormLabel>
                      {item.name === 'cep' && foreign
                        ? 'Código postal'
                        : item.label}
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        value={is_br_cep ? mask_cep(field.value) : field.value}
                        inputMode={is_br_cep ? 'numeric' : undefined}
                        placeholder={is_br_cep ? '00000-000' : undefined}
                        maxLength={
                          is_br_cep ? 9 : 'max' in item ? item.max : undefined
                        }
                        aria-busy={
                          (item.name === 'cep' && isLoading) || undefined
                        }
                        onChange={event => {
                          if (!is_br_cep) {
                            field.onChange(event)
                            return
                          }
                          const digits = unmask_cep(event.target.value)
                          if (digits === field.value) return
                          field.onChange(digits)
                          void fill_address(digits)
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )
              }}
            />
            {item.name === 'cep' && foreign_checkbox}
          </Fragment>
        ))}
      </div>
    </section>
  )
}

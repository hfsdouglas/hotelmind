import type { CnpjLookupResult } from '@hotelmind/contracts'
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@hotelmind/ui'
import { useFormContext } from 'react-hook-form'
import { CnpjField } from '@/components/company/cnpj_field'
import type { HotelUpdateFormData } from '@/schemas/hoteis/hotel_schema'

const FIELDS = [
  { name: 'nome_hotel', label: 'Nome do Hotel' },
  { name: 'razao_social', label: 'Razão Social' },
  { name: 'nome_fantasia', label: 'Nome Fantasia' },
  { name: 'cnpj', label: 'CNPJ' },
  { name: 'email_comercial', label: 'E-mail Comercial' },
  { name: 'telefone_comercial', label: 'Telefone Comercial' },
  { name: 'website', label: 'Website' },
] as const

const FILL_OPTIONS = { shouldDirty: true, shouldValidate: true } as const

const ADDRESS_KEYS = [
  'logradouro',
  'numero',
  'complemento',
  'bairro',
  'cidade',
  'estado',
] as const

/** "Dados do Hotel" section; the CNPJ lookup also fills the address. */
export function HotelDataFields({ showStatus }: { showStatus?: boolean }) {
  const { control, setValue } = useFormContext<HotelUpdateFormData>()

  /**
   * Overwrites the mapped fields with every non-null value returned (RF07).
   * The trade name is cleared when absent, so another company's never remains.
   */
  function handle_company_found(company: CnpjLookupResult) {
    setValue('razao_social', company.razao_social, FILL_OPTIONS)
    setValue('nome_fantasia', company.nome_fantasia ?? '', FILL_OPTIONS)
    if (company.email !== null) {
      setValue('email_comercial', company.email, FILL_OPTIONS)
    }
    if (company.telefone !== null) {
      setValue('telefone_comercial', company.telefone, FILL_OPTIONS)
    }
    if (company.cep !== null) {
      // A Receita address is always in Brazil; no CEP lookup is triggered.
      setValue('endereco.estrangeiro', false)
      setValue('endereco.cep', company.cep, FILL_OPTIONS)
      setValue('endereco.cmun', company.cmun ?? '')
    }
    for (const key of ADDRESS_KEYS) {
      const value = company[key]
      if (value !== null) setValue(`endereco.${key}`, value, FILL_OPTIONS)
    }
  }

  return (
    <section className="space-y-4">
      <h2 className="text-base font-semibold">Dados do Hotel</h2>
      <div className="grid items-start gap-4 md:grid-cols-2">
        {FIELDS.map(({ name, label }) => (
          <FormField
            key={name}
            control={control}
            name={name}
            render={({ field }) => (
              <FormItem>
                <FormLabel>{label}</FormLabel>
                <FormControl>
                  {name === 'cnpj' ? (
                    <CnpjField
                      ref={field.ref}
                      name={field.name}
                      value={field.value ?? ''}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      onCompanyFound={handle_company_found}
                    />
                  ) : (
                    <Input {...field} value={field.value ?? ''} />
                  )}
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
        {showStatus && (
          <FormField
            control={control}
            name="status"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Status</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="S">Ativo</SelectItem>
                    <SelectItem value="N">Inativo</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
      </div>
    </section>
  )
}

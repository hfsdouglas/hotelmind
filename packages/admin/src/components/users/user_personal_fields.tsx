import {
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
  { name: 'nome_completo', label: 'Nome completo', type: 'text' },
  { name: 'email', label: 'E-mail', type: 'email' },
  { name: 'nascimento', label: 'Data de nascimento', type: 'date' },
  { name: 'genero', label: 'Gênero', type: 'text' },
  { name: 'celular', label: 'Celular', type: 'text' },
  { name: 'cpf', label: 'CPF', type: 'text' },
] as const

export function UserPersonalFields({
  control,
}: {
  control: Control<UserFormValues>
}) {
  return (
    <section className="space-y-4">
      <h2 className="text-base font-semibold">Dados pessoais</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {FIELDS.map(({ name, label, type }) => (
          <FormField
            key={name}
            control={control}
            name={name}
            render={({ field }) => (
              <FormItem>
                <FormLabel>{label}</FormLabel>
                <FormControl>
                  <Input type={type} {...field} />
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

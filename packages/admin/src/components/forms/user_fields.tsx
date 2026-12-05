import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
} from '@hotelmind/ui'
import type { Control } from 'react-hook-form'
import type { UserUpdateFormData } from '@/schemas/users/user_schema'

const FIELDS = [
  { name: 'nome_completo', label: 'Nome completo', type: 'text' },
  { name: 'email', label: 'E-mail', type: 'email' },
  { name: 'senha', label: 'Senha', type: 'password' },
  { name: 'nascimento', label: 'Data de nascimento', type: 'date' },
  { name: 'genero', label: 'Gênero', type: 'text' },
  { name: 'celular', label: 'Celular', type: 'text' },
  { name: 'cpf', label: 'CPF', type: 'text' },
] as const

interface UserFieldsProps {
  control: Control<UserUpdateFormData>
  passwordLabel?: string
}

export function UserFields({ control, passwordLabel }: UserFieldsProps) {
  return (
    <div className="space-y-4">
      {FIELDS.map(({ name, label, type }) => (
        <FormField
          key={name}
          control={control}
          name={name}
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                {name === 'senha' ? (passwordLabel ?? label) : label}
              </FormLabel>
              <FormControl>
                <Input type={type} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      ))}
    </div>
  )
}

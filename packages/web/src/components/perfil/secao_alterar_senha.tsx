import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
} from '@hotelmind/ui'
import { useFormContext } from 'react-hook-form'
import { useAuth } from '@/hooks/use_auth'
import type { PerfilFormData } from '@/schemas/perfil/perfil_schema'

const CAMPOS = [
  {
    name: 'senha_atual',
    label: 'Senha atual',
    autoComplete: 'current-password',
  },
  { name: 'nova_senha', label: 'Nova senha', autoComplete: 'new-password' },
  {
    name: 'confirmacao_nova_senha',
    label: 'Confirmar nova senha',
    autoComplete: 'new-password',
  },
] as const

export function SecaoAlterarSenha() {
  const form = useFormContext<PerfilFormData>()
  const { session } = useAuth()
  const emSuporte = Boolean(session?.suporte)

  return (
    <section className="space-y-4">
      <h2 className="border-b pb-2 text-base font-semibold text-primary">
        Alterar senha
      </h2>
      {emSuporte && (
        <p className="text-sm text-muted-foreground">
          A senha não pode ser alterada durante uma sessão de suporte.
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {CAMPOS.map(campo => (
          <FormField
            key={campo.name}
            control={form.control}
            name={campo.name}
            render={({ field }) => (
              <FormItem>
                <FormLabel>{campo.label}</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="password"
                    autoComplete={campo.autoComplete}
                    disabled={emSuporte}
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

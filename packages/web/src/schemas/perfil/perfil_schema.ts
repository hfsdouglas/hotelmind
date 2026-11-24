import type { Perfil, UpdatePerfilPayload } from '@hotelmind/contracts'
import { z } from 'zod'

export const perfilFormSchema = z
  .object({
    avatar: z.string().nullable() satisfies z.ZodType<Perfil['avatar']>,
    senha_atual: z.string(),
    nova_senha: z.string(),
    confirmacao_nova_senha: z.string(),
  })
  .superRefine((values, ctx) => {
    const { senha_atual, nova_senha, confirmacao_nova_senha } = values
    if (!senha_atual && !nova_senha && !confirmacao_nova_senha) return

    const required = (path: keyof typeof values, message: string) =>
      ctx.addIssue({ code: 'custom', path: [path], message })

    if (!senha_atual) required('senha_atual', 'Informe a senha atual.')
    if (!nova_senha) required('nova_senha', 'Informe a nova senha.')
    else if (nova_senha.length < 8) {
      required('nova_senha', 'A nova senha deve ter no mínimo 8 caracteres.')
    }
    if (!confirmacao_nova_senha) {
      required('confirmacao_nova_senha', 'Confirme a nova senha.')
    } else if (nova_senha && confirmacao_nova_senha !== nova_senha) {
      required('confirmacao_nova_senha', 'As senhas não conferem.')
    }
  })

export type PerfilFormData = z.infer<typeof perfilFormSchema>

export function perfilFormDefaults(perfil: Perfil): PerfilFormData {
  return {
    avatar: perfil.avatar,
    senha_atual: '',
    nova_senha: '',
    confirmacao_nova_senha: '',
  }
}

/** Maps the form values to the API payload, sending only what changed. */
export function toUpdatePerfilPayload(
  values: PerfilFormData,
  avatarChanged: boolean
): UpdatePerfilPayload {
  const payload: UpdatePerfilPayload = {}
  if (avatarChanged) payload.avatar = values.avatar
  if (
    values.senha_atual ||
    values.nova_senha ||
    values.confirmacao_nova_senha
  ) {
    payload.senha_atual = values.senha_atual
    payload.nova_senha = values.nova_senha
    payload.confirmacao_nova_senha = values.confirmacao_nova_senha
  }
  return payload
}

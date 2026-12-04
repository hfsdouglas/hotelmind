import type { Perfil, UpdatePerfilPayload } from '@hotelmind/contracts'
import { z } from 'zod'

export const perfil_response_schema = z.object({
  id: z.string(),
  nome_completo: z.string(),
  email: z.string(),
  avatar: z.string().nullable(),
}) satisfies z.ZodType<Perfil>

export const update_perfil_body_schema = z
  .object({
    avatar: z.string().nullable().optional(),
    senha_atual: z.string().min(1).optional(),
    nova_senha: z.string().min(8).optional(),
    confirmacao_nova_senha: z.string().optional(),
  })
  .strict()
  .superRefine((body, ctx) => {
    const senha_fields = [
      body.senha_atual,
      body.nova_senha,
      body.confirmacao_nova_senha,
    ]
    const has_any_senha = senha_fields.some(value => value !== undefined)
    const has_all_senha = senha_fields.every(value => value !== undefined)

    if (!('avatar' in body) && !has_any_senha) {
      ctx.addIssue({ code: 'custom', message: 'Nenhuma alteração informada.' })
      return
    }
    if (has_any_senha && !has_all_senha) {
      ctx.addIssue({
        code: 'custom',
        message: 'Informe a senha atual, a nova senha e a confirmação.',
      })
      return
    }
    if (body.nova_senha !== body.confirmacao_nova_senha) {
      ctx.addIssue({
        code: 'custom',
        path: ['confirmacao_nova_senha'],
        message: 'As senhas não conferem.',
      })
    }
  }) satisfies z.ZodType<UpdatePerfilPayload>

export type PerfilResponse = z.infer<typeof perfil_response_schema>
export type UpdatePerfilBodyInput = z.infer<typeof update_perfil_body_schema>

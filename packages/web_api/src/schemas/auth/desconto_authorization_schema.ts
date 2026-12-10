import { z } from 'zod'

export const desconto_authorization_body_schema = z.object({
  usuario_master_id: z.string().min(1),
  senha: z.string().min(1),
})

export const desconto_authorization_response_schema = z.object({
  token: z.string(),
  expira_em: z.string(),
})

export type DescontoAuthorizationBodyInput = z.infer<
  typeof desconto_authorization_body_schema
>

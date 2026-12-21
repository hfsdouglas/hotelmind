import { z } from 'zod'

export const get_nfse_message_params_schema = z.object({
  id: z.uuid(),
  mensagem_id: z.uuid(),
})

export const nfse_mensagem_response_schema = z.object({
  id: z.string(),
  nfse_id: z.string(),
  tipo: z.string(),
  codigo: z.string().nullable(),
  descricao: z.string().nullable(),
  retorno: z.string().nullable(),
  created_at: z.date(),
  updated_at: z.date(),
})

export const error_response_schema = z.object({ message: z.string() })

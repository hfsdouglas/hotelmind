import { z } from 'zod'

export const get_nfce_message_params_schema = z.object({
  id: z.uuid(),
  mensagem_id: z.uuid(),
})

export const nfce_mensagem_response_schema = z.object({
  id: z.string(),
  nfce_id: z.string(),
  tipo: z.string(),
  codigo_status: z.number().int().nullable(),
  motivo: z.string().nullable(),
  xml_retorno: z.string().nullable(),
  created_at: z.date(),
  updated_at: z.date(),
})

export const error_response_schema = z.object({ message: z.string() })

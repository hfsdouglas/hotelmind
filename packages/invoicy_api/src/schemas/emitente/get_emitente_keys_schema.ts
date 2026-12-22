import { z } from 'zod'
import { create_emitente_body_schema } from '@/schemas/emitente/create_emitente_schema'

export const get_emitente_keys_body_schema = create_emitente_body_schema
  .pick({ emitente_id: true })
  .extend({ certificado_password: z.string().min(1) })

export const emitente_keys_response_schema = z.object({
  emitente_id: z.string(),
  invoicy_key: z.string(),
  invoicy_secret: z.string(),
})

export const error_response_schema = z.object({ message: z.string() })

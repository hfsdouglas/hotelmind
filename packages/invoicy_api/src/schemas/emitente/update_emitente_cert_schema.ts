import { z } from 'zod'
import { emitente_response_schema } from '@/schemas/emitente/create_emitente_schema'

export const update_emitente_cert_body_schema = z.object({
  certificado: z.string().min(1),
  certificado_password: z.string().min(1),
})

export { emitente_response_schema }

export const error_response_schema = z.object({ message: z.string() })

export type UpdateEmitenteCertBody = z.infer<
  typeof update_emitente_cert_body_schema
>

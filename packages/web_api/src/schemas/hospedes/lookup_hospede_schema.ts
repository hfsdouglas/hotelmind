import { z } from 'zod'
import { hospede_response_schema } from '@/schemas/hospedes/hospede_schema'

export const lookup_hospede_query_schema = z
  .object({
    telefone: z.string().trim().min(1).max(30).optional(),
    email: z.string().trim().min(1).max(150).optional(),
  })
  .refine(
    query => (query.telefone === undefined) !== (query.email === undefined),
    { message: 'Informe exatamente um parâmetro: telefone ou email.' }
  )

export const lookup_hospede_response_schema = z.object({
  hospede: hospede_response_schema.nullable(),
  ambiguo: z.boolean(),
})

export type LookupHospedeQueryInput = z.infer<
  typeof lookup_hospede_query_schema
>

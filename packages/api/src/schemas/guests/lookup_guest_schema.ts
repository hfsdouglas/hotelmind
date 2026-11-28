import { z } from 'zod'
import { guest_response_schema } from '@/schemas/guests/guest_schema'

export const lookup_guest_query_schema = z
  .object({
    telefone: z.string().trim().min(1).max(30).optional(),
    email: z.string().trim().min(1).max(150).optional(),
  })
  .refine(
    query => (query.telefone === undefined) !== (query.email === undefined),
    { message: 'Informe exatamente um parâmetro: telefone ou email.' }
  )

export const lookup_guest_response_schema = z.object({
  guest: guest_response_schema.nullable(),
  ambiguous: z.boolean(),
})

export type LookupGuestQueryInput = z.infer<typeof lookup_guest_query_schema>

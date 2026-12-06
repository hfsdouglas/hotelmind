import type { Hotel } from '@hotelmind/contracts'
import { z } from 'zod'

/** Limits follow the `hoteis` and `hoteis_enderecos` tables. */
const hotel_address_schema = z.object({
  cep: z.string().max(8),
  logradouro: z.string().max(100),
  numero: z.string().max(10),
  complemento: z.string().nullable(),
  bairro: z.string().max(50),
  cidade: z.string().max(50),
  estado: z.string().max(2),
  pais: z.string().max(50),
  estrangeiro: z.boolean(),
  cmun: z.string().max(7).nullable(),
})

export const hotel_created_schema = z.object({
  id: z.uuid(),
  nome_hotel: z.string().min(2).max(100),
  nome_fantasia: z.string().min(2).max(100),
  razao_social: z.string().min(2).max(100),
  cnpj: z.string().length(14),
  email_comercial: z.email().max(255),
  telefone_comercial: z.string().min(10).max(11),
  celular: z.string().max(20).nullable(),
  website: z.string().nullable(),
  status: z.enum(['S', 'N']),
  endereco: hotel_address_schema.nullable(),
}) satisfies z.ZodType<Hotel>

export type HotelCreatedPayload = z.infer<typeof hotel_created_schema>

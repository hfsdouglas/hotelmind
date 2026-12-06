import { z } from 'zod'

const address_text = (max: number) => z.string().trim().min(1).max(max)

/** Limits follow the `users_enderecos` and `hoteis_enderecos` tables. */
export const address_schema = z.object({
  cep: address_text(8),
  logradouro: address_text(100),
  numero: address_text(10),
  complemento: z
    .string()
    .trim()
    .nullish()
    .transform(value => value || null),
  bairro: address_text(50),
  cidade: address_text(50),
  estado: address_text(2),
  pais: address_text(50).default('Brasil'),
  estrangeiro: z.boolean().default(false),
  cmun: z
    .string()
    .nullish()
    .transform(value => value || null),
})

export const address_response_schema = z.object({
  cep: z.string(),
  logradouro: z.string(),
  numero: z.string(),
  complemento: z.string().nullable(),
  bairro: z.string(),
  cidade: z.string(),
  estado: z.string(),
  pais: z.string(),
  estrangeiro: z.boolean(),
  cmun: z.string().nullable(),
})

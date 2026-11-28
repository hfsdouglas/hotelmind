import { z } from 'zod'

const cep_param = z
  .string()
  .trim()
  .regex(/^\d{5}-?\d{3}$/, 'CEP deve ter 8 dígitos.')

export const lookup_cep_params_schema = z.object({ cep: cep_param })

export const lookup_public_cep_params_schema = z.object({
  token: z.string().min(1),
  cep: cep_param,
})

/**
 * Exactly the public address keys: any extra field returned by a repository
 * or provider (owner data) is stripped on serialization.
 */
export const cep_lookup_response_schema = z.object({
  cep: z.string(),
  logradouro: z.string().nullable(),
  bairro: z.string().nullable(),
  cidade: z.string(),
  estado: z.string(),
  cmun: z.string().nullable(),
  source: z.enum(['system', 'brasil_api']),
})

export const cep_error_schema = z.object({ message: z.string() })

export type LookupCepParams = z.infer<typeof lookup_cep_params_schema>
export type LookupPublicCepParams = z.infer<
  typeof lookup_public_cep_params_schema
>
export type CepLookupResponse = z.infer<typeof cep_lookup_response_schema>

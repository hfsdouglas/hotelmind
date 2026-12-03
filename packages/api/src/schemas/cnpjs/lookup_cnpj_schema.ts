import { z } from 'zod'

export const lookup_cnpj_params_schema = z.object({
  cnpj: z
    .string()
    .trim()
    .regex(/^(\d{14}|\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2})$/, 'CNPJ inválido.'),
})

/**
 * Exactly the public company keys: any extra field returned by the provider
 * (partners, CNAEs, tax regime) is stripped on serialization.
 */
export const cnpj_lookup_response_schema = z.object({
  cnpj: z.string(),
  razao_social: z.string(),
  nome_fantasia: z.string().nullable(),
  email: z.string().nullable(),
  telefone: z.string().nullable(),
  cep: z.string().nullable(),
  logradouro: z.string().nullable(),
  numero: z.string().nullable(),
  complemento: z.string().nullable(),
  bairro: z.string().nullable(),
  cidade: z.string().nullable(),
  estado: z.string().nullable(),
  cmun: z.string().nullable(),
})

export const cnpj_error_schema = z.object({ message: z.string() })

export type LookupCnpjParams = z.infer<typeof lookup_cnpj_params_schema>
export type CnpjLookupResponse = z.infer<typeof cnpj_lookup_response_schema>

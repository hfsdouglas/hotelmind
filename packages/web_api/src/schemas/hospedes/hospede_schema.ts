import { z } from 'zod'

const optional_text = (max: number) =>
  z.string().trim().max(max).nullable().optional()

const address_text = (max: number) =>
  z.string().trim().max(max).nullable().default(null)

export const hospede_endereco_schema = z.object({
  logradouro: address_text(120),
  numero_endereco: address_text(20),
  complemento: address_text(50),
  bairro: address_text(60),
  cidade: address_text(60),
  estado: z
    .union([
      z.literal(''),
      z
        .string()
        .trim()
        .regex(/^[A-Za-z]{2}$/),
    ])
    .nullable()
    .default(null),
  cep: address_text(10),
  pais_residencia: address_text(60),
  estrangeiro: z.boolean().optional(),
  cmun: z
    .string()
    .regex(/^\d{7}$/)
    .nullable()
    .optional(),
})

/** Request body shared by POST (create) and PUT (full replace). */
export const hospede_body_schema = z.object({
  nome_completo: z.string().trim().min(3).max(150),
  tipo_documento: z
    .enum(['cpf', 'rg', 'passaporte', 'outro'])
    .nullable()
    .optional(),
  numero_documento: optional_text(30),
  data_nascimento: z
    .union([z.literal(''), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)])
    .nullable()
    .optional(),
  nacionalidade: optional_text(60),
  sexo: optional_text(15),
  profissao: optional_text(80),
  telefone: optional_text(30),
  email: z
    .union([z.literal(''), z.email().max(150)])
    .nullable()
    .optional(),
  endereco: hospede_endereco_schema.nullable().optional(),
})

export const hospede_response_schema = z.object({
  id: z.string(),
  nome_completo: z.string(),
  tipo_documento: z.enum(['cpf', 'rg', 'passaporte', 'outro']).nullable(),
  numero_documento: z.string().nullable(),
  data_nascimento: z.string().nullable(),
  nacionalidade: z.string().nullable(),
  sexo: z.string().nullable(),
  profissao: z.string().nullable(),
  telefone: z.string().nullable(),
  email: z.string().nullable(),
  endereco: z
    .object({
      logradouro: z.string().nullable(),
      numero_endereco: z.string().nullable(),
      complemento: z.string().nullable(),
      bairro: z.string().nullable(),
      cidade: z.string().nullable(),
      estado: z.string().nullable(),
      cep: z.string().nullable(),
      pais_residencia: z.string().nullable(),
      estrangeiro: z.boolean(),
      cmun: z.string().nullable(),
    })
    .nullable(),
  created_at: z.string(),
  updated_at: z.string(),
})

export const hospede_params_schema = z.object({ id: z.string().min(1) })

export const error_schema = z.object({ message: z.string() })

export type HospedeBodyInput = z.infer<typeof hospede_body_schema>

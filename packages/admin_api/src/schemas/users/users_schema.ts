import { z } from 'zod'

const user_shape = z.object({
  id: z.string(),
  nome_completo: z.string(),
  email: z.string(),
  nascimento: z.string(),
  genero: z.string(),
  celular: z.string(),
  cpf: z.string(),
})

export const user_body_schema = z.object({
  nome_completo: z.string().trim().min(2).max(255),
  email: z.string().trim().email().max(255),
  senha: z.string().min(8),
  nascimento: z.iso.date().transform(value => new Date(value)),
  genero: z.string().trim().min(1).max(20),
  celular: z.string().regex(/^\d{10,11}$/),
  cpf: z.string().regex(/^\d{11}$/),
})

export const user_update_schema = user_body_schema.partial()

export const users_query_schema = z.object({
  pagina: z.coerce.number().min(1).default(1),
  limite: z.coerce.number().min(1).max(250).default(50),
  busca: z.string().optional(),
  // The front-end sends an empty string while no column is selected.
  ordenar_por: z
    .enum(['', 'nome_completo', 'email', 'cpf'])
    .optional()
    .transform(value => value || undefined),
  direcao: z.enum(['asc', 'desc']).default('asc'),
})

export const users_list_schema = z.object({
  data: z.array(user_shape),
  meta: z.object({
    pagina: z.number(),
    limite: z.number(),
    total: z.number(),
    ultima_pagina: z.number(),
  }),
})

export const user_response_schema = user_shape
export const error_schema = z.object({ message: z.string() })

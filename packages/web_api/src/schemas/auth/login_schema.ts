import { z } from 'zod'

export const login_body_schema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(8, 'Senha deve ter pelo menos 8 caracteres'),
})

const suporte_session_schema = z.object({
  administrador_nome: z.string(),
})

export const login_response_schema = z.object({
  user: z.object({
    id: z.string(),
    nome_completo: z.string(),
    email: z.string(),
    hotel_id: z.string(),
    grupos_ids: z.string().nullable().optional(),
    funcao: z.string().nullable().optional(),
    master: z.boolean(),
    desconto_ilimitado: z.boolean(),
    limite_desconto: z.number(),
  }),
  hotel: z.object({
    id: z.string(),
    nome_hotel: z.string(),
    nome_fantasia: z.string(),
    cnpj: z.string(),
  }),
  message: z.string(),
  rota_ids: z.array(z.string()),
  suporte: suporte_session_schema.optional(),
})

export const login_error_schema = z.object({
  message: z.string(),
})

export const me_response_schema = z.object({
  user: z.object({
    id: z.string(),
    nome_completo: z.string(),
    email: z.string(),
    hotel_id: z.string(),
    grupos_ids: z.string().nullable().optional(),
    funcao: z.string().nullable().optional(),
    master: z.boolean(),
    desconto_ilimitado: z.boolean(),
    limite_desconto: z.number(),
  }),
  hotel: z.object({
    id: z.string(),
    nome_hotel: z.string(),
    nome_fantasia: z.string(),
    cnpj: z.string(),
  }),
  rota_ids: z.array(z.string()),
  suporte: suporte_session_schema.optional(),
})

export type LoginBodyInput = z.infer<typeof login_body_schema>

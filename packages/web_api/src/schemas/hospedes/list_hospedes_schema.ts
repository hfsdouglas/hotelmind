import { z } from 'zod'
import { hospede_response_schema } from '@/schemas/hospedes/hospede_schema'

export const list_hospedes_query_schema = z.object({
  pagina: z.coerce.number().int().positive().default(1),
  limite: z.coerce.number().int().min(1).max(250).default(50),
  busca: z.string().optional(),
  ordenar_por: z
    .enum(['nome_completo', 'numero_documento', 'created_at'])
    .optional()
    .default('nome_completo'),
  direcao: z.enum(['asc', 'desc']).optional().default('asc'),
})

export const list_hospedes_response_schema = z.object({
  data: z.array(hospede_response_schema),
  meta: z.object({
    pagina: z.number(),
    limite: z.number(),
    total: z.number(),
    ultima_pagina: z.number(),
  }),
})

export type ListHospedesQueryInput = z.infer<typeof list_hospedes_query_schema>

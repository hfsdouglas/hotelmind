import { z } from 'zod'
import { station_summary_response_schema } from '@/schemas/stations/station_schema'

export const list_stations_query_schema = z.object({
  pagina: z.coerce.number().int().positive().default(1),
  limite: z.coerce.number().int().min(1).max(250).default(50),
  busca: z.string().optional(),
  ordenar_por: z
    .enum(['descricao', 'created_at'])
    .optional()
    .default('descricao'),
  direcao: z.enum(['asc', 'desc']).optional().default('asc'),
  ativa: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform(value => (typeof value === 'boolean' ? value : value === 'true'))
    .optional(),
})

export const list_stations_response_schema = z.object({
  data: z.array(station_summary_response_schema),
  meta: z.object({
    pagina: z.number(),
    limite: z.number(),
    total: z.number(),
    ultima_pagina: z.number(),
  }),
})

export type ListStationsQueryInput = z.infer<typeof list_stations_query_schema>

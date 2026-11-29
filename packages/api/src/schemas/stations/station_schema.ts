import { z } from 'zod'

export const dining_table_shape_schema = z.enum([
  'QUADRADA',
  'REDONDA',
  'RETANGULAR',
])

export const dining_table_rotation_schema = z.union([
  z.literal(0),
  z.literal(90),
])

/** Table write shape; layout rules (bounds, overlap...) live in the entity. */
export const dining_table_schema = z.object({
  id: z.uuid().optional(),
  identificacao: z.string().trim().min(1).max(20),
  lugares: z.number().int().min(1).max(20),
  formato: dining_table_shape_schema,
  posicao_x: z.number().int().min(0),
  posicao_y: z.number().int().min(0),
  rotacao: dining_table_rotation_schema.optional(),
})

export const station_fields_schema = z.object({
  descricao: z.string().trim().min(1).max(100),
  mapa_colunas: z.number().int().min(8).max(60),
  mapa_linhas: z.number().int().min(6).max(40),
  mesas: z.array(dining_table_schema),
})

export const dining_table_response_schema = z.object({
  id: z.string(),
  identificacao: z.string(),
  lugares: z.number(),
  formato: dining_table_shape_schema,
  posicao_x: z.number(),
  posicao_y: z.number(),
  rotacao: dining_table_rotation_schema,
})

export const station_summary_response_schema = z.object({
  id: z.string(),
  descricao: z.string(),
  mapa_colunas: z.number(),
  mapa_linhas: z.number(),
  ativa: z.boolean(),
  total_mesas: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
})

export const station_response_schema = station_summary_response_schema.extend({
  mesas: z.array(dining_table_response_schema),
})

export const station_params_schema = z.object({ id: z.uuid() })

export const error_schema = z.object({ message: z.string() })

export type DiningTableBodyInput = z.infer<typeof dining_table_schema>

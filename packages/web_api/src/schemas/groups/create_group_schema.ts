import { z } from 'zod'
import { limite_desconto_schema } from '@/schemas/groups/limite_desconto_schema'

export const create_group_body_schema = z.object({
  grupo: z.string().min(1).max(100),
  descricao: z.string().nullable().optional(),
  status: z.enum(['S', 'N']).optional().default('S'),
  master: z.enum(['S', 'N']).optional().default('N'),
  limite_desconto: limite_desconto_schema.optional().default(0),
  permite_desconto_ilimitado: z.boolean().optional().default(false),
})

export const create_group_response_schema = z.object({
  id: z.string(),
  hotel_id: z.string(),
  grupo: z.string(),
  descricao: z.string().nullable(),
  status: z.string(),
  master: z.string(),
  limite_desconto: z.number(),
  permite_desconto_ilimitado: z.boolean(),
  created_at: z.date(),
  updated_at: z.date(),
})

export type CreateGroupBodyInput = z.infer<typeof create_group_body_schema>

import { z } from 'zod'
import { discount_limit_schema } from '@/schemas/groups/discount_limit_schema'

export const create_group_body_schema = z.object({
  grupo: z.string().min(1).max(100),
  descricao: z.string().nullable().optional(),
  status: z.enum(['S', 'N']).optional().default('S'),
  master: z.enum(['S', 'N']).optional().default('N'),
  discount_limit: discount_limit_schema.optional().default(0),
  unlimited_discount_allowed: z.boolean().optional().default(false),
})

export const create_group_response_schema = z.object({
  id: z.string(),
  hotel_id: z.string(),
  grupo: z.string(),
  descricao: z.string().nullable(),
  status: z.string(),
  master: z.string(),
  discount_limit: z.number(),
  unlimited_discount_allowed: z.boolean(),
  created_at: z.date(),
  updated_at: z.date(),
})

export type CreateGroupBodyInput = z.infer<typeof create_group_body_schema>

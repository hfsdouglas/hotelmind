import { z } from 'zod'
import { limite_desconto_schema } from '@/schemas/groups/limite_desconto_schema'

export const update_group_body_schema = z.object({
  grupo: z.string().min(1).max(100).optional(),
  descricao: z.string().nullable().optional(),
  status: z.enum(['S', 'N']).optional(),
  master: z.enum(['S', 'N']).optional(),
  limite_desconto: limite_desconto_schema.optional(),
  permite_desconto_ilimitado: z.boolean().optional(),
})

export const sync_routes_body_schema = z.object({
  rota_ids: z.array(z.string().uuid()),
})

export type UpdateGroupBodyInput = z.infer<typeof update_group_body_schema>
export type SyncRoutesBodyInput = z.infer<typeof sync_routes_body_schema>

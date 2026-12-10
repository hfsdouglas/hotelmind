import { z } from 'zod'

export const grupoSchema = z.object({
  grupo: z.string().trim().min(1, 'Nome obrigatório').max(100),
  descricao: z.string().optional(),
  status: z.enum(['S', 'N']).default('S'),
  master: z.enum(['S', 'N']).default('N'),
  limite_desconto: z
    .number({ message: 'O limite deve estar entre 0 e 100.' })
    .min(0, 'O limite deve estar entre 0 e 100.')
    .max(100, 'O limite deve estar entre 0 e 100.')
    .refine(
      value => Math.abs(Math.round(value * 100) - value * 100) < 1e-6,
      'Informe no máximo 2 casas decimais.'
    )
    .default(0),
  permite_desconto_ilimitado: z.boolean().default(false),
})

export type GrupoFormData = z.infer<typeof grupoSchema>

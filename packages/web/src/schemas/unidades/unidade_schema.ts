import { z } from 'zod'

export const unidadeSchema = z.object({
  sigla: z
    .string()
    .trim()
    .min(1, 'A sigla é obrigatória.')
    .max(6, 'A sigla deve ter no máximo 6 caracteres.')
    .transform(v => v.toUpperCase()),
  nome: z
    .string()
    .trim()
    .min(1, 'O nome é obrigatório.')
    .max(60, 'O nome deve ter no máximo 60 caracteres.'),
  ativo: z.boolean(),
})

export type UnidadeFormData = z.infer<typeof unidadeSchema>

import { z } from 'zod'

export const categoriaProdutoSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(1, 'O nome é obrigatório.')
    .max(60, 'O nome deve ter no máximo 60 caracteres.'),
  ativo: z.boolean(),
})

export type CategoriaProdutoFormData = z.infer<typeof categoriaProdutoSchema>

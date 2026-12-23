import { z } from 'zod'

export const fornecedorSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(1, 'O nome é obrigatório.')
    .max(120, 'O nome deve ter no máximo 120 caracteres.'),
  // aceita com ou sem pontuação e guarda só letras e números
  cnpj: z
    .string()
    .transform(v => v.replace(/[./\-\s]/g, '').toUpperCase())
    .refine(v => v === '' || /^[A-Z0-9]{12}\d{2}$/.test(v), 'CNPJ inválido.'),
  telefone: z.string().trim().max(20),
  email: z
    .string()
    .trim()
    .refine(
      v => v === '' || z.string().email().safeParse(v).success,
      'E-mail inválido.'
    ),
  ativo: z.boolean(),
})

export type FornecedorFormData = z.infer<typeof fornecedorSchema>

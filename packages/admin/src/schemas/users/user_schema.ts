import { z } from 'zod'

export const userCreateSchema = z.object({
  nome_completo: z
    .string()
    .trim()
    .min(2, 'Nome deve ter pelo menos 2 caracteres'),
  email: z.string().trim().email('E-mail inválido'),
  senha: z.string().min(8, 'Senha deve ter pelo menos 8 caracteres'),
  nascimento: z.string().min(1, 'Data de nascimento obrigatória'),
  genero: z
    .string()
    .trim()
    .min(1, 'Gênero obrigatório')
    .max(20, 'Máximo de 20 caracteres'),
  celular: z
    .string()
    .trim()
    .regex(/^\d{10,11}$/, 'Celular deve ter 10 ou 11 dígitos'),
  cpf: z
    .string()
    .trim()
    .regex(/^\d{11}$/, 'CPF deve ter 11 dígitos'),
})

export const userUpdateSchema = userCreateSchema.extend({
  senha: userCreateSchema.shape.senha.optional().or(z.literal('')),
})

export type UserCreateFormData = z.infer<typeof userCreateSchema>
export type UserUpdateFormData = z.infer<typeof userUpdateSchema>

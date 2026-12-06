import { z } from 'zod'
import {
  EMPTY_USER_ADDRESS,
  isBlankAddress,
  userAddressSchema,
} from '@/schemas/users/user_address_schema'

export const userSchema = z.object({
  nome_completo: z
    .string()
    .trim()
    .min(2, 'Nome deve ter pelo menos 2 caracteres'),
  email: z.string().trim().email('E-mail inválido'),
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
  endereco: userAddressSchema,
})

export type UserFormValues = z.infer<typeof userSchema>

/** Request body: a blank address is sent as null. */
export function toUserPayload({ endereco, ...user }: UserFormValues) {
  return { ...user, endereco: isBlankAddress(endereco) ? null : endereco }
}

export const EMPTY_USER: UserFormValues = {
  nome_completo: '',
  email: '',
  nascimento: '',
  genero: '',
  celular: '',
  cpf: '',
  endereco: EMPTY_USER_ADDRESS,
}

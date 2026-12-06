import { z } from 'zod'

const text = (max: number) =>
  z.string().trim().max(max, `Máximo de ${max} caracteres`)

const REQUIRED_FIELDS = [
  ['cep', 'CEP obrigatório'],
  ['logradouro', 'Logradouro obrigatório'],
  ['numero', 'Número obrigatório'],
  ['bairro', 'Bairro obrigatório'],
  ['cidade', 'Cidade obrigatória'],
  ['estado', 'Estado obrigatório'],
  ['pais', 'País obrigatório'],
] as const

/** Limits follow the `users_enderecos` table of admin_api. */
const address_shape = z.object({
  cep: text(8),
  logradouro: text(100),
  numero: text(10),
  complemento: z.string().trim(),
  bairro: text(50),
  cidade: text(50),
  estado: text(2),
  pais: text(50),
  estrangeiro: z.boolean(),
  /** IBGE city code: no input, filled by the CEP lookup. */
  cmun: z.string(),
})

export type UserAddressFormData = z.infer<typeof address_shape>

export const EMPTY_USER_ADDRESS: UserAddressFormData = {
  cep: '',
  logradouro: '',
  numero: '',
  complemento: '',
  bairro: '',
  cidade: '',
  estado: '',
  pais: 'Brasil',
  estrangeiro: false,
  cmun: '',
}

export function isBlankAddress(address: UserAddressFormData): boolean {
  return Object.entries(address).every(
    ([field, value]) => field === 'pais' || !value
  )
}

/** The address is optional, but once started it must be complete. */
export const userAddressSchema = address_shape.superRefine((address, ctx) => {
  if (isBlankAddress(address)) return

  const add_issue = (path: keyof UserAddressFormData, message: string) =>
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message })

  for (const [field, message] of REQUIRED_FIELDS) {
    if (!address[field]) add_issue(field, message)
  }

  if (address.estrangeiro) return

  if (address.cep && !/^\d{8}$/.test(address.cep)) {
    add_issue('cep', 'CEP deve ter 8 dígitos')
  }
  if (address.estado && !/^[A-Za-z]{2}$/.test(address.estado)) {
    add_issue('estado', 'Use a sigla com 2 letras')
  }
})

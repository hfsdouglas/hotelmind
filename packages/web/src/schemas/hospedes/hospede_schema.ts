import type {
  Hospede,
  HospedeEndereco,
  HospedeInput,
  TipoDocumento,
} from '@hotelmind/contracts'
import { z } from 'zod'
import { format_cep, normalize_cep, validate_cep } from '@/lib/address_cep'
import {
  format_hospede_phone,
  is_international_phone,
  normalize_hospede_phone,
} from '@/lib/contato_hospede_format'

export const DOCUMENT_TYPE_OPTIONS: { value: TipoDocumento; label: string }[] =
  [
    { value: 'cpf', label: 'CPF' },
    { value: 'rg', label: 'RG' },
    { value: 'passaporte', label: 'Passaporte' },
    { value: 'outro', label: 'Outro' },
  ]

export const SEX_OPTIONS = ['Masculino', 'Feminino', 'Outro'] as const

const ADDRESS_FIELDS = [
  'logradouro',
  'numero_endereco',
  'complemento',
  'bairro',
  'cidade',
  'estado',
  'cep',
  'pais_residencia',
] as const satisfies readonly (keyof HospedeEndereco)[]

type HospedeEnderecoText = Pick<
  HospedeEndereco,
  (typeof ADDRESS_FIELDS)[number]
>

export function is_valid_cpf(value: string): boolean {
  const digits = value.replace(/\D/g, '')
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false
  const check = (length: number) => {
    let sum = 0
    for (let i = 0; i < length; i++) {
      sum += Number(digits[i]) * (length + 1 - i)
    }
    const rest = (sum * 10) % 11
    return rest === 10 ? 0 : rest
  }
  return check(9) === Number(digits[9]) && check(10) === Number(digits[10])
}

function today_iso(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

function validate_phone(value: string): string | null {
  if (value.trim() === '') return null
  const digits = value.replace(/\D/g, '')
  if (is_international_phone(value)) {
    return digits.length < 8 || digits.length > 15
      ? 'Telefone internacional inválido.'
      : null
  }
  return digits.length === 10 || digits.length === 11
    ? null
    : 'Telefone deve ter 10 ou 11 dígitos.'
}

const text = (max: number, label: string) =>
  z.string().trim().max(max, `${label} deve ter no máximo ${max} caracteres.`)

export const hospedeFormSchema = z
  .object({
    nome_completo: z
      .string()
      .trim()
      .min(1, 'Nome completo é obrigatório.')
      .min(3, 'Nome completo deve ter ao menos 3 caracteres.')
      .max(150, 'Nome completo deve ter no máximo 150 caracteres.'),
    tipo_documento: z.enum(['', 'cpf', 'rg', 'passaporte', 'outro']),
    numero_documento: text(30, 'Número do documento'),
    data_nascimento: z
      .string()
      .refine(
        v => v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v),
        'Data de nascimento inválida.'
      )
      .refine(
        v => v === '' || v <= today_iso(),
        'Data de nascimento não pode ser futura.'
      ),
    nacionalidade: text(60, 'Nacionalidade'),
    sexo: text(15, 'Sexo'),
    profissao: text(80, 'Profissão'),
    telefone: text(30, 'Telefone'),
    email: z
      .string()
      .trim()
      .max(150, 'E-mail deve ter no máximo 150 caracteres.')
      .refine(
        v => v === '' || z.string().email().safeParse(v).success,
        'E-mail inválido.'
      ),
    logradouro: text(120, 'Logradouro'),
    numero_endereco: text(20, 'Número'),
    complemento: text(50, 'Complemento'),
    bairro: text(60, 'Bairro'),
    cidade: text(60, 'Cidade'),
    estado: z
      .string()
      .trim()
      .refine(
        v => v === '' || /^[A-Za-z]{2}$/.test(v),
        'UF deve ter 2 letras.'
      ),
    cep: z.string().trim(),
    pais_residencia: text(60, 'País'),
    /** Controls the CEP rule (mask, validation, lookup), not the country. */
    estrangeiro: z.boolean(),
    /** IBGE code from the last successful lookup; cleared on CEP/city/UF edits. */
    cmun: z.string().nullable(),
  })
  .superRefine((data, ctx) => {
    const has_type = data.tipo_documento !== ''
    const has_number = data.numero_documento !== ''
    if (has_type !== has_number) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [has_type ? 'numero_documento' : 'tipo_documento'],
        message: 'Informe o tipo e o número do documento juntos.',
      })
    } else if (
      data.tipo_documento === 'cpf' &&
      !is_valid_cpf(data.numero_documento)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['numero_documento'],
        message: 'CPF inválido.',
      })
    }

    const phone_error = validate_phone(data.telefone)
    if (phone_error) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['telefone'],
        message: phone_error,
      })
    }

    const cep_error = validate_cep(data.cep, data.estrangeiro)
    if (cep_error) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['cep'],
        message: cep_error,
      })
    }
  })

export type HospedeFormData = z.infer<typeof hospedeFormSchema>

export const EMPTY_HOSPEDE_FORM: HospedeFormData = {
  nome_completo: '',
  tipo_documento: '',
  numero_documento: '',
  data_nascimento: '',
  nacionalidade: '',
  sexo: '',
  profissao: '',
  telefone: '',
  email: '',
  logradouro: '',
  numero_endereco: '',
  complemento: '',
  bairro: '',
  cidade: '',
  estado: '',
  cep: '',
  pais_residencia: '',
  estrangeiro: false,
  cmun: null,
}

export function to_hospede_form_values(hospede?: Hospede): HospedeFormData {
  if (!hospede) return EMPTY_HOSPEDE_FORM
  const address = hospede.endereco
  return {
    nome_completo: hospede.nome_completo,
    tipo_documento: hospede.tipo_documento ?? '',
    numero_documento: hospede.numero_documento ?? '',
    data_nascimento: hospede.data_nascimento ?? '',
    nacionalidade: hospede.nacionalidade ?? '',
    sexo: hospede.sexo ?? '',
    profissao: hospede.profissao ?? '',
    telefone: format_hospede_phone(hospede.telefone),
    email: hospede.email ?? '',
    logradouro: address?.logradouro ?? '',
    numero_endereco: address?.numero_endereco ?? '',
    complemento: address?.complemento ?? '',
    bairro: address?.bairro ?? '',
    cidade: address?.cidade ?? '',
    estado: address?.estado ?? '',
    cep: format_cep(address?.cep, address?.estrangeiro ?? false),
    pais_residencia: address?.pais_residencia ?? '',
    estrangeiro: address?.estrangeiro ?? false,
    cmun: address?.cmun ?? null,
  }
}

const or_null = (value: string) => (value.trim() === '' ? null : value.trim())

/** Converts the form values into the API payload (full replace). */
export function to_hospede_input(data: HospedeFormData): HospedeInput {
  const tipo_documento = data.tipo_documento === '' ? null : data.tipo_documento
  const numero = or_null(data.numero_documento)

  const text_fields = Object.fromEntries(
    ADDRESS_FIELDS.map(field => [field, or_null(data[field])])
  ) as unknown as HospedeEnderecoText
  if (text_fields.estado) text_fields.estado = text_fields.estado.toUpperCase()
  text_fields.cep = normalize_cep(data.cep, data.estrangeiro)
  const has_address = ADDRESS_FIELDS.some(field => text_fields[field] !== null)
  const address: HospedeEndereco = {
    ...text_fields,
    estrangeiro: data.estrangeiro,
    cmun: data.estrangeiro ? null : data.cmun,
  }

  return {
    nome_completo: data.nome_completo.trim(),
    tipo_documento,
    numero_documento:
      tipo_documento === 'cpf' && numero ? numero.replace(/\D/g, '') : numero,
    data_nascimento: or_null(data.data_nascimento),
    nacionalidade: or_null(data.nacionalidade),
    sexo: or_null(data.sexo),
    profissao: or_null(data.profissao),
    telefone: normalize_hospede_phone(data.telefone),
    email: or_null(data.email),
    endereco: has_address ? address : null,
  }
}

export function format_document(
  tipo: TipoDocumento | null,
  numero: string | null
): string {
  if (!numero) return ''
  if (tipo === 'cpf' && /^\d{11}$/.test(numero)) {
    return numero.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
  }
  return numero
}

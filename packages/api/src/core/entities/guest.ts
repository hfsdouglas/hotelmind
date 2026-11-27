import type {
  GuestAddress,
  GuestInput,
  Guest as GuestView,
  TipoDocumento,
} from '@hotelmind/contracts'
import { validar_cpf } from '@/core/entities/parceiro_comercial'
import { GuestValidationError } from '@/core/errors/guest_errors'

export const DOCUMENT_TYPES: readonly TipoDocumento[] = [
  'cpf',
  'rg',
  'passaporte',
  'outro',
]

export type GuestProps = Omit<GuestView, 'created_at' | 'updated_at'> & {
  hotel_id: string
  created_at: Date
  updated_at: Date
}

/** Normalized guest data, every field present (null when absent). */
export type GuestData = Omit<GuestView, 'id' | 'created_at' | 'updated_at'>

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const STATE_PATTERN = /^[A-Za-z]{2}$/

function clean(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

function today_iso(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

function normalize_name(value: string): string {
  const name = (value ?? '').trim()
  if (name.length < 3 || name.length > 150) {
    throw new GuestValidationError(
      'Nome completo deve ter entre 3 e 150 caracteres.'
    )
  }
  return name
}

function normalize_document(
  tipo: TipoDocumento | null | undefined,
  numero: string | null | undefined
): Pick<GuestData, 'tipo_documento' | 'numero_documento'> {
  const tipo_documento = tipo ?? null
  const raw_number = clean(numero)

  if (tipo_documento === null && raw_number === null) {
    return { tipo_documento: null, numero_documento: null }
  }
  if (tipo_documento === null || raw_number === null) {
    throw new GuestValidationError(
      'Tipo e número do documento devem ser informados juntos.'
    )
  }
  if (!DOCUMENT_TYPES.includes(tipo_documento)) {
    throw new GuestValidationError('Tipo de documento inválido.')
  }
  if (tipo_documento === 'cpf') {
    const digits = raw_number.replace(/\D/g, '')
    if (!validar_cpf(digits)) {
      throw new GuestValidationError('CPF inválido.')
    }
    return { tipo_documento, numero_documento: digits }
  }
  if (raw_number.length > 30) {
    throw new GuestValidationError(
      'Número do documento deve ter no máximo 30 caracteres.'
    )
  }
  return { tipo_documento, numero_documento: raw_number }
}

function normalize_birth_date(value: string | null | undefined): string | null {
  const date = clean(value)
  if (date === null) return null
  if (!DATE_PATTERN.test(date)) {
    throw new GuestValidationError(
      'Data de nascimento deve estar no formato AAAA-MM-DD.'
    )
  }
  const parsed = new Date(`${date}T00:00:00.000Z`)
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== date
  ) {
    throw new GuestValidationError('Data de nascimento inválida.')
  }
  if (date > today_iso()) {
    throw new GuestValidationError('Data de nascimento não pode ser futura.')
  }
  return date
}

function normalize_email(value: string | null | undefined): string | null {
  const email = clean(value)
  if (email === null) return null
  if (email.length > 150 || !EMAIL_PATTERN.test(email)) {
    throw new GuestValidationError('E-mail inválido.')
  }
  return email
}

const BRAZIL_NAMES = new Set(['brasil', 'brazil', 'br'])

/** Empty country, "Brasil", "Brazil" or "BR" (case and accents ignored). */
export function is_brazil(pais: string | null | undefined): boolean {
  const normalized = (pais ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
  return normalized === '' || BRAZIL_NAMES.has(normalized)
}

/** Brazilian phone → digits (10 or 11); international (`+`) → `+` and 8-15 digits. */
function normalize_phone(value: string | null | undefined): string | null {
  const phone = clean(value)
  if (phone === null) return null
  const digits = phone.replace(/\D/g, '')
  if (phone.startsWith('+')) {
    if (digits.length < 8 || digits.length > 15) {
      throw new GuestValidationError('Telefone internacional inválido.')
    }
    return `+${digits}`
  }
  if (digits.length !== 10 && digits.length !== 11) {
    throw new GuestValidationError('Telefone deve ter 10 ou 11 dígitos.')
  }
  return digits
}

/** Brazilian CEP → 8 digits; foreign postal code → trimmed, up to 10 characters. */
function normalize_cep(
  value: string | null | undefined,
  pais: string | null
): string | null {
  const cep = clean(value)
  if (cep === null) return null
  if (is_brazil(pais)) {
    const digits = cep.replace(/\D/g, '')
    if (digits.length !== 8) {
      throw new GuestValidationError('CEP deve ter 8 dígitos.')
    }
    return digits
  }
  if (cep.length > 10) {
    throw new GuestValidationError(
      'Código postal deve ter no máximo 10 caracteres.'
    )
  }
  return cep
}

function normalize_address(
  value: GuestAddress | null | undefined
): GuestAddress | null {
  if (value === null || value === undefined) return null
  const estado = clean(value.estado)
  if (estado !== null && !STATE_PATTERN.test(estado)) {
    throw new GuestValidationError('Estado deve ter 2 letras.')
  }
  const pais_residencia = clean(value.pais_residencia)
  return {
    logradouro: clean(value.logradouro),
    numero_endereco: clean(value.numero_endereco),
    complemento: clean(value.complemento),
    bairro: clean(value.bairro),
    cidade: clean(value.cidade),
    estado: estado === null ? null : estado.toUpperCase(),
    cep: normalize_cep(value.cep, pais_residencia),
    pais_residencia,
  }
}

/**
 * Validates and normalizes guest input. Throws GuestValidationError.
 */
export function normalize_guest_input(input: GuestInput): GuestData {
  return {
    nome_completo: normalize_name(input.nome_completo),
    ...normalize_document(input.tipo_documento, input.numero_documento),
    data_nascimento: normalize_birth_date(input.data_nascimento),
    nacionalidade: clean(input.nacionalidade),
    sexo: clean(input.sexo),
    profissao: clean(input.profissao),
    telefone: normalize_phone(input.telefone),
    email: normalize_email(input.email),
    endereco: normalize_address(input.endereco),
  }
}

export class Guest {
  readonly id: string
  readonly hotel_id: string
  readonly nome_completo: string
  readonly tipo_documento: TipoDocumento | null
  readonly numero_documento: string | null
  readonly data_nascimento: string | null
  readonly nacionalidade: string | null
  readonly sexo: string | null
  readonly profissao: string | null
  readonly telefone: string | null
  readonly email: string | null
  readonly endereco: GuestAddress | null
  readonly created_at: Date
  readonly updated_at: Date

  constructor(props: GuestProps) {
    const data = normalize_guest_input(props)
    this.id = props.id
    this.hotel_id = props.hotel_id
    this.nome_completo = data.nome_completo
    this.tipo_documento = data.tipo_documento
    this.numero_documento = data.numero_documento
    this.data_nascimento = data.data_nascimento
    this.nacionalidade = data.nacionalidade
    this.sexo = data.sexo
    this.profissao = data.profissao
    this.telefone = data.telefone
    this.email = data.email
    this.endereco = data.endereco
    this.created_at = props.created_at
    this.updated_at = props.updated_at
  }
}

import { AddressValidationError } from '@/core/errors/address_errors'

export interface AddressCepInput {
  cep: string | null | undefined
  estrangeiro?: boolean | null
  cmun?: string | null
}

export interface AddressCep {
  cep: string | null
  estrangeiro: boolean
  cmun: string | null
}

const FOREIGN_POSTAL_CODE_MAX_LENGTH = 10
const CMUN_PATTERN = /^\d{7}$/

function normalize_cep(
  value: string | null | undefined,
  estrangeiro: boolean
): string | null {
  const cep = (value ?? '').trim()
  if (cep === '') return null
  if (estrangeiro) {
    if (cep.length > FOREIGN_POSTAL_CODE_MAX_LENGTH) {
      throw new AddressValidationError(
        'Código postal deve ter no máximo 10 caracteres.'
      )
    }
    return cep
  }
  if (!/^[\d.\-\s]+$/.test(cep)) {
    throw new AddressValidationError('CEP deve ter 8 dígitos.')
  }
  const digits = cep.replace(/\D/g, '')
  if (digits.length !== 8) {
    throw new AddressValidationError('CEP deve ter 8 dígitos.')
  }
  return digits
}

function normalize_cmun(
  value: string | null | undefined,
  estrangeiro: boolean
): string | null {
  if (estrangeiro || value === null || value === undefined) return null
  if (!CMUN_PATTERN.test(value)) {
    throw new AddressValidationError('Código IBGE do município inválido.')
  }
  return value
}

/**
 * Brazilian CEP (estrangeiro = false) → 8 digits and an optional 7-digit IBGE
 * code; foreign postal code → trimmed, up to 10 characters, cmun always null.
 * Throws AddressValidationError.
 */
export function normalize_address_cep(input: AddressCepInput): AddressCep {
  const estrangeiro = input.estrangeiro === true
  return {
    cep: normalize_cep(input.cep, estrangeiro),
    estrangeiro,
    cmun: normalize_cmun(input.cmun, estrangeiro),
  }
}

export interface AddressCepPatch {
  cep?: string | null
  estrangeiro?: boolean | null
  cmun?: string | null
}

/**
 * Applies a partial update (PUT with optional fields) over the current address
 * CEP and validates the result. Returns null when the patch touches none of
 * the three fields. A new CEP or flag without a `cmun` drops the previous IBGE
 * code, which belonged to the old CEP.
 */
export function merge_address_cep(
  patch: AddressCepPatch,
  current: AddressCep | null
): AddressCep | null {
  const touches_cep =
    patch.cep !== undefined ||
    (patch.estrangeiro !== undefined && patch.estrangeiro !== null)
  if (!touches_cep && patch.cmun === undefined) return null
  const cmun =
    patch.cmun !== undefined
      ? patch.cmun
      : touches_cep
        ? null
        : (current?.cmun ?? null)
  return normalize_address_cep({
    cep: patch.cep !== undefined ? patch.cep : (current?.cep ?? null),
    estrangeiro: patch.estrangeiro ?? current?.estrangeiro ?? false,
    cmun,
  })
}

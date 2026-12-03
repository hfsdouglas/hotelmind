import type { GuestAddress, GuestAddressInput } from '@hotelmind/contracts'
import {
  merge_address_cep,
  normalize_address_cep,
} from '@/core/entities/address_cep'
import { GuestValidationError } from '@/core/errors/guest_errors'

const STATE_PATTERN = /^[A-Za-z]{2}$/

function clean(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

/**
 * Validates and normalizes a guest address (`hospedes_enderecos`): trims text,
 * 2-letter upper-case state, CEP and cmun by the estrangeiro flag. Throws
 * GuestValidationError (state) or AddressValidationError (CEP, cmun).
 */
export function normalize_guest_address(
  value: GuestAddressInput | null | undefined
): GuestAddress | null {
  if (value === null || value === undefined) return null
  const estado = clean(value.estado)
  if (estado !== null && !STATE_PATTERN.test(estado)) {
    throw new GuestValidationError('Estado deve ter 2 letras.')
  }
  return {
    logradouro: clean(value.logradouro),
    numero_endereco: clean(value.numero_endereco),
    complemento: clean(value.complemento),
    bairro: clean(value.bairro),
    cidade: clean(value.cidade),
    estado: estado === null ? null : estado.toUpperCase(),
    ...normalize_address_cep({
      cep: value.cep,
      estrangeiro: value.estrangeiro,
      cmun: value.cmun,
    }),
    pais_residencia: clean(value.pais_residencia),
  }
}

/** Partial address update: `undefined` keeps the current value. */
export type GuestAddressPatch = Partial<GuestAddressInput>

const TEXT_FIELDS = [
  'logradouro',
  'numero_endereco',
  'complemento',
  'bairro',
  'cidade',
  'estado',
  'pais_residencia',
] as const

/**
 * Applies a partial update over the current address and validates the
 * result. Returns null when the patch touches no field. A new CEP or flag
 * without a `cmun` drops the previous IBGE code (see merge_address_cep).
 */
export function merge_guest_address(
  patch: GuestAddressPatch,
  current: GuestAddress | null
): GuestAddress | null {
  const touches_text = TEXT_FIELDS.some(field => patch[field] !== undefined)
  const address_cep = merge_address_cep(
    { cep: patch.cep, estrangeiro: patch.estrangeiro, cmun: patch.cmun },
    current
  )
  if (!touches_text && !address_cep) return null

  const merged: GuestAddressInput = {
    logradouro: null,
    numero_endereco: null,
    complemento: null,
    bairro: null,
    cidade: null,
    estado: null,
    pais_residencia: null,
    cep: null,
    ...current,
    ...address_cep,
  }
  for (const field of TEXT_FIELDS) {
    const value = patch[field]
    if (value !== undefined) merged[field] = value
  }
  return normalize_guest_address(merged)
}

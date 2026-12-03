import { mask_cep, unmask_cep } from '@/hooks/use_cep_mask'

type Maybe = string | null | undefined

export const FOREIGN_POSTAL_CODE_MAX_LENGTH = 10

/** Display value: `00000-000` mask for a Brazilian CEP, as typed when foreign. */
export function format_cep(value: Maybe, estrangeiro: boolean): string {
  const raw = value ?? ''
  if (raw === '') return ''
  return estrangeiro ? raw : mask_cep(raw)
}

/** Payload value: digits for a Brazilian CEP, trimmed when foreign; null when blank. */
export function normalize_cep(
  value: Maybe,
  estrangeiro: boolean
): string | null {
  const raw = (value ?? '').trim()
  if (raw === '') return null
  return estrangeiro ? raw : unmask_cep(raw)
}

/** Validation message, or null when valid (an empty value is valid). */
export function validate_cep(
  value: Maybe,
  estrangeiro: boolean
): string | null {
  const raw = (value ?? '').trim()
  if (raw === '') return null
  if (estrangeiro) {
    return raw.length > FOREIGN_POSTAL_CODE_MAX_LENGTH
      ? 'Código postal deve ter no máximo 10 caracteres.'
      : null
  }
  return /^\d{5}-?\d{3}$/.test(raw) ? null : 'CEP deve ter 8 dígitos.'
}

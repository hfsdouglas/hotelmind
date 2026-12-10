import { mask_phone, unmask_phone } from '@/hooks/use_phone_mask'

const BRAZIL_NAMES = new Set(['brasil', 'brazil', 'br'])

type Maybe = string | null | undefined

/** Empty country, "Brasil", "Brazil" or "BR" (case and accents ignored). */
export function is_brazil(pais: Maybe): boolean {
  const normalized = (pais ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase()
  return normalized === '' || BRAZIL_NAMES.has(normalized)
}

export function is_international_phone(value: Maybe): boolean {
  return (value ?? '').trim().startsWith('+')
}

/** Display value: Brazilian mask, or `+` with digits and spaces. */
export function format_hospede_phone(value: Maybe): string {
  const raw = value ?? ''
  if (raw.trim() === '') return ''
  if (is_international_phone(raw)) {
    return `+${raw
      .trimStart()
      .slice(1)
      .replace(/[^\d ]/g, '')}`
  }
  return mask_phone(raw)
}

/** Payload value: digits, or `+` and digits; null when blank. */
export function normalize_hospede_phone(value: Maybe): string | null {
  const raw = (value ?? '').trim()
  if (raw === '') return null
  if (is_international_phone(raw)) return `+${unmask_phone(raw)}`
  return unmask_phone(raw)
}

import { useCallback } from 'react'

/** Applies the Brazilian CEP mask progressively: 00000-000. */
export function mask_cep(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 8)
  if (digits.length <= 5) return digits
  return `${digits.slice(0, 5)}-${digits.slice(5)}`
}

export function unmask_cep(value: string): string {
  return value.replace(/\D/g, '')
}

export function useCepMask() {
  const mask = useCallback((value: string) => mask_cep(value), [])
  const unmask = useCallback((value: string) => unmask_cep(value), [])
  return { mask, unmask }
}

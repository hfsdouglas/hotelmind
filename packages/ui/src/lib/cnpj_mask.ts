const CNPJ_LENGTH = 14

/** Keeps only the digits of a CNPJ, at most 14. */
export function strip_cnpj(value: string): string {
  return value.replace(/\D/g, '').slice(0, CNPJ_LENGTH)
}

/** Applies the CNPJ mask progressively: 00.000.000/0000-00 */
export function format_cnpj(value: string): string {
  const digits = strip_cnpj(value)
  if (digits.length <= 2) return digits
  if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`
  if (digits.length <= 8) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`
  }
  if (digits.length <= 12) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`
  }
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`
}

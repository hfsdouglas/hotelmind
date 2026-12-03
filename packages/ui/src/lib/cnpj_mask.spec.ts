import { describe, expect, it } from 'vitest'
import { format_cnpj, strip_cnpj } from './cnpj_mask'

describe('strip_cnpj', () => {
  it('keeps only the digits', () => {
    expect(strip_cnpj('19.131.243/0001-97')).toBe('19131243000197')
    expect(strip_cnpj(' 19a131 ')).toBe('19131')
  })

  it('limits the result to 14 digits', () => {
    expect(strip_cnpj('191312430001979999')).toBe('19131243000197')
  })

  it('returns an empty string for empty or non-digit input', () => {
    expect(strip_cnpj('')).toBe('')
    expect(strip_cnpj('./-')).toBe('')
  })
})

describe('format_cnpj', () => {
  it('formats progressively as 00.000.000/0000-00', () => {
    expect(format_cnpj('')).toBe('')
    expect(format_cnpj('1')).toBe('1')
    expect(format_cnpj('19')).toBe('19')
    expect(format_cnpj('191')).toBe('19.1')
    expect(format_cnpj('19131')).toBe('19.131')
    expect(format_cnpj('191312')).toBe('19.131.2')
    expect(format_cnpj('19131243')).toBe('19.131.243')
    expect(format_cnpj('191312430')).toBe('19.131.243/0')
    expect(format_cnpj('191312430001')).toBe('19.131.243/0001')
    expect(format_cnpj('1913124300019')).toBe('19.131.243/0001-9')
    expect(format_cnpj('19131243000197')).toBe('19.131.243/0001-97')
  })

  it('accepts an already masked or partially masked value', () => {
    expect(format_cnpj('19.131.243/0001-97')).toBe('19.131.243/0001-97')
    expect(format_cnpj('19.13124300')).toBe('19.131.243/00')
  })

  it('ignores digits beyond the 14th and non-digit characters', () => {
    expect(format_cnpj('19131243000197123')).toBe('19.131.243/0001-97')
    expect(format_cnpj('19a131b243')).toBe('19.131.243')
  })
})

import { describe, expect, it } from 'vitest'
import { mask_cep, unmask_cep } from './use_cep_mask'

describe('mask_cep', () => {
  it('formats progressively while typing', () => {
    expect(mask_cep('')).toBe('')
    expect(mask_cep('355')).toBe('355')
    expect(mask_cep('35500')).toBe('35500')
    expect(mask_cep('355000')).toBe('35500-0')
    expect(mask_cep('35500000')).toBe('35500-000')
  })

  it('ignores digits after the 8th', () => {
    expect(mask_cep('355000001234')).toBe('35500-000')
  })

  it('discards non-digit characters', () => {
    expect(mask_cep('35a500-00b0')).toBe('35500-000')
  })

  it('keeps an already formatted CEP formatted', () => {
    expect(mask_cep('35500-000')).toBe('35500-000')
  })
})

describe('unmask_cep', () => {
  it('keeps digits only', () => {
    expect(unmask_cep('35500-000')).toBe('35500000')
    expect(unmask_cep('')).toBe('')
  })
})

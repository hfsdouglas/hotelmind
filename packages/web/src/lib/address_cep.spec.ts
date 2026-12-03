import { describe, expect, it } from 'vitest'
import { format_cep, normalize_cep, validate_cep } from './address_cep'

describe('format_cep', () => {
  describe('Brazilian CEP (estrangeiro = false)', () => {
    it.each([
      ['01310930', '01310-930'],
      ['01310-930', '01310-930'],
      ['01.310-930', '01310-930'],
      ['01310', '01310'],
      ['013109', '01310-9'],
    ])('masks %j as %j', (value, expected) => {
      expect(format_cep(value, false)).toBe(expected)
    })

    it('ignores digits after the 8th and discards letters', () => {
      expect(format_cep('013109301234', false)).toBe('01310-930')
      expect(format_cep('SW1A 1AA', false)).toBe('11')
    })
  })

  describe('foreign postal code (estrangeiro = true)', () => {
    it.each([
      ['SW1A 1AA'],
      ['1000-001'],
      ['K1A 0B1'],
      ['01310930'],
    ])('keeps %j exactly as typed, without mask', value => {
      expect(format_cep(value, true)).toBe(value)
    })
  })

  it('returns an empty string for an empty value', () => {
    expect(format_cep(null, false)).toBe('')
    expect(format_cep(undefined, true)).toBe('')
    expect(format_cep('', false)).toBe('')
  })
})

describe('normalize_cep', () => {
  it('sends a Brazilian CEP with digits only', () => {
    expect(normalize_cep('01310-930', false)).toBe('01310930')
  })

  it('sends a foreign postal code trimmed, keeping letters and spaces', () => {
    expect(normalize_cep(' SW1A 1AA ', true)).toBe('SW1A 1AA')
    expect(normalize_cep('1000-001', true)).toBe('1000-001')
  })

  it('sends null for an empty value', () => {
    expect(normalize_cep('', false)).toBeNull()
    expect(normalize_cep('   ', true)).toBeNull()
    expect(normalize_cep(null, false)).toBeNull()
    expect(normalize_cep(undefined, true)).toBeNull()
  })
})

describe('validate_cep', () => {
  it.each([
    ['01310-930', false],
    ['01310930', false],
    ['SW1A 1AA', true],
    ['1234567890', true],
    ['', false],
    ['', true],
  ])('accepts %j (estrangeiro = %s)', (value, estrangeiro) => {
    expect(validate_cep(value, estrangeiro)).toBeNull()
  })

  it.each([
    ['01310-93'],
    ['0131'],
  ])('rejects the Brazilian CEP %j without 8 digits', value => {
    expect(validate_cep(value, false)).toBe('CEP deve ter 8 dígitos.')
  })

  it('rejects a foreign postal code longer than 10 characters', () => {
    expect(validate_cep('SW1A 1AA 12', true)).toBe(
      'Código postal deve ter no máximo 10 caracteres.'
    )
  })

  it('judges by the flag: 8 digits rule only when not estrangeiro', () => {
    expect(validate_cep('1000-001', false)).toBe('CEP deve ter 8 dígitos.')
    expect(validate_cep('1000-001', true)).toBeNull()
  })
})

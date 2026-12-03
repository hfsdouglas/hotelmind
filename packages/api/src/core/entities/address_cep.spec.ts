import { describe, expect, it } from 'vitest'
import { AddressValidationError } from '@/core/errors/address_errors'
import { normalize_address_cep } from './address_cep'

describe('normalize_address_cep', () => {
  describe('Brazilian CEP (estrangeiro = false)', () => {
    it.each([
      ['01310-930', '01310930'],
      ['01310930', '01310930'],
      [' 01310-930 ', '01310930'],
      ['01.310-930', '01310930'],
    ])('stores %s with digits only (%s)', (cep, expected) => {
      const result = normalize_address_cep({
        cep,
        estrangeiro: false,
        cmun: null,
      })

      expect(result.cep).toBe(expected)
      expect(result.estrangeiro).toBe(false)
    })

    it('keeps a valid 7-digit cmun', () => {
      const result = normalize_address_cep({
        cep: '01310930',
        estrangeiro: false,
        cmun: '3550308',
      })

      expect(result).toStrictEqual({
        cep: '01310930',
        estrangeiro: false,
        cmun: '3550308',
      })
    })

    it('defaults estrangeiro to false and cmun to null when omitted', () => {
      const result = normalize_address_cep({ cep: '35500-000' })

      expect(result).toStrictEqual({
        cep: '35500000',
        estrangeiro: false,
        cmun: null,
      })
    })

    it.each([
      [null],
      [undefined],
      [''],
      ['   '],
    ])('stores an absent CEP (%s) as null', cep => {
      const result = normalize_address_cep({ cep, estrangeiro: false })

      expect(result.cep).toBeNull()
    })

    it.each([
      ['3550-000', '7 digits'],
      ['013109300', '9 digits'],
      ['SW1A 1AA', 'letters'],
    ])('rejects %s (%s)', cep => {
      expect(() =>
        normalize_address_cep({ cep, estrangeiro: false, cmun: null })
      ).toThrow(new AddressValidationError('CEP deve ter 8 dígitos.'))
    })

    it.each([
      ['355030', '6 digits'],
      ['35503080', '8 digits'],
      ['35503O8', 'a letter'],
      ['', 'empty string'],
    ])('rejects a cmun with %s (%s)', cmun => {
      expect(() =>
        normalize_address_cep({ cep: '01310930', estrangeiro: false, cmun })
      ).toThrow(
        new AddressValidationError('Código IBGE do município inválido.')
      )
    })
  })

  describe('foreign postal code (estrangeiro = true)', () => {
    it('keeps the postal code as typed, only trimmed', () => {
      const result = normalize_address_cep({
        cep: ' SW1A 1AA ',
        estrangeiro: true,
        cmun: null,
      })

      expect(result).toStrictEqual({
        cep: 'SW1A 1AA',
        estrangeiro: true,
        cmun: null,
      })
    })

    it('keeps a postal code with exactly 10 characters', () => {
      const result = normalize_address_cep({
        cep: '1234567890',
        estrangeiro: true,
      })

      expect(result.cep).toBe('1234567890')
    })

    it('rejects a postal code longer than 10 characters', () => {
      expect(() =>
        normalize_address_cep({ cep: 'SW1A 1AA 12', estrangeiro: true })
      ).toThrow(
        new AddressValidationError(
          'Código postal deve ter no máximo 10 caracteres.'
        )
      )
    })

    it('stores cmun as null even when one is informed', () => {
      const result = normalize_address_cep({
        cep: '1000-001',
        estrangeiro: true,
        cmun: '3550308',
      })

      expect(result.cmun).toBeNull()
    })
  })

  it('AddressValidationError is a named domain error', () => {
    const error = new AddressValidationError('CEP deve ter 8 dígitos.')

    expect(error).toBeInstanceOf(Error)
    expect(error.name).toBe('AddressValidationError')
    expect(error.message).toBe('CEP deve ter 8 dígitos.')
  })
})

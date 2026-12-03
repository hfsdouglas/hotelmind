import type { GuestAddress } from '@hotelmind/contracts'
import { describe, expect, it } from 'vitest'
import { AddressValidationError } from '@/core/errors/address_errors'
import { GuestValidationError } from '@/core/errors/guest_errors'
import { merge_guest_address, normalize_guest_address } from './guest_address'

const ADDRESS = {
  logradouro: 'Rua das Flores',
  numero_endereco: '10',
  complemento: null,
  bairro: 'Centro',
  cidade: 'São Paulo',
  estado: 'SP',
  cep: '01001-000',
  pais_residencia: 'Brasil',
}

const SAVED: GuestAddress = {
  logradouro: 'Rua das Flores',
  numero_endereco: '10',
  complemento: 'Apto 1',
  bairro: 'Centro',
  cidade: 'São Paulo',
  estado: 'SP',
  cep: '01001000',
  pais_residencia: 'Brasil',
  estrangeiro: false,
  cmun: '3550308',
}

describe('normalize_guest_address', () => {
  it('returns null for a null or missing address', () => {
    expect(normalize_guest_address(null)).toBeNull()
    expect(normalize_guest_address(undefined)).toBeNull()
  })

  it('trims text fields and stores blanks as null', () => {
    const address = normalize_guest_address({
      ...ADDRESS,
      logradouro: '  Rua das Flores  ',
      complemento: '   ',
    })

    expect(address?.logradouro).toBe('Rua das Flores')
    expect(address?.complemento).toBeNull()
  })

  describe('estado', () => {
    it('accepts a 2-letter state, upper-cased', () => {
      expect(
        normalize_guest_address({ ...ADDRESS, estado: 'sp' })?.estado
      ).toBe('SP')
    })

    it.each([
      ['more than 2 letters', 'São Paulo'],
      ['a single letter', 'S'],
    ])('rejects a state with %s', (_case, estado) => {
      expect(() => normalize_guest_address({ ...ADDRESS, estado })).toThrow(
        GuestValidationError
      )
    })

    it('accepts an address without state', () => {
      expect(
        normalize_guest_address({ ...ADDRESS, estado: null })?.estado
      ).toBeNull()
    })
  })

  describe('cep by the estrangeiro flag', () => {
    const address = {
      ...ADDRESS,
      cidade: 'Oliveira',
      estado: 'MG',
      cep: '35500-000',
      estrangeiro: false,
      cmun: null,
    }

    it('stores a Brazilian CEP with digits only and keeps the 7-digit cmun', () => {
      const result = normalize_guest_address({ ...address, cmun: '3145604' })

      expect(result?.cep).toBe('35500000')
      expect(result?.estrangeiro).toBe(false)
      expect(result?.cmun).toBe('3145604')
    })

    it('defaults estrangeiro to false and cmun to null when omitted', () => {
      const { estrangeiro: _e, cmun: _c, ...legacy } = address
      const result = normalize_guest_address(legacy)

      expect(result?.estrangeiro).toBe(false)
      expect(result?.cmun).toBeNull()
      expect(result?.cep).toBe('35500000')
    })

    it('applies the 8-digit rule from the flag even when the country is foreign', () => {
      expect(() =>
        normalize_guest_address({
          ...address,
          cep: '1000-001',
          pais_residencia: 'Portugal',
        })
      ).toThrow('CEP deve ter 8 dígitos.')
    })

    it('keeps a foreign postal code as typed when estrangeiro is true, even with country Brasil', () => {
      const result = normalize_guest_address({
        ...address,
        cep: ' SW1A 1AA ',
        estrangeiro: true,
      })

      expect(result?.cep).toBe('SW1A 1AA')
      expect(result?.estrangeiro).toBe(true)
    })

    it('stores cmun as null when estrangeiro is true', () => {
      const result = normalize_guest_address({
        ...address,
        cep: 'SW1A 1AA',
        estrangeiro: true,
        cmun: '3550308',
      })

      expect(result?.cmun).toBeNull()
    })

    it('rejects a Brazilian CEP without 8 digits', () => {
      expect(() =>
        normalize_guest_address({ ...address, cep: '3550-000' })
      ).toThrow(AddressValidationError)
    })

    it('rejects a foreign postal code longer than 10 characters', () => {
      expect(() =>
        normalize_guest_address({
          ...address,
          cep: 'SW1A 1AA 12',
          estrangeiro: true,
        })
      ).toThrow('Código postal deve ter no máximo 10 caracteres.')
    })

    it('rejects a cmun outside ^\\d{7}$', () => {
      expect(() =>
        normalize_guest_address({ ...address, cmun: '31456' })
      ).toThrow('Código IBGE do município inválido.')
    })
  })
})

describe('merge_guest_address (partial update)', () => {
  it('returns null when the patch touches no address field', () => {
    expect(merge_guest_address({}, SAVED)).toBeNull()
  })

  it('creates the full address from the patch when there is no current address', () => {
    const result = merge_guest_address(
      { logradouro: 'Av. Brasil', cidade: 'Oliveira' },
      null
    )

    expect(result).toStrictEqual({
      logradouro: 'Av. Brasil',
      numero_endereco: null,
      complemento: null,
      bairro: null,
      cidade: 'Oliveira',
      estado: null,
      cep: null,
      pais_residencia: null,
      estrangeiro: false,
      cmun: null,
    })
  })

  it('keeps the current fields the patch omits and replaces the ones it sends', () => {
    const result = merge_guest_address(
      { numero_endereco: '20', complemento: null },
      SAVED
    )

    expect(result).toStrictEqual({
      ...SAVED,
      numero_endereco: '20',
      complemento: null,
    })
  })

  it('drops the previous cmun when the CEP changes without a new cmun', () => {
    const result = merge_guest_address({ cep: '35500-000' }, SAVED)

    expect(result?.cep).toBe('35500000')
    expect(result?.cmun).toBeNull()
  })

  it('keeps the current cmun when the CEP is untouched', () => {
    const result = merge_guest_address({ logradouro: 'Rua Nova' }, SAVED)

    expect(result?.cmun).toBe('3550308')
  })

  it('validates the merged address', () => {
    expect(() => merge_guest_address({ estado: 'Minas' }, SAVED)).toThrow(
      GuestValidationError
    )
  })
})

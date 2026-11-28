import { describe, expect, it } from 'vitest'
import { GuestValidationError } from '@/core/errors/guest_errors'
import { Guest, type GuestProps } from './guest'

const VALID_CPF = '52998224725'

function make_props(overrides: Partial<GuestProps> = {}): GuestProps {
  return {
    id: 'guest-1',
    hotel_id: 'hotel-1',
    nome_completo: 'Maria da Silva',
    tipo_documento: null,
    numero_documento: null,
    data_nascimento: null,
    nacionalidade: null,
    sexo: null,
    profissao: null,
    telefone: null,
    email: null,
    endereco: null,
    created_at: new Date('2026-01-01T00:00:00.000Z'),
    updated_at: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  }
}

describe('Guest entity', () => {
  describe('nome_completo', () => {
    it('creates a guest with only the full name, trimmed', () => {
      const guest = new Guest(
        make_props({ nome_completo: '  Maria da Silva  ' })
      )

      expect(guest.nome_completo).toBe('Maria da Silva')
      expect(guest.hotel_id).toBe('hotel-1')
      expect(guest.tipo_documento).toBeNull()
      expect(guest.numero_documento).toBeNull()
    })

    it('rejects a blank full name', () => {
      expect(() => new Guest(make_props({ nome_completo: '   ' }))).toThrow(
        GuestValidationError
      )
    })

    it('rejects a full name shorter than 3 characters', () => {
      expect(() => new Guest(make_props({ nome_completo: 'Al' }))).toThrow(
        GuestValidationError
      )
    })

    it('rejects a full name longer than 150 characters', () => {
      expect(
        () => new Guest(make_props({ nome_completo: 'a'.repeat(151) }))
      ).toThrow(GuestValidationError)
    })

    it('accepts a full name with exactly 150 characters', () => {
      const guest = new Guest(make_props({ nome_completo: 'a'.repeat(150) }))
      expect(guest.nome_completo).toHaveLength(150)
    })
  })

  describe('document pair', () => {
    it('rejects tipo_documento without numero_documento', () => {
      expect(
        () =>
          new Guest(
            make_props({ tipo_documento: 'rg', numero_documento: null })
          )
      ).toThrow(GuestValidationError)
    })

    it('rejects numero_documento without tipo_documento', () => {
      expect(
        () =>
          new Guest(
            make_props({ tipo_documento: null, numero_documento: '123456' })
          )
      ).toThrow(GuestValidationError)
    })

    it('rejects an unknown document type', () => {
      expect(
        () =>
          new Guest(
            make_props({
              tipo_documento: 'cnh' as GuestProps['tipo_documento'],
              numero_documento: '123456',
            })
          )
      ).toThrow(GuestValidationError)
    })

    it('stores a formatted CPF with digits only', () => {
      const guest = new Guest(
        make_props({
          tipo_documento: 'cpf',
          numero_documento: '529.982.247-25',
        })
      )
      expect(guest.numero_documento).toBe(VALID_CPF)
    })

    it('rejects a CPF with an invalid check digit', () => {
      expect(
        () =>
          new Guest(
            make_props({
              tipo_documento: 'cpf',
              numero_documento: '529.982.247-26',
            })
          )
      ).toThrow(GuestValidationError)
    })

    it('rejects a CPF made of repeated digits', () => {
      expect(
        () =>
          new Guest(
            make_props({
              tipo_documento: 'cpf',
              numero_documento: '11111111111',
            })
          )
      ).toThrow(GuestValidationError)
    })

    it('keeps non-CPF documents as typed, only trimmed', () => {
      const guest = new Guest(
        make_props({ tipo_documento: 'rg', numero_documento: ' 12.345.678-9 ' })
      )
      expect(guest.numero_documento).toBe('12.345.678-9')
    })

    it('rejects a non-CPF document longer than 30 characters', () => {
      expect(
        () =>
          new Guest(
            make_props({
              tipo_documento: 'passaporte',
              numero_documento: 'A'.repeat(31),
            })
          )
      ).toThrow(GuestValidationError)
    })
  })

  describe('data_nascimento', () => {
    it('accepts a past date in YYYY-MM-DD', () => {
      const guest = new Guest(make_props({ data_nascimento: '1990-05-20' }))
      expect(guest.data_nascimento).toBe('1990-05-20')
    })

    it('rejects a birth date in the future', () => {
      expect(
        () => new Guest(make_props({ data_nascimento: '2999-01-01' }))
      ).toThrow(GuestValidationError)
    })

    it('rejects a birth date outside the YYYY-MM-DD format', () => {
      expect(
        () => new Guest(make_props({ data_nascimento: '20/05/1990' }))
      ).toThrow(GuestValidationError)
    })

    it('rejects a non-existent calendar date', () => {
      expect(
        () => new Guest(make_props({ data_nascimento: '1990-13-45' }))
      ).toThrow(GuestValidationError)
    })
  })

  describe('email', () => {
    it('accepts a valid email', () => {
      const guest = new Guest(make_props({ email: 'maria@example.com' }))
      expect(guest.email).toBe('maria@example.com')
    })

    it('stores an empty email as null', () => {
      const guest = new Guest(make_props({ email: '' }))
      expect(guest.email).toBeNull()
    })

    it('rejects an invalid email', () => {
      expect(() => new Guest(make_props({ email: 'maria@' }))).toThrow(
        GuestValidationError
      )
    })
  })

  describe('endereco.estado', () => {
    const address = {
      logradouro: 'Rua das Flores',
      numero_endereco: '10',
      complemento: null,
      bairro: 'Centro',
      cidade: 'São Paulo',
      estado: 'SP',
      cep: '01001-000',
      pais_residencia: 'Brasil',
    }

    it('accepts an address with a 2-letter state', () => {
      const guest = new Guest(make_props({ endereco: address }))
      expect(guest.endereco?.estado).toBe('SP')
      expect(guest.endereco?.cidade).toBe('São Paulo')
    })

    it('rejects a state with more than 2 letters', () => {
      expect(
        () =>
          new Guest(
            make_props({ endereco: { ...address, estado: 'São Paulo' } })
          )
      ).toThrow(GuestValidationError)
    })

    it('rejects a state with a single letter', () => {
      expect(
        () => new Guest(make_props({ endereco: { ...address, estado: 'S' } }))
      ).toThrow(GuestValidationError)
    })

    it('accepts an address without state', () => {
      const guest = new Guest(
        make_props({ endereco: { ...address, estado: null } })
      )
      expect(guest.endereco?.estado).toBeNull()
    })
  })

  describe('telefone normalization (CA24)', () => {
    it.each([
      ['(37) 99999-0000', '37999990000'],
      ['37999990000', '37999990000'],
      ['(37) 3222-1111', '3732221111'],
      ['+1 (415) 555-0100', '+14155550100'],
      ['+1 415 555 0100', '+14155550100'],
      ['+12345678', '+12345678'],
      ['+123456789012345', '+123456789012345'],
    ])('stores %s as %s', (telefone, expected) => {
      const guest = new Guest(make_props({ telefone }))
      expect(guest.telefone).toBe(expected)
    })

    it.each([
      ['(37) 9999-999', '9 digits'],
      ['379999900001', '12 digits'],
    ])('rejects the Brazilian phone %s (%s)', telefone => {
      expect(() => new Guest(make_props({ telefone }))).toThrow(
        new GuestValidationError('Telefone deve ter 10 ou 11 dígitos.')
      )
    })

    it.each([
      ['+1234567', '7 digits'],
      ['+1234567890123456', '16 digits'],
    ])('rejects the international phone %s (%s)', telefone => {
      expect(() => new Guest(make_props({ telefone }))).toThrow(
        new GuestValidationError('Telefone internacional inválido.')
      )
    })
  })

  describe('endereco.cep normalization by the estrangeiro flag', () => {
    const address = {
      logradouro: null,
      numero_endereco: null,
      complemento: null,
      bairro: null,
      cidade: 'Oliveira',
      estado: 'MG',
      cep: '35500-000',
      pais_residencia: null,
      estrangeiro: false,
      cmun: null,
    }

    it('stores a Brazilian CEP with digits only and keeps the 7-digit cmun', () => {
      const guest = new Guest(
        make_props({ endereco: { ...address, cmun: '3145604' } })
      )

      expect(guest.endereco?.cep).toBe('35500000')
      expect(guest.endereco?.estrangeiro).toBe(false)
      expect(guest.endereco?.cmun).toBe('3145604')
    })

    it('defaults estrangeiro to false and cmun to null when omitted', () => {
      const { estrangeiro: _e, cmun: _c, ...legacy } = address
      const guest = new Guest(make_props({ endereco: legacy as never }))

      expect(guest.endereco?.estrangeiro).toBe(false)
      expect(guest.endereco?.cmun).toBeNull()
      expect(guest.endereco?.cep).toBe('35500000')
    })

    it('applies the 8-digit rule from the flag even when the country is foreign', () => {
      expect(
        () =>
          new Guest(
            make_props({
              endereco: {
                ...address,
                cep: '1000-001',
                pais_residencia: 'Portugal',
                estrangeiro: false,
              },
            })
          )
      ).toThrow('CEP deve ter 8 dígitos.')
    })

    it('keeps a foreign postal code as typed when estrangeiro is true, even with country Brasil', () => {
      const guest = new Guest(
        make_props({
          endereco: {
            ...address,
            cep: ' SW1A 1AA ',
            pais_residencia: 'Brasil',
            estrangeiro: true,
          },
        })
      )

      expect(guest.endereco?.cep).toBe('SW1A 1AA')
      expect(guest.endereco?.estrangeiro).toBe(true)
    })

    it('stores cmun as null when estrangeiro is true', () => {
      const guest = new Guest(
        make_props({
          endereco: {
            ...address,
            cep: 'SW1A 1AA',
            estrangeiro: true,
            cmun: '3550308',
          },
        })
      )

      expect(guest.endereco?.cmun).toBeNull()
    })

    it('rejects a Brazilian CEP without 8 digits', () => {
      expect(
        () =>
          new Guest(make_props({ endereco: { ...address, cep: '3550-000' } }))
      ).toThrow('CEP deve ter 8 dígitos.')
    })

    it('rejects a foreign postal code longer than 10 characters', () => {
      expect(
        () =>
          new Guest(
            make_props({
              endereco: { ...address, cep: 'SW1A 1AA 12', estrangeiro: true },
            })
          )
      ).toThrow('Código postal deve ter no máximo 10 caracteres.')
    })

    it('rejects a cmun outside ^\\d{7}$', () => {
      expect(
        () => new Guest(make_props({ endereco: { ...address, cmun: '31456' } }))
      ).toThrow('Código IBGE do município inválido.')
    })
  })
})

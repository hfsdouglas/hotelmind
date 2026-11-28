import { beforeEach, describe, expect, it } from 'vitest'
import { InMemoryGuestAddressRepository } from '@/core/repositories/guest_addresses/in-memory/in_memory_guest_address_repository'
import { InMemoryHotelAddressRepository } from '@/core/repositories/hotel_addresses/in-memory/in_memory_hotel_address_repository'
import {
  InMemoryPartnerAddressRepository,
  type StoredPartnerAddressRow,
} from '@/core/repositories/partner_addresses/in-memory/in_memory_partner_address_repository'
import { CepFallbackService } from './cep_fallback_service'

const PAULISTA = {
  cep: '01310930',
  logradouro: 'Avenida Paulista',
  bairro: 'Bela Vista',
  cidade: 'São Paulo',
  estado: 'SP',
  cmun: '3550308',
}

/** Full stored address row, with owner data the fallback must never return. */
function make_row(
  overrides: Partial<StoredPartnerAddressRow> = {}
): StoredPartnerAddressRow {
  return {
    id: 'endereco-1',
    hotel_id: 'hotel-b',
    parceiro_id: 'parceiro-b-1',
    numero: '1578',
    complemento: 'Apto 91',
    pais: 'Brasil',
    estrangeiro: false,
    updated_at: new Date('2026-11-01T00:00:00.000Z'),
    ...PAULISTA,
    ...overrides,
  }
}

describe('CepFallbackService', () => {
  let guests: InMemoryGuestAddressRepository
  let partners: InMemoryPartnerAddressRepository
  let hotels: InMemoryHotelAddressRepository
  let service: CepFallbackService

  beforeEach(() => {
    guests = new InMemoryGuestAddressRepository()
    partners = new InMemoryPartnerAddressRepository()
    hotels = new InMemoryHotelAddressRepository()
    service = new CepFallbackService([guests, partners, hotels])
  })

  it('returns null when no table has the CEP', async () => {
    await expect(service.find_by_cep('00000000')).resolves.toBeNull()
  })

  it('asks every address table', async () => {
    await service.find_by_cep('01310930')

    expect(guests.cep_calls).toEqual(['01310930'])
    expect(partners.calls).toEqual(['01310930'])
    expect(hotels.calls).toEqual(['01310930'])
  })

  it('finds addresses from the guest, partner and hotel tables', async () => {
    await guests.create('hotel-a', 'hospede-1', {
      ...PAULISTA,
      cep: '11111111',
      numero_endereco: '10',
      complemento: null,
      pais_residencia: 'Brasil',
      estrangeiro: false,
    })
    partners.items.push(make_row({ cep: '22222222' }))
    hotels.items.push(make_row({ cep: '33333333' }))

    for (const cep of ['11111111', '22222222', '33333333']) {
      await expect(service.find_by_cep(cep)).resolves.toMatchObject({ cep })
    }
  })

  it('never returns owner data of another hotel: exactly the 6 address keys (CA06)', async () => {
    partners.items.push(make_row())

    const result = await service.find_by_cep('01310930')

    expect(result).toStrictEqual(PAULISTA)
    const serialized = JSON.stringify(result)
    for (const leaked of [
      'hotel-b',
      'parceiro-b-1',
      'endereco-1',
      '1578',
      'Apto 91',
    ]) {
      expect(serialized).not.toContain(leaked)
    }
  })

  it('returns the most recently updated address across tables', async () => {
    partners.items.push(
      make_row({
        logradouro: 'Av. Paulista (antigo)',
        updated_at: new Date('2025-01-01T00:00:00.000Z'),
      })
    )
    hotels.items.push(
      make_row({
        logradouro: 'Avenida Paulista',
        updated_at: new Date('2026-11-20T00:00:00.000Z'),
      })
    )

    const result = await service.find_by_cep('01310930')

    expect(result?.logradouro).toBe('Avenida Paulista')
  })

  it.each([
    ['without cmun', { cmun: null }],
    ['marked estrangeiro', { estrangeiro: true }],
    ['without cidade', { cidade: null }],
    ['without estado', { estado: null }],
  ])('ignores rows %s (CA07)', async (_case, overrides) => {
    partners.items.push(make_row(overrides))

    await expect(service.find_by_cep('01310930')).resolves.toBeNull()
  })
})

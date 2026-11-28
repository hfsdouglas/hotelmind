import { beforeEach, describe, expect, it } from 'vitest'
import { InMemoryGuestAddressRepository } from '@/core/repositories/guest_addresses/in-memory/in_memory_guest_address_repository'
import { InMemoryGuestRepository } from '@/core/repositories/guests/in-memory/in_memory_guest_repository'
import { LookupGuestByContactUseCase } from './lookup_guest_by_contact_use_case'

const HOTEL_A = 'hotel-a'
const HOTEL_B = 'hotel-b'

const address = {
  logradouro: 'Rua das Flores',
  numero_endereco: '10',
  complemento: null,
  bairro: 'Centro',
  cidade: 'São Paulo',
  estado: 'SP',
  cep: '01001000',
  pais_residencia: 'Brasil',
  estrangeiro: false,
  cmun: '3550308',
}

describe('LookupGuestByContactUseCase', () => {
  let repo: InMemoryGuestRepository
  let addresses: InMemoryGuestAddressRepository
  let sut: LookupGuestByContactUseCase

  beforeEach(() => {
    repo = new InMemoryGuestRepository()
    addresses = new InMemoryGuestAddressRepository()
    sut = new LookupGuestByContactUseCase(repo, addresses)
  })

  describe('by telefone', () => {
    it('returns the single matching guest with its address and ambiguous false', async () => {
      const maria = await repo.create(HOTEL_A, {
        nome_completo: 'Maria Silva',
        telefone: '11987654321',
      })
      await addresses.create(HOTEL_A, maria.id, address)

      const result = await sut.execute(HOTEL_A, { telefone: '11987654321' })

      expect(result.ambiguous).toBe(false)
      expect(result.guest?.id).toBe(maria.id)
      expect(result.guest?.nome_completo).toBe('Maria Silva')
      expect(result.guest?.endereco).toMatchObject({ cidade: 'São Paulo' })
    })

    it('normalizes a formatted phone before matching', async () => {
      const maria = await repo.create(HOTEL_A, {
        nome_completo: 'Maria Silva',
        telefone: '11987654321',
      })

      const result = await sut.execute(HOTEL_A, {
        telefone: '(11) 98765-4321',
      })

      expect(result).toMatchObject({ ambiguous: false })
      expect(result.guest?.id).toBe(maria.id)
    })

    it('returns endereco null for a matching guest without address', async () => {
      await repo.create(HOTEL_A, {
        nome_completo: 'Maria Silva',
        telefone: '11987654321',
      })

      const result = await sut.execute(HOTEL_A, { telefone: '11987654321' })

      expect(result.guest?.endereco).toBeNull()
    })

    it('returns guest null and ambiguous false when no guest matches', async () => {
      await repo.create(HOTEL_A, {
        nome_completo: 'Maria Silva',
        telefone: '11987654321',
      })

      const result = await sut.execute(HOTEL_A, { telefone: '11900000000' })

      expect(result).toEqual({ guest: null, ambiguous: false })
    })

    it('does not match a partial phone (exact match only)', async () => {
      await repo.create(HOTEL_A, {
        nome_completo: 'Maria Silva',
        telefone: '11987654321',
      })

      const result = await sut.execute(HOTEL_A, { telefone: '1198765432' })

      expect(result).toEqual({ guest: null, ambiguous: false })
    })

    it('returns guest null and ambiguous true when two or more guests share the phone', async () => {
      await repo.create(HOTEL_A, {
        nome_completo: 'Maria Silva',
        telefone: '11987654321',
      })
      await repo.create(HOTEL_A, {
        nome_completo: 'João Silva',
        telefone: '11987654321',
      })

      const result = await sut.execute(HOTEL_A, { telefone: '11987654321' })

      expect(result).toEqual({ guest: null, ambiguous: true })
    })
  })

  describe('by email', () => {
    it('matches the e-mail case-insensitively', async () => {
      const maria = await repo.create(HOTEL_A, {
        nome_completo: 'Maria Silva',
        email: 'Maria@Example.com',
      })

      const result = await sut.execute(HOTEL_A, {
        email: 'maria@EXAMPLE.com',
      })

      expect(result.ambiguous).toBe(false)
      expect(result.guest?.id).toBe(maria.id)
    })

    it('does not match a partial e-mail', async () => {
      await repo.create(HOTEL_A, {
        nome_completo: 'Maria Silva',
        email: 'maria@example.com',
      })

      const result = await sut.execute(HOTEL_A, { email: 'maria@example' })

      expect(result).toEqual({ guest: null, ambiguous: false })
    })

    it('returns ambiguous true when two guests share the e-mail', async () => {
      await repo.create(HOTEL_A, {
        nome_completo: 'Maria Silva',
        email: 'familia@example.com',
      })
      await repo.create(HOTEL_A, {
        nome_completo: 'João Silva',
        email: 'FAMILIA@example.com',
      })

      const result = await sut.execute(HOTEL_A, {
        email: 'familia@example.com',
      })

      expect(result).toEqual({ guest: null, ambiguous: true })
    })
  })

  describe('tenancy', () => {
    it('never returns a guest of another hotel with the same phone', async () => {
      await repo.create(HOTEL_B, {
        nome_completo: 'Maria Outro Hotel',
        telefone: '11987654321',
      })

      const result = await sut.execute(HOTEL_A, { telefone: '11987654321' })

      expect(result).toEqual({ guest: null, ambiguous: false })
    })

    it('never returns a guest of another hotel with the same e-mail', async () => {
      await repo.create(HOTEL_B, {
        nome_completo: 'Maria Outro Hotel',
        email: 'maria@example.com',
      })

      const result = await sut.execute(HOTEL_A, { email: 'maria@example.com' })

      expect(result).toEqual({ guest: null, ambiguous: false })
    })

    it('does not count another hotel guest towards ambiguity', async () => {
      const maria = await repo.create(HOTEL_A, {
        nome_completo: 'Maria Silva',
        telefone: '11987654321',
      })
      await repo.create(HOTEL_B, {
        nome_completo: 'Maria Outro Hotel',
        telefone: '11987654321',
      })

      const result = await sut.execute(HOTEL_A, { telefone: '11987654321' })

      expect(result.ambiguous).toBe(false)
      expect(result.guest?.id).toBe(maria.id)
    })
  })
})

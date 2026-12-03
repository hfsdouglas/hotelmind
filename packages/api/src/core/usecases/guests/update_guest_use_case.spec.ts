import { beforeEach, describe, expect, it } from 'vitest'
import {
  GuestDocumentConflictError,
  GuestNotFoundError,
  GuestValidationError,
} from '@/core/errors/guest_errors'
import { InMemoryGuestAddressRepository } from '@/core/repositories/guest_addresses/in-memory/in_memory_guest_address_repository'
import { InMemoryGuestRepository } from '@/core/repositories/guests/in-memory/in_memory_guest_repository'
import { UpdateGuestUseCase } from './update_guest_use_case'

const HOTEL_A = 'hotel-a'
const HOTEL_B = 'hotel-b'
const VALID_CPF = '52998224725'

const address = {
  logradouro: 'Rua das Flores',
  numero_endereco: '10',
  complemento: null,
  bairro: 'Centro',
  cidade: 'São Paulo',
  estado: 'SP',
  cep: '01001000',
  pais_residencia: 'Brasil',
}

describe('UpdateGuestUseCase', () => {
  let repo: InMemoryGuestRepository
  let addresses: InMemoryGuestAddressRepository
  let sut: UpdateGuestUseCase

  beforeEach(() => {
    repo = new InMemoryGuestRepository()
    addresses = new InMemoryGuestAddressRepository()
    sut = new UpdateGuestUseCase(repo, addresses)
  })

  it('replaces the guest data', async () => {
    const created = await repo.create(HOTEL_A, {
      nome_completo: 'Maria Silva',
      email: 'maria@example.com',
    })

    const updated = await sut.execute(HOTEL_A, created.id, {
      nome_completo: 'Maria Silva Santos',
      telefone: '11999990001',
    })

    expect(updated.nome_completo).toBe('Maria Silva Santos')
    expect(updated.telefone).toBe('11999990001')
    expect(updated.email).toBeNull()
  })

  it('throws GuestNotFoundError for a guest of another hotel and keeps it unchanged', async () => {
    const other = await repo.create(HOTEL_B, { nome_completo: 'Outro Hotel' })

    await expect(
      sut.execute(HOTEL_A, other.id, { nome_completo: 'Invasor' })
    ).rejects.toThrow(GuestNotFoundError)

    const stored = await repo.find_by_id(HOTEL_B, other.id)
    expect(stored?.nome_completo).toBe('Outro Hotel')
  })

  it('throws GuestNotFoundError for an unknown id', async () => {
    await expect(
      sut.execute(HOTEL_A, 'missing', { nome_completo: 'Ninguém' })
    ).rejects.toThrow('Hóspede não encontrado.')
  })

  it('rejects invalid data with GuestValidationError', async () => {
    const created = await repo.create(HOTEL_A, { nome_completo: 'Maria Silva' })

    await expect(
      sut.execute(HOTEL_A, created.id, {
        nome_completo: 'Maria Silva',
        email: 'maria@',
      })
    ).rejects.toThrow(GuestValidationError)
  })

  it('rejects a document owned by another guest of the same hotel', async () => {
    await repo.create(HOTEL_A, {
      nome_completo: 'Maria Silva',
      tipo_documento: 'cpf',
      numero_documento: VALID_CPF,
    })
    const ana = await repo.create(HOTEL_A, { nome_completo: 'Ana Souza' })

    await expect(
      sut.execute(HOTEL_A, ana.id, {
        nome_completo: 'Ana Souza',
        tipo_documento: 'cpf',
        numero_documento: '529.982.247-25',
      })
    ).rejects.toThrow(GuestDocumentConflictError)
  })

  it('accepts keeping its own document', async () => {
    const maria = await repo.create(HOTEL_A, {
      nome_completo: 'Maria Silva',
      tipo_documento: 'cpf',
      numero_documento: VALID_CPF,
    })

    const updated = await sut.execute(HOTEL_A, maria.id, {
      nome_completo: 'Maria Silva Santos',
      tipo_documento: 'cpf',
      numero_documento: VALID_CPF,
    })

    expect(updated.nome_completo).toBe('Maria Silva Santos')
  })

  it('accepts a document that only exists in another hotel', async () => {
    await repo.create(HOTEL_B, {
      nome_completo: 'Maria Outro Hotel',
      tipo_documento: 'cpf',
      numero_documento: VALID_CPF,
    })
    const ana = await repo.create(HOTEL_A, { nome_completo: 'Ana Souza' })

    const updated = await sut.execute(HOTEL_A, ana.id, {
      nome_completo: 'Ana Souza',
      tipo_documento: 'cpf',
      numero_documento: VALID_CPF,
    })

    expect(updated.numero_documento).toBe(VALID_CPF)
  })

  it('creates the address when the guest had none', async () => {
    const created = await repo.create(HOTEL_A, { nome_completo: 'Maria Silva' })

    const updated = await sut.execute(HOTEL_A, created.id, {
      nome_completo: 'Maria Silva',
      endereco: address,
    })

    expect(updated.endereco).toMatchObject(address)
  })

  it('updates the existing address', async () => {
    const created = await repo.create(HOTEL_A, { nome_completo: 'Maria Silva' })
    await addresses.create(HOTEL_A, created.id, {
      ...address,
      estrangeiro: false,
      cmun: null,
    })

    const updated = await sut.execute(HOTEL_A, created.id, {
      nome_completo: 'Maria Silva',
      endereco: { ...address, cidade: 'Campinas' },
    })

    expect(updated.endereco?.cidade).toBe('Campinas')
    expect(addresses.items).toHaveLength(1)
    const stored = await addresses.find_by_guest_id(HOTEL_A, created.id)
    expect(stored?.cidade).toBe('Campinas')
  })

  it('removes the address when endereco is null', async () => {
    const created = await repo.create(HOTEL_A, { nome_completo: 'Maria Silva' })
    await addresses.create(HOTEL_A, created.id, {
      ...address,
      estrangeiro: false,
      cmun: null,
    })

    const updated = await sut.execute(HOTEL_A, created.id, {
      nome_completo: 'Maria Silva',
      endereco: null,
    })

    expect(updated.endereco).toBeNull()
    expect(await addresses.find_by_guest_id(HOTEL_A, created.id)).toBeNull()
  })
})

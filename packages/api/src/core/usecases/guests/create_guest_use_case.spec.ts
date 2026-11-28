import { beforeEach, describe, expect, it } from 'vitest'
import {
  GuestDocumentConflictError,
  GuestValidationError,
} from '@/core/errors/guest_errors'
import { InMemoryGuestAddressRepository } from '@/core/repositories/guest_addresses/in-memory/in_memory_guest_address_repository'
import { InMemoryGuestRepository } from '@/core/repositories/guests/in-memory/in_memory_guest_repository'
import { CreateGuestUseCase } from './create_guest_use_case'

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

describe('CreateGuestUseCase', () => {
  let repo: InMemoryGuestRepository
  let addresses: InMemoryGuestAddressRepository
  let sut: CreateGuestUseCase

  beforeEach(() => {
    repo = new InMemoryGuestRepository()
    addresses = new InMemoryGuestAddressRepository()
    sut = new CreateGuestUseCase(repo, addresses)
  })

  it('creates a guest scoped to the given hotel', async () => {
    const guest = await sut.execute(HOTEL_A, { nome_completo: 'Maria Silva' })

    expect(guest.id).toEqual(expect.any(String))
    expect(guest.nome_completo).toBe('Maria Silva')
    expect(await repo.find_by_id(HOTEL_A, guest.id)).not.toBeNull()
    expect(await repo.find_by_id(HOTEL_B, guest.id)).toBeNull()
  })

  it('creates the address when informed', async () => {
    const guest = await sut.execute(HOTEL_A, {
      nome_completo: 'Maria Silva',
      endereco: address,
    })

    expect(guest.endereco).toMatchObject(address)
    expect(await addresses.find_by_guest_id(HOTEL_A, guest.id)).toMatchObject(
      address
    )
    expect(await addresses.find_by_guest_id(HOTEL_B, guest.id)).toBeNull()
  })

  it('leaves endereco null when not informed', async () => {
    const guest = await sut.execute(HOTEL_A, { nome_completo: 'Maria Silva' })

    expect(guest.endereco).toBeNull()
    expect(addresses.items).toHaveLength(0)
  })

  it('stores the CPF with digits only', async () => {
    const guest = await sut.execute(HOTEL_A, {
      nome_completo: 'Maria Silva',
      tipo_documento: 'cpf',
      numero_documento: '529.982.247-25',
    })

    expect(guest.numero_documento).toBe(VALID_CPF)
  })

  it('rejects invalid data with GuestValidationError and creates nothing', async () => {
    await expect(
      sut.execute(HOTEL_A, {
        nome_completo: 'Maria Silva',
        tipo_documento: 'cpf',
        numero_documento: '52998224726',
      })
    ).rejects.toThrow(GuestValidationError)

    const { meta } = await repo.list(HOTEL_A, { pagina: 1, limite: 50 })
    expect(meta.total).toBe(0)
  })

  it('rejects a document already registered in the same hotel', async () => {
    await repo.create(HOTEL_A, {
      nome_completo: 'Maria Silva',
      tipo_documento: 'cpf',
      numero_documento: VALID_CPF,
    })

    await expect(
      sut.execute(HOTEL_A, {
        nome_completo: 'Outra Maria',
        tipo_documento: 'cpf',
        numero_documento: '529.982.247-25',
      })
    ).rejects.toThrow(GuestDocumentConflictError)
  })

  it('uses the pt-BR conflict message', async () => {
    await repo.create(HOTEL_A, {
      nome_completo: 'Ana Souza',
      tipo_documento: 'passaporte',
      numero_documento: 'AB123456',
    })

    await expect(
      sut.execute(HOTEL_A, {
        nome_completo: 'Ana Duplicada',
        tipo_documento: 'passaporte',
        numero_documento: 'AB123456',
      })
    ).rejects.toThrow('Já existe hóspede com este documento.')
  })

  it('allows the same document number with a different document type', async () => {
    await repo.create(HOTEL_A, {
      nome_completo: 'Ana Souza',
      tipo_documento: 'rg',
      numero_documento: '123456',
    })

    const guest = await sut.execute(HOTEL_A, {
      nome_completo: 'Bruno Lima',
      tipo_documento: 'outro',
      numero_documento: '123456',
    })

    expect(guest.nome_completo).toBe('Bruno Lima')
  })

  it('allows the same document in another hotel', async () => {
    await repo.create(HOTEL_B, {
      nome_completo: 'Maria Outro Hotel',
      tipo_documento: 'cpf',
      numero_documento: VALID_CPF,
    })

    const guest = await sut.execute(HOTEL_A, {
      nome_completo: 'Maria Silva',
      tipo_documento: 'cpf',
      numero_documento: VALID_CPF,
    })

    expect(guest.numero_documento).toBe(VALID_CPF)
  })

  it('allows several guests without document in the same hotel', async () => {
    await sut.execute(HOTEL_A, { nome_completo: 'Sem Documento Um' })
    await sut.execute(HOTEL_A, { nome_completo: 'Sem Documento Dois' })

    const { meta } = await repo.list(HOTEL_A, { pagina: 1, limite: 50 })
    expect(meta.total).toBe(2)
  })
})

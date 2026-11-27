import { beforeEach, describe, expect, it } from 'vitest'
import { GuestNotFoundError } from '@/core/errors/guest_errors'
import { InMemoryGuestRepository } from '@/core/repositories/guests/in-memory/in_memory_guest_repository'
import { GetGuestUseCase } from './get_guest_use_case'

const HOTEL_A = 'hotel-a'
const HOTEL_B = 'hotel-b'

const address = {
  logradouro: 'Rua das Flores',
  numero_endereco: '10',
  complemento: 'Apto 2',
  bairro: 'Centro',
  cidade: 'São Paulo',
  estado: 'SP',
  cep: '01001000',
  pais_residencia: 'Brasil',
}

describe('GetGuestUseCase', () => {
  let repo: InMemoryGuestRepository
  let sut: GetGuestUseCase

  beforeEach(() => {
    repo = new InMemoryGuestRepository()
    sut = new GetGuestUseCase(repo)
  })

  it('returns the guest of the hotel with its address', async () => {
    const created = await repo.create(HOTEL_A, {
      nome_completo: 'Maria Silva',
      endereco: address,
    })

    const guest = await sut.execute(HOTEL_A, created.id)

    expect(guest.id).toBe(created.id)
    expect(guest.nome_completo).toBe('Maria Silva')
    expect(guest.endereco).toMatchObject(address)
  })

  it('returns endereco null when the guest has no address', async () => {
    const created = await repo.create(HOTEL_A, { nome_completo: 'Ana Souza' })

    const guest = await sut.execute(HOTEL_A, created.id)

    expect(guest.endereco).toBeNull()
  })

  it('throws GuestNotFoundError for a guest of another hotel', async () => {
    const other = await repo.create(HOTEL_B, { nome_completo: 'Outro Hotel' })

    await expect(sut.execute(HOTEL_A, other.id)).rejects.toThrow(
      GuestNotFoundError
    )
  })

  it('throws GuestNotFoundError with the pt-BR message for an unknown id', async () => {
    await expect(sut.execute(HOTEL_A, 'missing')).rejects.toThrow(
      'Hóspede não encontrado.'
    )
  })
})

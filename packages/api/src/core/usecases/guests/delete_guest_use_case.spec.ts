import { beforeEach, describe, expect, it } from 'vitest'
import {
  GuestLinkedToReservationsError,
  GuestNotFoundError,
} from '@/core/errors/guest_errors'
import { InMemoryGuestRepository } from '@/core/repositories/guests/in-memory/in_memory_guest_repository'
import { DeleteGuestUseCase } from './delete_guest_use_case'

const HOTEL_A = 'hotel-a'
const HOTEL_B = 'hotel-b'

describe('DeleteGuestUseCase', () => {
  let repo: InMemoryGuestRepository
  let sut: DeleteGuestUseCase

  beforeEach(() => {
    repo = new InMemoryGuestRepository()
    sut = new DeleteGuestUseCase(repo)
  })

  it('deletes a guest without reservation links, address included', async () => {
    const guest = await repo.create(HOTEL_A, {
      nome_completo: 'Maria Silva',
      endereco: {
        logradouro: 'Rua das Flores',
        numero_endereco: '10',
        complemento: null,
        bairro: 'Centro',
        cidade: 'São Paulo',
        estado: 'SP',
        cep: '01001-000',
        pais_residencia: 'Brasil',
      },
    })

    await sut.execute(HOTEL_A, guest.id)

    expect(await repo.find_by_id(HOTEL_A, guest.id)).toBeNull()
  })

  it('throws GuestLinkedToReservationsError with the link count and keeps the guest', async () => {
    const guest = await repo.create(HOTEL_A, { nome_completo: 'Maria Silva' })
    repo.set_reservation_links(guest.id, 2)

    await expect(sut.execute(HOTEL_A, guest.id)).rejects.toThrow(
      GuestLinkedToReservationsError
    )
    await expect(sut.execute(HOTEL_A, guest.id)).rejects.toThrow(
      'Hóspede vinculado a 2 reserva(s); não pode ser excluído.'
    )
    expect(await repo.find_by_id(HOTEL_A, guest.id)).not.toBeNull()
  })

  it('throws GuestNotFoundError for a guest of another hotel and keeps it', async () => {
    const other = await repo.create(HOTEL_B, { nome_completo: 'Outro Hotel' })

    await expect(sut.execute(HOTEL_A, other.id)).rejects.toThrow(
      GuestNotFoundError
    )
    expect(await repo.find_by_id(HOTEL_B, other.id)).not.toBeNull()
  })

  it('throws GuestNotFoundError for an unknown id', async () => {
    await expect(sut.execute(HOTEL_A, 'missing')).rejects.toThrow(
      'Hóspede não encontrado.'
    )
  })
})

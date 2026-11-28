import { beforeEach, describe, expect, it } from 'vitest'
import {
  GuestLinkedToQuotesError,
  GuestLinkedToReservationsError,
  GuestNotFoundError,
} from '@/core/errors/guest_errors'
import { InMemoryGuestAddressRepository } from '@/core/repositories/guest_addresses/in-memory/in_memory_guest_address_repository'
import { InMemoryGuestRepository } from '@/core/repositories/guests/in-memory/in_memory_guest_repository'
import { DeleteGuestUseCase } from './delete_guest_use_case'

const HOTEL_A = 'hotel-a'
const HOTEL_B = 'hotel-b'

describe('DeleteGuestUseCase', () => {
  let repo: InMemoryGuestRepository
  let addresses: InMemoryGuestAddressRepository
  let sut: DeleteGuestUseCase

  beforeEach(() => {
    repo = new InMemoryGuestRepository()
    addresses = new InMemoryGuestAddressRepository()
    sut = new DeleteGuestUseCase(repo, addresses)
  })

  it('deletes a guest without reservation links, address included', async () => {
    const guest = await repo.create(HOTEL_A, { nome_completo: 'Maria Silva' })
    await addresses.create(HOTEL_A, guest.id, {
      logradouro: 'Rua das Flores',
      numero_endereco: '10',
      complemento: null,
      bairro: 'Centro',
      cidade: 'São Paulo',
      estado: 'SP',
      cep: '01001000',
      pais_residencia: 'Brasil',
      estrangeiro: false,
      cmun: null,
    })

    await sut.execute(HOTEL_A, guest.id)

    expect(await repo.find_by_id(HOTEL_A, guest.id)).toBeNull()
    expect(await addresses.find_by_guest_id(HOTEL_A, guest.id)).toBeNull()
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

  describe('quote links (RF14)', () => {
    it('throws GuestLinkedToQuotesError with the quote count and keeps the guest', async () => {
      const guest = await repo.create(HOTEL_A, { nome_completo: 'Maria Silva' })
      repo.set_quote_links(guest.id, 2)

      await expect(sut.execute(HOTEL_A, guest.id)).rejects.toThrow(
        GuestLinkedToQuotesError
      )
      await expect(sut.execute(HOTEL_A, guest.id)).rejects.toThrow(
        'Hóspede vinculado a 2 orçamento(s); não pode ser excluído.'
      )
      expect(await repo.find_by_id(HOTEL_A, guest.id)).not.toBeNull()
    })

    it('checks reservation links before quote links', async () => {
      const guest = await repo.create(HOTEL_A, { nome_completo: 'Maria Silva' })
      repo.set_reservation_links(guest.id, 1)
      repo.set_quote_links(guest.id, 3)

      await expect(sut.execute(HOTEL_A, guest.id)).rejects.toThrow(
        GuestLinkedToReservationsError
      )
    })

    it('deletes a guest whose quote link count is zero', async () => {
      const guest = await repo.create(HOTEL_A, { nome_completo: 'Maria Silva' })
      repo.set_quote_links(guest.id, 0)

      await sut.execute(HOTEL_A, guest.id)

      expect(await repo.find_by_id(HOTEL_A, guest.id)).toBeNull()
    })

    it('throws GuestNotFoundError for a linked guest of another hotel and keeps it', async () => {
      const other = await repo.create(HOTEL_B, { nome_completo: 'Outro Hotel' })
      repo.set_quote_links(other.id, 2)

      await expect(sut.execute(HOTEL_A, other.id)).rejects.toThrow(
        GuestNotFoundError
      )
      expect(await repo.find_by_id(HOTEL_B, other.id)).not.toBeNull()
    })
  })
})

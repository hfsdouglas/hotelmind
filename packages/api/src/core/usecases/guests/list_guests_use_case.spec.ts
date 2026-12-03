import { beforeEach, describe, expect, it } from 'vitest'
import { InMemoryGuestAddressRepository } from '@/core/repositories/guest_addresses/in-memory/in_memory_guest_address_repository'
import { InMemoryGuestRepository } from '@/core/repositories/guests/in-memory/in_memory_guest_repository'
import { ListGuestsUseCase } from './list_guests_use_case'

const HOTEL_A = 'hotel-a'
const HOTEL_B = 'hotel-b'

describe('ListGuestsUseCase', () => {
  let repo: InMemoryGuestRepository
  let addresses: InMemoryGuestAddressRepository
  let sut: ListGuestsUseCase

  beforeEach(async () => {
    repo = new InMemoryGuestRepository()
    addresses = new InMemoryGuestAddressRepository()
    sut = new ListGuestsUseCase(repo, addresses)

    await repo.create(HOTEL_A, {
      nome_completo: 'Maria Silva',
      tipo_documento: 'cpf',
      numero_documento: '52998224725',
      email: 'maria@example.com',
      telefone: '11999990001',
    })
    await repo.create(HOTEL_A, {
      nome_completo: 'Ana Souza',
      tipo_documento: 'passaporte',
      numero_documento: 'AB123456',
      email: 'ana@example.com',
      telefone: '21988887777',
    })
    await repo.create(HOTEL_A, { nome_completo: 'Carlos Pereira' })
    await repo.create(HOTEL_B, {
      nome_completo: 'Maria Outro Hotel',
      tipo_documento: 'cpf',
      numero_documento: '52998224725',
      email: 'maria@outro.com',
    })
  })

  it('returns only the guests of the given hotel', async () => {
    const result = await sut.execute(HOTEL_A, { pagina: 1, limite: 50 })

    expect(result.data).toHaveLength(3)
    expect(result.data.map(g => g.nome_completo)).not.toContain(
      'Maria Outro Hotel'
    )
  })

  it('never returns another hotel guest through the search', async () => {
    const result = await sut.execute(HOTEL_A, {
      pagina: 1,
      limite: 50,
      busca: 'outro hotel',
    })

    expect(result.data).toEqual([])
    expect(result.meta.total).toBe(0)
  })

  it('attaches each guest address and null for guests without one', async () => {
    const { data: before } = await sut.execute(HOTEL_A, {
      pagina: 1,
      limite: 50,
    })
    const maria = before.find(g => g.nome_completo === 'Maria Silva')
    await addresses.create(HOTEL_A, maria?.id ?? '', {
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
    })

    const { data } = await sut.execute(HOTEL_A, { pagina: 1, limite: 50 })

    expect(
      data.find(g => g.nome_completo === 'Maria Silva')?.endereco
    ).toMatchObject({ cidade: 'São Paulo', cmun: '3550308' })
    expect(data.find(g => g.nome_completo === 'Ana Souza')?.endereco).toBeNull()
  })

  it('returns an empty page for a hotel without guests', async () => {
    const result = await sut.execute('hotel-empty', { pagina: 1, limite: 50 })

    expect(result.data).toEqual([])
    expect(result.meta).toEqual({
      pagina: 1,
      limite: 50,
      total: 0,
      ultima_pagina: 1,
    })
  })

  it('paginates and reports the meta of the root contract', async () => {
    const result = await sut.execute(HOTEL_A, { pagina: 2, limite: 2 })

    expect(result.data).toHaveLength(1)
    expect(result.meta).toEqual({
      pagina: 2,
      limite: 2,
      total: 3,
      ultima_pagina: 2,
    })
  })

  it('sorts by nome_completo ascending by default', async () => {
    const result = await sut.execute(HOTEL_A, { pagina: 1, limite: 50 })

    expect(result.data.map(g => g.nome_completo)).toEqual([
      'Ana Souza',
      'Carlos Pereira',
      'Maria Silva',
    ])
  })

  it('sorts by nome_completo descending when requested', async () => {
    const result = await sut.execute(HOTEL_A, {
      pagina: 1,
      limite: 50,
      ordenar_por: 'nome_completo',
      direcao: 'desc',
    })

    expect(result.data.map(g => g.nome_completo)).toEqual([
      'Maria Silva',
      'Carlos Pereira',
      'Ana Souza',
    ])
  })

  it('sorts by numero_documento', async () => {
    const result = await sut.execute(HOTEL_A, {
      pagina: 1,
      limite: 50,
      busca: 'example.com',
      ordenar_por: 'numero_documento',
      direcao: 'asc',
    })

    expect(result.data.map(g => g.numero_documento)).toEqual([
      '52998224725',
      'AB123456',
    ])
  })

  it.each([
    ['nome_completo', 'MARIA', 'Maria Silva'],
    ['numero_documento', 'ab1234', 'Ana Souza'],
    ['email', 'ANA@EXAMPLE', 'Ana Souza'],
    ['telefone', '99990001', 'Maria Silva'],
  ])('searches case-insensitively by %s', async (_field, busca, expected) => {
    const result = await sut.execute(HOTEL_A, { pagina: 1, limite: 50, busca })

    expect(result.data.map(g => g.nome_completo)).toEqual([expected])
    expect(result.meta.total).toBe(1)
  })

  describe('formatted terms (digits-only match)', () => {
    it('finds a CPF stored as digits when searching the formatted CPF', async () => {
      const result = await sut.execute(HOTEL_A, {
        pagina: 1,
        limite: 50,
        busca: '529.982.247-25',
      })

      expect(result.data.map(g => g.nome_completo)).toEqual(['Maria Silva'])
      expect(result.meta.total).toBe(1)
    })

    it('finds a phone stored as digits when searching the formatted phone', async () => {
      const result = await sut.execute(HOTEL_A, {
        pagina: 1,
        limite: 50,
        busca: '(11) 99999-0001',
      })

      expect(result.data.map(g => g.nome_completo)).toEqual(['Maria Silva'])
    })

    it('finds a phone by a formatted partial term', async () => {
      const result = await sut.execute(HOTEL_A, {
        pagina: 1,
        limite: 50,
        busca: '98888-7777',
      })

      expect(result.data.map(g => g.nome_completo)).toEqual(['Ana Souza'])
    })

    it('never returns another hotel guest with the same formatted CPF', async () => {
      const result = await sut.execute(HOTEL_A, {
        pagina: 1,
        limite: 50,
        busca: '529.982.247-25',
      })

      expect(result.data.map(g => g.nome_completo)).not.toContain(
        'Maria Outro Hotel'
      )
    })

    it('keeps matching text terms without digits as before', async () => {
      const result = await sut.execute(HOTEL_A, {
        pagina: 1,
        limite: 50,
        busca: 'souza',
      })

      expect(result.data.map(g => g.nome_completo)).toEqual(['Ana Souza'])
    })
  })
})

import { beforeEach, describe, expect, it } from 'vitest'
import { InMemoryGroupRepository } from '@/core/repositories/groups/in-memory/in_memory_group_repository'
import { ListGroupsUseCase } from './list_groups_use_case'

const HOTEL_A = 'hotel-a'
const HOTEL_B = 'hotel-b'

describe('ListGroupsUseCase', () => {
  let repo: InMemoryGroupRepository
  let sut: ListGroupsUseCase

  beforeEach(async () => {
    repo = new InMemoryGroupRepository()
    sut = new ListGroupsUseCase(repo)

    await repo.create({ hotel_id: HOTEL_A, grupo: 'Recepcionista' })
    await repo.create({ hotel_id: HOTEL_A, grupo: 'Gerente' })
    await repo.create({ hotel_id: HOTEL_B, grupo: 'Limpeza' })
  })

  it('returns only groups for the given hotelId', async () => {
    const result = await sut.execute(HOTEL_A, { pagina: 1, limite: 50 })
    expect(result.data).toHaveLength(2)
    expect(result.data.every(g => g.hotel_id === HOTEL_A)).toBe(true)
  })

  it('respects pagination limits', async () => {
    const result = await sut.execute(HOTEL_A, { pagina: 1, limite: 1 })
    expect(result.data).toHaveLength(1)
    expect(result.meta.total).toBe(2)
    expect(result.meta.ultima_pagina).toBe(2)
  })

  it('filters by busca', async () => {
    const result = await sut.execute(HOTEL_A, {
      pagina: 1,
      limite: 50,
      busca: 'recep',
    })
    expect(result.data).toHaveLength(1)
    expect(result.data[0].grupo).toBe('Recepcionista')
  })

  it('returns empty list for unknown hotel', async () => {
    const result = await sut.execute('hotel-unknown', { pagina: 1, limite: 50 })
    expect(result.data).toHaveLength(0)
    expect(result.meta.total).toBe(0)
  })

  it('lists only own hotel groups, each carrying its master', async () => {
    await repo.create({ hotel_id: HOTEL_A, grupo: 'Admin', master: 'S' })
    await repo.create({ hotel_id: HOTEL_B, grupo: 'Admin B', master: 'S' })
    const result = await sut.execute(HOTEL_A, { pagina: 1, limite: 50 })
    expect(result.data).toHaveLength(3)
    expect(result.data.every(g => g.hotel_id === HOTEL_A)).toBe(true)
    expect(result.data.find(g => g.grupo === 'Admin')?.master).toBe('S')
    expect(result.data.find(g => g.grupo === 'Gerente')?.master).toBe('N')
  })
})

describe('ListGroupsUseCase - política de desconto (spec 042)', () => {
  it('returns discount_limit and unlimited_discount_allowed of own hotel groups only', async () => {
    const repo = new InMemoryGroupRepository()
    const sut = new ListGroupsUseCase(repo)
    await repo.create({
      hotel_id: HOTEL_A,
      grupo: 'Vendas',
      discount_limit: 15,
      unlimited_discount_allowed: true,
    })
    await repo.create({
      hotel_id: HOTEL_B,
      grupo: 'Vendas B',
      discount_limit: 99,
    })

    const result = await sut.execute(HOTEL_A, { pagina: 1, limite: 50 })

    expect(result.data).toHaveLength(1)
    expect(result.data[0].discount_limit).toBe(15)
    expect(result.data[0].unlimited_discount_allowed).toBe(true)
  })
})

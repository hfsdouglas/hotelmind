import { beforeEach, describe, expect, it } from 'vitest'
import { GrupoNotFoundError } from '@/core/errors/grupo_not_found_error'
import { InMemoryGroupRepository } from '@/core/repositories/groups/in-memory/in_memory_group_repository'
import { GetGroupUseCase } from './get_group_use_case'

const HOTEL_ID = 'hotel-001'

describe('GetGroupUseCase', () => {
  let repo: InMemoryGroupRepository
  let sut: GetGroupUseCase

  beforeEach(() => {
    repo = new InMemoryGroupRepository()
    sut = new GetGroupUseCase(repo)
  })

  it('returns the group by id and hotelId', async () => {
    const group = await repo.create({
      hotel_id: HOTEL_ID,
      grupo: 'Recepcionista',
    })
    const result = await sut.execute(group.id, HOTEL_ID)
    expect(result.id).toBe(group.id)
    expect(result.grupo).toBe('Recepcionista')
  })

  it('throws GrupoNotFoundError when group does not exist', async () => {
    await expect(sut.execute('non-existent', HOTEL_ID)).rejects.toThrow(
      GrupoNotFoundError
    )
  })

  it('throws GrupoNotFoundError when hotelId does not match', async () => {
    const group = await repo.create({ hotel_id: HOTEL_ID, grupo: 'G1' })
    await expect(sut.execute(group.id, 'other-hotel')).rejects.toThrow(
      GrupoNotFoundError
    )
  })

  it('returns the stored master', async () => {
    const group = await repo.create({
      hotel_id: HOTEL_ID,
      grupo: 'G1',
      master: 'S',
    })
    const result = await sut.execute(group.id, HOTEL_ID)
    expect(result.master).toBe('S')
  })
})

describe('GetGroupUseCase - política de desconto (spec 042)', () => {
  it('returns the stored discount_limit and unlimited_discount_allowed', async () => {
    const repo = new InMemoryGroupRepository()
    const sut = new GetGroupUseCase(repo)
    const group = await repo.create({
      hotel_id: HOTEL_ID,
      grupo: 'G1',
      discount_limit: 12.5,
      unlimited_discount_allowed: true,
    })
    const result = await sut.execute(group.id, HOTEL_ID)
    expect(result.discount_limit).toBe(12.5)
    expect(result.unlimited_discount_allowed).toBe(true)
  })

  it('does not return the group of another hotel', async () => {
    const repo = new InMemoryGroupRepository()
    const sut = new GetGroupUseCase(repo)
    const group = await repo.create({
      hotel_id: 'hotel-b',
      grupo: 'B1',
      discount_limit: 50,
    })
    await expect(sut.execute(group.id, HOTEL_ID)).rejects.toThrow(
      GrupoNotFoundError
    )
  })
})

import { beforeEach, describe, expect, it } from 'vitest'
import { GrupoLinkedUsersError } from '@/core/errors/grupo_conflict_error'
import { GrupoNotFoundError } from '@/core/errors/grupo_not_found_error'
import { InMemoryGroupRepository } from '@/core/repositories/groups/in-memory/in_memory_group_repository'
import { DeleteGroupUseCase } from './delete_group_use_case'

describe('DeleteGroupUseCase', () => {
  let repo: InMemoryGroupRepository
  let sut: DeleteGroupUseCase

  beforeEach(() => {
    repo = new InMemoryGroupRepository()
    sut = new DeleteGroupUseCase(repo)
  })

  it('deletes a grupo when no linked users', async () => {
    const g = await repo.create({ hotel_id: 'h1', grupo: 'G1' })
    await sut.execute(g.id, 'h1')
    expect(await repo.findById(g.id, 'h1')).toBeNull()
  })

  it('throws GrupoNotFoundError when grupo does not exist', async () => {
    await expect(sut.execute('missing', 'h1')).rejects.toThrow(
      GrupoNotFoundError
    )
  })

  it('throws GrupoLinkedUsersError when grupo has linked users', async () => {
    const g = await repo.create({ hotel_id: 'h1', grupo: 'G1' })
    repo.setLinkedUsers(g.id, true)
    await expect(sut.execute(g.id, 'h1')).rejects.toThrow(GrupoLinkedUsersError)
  })
})

describe('DeleteGroupUseCase - regression with discount policy (spec 042)', () => {
  it('still throws GrupoLinkedUsersError for a group with discount policy and linked users', async () => {
    const repo = new InMemoryGroupRepository()
    const sut = new DeleteGroupUseCase(repo)
    const g = await repo.create({
      hotel_id: 'h1',
      grupo: 'Vendas',
      discount_limit: 10,
      unlimited_discount_allowed: true,
    })
    repo.setLinkedUsers(g.id, true)
    await expect(sut.execute(g.id, 'h1')).rejects.toThrow(GrupoLinkedUsersError)
  })
})

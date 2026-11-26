import { beforeEach, describe, expect, it } from 'vitest'
import { InMemoryGroupRepository } from '@/core/repositories/groups/in-memory/in_memory_group_repository'
import { CreateGroupUseCase } from './create_group_use_case'

describe('CreateGroupUseCase', () => {
  let repo: InMemoryGroupRepository
  let sut: CreateGroupUseCase

  beforeEach(() => {
    repo = new InMemoryGroupRepository()
    sut = new CreateGroupUseCase(repo)
  })

  it('creates a grupo', async () => {
    const g = await sut.execute({ hotel_id: 'h1', grupo: 'Recepcionista' })
    expect(g.grupo).toBe('Recepcionista')
    expect(g.hotel_id).toBe('h1')
    expect(g.status).toBe('S')
  })

  it('creates a grupo with descricao and custom status', async () => {
    const g = await sut.execute({
      hotel_id: 'h1',
      grupo: 'G2',
      descricao: 'desc',
      status: 'N',
    })
    expect(g.descricao).toBe('desc')
    expect(g.status).toBe('N')
  })

  it('defaults master to N when omitted', async () => {
    const g = await sut.execute({ hotel_id: 'h1', grupo: 'G3' })
    expect(g.master).toBe('N')
  })

  it('creates a grupo with master S', async () => {
    const g = await sut.execute({ hotel_id: 'h1', grupo: 'G4', master: 'S' })
    expect(g.master).toBe('S')
  })

  it('creates the grupo under the given hotel', async () => {
    const g = await sut.execute({ hotel_id: 'h2', grupo: 'G5', master: 'S' })
    expect(g.hotel_id).toBe('h2')
  })
})

describe('CreateGroupUseCase - política de desconto (spec 042)', () => {
  let repo: InMemoryGroupRepository
  let sut: CreateGroupUseCase

  beforeEach(() => {
    repo = new InMemoryGroupRepository()
    sut = new CreateGroupUseCase(repo)
  })

  it('defaults discount_limit to 0 and unlimited_discount_allowed to false', async () => {
    const g = await sut.execute({ hotel_id: 'h1', grupo: 'Padrao' })
    expect(g.discount_limit).toBe(0)
    expect(g.unlimited_discount_allowed).toBe(false)
  })

  it('persists discount_limit and unlimited_discount_allowed', async () => {
    const g = await sut.execute({
      hotel_id: 'h1',
      grupo: 'Vendas',
      discount_limit: 15,
      unlimited_discount_allowed: true,
    })
    const stored = await repo.findById(g.id, 'h1')
    expect(stored?.discount_limit).toBe(15)
    expect(stored?.unlimited_discount_allowed).toBe(true)
  })

  it('does not expose the group of hotel A to hotel B', async () => {
    const g = await sut.execute({
      hotel_id: 'hotel-a',
      grupo: 'Vendas',
      discount_limit: 15,
    })
    expect(await repo.findById(g.id, 'hotel-b')).toBeNull()
  })
})

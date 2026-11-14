import { beforeEach, describe, expect, it } from 'vitest'
import { InMemoryGroupRepository } from '@/core/repositories/groups/in-memory/in_memory_group_repository'
import { ResolveUserFuncaoUseCase } from '@/core/usecases/auth/resolve_user_funcao_use_case'

const HOTEL_ID = 'hotel-001'

describe('ResolveUserFuncaoUseCase', () => {
  let group_repo: InMemoryGroupRepository
  let use_case: ResolveUserFuncaoUseCase

  beforeEach(() => {
    group_repo = new InMemoryGroupRepository()
    use_case = new ResolveUserFuncaoUseCase(group_repo)
  })

  async function seed(hotel_id: string, nome: string, status = 'S') {
    const created = await group_repo.create({ hotel_id, grupo: nome, status })
    return created
  }

  it('returns null when the user has no groups', async () => {
    expect(await use_case.execute(HOTEL_ID, null)).toBeNull()
    expect(await use_case.execute(HOTEL_ID, '')).toBeNull()
  })

  it('joins the names of the user groups', async () => {
    const recepcao = await seed(HOTEL_ID, 'Recepção')
    const gerencia = await seed(HOTEL_ID, 'Gerência')

    expect(
      await use_case.execute(HOTEL_ID, `${recepcao.id}, ${gerencia.id}`)
    ).toBe('Recepção, Gerência')
  })

  it('ignores groups from another hotel (tenant isolation)', async () => {
    const outro = await seed('hotel-002', 'Outro hotel')
    const meu = await seed(HOTEL_ID, 'Recepção')

    expect(await use_case.execute(HOTEL_ID, `${outro.id},${meu.id}`)).toBe(
      'Recepção'
    )
  })

  it('returns null when no group is found', async () => {
    expect(await use_case.execute(HOTEL_ID, 'inexistente')).toBeNull()
  })
})

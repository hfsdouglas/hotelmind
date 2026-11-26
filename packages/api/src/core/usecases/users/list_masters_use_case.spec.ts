import { beforeEach, describe, expect, it } from 'vitest'
import { User } from '@/core/entities/user'
import { InMemoryGroupRepository } from '@/core/repositories/groups/in-memory/in_memory_group_repository'
import { InMemoryUserRepository } from '@/core/repositories/users/in-memory/in_memory_user_repository'
import { ListMastersUseCase } from './list_masters_use_case'

const HOTEL_A = 'hotel-a'
const HOTEL_B = 'hotel-b'

describe('ListMastersUseCase', () => {
  let user_repo: InMemoryUserRepository
  let group_repo: InMemoryGroupRepository
  let use_case: ListMastersUseCase

  function seed_user(
    hotel_id: string,
    nome_completo: string,
    grupos_ids: string | null
  ) {
    const user = new User({
      id: crypto.randomUUID(),
      hotel_id,
      nome_completo,
      email: `${crypto.randomUUID()}@teste.com`,
      senha: 'hash-secreto',
      nascimento: new Date('1990-01-01'),
      genero: 'Masculino',
      celular: '11999999999',
      cpf: '00000000000',
      grupos_ids,
    })
    user_repo.seed(user)
    return user
  }

  beforeEach(() => {
    user_repo = new InMemoryUserRepository()
    group_repo = new InMemoryGroupRepository()
    use_case = new ListMastersUseCase(user_repo, group_repo)
  })

  it('returns an empty list when the hotel has no master users', async () => {
    seed_user(HOTEL_A, 'Comum', null)

    expect(await use_case.execute(HOTEL_A)).toEqual([])
  })

  it('returns only users that belong to a master group, with id and nome_completo only', async () => {
    const master_group = await group_repo.create({
      hotel_id: HOTEL_A,
      grupo: 'Gerência',
      master: 'S',
    })
    const common_group = await group_repo.create({
      hotel_id: HOTEL_A,
      grupo: 'Recepção',
      master: 'N',
    })
    const master = seed_user(HOTEL_A, 'Maria Gerente', master_group.id)
    seed_user(HOTEL_A, 'João Recepção', common_group.id)
    seed_user(HOTEL_A, 'Sem grupo', null)

    const result = await use_case.execute(HOTEL_A)

    expect(result).toEqual([{ id: master.id, nome_completo: 'Maria Gerente' }])
    expect(JSON.stringify(result)).not.toContain('hash-secreto')
  })

  it('lists a user that has a master group among several groups', async () => {
    const master_group = await group_repo.create({
      hotel_id: HOTEL_A,
      grupo: 'Gerência',
      master: 'S',
    })
    const common_group = await group_repo.create({
      hotel_id: HOTEL_A,
      grupo: 'Recepção',
    })
    const user = seed_user(
      HOTEL_A,
      'Duplo Papel',
      `${common_group.id},${master_group.id}`
    )

    expect(await use_case.execute(HOTEL_A)).toEqual([
      { id: user.id, nome_completo: 'Duplo Papel' },
    ])
  })

  it('never lists masters of another hotel (tenant isolation)', async () => {
    const group_a = await group_repo.create({
      hotel_id: HOTEL_A,
      grupo: 'Gerência',
      master: 'S',
    })
    const group_b = await group_repo.create({
      hotel_id: HOTEL_B,
      grupo: 'Gerência B',
      master: 'S',
    })
    const master_a = seed_user(HOTEL_A, 'Master A', group_a.id)
    seed_user(HOTEL_B, 'Master B', group_b.id)

    const result = await use_case.execute(HOTEL_A)

    expect(result.map(m => m.id)).toEqual([master_a.id])
  })

  it('does not list a user of hotel A that points to a master group of hotel B', async () => {
    const group_b = await group_repo.create({
      hotel_id: HOTEL_B,
      grupo: 'Gerência B',
      master: 'S',
    })
    seed_user(HOTEL_A, 'Impostor', group_b.id)

    expect(await use_case.execute(HOTEL_A)).toEqual([])
  })
})

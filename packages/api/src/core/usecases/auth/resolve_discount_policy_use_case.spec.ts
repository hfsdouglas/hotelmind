import { beforeEach, describe, expect, it } from 'vitest'
import { User } from '@/core/entities/user'
import { InMemoryGroupRepository } from '@/core/repositories/groups/in-memory/in_memory_group_repository'
import { InMemoryUserRepository } from '@/core/repositories/users/in-memory/in_memory_user_repository'
import { ResolveDiscountPolicyUseCase } from '@/core/usecases/auth/resolve_discount_policy_use_case'

const HOTEL_A = 'hotel-a'
const HOTEL_B = 'hotel-b'

describe('ResolveDiscountPolicyUseCase', () => {
  let group_repo: InMemoryGroupRepository
  let user_repo: InMemoryUserRepository
  let use_case: ResolveDiscountPolicyUseCase

  beforeEach(() => {
    group_repo = new InMemoryGroupRepository()
    user_repo = new InMemoryUserRepository()
    use_case = new ResolveDiscountPolicyUseCase(group_repo, user_repo)
  })

  function seed_user(hotel_id: string, grupos_ids: string | null) {
    const user = new User({
      id: crypto.randomUUID(),
      hotel_id,
      nome_completo: 'Usuário Teste',
      email: `${crypto.randomUUID()}@teste.com`,
      senha: 'hash',
      nascimento: new Date('1990-01-01'),
      genero: 'Masculino',
      celular: '11999999999',
      cpf: '00000000000',
      grupos_ids,
    })
    user_repo.seed(user)
    return user
  }

  it('returns limit 0 and no privileges for a user without groups', async () => {
    const user = seed_user(HOTEL_A, null)

    expect(
      await use_case.execute({ hotel_id: HOTEL_A, user_id: user.id })
    ).toEqual({ master: false, unlimited_discount: false, discount_limit: 0 })
  })

  it('returns unlimited for a user in a master group', async () => {
    const grupo = await group_repo.create({
      hotel_id: HOTEL_A,
      grupo: 'Gerência',
      master: 'S',
      discount_limit: 5,
    })
    const user = seed_user(HOTEL_A, grupo.id)

    const policy = await use_case.execute({
      hotel_id: HOTEL_A,
      user_id: user.id,
    })

    expect(policy.master).toBe(true)
    expect(policy.unlimited_discount).toBe(true)
  })

  it('returns unlimited (not master) for a group with unlimited_discount_allowed', async () => {
    const grupo = await group_repo.create({
      hotel_id: HOTEL_A,
      grupo: 'Comercial',
      unlimited_discount_allowed: true,
    })
    const user = seed_user(HOTEL_A, grupo.id)

    const policy = await use_case.execute({
      hotel_id: HOTEL_A,
      user_id: user.id,
    })

    expect(policy.master).toBe(false)
    expect(policy.unlimited_discount).toBe(true)
  })

  it('returns the group limit when it is neither master nor unlimited', async () => {
    const grupo = await group_repo.create({
      hotel_id: HOTEL_A,
      grupo: 'Recepção',
      discount_limit: 10,
    })
    const user = seed_user(HOTEL_A, grupo.id)

    expect(
      await use_case.execute({ hotel_id: HOTEL_A, user_id: user.id })
    ).toEqual({ master: false, unlimited_discount: false, discount_limit: 10 })
  })

  it('uses the highest limit across several groups when none is unlimited', async () => {
    const g1 = await group_repo.create({
      hotel_id: HOTEL_A,
      grupo: 'G1',
      discount_limit: 5,
    })
    const g2 = await group_repo.create({
      hotel_id: HOTEL_A,
      grupo: 'G2',
      discount_limit: 12.5,
    })
    const user = seed_user(HOTEL_A, `${g1.id}, ${g2.id}`)

    const policy = await use_case.execute({
      hotel_id: HOTEL_A,
      user_id: user.id,
    })

    expect(policy.unlimited_discount).toBe(false)
    expect(policy.discount_limit).toBe(12.5)
  })

  it('is unlimited when any of several groups is unlimited', async () => {
    const limited = await group_repo.create({
      hotel_id: HOTEL_A,
      grupo: 'Limitado',
      discount_limit: 5,
    })
    const unlimited = await group_repo.create({
      hotel_id: HOTEL_A,
      grupo: 'Ilimitado',
      unlimited_discount_allowed: true,
    })
    const user = seed_user(HOTEL_A, `${limited.id},${unlimited.id}`)

    expect(
      (await use_case.execute({ hotel_id: HOTEL_A, user_id: user.id }))
        .unlimited_discount
    ).toBe(true)
  })

  it('ignores groups of another hotel (tenant isolation)', async () => {
    const other_group = await group_repo.create({
      hotel_id: HOTEL_B,
      grupo: 'Master de outro hotel',
      master: 'S',
      discount_limit: 100,
      unlimited_discount_allowed: true,
    })
    const own_group = await group_repo.create({
      hotel_id: HOTEL_A,
      grupo: 'Recepção',
      discount_limit: 7,
    })
    const user = seed_user(HOTEL_A, `${other_group.id},${own_group.id}`)

    expect(
      await use_case.execute({ hotel_id: HOTEL_A, user_id: user.id })
    ).toEqual({ master: false, unlimited_discount: false, discount_limit: 7 })
  })

  it('returns limit 0 when the only group belongs to another hotel', async () => {
    const other_group = await group_repo.create({
      hotel_id: HOTEL_B,
      grupo: 'Master de outro hotel',
      master: 'S',
    })
    const user = seed_user(HOTEL_A, other_group.id)

    expect(
      await use_case.execute({ hotel_id: HOTEL_A, user_id: user.id })
    ).toEqual({ master: false, unlimited_discount: false, discount_limit: 0 })
  })
})

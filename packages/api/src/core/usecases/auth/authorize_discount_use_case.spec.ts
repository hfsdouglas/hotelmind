import bcrypt from 'bcryptjs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { User } from '@/core/entities/user'
import { InvalidCredentialsError } from '@/core/errors/authentication_error'
import { DiscountAttemptsExceededError } from '@/core/errors/discount_errors'
import { UsuarioNotFoundError } from '@/core/errors/usuario_errors'
import { InMemoryGroupRepository } from '@/core/repositories/groups/in-memory/in_memory_group_repository'
import { InMemoryUserRepository } from '@/core/repositories/users/in-memory/in_memory_user_repository'
import { DiscountAuthorizationService } from '@/core/services/discount_authorization_service'
import { AuthorizeDiscountUseCase } from '@/core/usecases/auth/authorize_discount_use_case'
import { ResolveDiscountPolicyUseCase } from '@/core/usecases/auth/resolve_discount_policy_use_case'
import { BcryptPasswordHasher } from '@/lib/bcrypt_password_hasher'

const HOTEL_A = 'hotel-a'
const HOTEL_B = 'hotel-b'
const MASTER_PASSWORD = 'senha-do-master'

class FakeTokenSigner {
  sign(
    claims: Record<string, unknown>,
    options: { expires_in_seconds: number }
  ) {
    return JSON.stringify({
      ...claims,
      exp: Date.now() + options.expires_in_seconds * 1000,
    })
  }
  verify(token: string): Record<string, unknown> {
    return JSON.parse(token)
  }
}

describe('AuthorizeDiscountUseCase', () => {
  let user_repo: InMemoryUserRepository
  let group_repo: InMemoryGroupRepository
  let use_case: AuthorizeDiscountUseCase
  let master: User
  let common_user: User
  let hash: string

  async function seed_user(hotel_id: string, grupos_ids: string | null) {
    const user = new User({
      id: crypto.randomUUID(),
      hotel_id,
      nome_completo: 'Usuário',
      email: `${crypto.randomUUID()}@teste.com`,
      senha: hash,
      nascimento: new Date('1990-01-01'),
      genero: 'Masculino',
      celular: '11999999999',
      cpf: '00000000000',
      grupos_ids,
    })
    user_repo.seed(user)
    return user
  }

  beforeEach(async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-26T12:00:00.000Z'))
    user_repo = new InMemoryUserRepository()
    group_repo = new InMemoryGroupRepository()
    hash = await bcrypt.hash(MASTER_PASSWORD, 4)

    use_case = new AuthorizeDiscountUseCase(
      user_repo,
      new ResolveDiscountPolicyUseCase(group_repo, user_repo),
      new BcryptPasswordHasher(),
      new DiscountAuthorizationService(new FakeTokenSigner())
    )

    const group_master = await group_repo.create({
      hotel_id: HOTEL_A,
      grupo: 'Gerência',
      master: 'S',
    })
    master = await seed_user(HOTEL_A, group_master.id)
    common_user = await seed_user(HOTEL_A, null)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  function attempt_authorization(
    overrides: Partial<Parameters<typeof use_case.execute>[0]> = {}
  ) {
    return use_case.execute({
      hotel_id: HOTEL_A,
      requester_id: common_user.id,
      master_user_id: master.id,
      password: MASTER_PASSWORD,
      ...overrides,
    })
  }

  it('returns a token and its expiration when the master password is correct', async () => {
    const result = await attempt_authorization()

    expect(result.token).toEqual(expect.any(String))
    expect(result.expires_at).toBe('2026-11-26T12:05:00.000Z')
  })

  it('never returns or embeds the password', async () => {
    const result = await attempt_authorization()

    expect(JSON.stringify(result)).not.toContain(MASTER_PASSWORD)
    expect(Object.keys(result).sort()).toEqual(['expires_at', 'token'])
  })

  it('throws InvalidCredentialsError on wrong password', async () => {
    await expect(attempt_authorization({ password: 'errada' })).rejects.toThrow(
      InvalidCredentialsError
    )
  })

  it('throws UsuarioNotFoundError when the chosen user is not a master', async () => {
    await expect(
      attempt_authorization({ master_user_id: common_user.id })
    ).rejects.toThrow(UsuarioNotFoundError)
  })

  it('throws UsuarioNotFoundError when the master user does not exist', async () => {
    await expect(
      attempt_authorization({ master_user_id: 'inexistente' })
    ).rejects.toThrow(UsuarioNotFoundError)
  })

  it('throws UsuarioNotFoundError for a master of another hotel even with the right password (tenant isolation)', async () => {
    const group_b = await group_repo.create({
      hotel_id: HOTEL_B,
      grupo: 'Gerência B',
      master: 'S',
    })
    const master_b = await seed_user(HOTEL_B, group_b.id)

    await expect(
      attempt_authorization({ master_user_id: master_b.id })
    ).rejects.toThrow(UsuarioNotFoundError)
  })

  it('blocks the 6th attempt after 5 failures within 15 minutes, even with the right password', async () => {
    for (let i = 0; i < 5; i++) {
      await expect(
        attempt_authorization({ password: 'errada' })
      ).rejects.toThrow(InvalidCredentialsError)
    }

    await expect(attempt_authorization()).rejects.toThrow(
      DiscountAttemptsExceededError
    )
  })

  it('counts failures per master user', async () => {
    const other_group = await group_repo.create({
      hotel_id: HOTEL_A,
      grupo: 'Diretoria',
      master: 'S',
    })
    const other_master = await seed_user(HOTEL_A, other_group.id)
    for (let i = 0; i < 5; i++) {
      await expect(
        attempt_authorization({ password: 'errada' })
      ).rejects.toThrow(InvalidCredentialsError)
    }

    await expect(
      attempt_authorization({ master_user_id: other_master.id })
    ).resolves.toHaveProperty('token')
  })

  it('allows attempts again after the 15 minute window', async () => {
    for (let i = 0; i < 5; i++) {
      await expect(
        attempt_authorization({ password: 'errada' })
      ).rejects.toThrow(InvalidCredentialsError)
    }
    vi.advanceTimersByTime(15 * 60 * 1000 + 1)

    await expect(attempt_authorization()).resolves.toHaveProperty('token')
  })
})

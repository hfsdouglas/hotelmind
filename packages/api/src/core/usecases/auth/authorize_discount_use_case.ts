import type { DiscountAuthorizationResponse } from '@hotelmind/contracts'
import { InvalidCredentialsError } from '@/core/errors/authentication_error'
import { DiscountAttemptsExceededError } from '@/core/errors/discount_errors'
import { UsuarioNotFoundError } from '@/core/errors/usuario_errors'
import type { IUserRepository } from '@/core/repositories/users/user.repository'
import type { DiscountAuthorizationService } from '@/core/services/discount_authorization_service'
import type { IPasswordHasher } from '@/core/services/password_hasher'
import type { ResolveDiscountPolicyUseCase } from '@/core/usecases/auth/resolve_discount_policy_use_case'

const MAX_FAILURES = 5
const WINDOW_MS = 15 * 60 * 1000

export interface AuthorizeDiscountInput {
  hotel_id: string
  requester_id: string
  master_user_id: string
  password: string
}

export class AuthorizeDiscountUseCase {
  /** Failed attempts (epoch ms) per hotel + master user. */
  private readonly failures = new Map<string, number[]>()

  constructor(
    private readonly user_repository: IUserRepository,
    private readonly resolve_policy: ResolveDiscountPolicyUseCase,
    private readonly password_hasher: IPasswordHasher,
    private readonly authorization_service: DiscountAuthorizationService
  ) {}

  async execute(
    input: AuthorizeDiscountInput
  ): Promise<DiscountAuthorizationResponse> {
    const { hotel_id, requester_id, master_user_id, password } = input

    const master = await this.user_repository.findById(master_user_id, hotel_id)
    if (!master) throw new UsuarioNotFoundError()

    const policy = await this.resolve_policy.execute({
      hotel_id,
      user_id: master.id,
    })
    if (!policy.master) throw new UsuarioNotFoundError()

    const key = `${hotel_id}:${master.id}`
    if (this.recent_failures(key).length >= MAX_FAILURES) {
      throw new DiscountAttemptsExceededError()
    }

    const valid_password = await this.password_hasher.compare(
      password,
      master.senha
    )
    if (!valid_password) {
      this.failures.set(key, [...this.recent_failures(key), Date.now()])
      throw new InvalidCredentialsError()
    }

    return this.authorization_service.issue({
      hotel_id,
      requester_id,
      master_id: master.id,
    })
  }

  private recent_failures(key: string): number[] {
    const limite = Date.now() - WINDOW_MS
    const recent = (this.failures.get(key) ?? []).filter(t => t > limite)
    if (recent.length === 0) this.failures.delete(key)
    else this.failures.set(key, recent)
    return recent
  }
}

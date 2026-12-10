import type { DescontoAuthorizationResponse } from '@hotelmind/contracts'
import { InvalidCredentialsError } from '@/core/errors/authentication_error'
import { DescontoAttemptsExceededError } from '@/core/errors/desconto_errors'
import { UsuarioNotFoundError } from '@/core/errors/usuario_errors'
import type { IUserRepository } from '@/core/repositories/users/user.repository'
import type { DescontoAuthorizationService } from '@/core/services/desconto_authorization_service'
import type { IPasswordHasher } from '@/core/services/password_hasher'
import type { ResolveDescontoPolicyUseCase } from '@/core/usecases/auth/resolve_desconto_policy_use_case'

const MAX_FAILURES = 5
const WINDOW_MS = 15 * 60 * 1000

export interface AuthorizeDescontoInput {
  hotel_id: string
  requester_id: string
  usuario_master_id: string
  senha: string
}

export class AuthorizeDescontoUseCase {
  /** Failed attempts (epoch ms) per hotel + master user. */
  private readonly failures = new Map<string, number[]>()

  constructor(
    private readonly user_repository: IUserRepository,
    private readonly resolve_policy: ResolveDescontoPolicyUseCase,
    private readonly password_hasher: IPasswordHasher,
    private readonly authorization_service: DescontoAuthorizationService
  ) {}

  async execute(
    input: AuthorizeDescontoInput
  ): Promise<DescontoAuthorizationResponse> {
    const { hotel_id, requester_id, usuario_master_id, senha } = input

    const master = await this.user_repository.findById(
      usuario_master_id,
      hotel_id
    )
    if (!master) throw new UsuarioNotFoundError()

    const policy = await this.resolve_policy.execute({
      hotel_id,
      user_id: master.id,
    })
    if (!policy.master) throw new UsuarioNotFoundError()

    const key = `${hotel_id}:${master.id}`
    if (this.recent_failures(key).length >= MAX_FAILURES) {
      throw new DescontoAttemptsExceededError()
    }

    const valid_password = await this.password_hasher.compare(
      senha,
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

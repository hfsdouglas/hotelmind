import type { User } from '@/core/entities/user'
import {
  InvalidCredentialsError,
  UserNotFoundError,
} from '@/core/errors/authentication_error'
import type { IUserRepository } from '@/core/repositories/users/user.repository'
import type { IPasswordHasher } from '@/core/services/password_hasher'

interface AdminLoginInput {
  email: string
  password: string
}

export class AdminLoginUseCase {
  constructor(
    private readonly repository: IUserRepository,
    private readonly password_hasher: IPasswordHasher
  ) {}

  async execute({ email, password }: AdminLoginInput): Promise<User> {
    const user = await this.repository.findByEmail(email)
    if (!user) throw new UserNotFoundError()
    if (!user.senha) throw new InvalidCredentialsError()

    const valid = await this.password_hasher.compare(password, user.senha)
    if (!valid) throw new InvalidCredentialsError()

    return user
  }
}

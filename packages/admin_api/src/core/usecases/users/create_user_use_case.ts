import type { User } from '@/core/entities/user'
import type {
  CreateUserData,
  IUserRepository,
} from '@/core/repositories/users/user.repository'
import type { IPasswordHasher } from '@/core/services/password_hasher'

export class CreateUserUseCase {
  constructor(
    private readonly repository: IUserRepository,
    private readonly password_hasher: IPasswordHasher
  ) {}

  async execute(data: CreateUserData): Promise<User> {
    const senha = await this.password_hasher.hash(data.senha)
    return this.repository.create({ ...data, senha })
  }
}

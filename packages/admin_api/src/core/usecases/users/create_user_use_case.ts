import type { User } from '@/core/entities/user'
import type {
  CreateUserData,
  IUserRepository,
} from '@/core/repositories/users/user.repository'
import type { IPasswordHasher } from '@/core/services/password_hasher'
import { normalize_user_address } from '@/core/utils/normalize_user_address'

export class CreateUserUseCase {
  constructor(
    private readonly repository: IUserRepository,
    private readonly password_hasher: IPasswordHasher
  ) {}

  async execute(data: CreateUserData): Promise<User> {
    const endereco = data.endereco && normalize_user_address(data.endereco)
    const senha = data.senha
      ? await this.password_hasher.hash(data.senha)
      : undefined
    return this.repository.create({ ...data, senha, endereco })
  }
}

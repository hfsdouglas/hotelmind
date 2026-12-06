import type { User } from '@/core/entities/user'
import { UserNotFoundError } from '@/core/errors/authentication_error'
import type {
  IUserRepository,
  UpdateUserData,
} from '@/core/repositories/users/user.repository'
import type { IPasswordHasher } from '@/core/services/password_hasher'
import { normalize_user_address } from '@/core/utils/normalize_user_address'

export class UpdateUserUseCase {
  constructor(
    private readonly repository: IUserRepository,
    private readonly password_hasher: IPasswordHasher
  ) {}

  async execute(id: string, data: UpdateUserData): Promise<User> {
    const user = await this.repository.findById(id)
    if (!user) throw new UserNotFoundError()

    const endereco = data.endereco && normalize_user_address(data.endereco)
    // Without a new password the saved one is kept.
    const senha = data.senha
      ? await this.password_hasher.hash(data.senha)
      : undefined

    return this.repository.update(id, { ...data, senha, endereco })
  }
}

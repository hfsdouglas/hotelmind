import type { Perfil } from '@hotelmind/contracts'
import { UsuarioNotFoundError } from '@/core/errors/usuario_errors'
import type { IUserRepository } from '@/core/repositories/users/user.repository'

export class GetPerfilUseCase {
  constructor(private readonly userRepository: IUserRepository) {}

  async execute(userId: string, hotelId: string): Promise<Perfil> {
    const user = await this.userRepository.findById(userId, hotelId)
    if (!user) throw new UsuarioNotFoundError()

    return {
      id: user.id,
      nome_completo: user.nome_completo,
      email: user.email,
      avatar: user.avatar,
    }
  }
}

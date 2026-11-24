import type { Perfil } from '@hotelmind/contracts'
import {
  AlteracaoSenhaEmSuporteError,
  NovaSenhaIgualAtualError,
  SenhaAtualIncorretaError,
} from '@/core/errors/perfil_errors'
import { UsuarioNotFoundError } from '@/core/errors/usuario_errors'
import type {
  IUserRepository,
  UpdateUserData,
} from '@/core/repositories/users/user.repository'
import { assert_valid_avatar_data_url } from '@/core/services/avatar_data_url_service'
import type { IPasswordHasher } from '@/core/services/password_hasher'

export interface UpdatePerfilInput {
  userId: string
  hotelId: string
  emSuporte: boolean
  avatar?: string | null
  senhaAtual?: string
  novaSenha?: string
}

export class UpdatePerfilUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: IPasswordHasher
  ) {}

  async execute(input: UpdatePerfilInput): Promise<Perfil> {
    const { userId, hotelId, avatar, senhaAtual, novaSenha } = input

    const user = await this.userRepository.findById(userId, hotelId)
    if (!user) throw new UsuarioNotFoundError()

    const data: UpdateUserData = {}

    if (senhaAtual !== undefined || novaSenha !== undefined) {
      if (input.emSuporte) throw new AlteracaoSenhaEmSuporteError()
      if (!(await this.passwordHasher.compare(senhaAtual ?? '', user.senha))) {
        throw new SenhaAtualIncorretaError()
      }
      if (await this.passwordHasher.compare(novaSenha ?? '', user.senha)) {
        throw new NovaSenhaIgualAtualError()
      }
      data.senha = novaSenha
    }

    if (typeof avatar === 'string') assert_valid_avatar_data_url(avatar)
    if (avatar !== undefined) data.avatar = avatar

    const updated = await this.userRepository.update(userId, hotelId, data)

    return {
      id: updated.id,
      nome_completo: updated.nome_completo,
      email: updated.email,
      avatar: updated.avatar,
    }
  }
}

import type { MasterUserSummary } from '@hotelmind/contracts'
import type { IGroupRepository } from '@/core/repositories/groups/group.repository'
import type { IUserRepository } from '@/core/repositories/users/user.repository'

export class ListMastersUseCase {
  constructor(
    private readonly user_repository: IUserRepository,
    private readonly group_repository: IGroupRepository
  ) {}

  async execute(hotel_id: string): Promise<MasterUserSummary[]> {
    const grupos = await this.group_repository.listAll(hotel_id)
    const master_ids = new Set(grupos.filter(g => g.is_master).map(g => g.id))
    if (master_ids.size === 0) return []

    const users = await this.user_repository.listAll(hotel_id)
    return users
      .filter(user =>
        (user.grupos_ids ?? '')
          .split(',')
          .map(id => id.trim())
          .some(id => master_ids.has(id))
      )
      .map(user => ({ id: user.id, nome_completo: user.nome_completo }))
  }
}

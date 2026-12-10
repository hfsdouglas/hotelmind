import type { DescontoPolicy } from '@hotelmind/contracts'
import type { IGroupRepository } from '@/core/repositories/groups/group.repository'
import type { IUserRepository } from '@/core/repositories/users/user.repository'

export interface ResolveDescontoPolicyInput {
  hotel_id: string
  user_id: string
}

/**
 * Effective discount policy of a user, computed from its groups of the hotel:
 * unlimited if any group is master or allows unlimited discount; otherwise the
 * highest `limite_desconto`; no groups = 0.
 */
export class ResolveDescontoPolicyUseCase {
  constructor(
    private readonly group_repository: IGroupRepository,
    private readonly user_repository: IUserRepository
  ) {}

  async execute({
    hotel_id,
    user_id,
  }: ResolveDescontoPolicyInput): Promise<DescontoPolicy> {
    const without_privilege: DescontoPolicy = {
      master: false,
      desconto_ilimitado: false,
      limite_desconto: 0,
    }

    const user = await this.user_repository.findById(user_id, hotel_id)
    if (!user) return without_privilege

    const ids = (user.grupos_ids ?? '')
      .split(',')
      .map(id => id.trim())
      .filter(Boolean)
    if (ids.length === 0) return without_privilege

    const grupos = (
      await Promise.all(
        ids.map(id => this.group_repository.findById(id, hotel_id))
      )
    ).flatMap(grupo => (grupo ? [grupo] : []))

    const master = grupos.some(g => g.is_master)
    const desconto_ilimitado =
      master || grupos.some(g => g.permite_desconto_ilimitado)
    const limite_desconto = grupos.reduce(
      (max, g) => Math.max(max, g.limite_desconto),
      0
    )

    return { master, desconto_ilimitado, limite_desconto }
  }
}

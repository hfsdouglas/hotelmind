import type { IGroupRepository } from '@/core/repositories/groups/group.repository'

/** Display role of a user: names of its groups (scoped to the hotel). */
export class ResolveUserFuncaoUseCase {
  constructor(private readonly group_repository: IGroupRepository) {}

  async execute(
    hotel_id: string,
    grupos_ids: string | null | undefined
  ): Promise<string | null> {
    const ids = (grupos_ids ?? '')
      .split(',')
      .map(id => id.trim())
      .filter(Boolean)
    if (ids.length === 0) return null

    const groups = await Promise.all(
      ids.map(id => this.group_repository.findById(id, hotel_id))
    )
    const names = groups.flatMap(group => (group ? [group.grupo] : []))
    return names.length > 0 ? names.join(', ') : null
  }
}

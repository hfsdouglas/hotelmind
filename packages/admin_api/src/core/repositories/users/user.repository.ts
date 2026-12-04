import type { User } from '@/core/entities/user'
import type {
  PaginatedResult,
  PaginationInput,
} from '@/core/repositories/pagination'

export interface IUserRepository {
  list(
    hotelId: string,
    pagination: PaginationInput
  ): Promise<PaginatedResult<User>>
  findById(id: string, hotelId: string): Promise<User | null>
}

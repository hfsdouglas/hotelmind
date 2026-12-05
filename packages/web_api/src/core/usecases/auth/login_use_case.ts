import type { DiscountPolicy } from '@hotelmind/contracts'
import type { Hotel } from '@/core/entities/hotel'
import type { User } from '@/core/entities/user'
import {
  InvalidCredentialsError,
  UserNotFoundError,
} from '@/core/errors/authentication_error'
import { HotelNotFoundError } from '@/core/errors/hotel_not_found_error'
import type { IGroupRepository } from '@/core/repositories/groups/group.repository'
import type { IHotelRepository } from '@/core/repositories/hotels/hotel.repository'
import type { IUserRepository } from '@/core/repositories/users/user.repository'
import type { IPasswordHasher } from '@/core/services/password_hasher'
import type { ResolveDiscountPolicyUseCase } from '@/core/usecases/auth/resolve_discount_policy_use_case'
import { parse_group_ids } from '@/core/utils/parse_group_ids'

interface LoginInput {
  email: string
  password: string
}

interface LoginOutput {
  user: User
  hotel: Hotel
  rota_ids: string[]
  policy: DiscountPolicy
}

export class LoginUseCase {
  constructor(
    private readonly user_repository: IUserRepository,
    private readonly hotel_repository: IHotelRepository,
    private readonly password_hasher: IPasswordHasher,
    private readonly group_repository?: IGroupRepository,
    private readonly resolve_policy?: ResolveDiscountPolicyUseCase
  ) {}

  async execute({ email, password }: LoginInput): Promise<LoginOutput> {
    const user = await this.user_repository.findByEmail(email)

    if (!user) {
      throw new UserNotFoundError()
    }

    const is_valid = await this.password_hasher.compare(password, user.senha)

    if (!is_valid) {
      throw new InvalidCredentialsError()
    }

    const hotel = await this.hotel_repository.findById(user.hotel_id)

    if (!hotel) {
      throw new HotelNotFoundError()
    }

    const rota_ids = this.group_repository
      ? await this.group_repository.listRouteIds(
          hotel.id,
          parse_group_ids(user.grupos_ids)
        )
      : []

    const policy = this.resolve_policy
      ? await this.resolve_policy.execute({
          hotel_id: hotel.id,
          user_id: user.id,
        })
      : { master: false, unlimited_discount: false, discount_limit: 0 }

    return { user, hotel, rota_ids, policy }
  }
}

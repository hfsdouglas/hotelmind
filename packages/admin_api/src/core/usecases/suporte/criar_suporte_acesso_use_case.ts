import type { Hotel } from '@/core/entities/hotel'
import type { HotelUser } from '@/core/entities/hotel_user'
import { UserNotFoundError } from '@/core/errors/authentication_error'
import { HotelNotFoundError } from '@/core/errors/hotel_not_found_error'
import { HotelInactiveError } from '@/core/errors/suporte_errors'
import type { IHotelUserRepository } from '@/core/repositories/hotel_users/hotel_user.repository'
import type { IHotelRepository } from '@/core/repositories/hotels/hotel.repository'

interface CriarSuporteAcessoInput {
  hotelId: string
  usuarioId: string
}

interface CriarSuporteAcessoOutput {
  user: HotelUser
  hotel: Hotel
}

export class CriarSuporteAcessoUseCase {
  constructor(
    private readonly hotel_repository: IHotelRepository,
    private readonly hotel_user_repository: IHotelUserRepository
  ) {}

  async execute({
    hotelId,
    usuarioId,
  }: CriarSuporteAcessoInput): Promise<CriarSuporteAcessoOutput> {
    const hotel = await this.hotel_repository.findById(hotelId)
    if (!hotel) throw new HotelNotFoundError()

    if (hotel.status !== 'S') throw new HotelInactiveError()

    const user = await this.hotel_user_repository.findById(usuarioId, hotelId)
    if (!user) throw new UserNotFoundError()

    return { user, hotel }
  }
}

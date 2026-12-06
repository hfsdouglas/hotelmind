import type { Hotel } from '@/core/entities/hotel'
import { HotelNotFoundError } from '@/core/errors/hotel_not_found_error'
import type {
  IHotelRepository,
  UpdateHotelData,
} from '@/core/repositories/hotels/hotel.repository'
import { normalize_address } from '@/core/utils/normalize_address'

export class UpdateHotelUseCase {
  constructor(private readonly repository: IHotelRepository) {}

  async execute(id: string, data: UpdateHotelData): Promise<Hotel> {
    const hotel = await this.repository.findById(id)
    if (!hotel) throw new HotelNotFoundError()

    const endereco = data.endereco && normalize_address(data.endereco)
    return this.repository.update(id, { ...data, endereco })
  }
}

import type { Hotel } from '@/core/entities/hotel'
import type {
  CreateHotelData,
  IHotelRepository,
} from '@/core/repositories/hotels/hotel.repository'
import { normalize_address } from '@/core/utils/normalize_address'

export class CreateHotelUseCase {
  constructor(private readonly repository: IHotelRepository) {}

  execute(data: CreateHotelData): Promise<Hotel> {
    const endereco = data.endereco && normalize_address(data.endereco)
    return this.repository.create({ ...data, endereco })
  }
}

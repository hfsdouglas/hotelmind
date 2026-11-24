import type { HotelTema } from '@/core/entities/hotel_tema'

export interface IHotelTemaRepository {
  find_by_hotel_id(hotel_id: string): Promise<HotelTema | null>
}

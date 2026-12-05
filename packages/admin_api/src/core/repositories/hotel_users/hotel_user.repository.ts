import type { HotelUser } from '@/core/entities/hotel_user'

export interface IHotelUserRepository {
  list(hotelId: string): Promise<HotelUser[]>
  findById(id: string, hotelId: string): Promise<HotelUser | null>
}

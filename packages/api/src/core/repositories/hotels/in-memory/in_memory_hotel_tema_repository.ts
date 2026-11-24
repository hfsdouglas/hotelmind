import type { HotelTema } from '@/core/entities/hotel_tema'
import type { IHotelTemaRepository } from '../hotel_tema_repository'

export class InMemoryHotelTemaRepository implements IHotelTemaRepository {
  public items: HotelTema[] = []

  async save(tema: HotelTema): Promise<void> {
    this.items = [...this.items.filter(t => t.hotel_id !== tema.hotel_id), tema]
  }

  async find_by_hotel_id(hotel_id: string): Promise<HotelTema | null> {
    return this.items.find(t => t.hotel_id === hotel_id) ?? null
  }
}

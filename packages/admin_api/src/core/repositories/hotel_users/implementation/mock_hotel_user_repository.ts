import type { HotelUser } from '@/core/entities/hotel_user'
import type { IHotelUserRepository } from '@/core/repositories/hotel_users/hotel_user.repository'

const MOCK_USER: HotelUser = {
  id: '00000000-0000-4000-8000-000000000001',
  nome_completo: 'Usuário de demonstração (mock)',
  email: 'mock@hotelmind.com.br',
}

/**
 * Temporary mock: the admin database no longer holds hotel users. Replace with
 * a real implementation once they can be read from web_api.
 */
export class MockHotelUserRepository implements IHotelUserRepository {
  async list(_hotelId: string): Promise<HotelUser[]> {
    return [MOCK_USER]
  }

  async findById(id: string, _hotelId: string): Promise<HotelUser | null> {
    return id === MOCK_USER.id ? MOCK_USER : null
  }
}

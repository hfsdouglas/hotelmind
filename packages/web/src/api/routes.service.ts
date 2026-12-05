import type { HotelRoute } from '@hotelmind/contracts'
import { admin_api } from '@/lib/admin_api'

export const routesService = {
  listHotelRoutes: () =>
    admin_api.get<HotelRoute[]>('/hotel/rotas').then(r => r.data),
}

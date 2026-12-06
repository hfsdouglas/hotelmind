import { admin_auth_routes } from '@/routes/auth/auth_routes'
import { admin_ceps_routes } from '@/routes/ceps/ceps_routes'
import { admin_cnpjs_routes } from '@/routes/cnpjs/cnpjs_routes'
import { admin_hotels_routes } from '@/routes/hotels/hotels_routes'
import { hotel_session_routes } from '@/routes/routes/hotel_session_routes'
import { admin_routes_routes } from '@/routes/routes/routes_routes'
import { admin_suporte_routes } from '@/routes/suporte/suporte_routes'
import { admin_users_routes } from '@/routes/users/users_routes'
import type { FastifyTypedInstance } from '@/types/fastify'

export function setRoutes(app: FastifyTypedInstance) {
  app.register(admin_auth_routes)
  app.register(admin_hotels_routes)
  app.register(admin_routes_routes)
  app.register(admin_users_routes)
  app.register(admin_suporte_routes)
  app.register(admin_cnpjs_routes)
  app.register(admin_ceps_routes)
  app.register(hotel_session_routes)
}

import { admin_administrators_routes } from '@/routes/admin/admin_administrators_routes'
import { admin_auth_routes } from '@/routes/auth/admin/auth_routes'
import { admin_cnpjs_routes } from '@/routes/cnpjs/admin/cnpjs_routes'
import { admin_hotels_routes } from '@/routes/hotels/admin/hotels_routes'
import { admin_routes_routes } from '@/routes/routes/admin/routes_routes'
import { admin_suporte_routes } from '@/routes/suporte/admin/suporte_routes'
import type { FastifyTypedInstance } from '@/types/fastify'

export function setRoutes(app: FastifyTypedInstance) {
  app.register(admin_auth_routes)
  app.register(admin_hotels_routes)
  app.register(admin_routes_routes)
  app.register(admin_administrators_routes)
  app.register(admin_suporte_routes)
  app.register(admin_cnpjs_routes)
}

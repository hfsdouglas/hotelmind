import { health_routes } from '@/routes/health/health_routes'
import type { FastifyTypedInstance } from '@/types/fastify'

export function setRoutes(app: FastifyTypedInstance) {
  app.register(health_routes)
}

import type { FastifyTypedInstance } from '@/types/fastify'

export async function create_nfce_route(app: FastifyTypedInstance) {
  app.post('/nfce', { schema: {} }, async () => {})
}

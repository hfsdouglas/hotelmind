import { z } from 'zod'
import type { FastifyTypedInstance } from '@/types/fastify'

export async function health_routes(app: FastifyTypedInstance) {
  app.get(
    '/health',
    { schema: { response: { 200: z.object({ status: z.literal('ok') }) } } },
    async () => ({ status: 'ok' as const })
  )
}

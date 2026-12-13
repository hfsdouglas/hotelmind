import { fastifyCors } from '@fastify/cors'
import { ADMIN_APP_URL, WEB_APP_URL } from '@/config/env'
import type { FastifyTypedInstance } from '@/types/fastify'

export function setCors(app: FastifyTypedInstance) {
  app.register(fastifyCors, {
    origin: [WEB_APP_URL, ADMIN_APP_URL],
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
}

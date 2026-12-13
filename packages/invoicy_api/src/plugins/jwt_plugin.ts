import { fastifyJwt } from '@fastify/jwt'
import { JWT_SECRET } from '@/config/env'
import type { FastifyTypedInstance } from '@/types/fastify'

export function setJWT(app: FastifyTypedInstance) {
  app.register(fastifyJwt, {
    secret: JWT_SECRET,
    cookie: {
      cookieName: 'token',
      signed: false,
    },
  })
}

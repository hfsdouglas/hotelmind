import 'fastify'
import '@fastify/jwt'
import type { FastifyReply, FastifyRequest } from 'fastify'

declare module 'fastify' {
  interface FastifyInstance {
    authenticate(request: FastifyRequest, reply: FastifyReply): Promise<void>
  }
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    user: {
      userId: string
      hotelId: string
      nomecompleto: string
      email: string
      suporte?: {
        administratorId: string
        administratorNome: string
      }
    }
  }
}

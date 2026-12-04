import 'fastify'
import type { FastifyReply, FastifyRequest } from 'fastify'

declare module 'fastify' {
  interface FastifyInstance {
    authenticateAdmin(
      request: FastifyRequest,
      reply: FastifyReply
    ): Promise<void>
  }

  interface FastifyRequest {
    admin?: {
      adminId: string
      nomecompleto: string
      email: string
    }
  }
}

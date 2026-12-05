import 'fastify'
import type { FastifyReply, FastifyRequest } from 'fastify'

declare module 'fastify' {
  interface FastifyInstance {
    authenticateAdmin(
      request: FastifyRequest,
      reply: FastifyReply
    ): Promise<void>
  }

  interface FastifyInstance {
    authenticateHotel(
      request: FastifyRequest,
      reply: FastifyReply
    ): Promise<void>
  }

  interface FastifyRequest {
    hotel_session?: {
      userId: string
      hotelId: string
    }

    admin?: {
      adminId: string
      nomecompleto: string
      email: string
    }
  }
}

import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import fp from 'fastify-plugin'
import { z } from 'zod'

/** Payload of the hotel `token` cookie signed by web_api (or support access). */
const HotelPayloadSchema = z.object({
  sub: z.string(),
  user: z.object({ hotelId: z.uuid() }),
})

async function hotelAuthPlugin(app: FastifyInstance) {
  app.decorate(
    'authenticateHotel',
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { token } = request.cookies

      if (!token) {
        return reply.status(401).send({ message: 'Token não fornecido!' })
      }

      try {
        const decoded = HotelPayloadSchema.parse(app.jwt.verify(token))

        request.hotel_session = {
          userId: decoded.sub,
          hotelId: decoded.user.hotelId,
        }
      } catch {
        return reply.status(401).send({ message: 'Token inválido!' })
      }
    }
  )
}

export default fp(hotelAuthPlugin)

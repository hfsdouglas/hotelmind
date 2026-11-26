import type { FastifyReply } from 'fastify'
import {
  DiscountInvalidError,
  DiscountLimitExceededError,
} from '@/core/errors/discount_errors'
import { PetsNotAcceptedError } from '@/core/errors/pets_errors'

/**
 * Replies to discount/pets domain errors (403 limit, 422 invalid discount or
 * pets not accepted). Returns null when the error is not one of them.
 */
export function reply_discount_error(err: unknown, reply: FastifyReply) {
  if (err instanceof DiscountLimitExceededError) {
    return reply.status(403).send({ message: err.message, code: err.code })
  }
  if (err instanceof DiscountInvalidError) {
    return reply.status(422).send({ message: err.message, code: err.code })
  }
  if (err instanceof PetsNotAcceptedError) {
    return reply.status(422).send({ message: err.message, code: err.code })
  }
  return null
}

// Errors
import {
  EmitenteForbiddenError,
  EmitenteUnauthorizedError,
} from '@/core/errors/emitente_errors'

// Lib
import { compare } from '@/lib/hash'
import { db } from '@/lib/prisma'

// Types
import type { FastifyTypedInstance } from '@/types/fastify'

/**
 * Exige `x-invoicy-key` e `x-invoicy-secret` em toda rota registrada no mesmo
 * contexto e guarda o emitente autenticado em `request.emitente_id`.
 */
export function setInvoicyAuth(app: FastifyTypedInstance) {
  app.decorateRequest('emitente_id', '')

  // Mostra o cadeado e os campos de chave no Swagger.
  app.addHook('onRoute', route => {
    route.schema = {
      ...route.schema,
      security: [{ invoicy_key: [], invoicy_secret: [] }],
    } as typeof route.schema
  })

  app.addHook('onRequest', async (request, reply) => {
    const invoicy_key = request.headers['x-invoicy-key']
    const invoicy_secret = request.headers['x-invoicy-secret']

    if (typeof invoicy_key !== 'string' || typeof invoicy_secret !== 'string') {
      return reply
        .status(401)
        .send({ message: new EmitenteUnauthorizedError().message })
    }

    const emitente = await db.emitente.findUnique({
      where: { invoicy_key },
      select: { emitente_id: true, invoicy_secret: true },
    })

    if (!emitente?.invoicy_secret) {
      return reply
        .status(401)
        .send({ message: new EmitenteUnauthorizedError().message })
    }

    const secret_confere = await compare(
      invoicy_secret,
      emitente.invoicy_secret
    )

    if (!secret_confere) {
      return reply
        .status(401)
        .send({ message: new EmitenteUnauthorizedError().message })
    }

    request.emitente_id = emitente.emitente_id
  })

  // As chaves só valem para o próprio emitente: o `emitente_id` do corpo,
  // quando existe, precisa ser o mesmo das chaves.
  app.addHook('preHandler', async (request, reply) => {
    const body = request.body as { emitente_id?: unknown } | null | undefined

    if (body?.emitente_id && body.emitente_id !== request.emitente_id) {
      return reply
        .status(403)
        .send({ message: new EmitenteForbiddenError().message })
    }
  })
}

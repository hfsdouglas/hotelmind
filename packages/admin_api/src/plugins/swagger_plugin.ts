import { fastifySwagger } from '@fastify/swagger'
import { fastifySwaggerUi } from '@fastify/swagger-ui'
import { jsonSchemaTransform } from 'fastify-type-provider-zod'

import type { FastifyTypedInstance } from '@/types/fastify'

export function setSwagger(app: FastifyTypedInstance) {
  app.register(fastifySwagger, {
    openapi: {
      info: {
        title: 'SuiteSync Admin',
        description: 'API de administração da plataforma SuiteSync.',
        version: '1.0.0',
      },
    },
    transform: jsonSchemaTransform,
  })

  app.register(fastifySwaggerUi, {
    routePrefix: '/docs',
  })
}

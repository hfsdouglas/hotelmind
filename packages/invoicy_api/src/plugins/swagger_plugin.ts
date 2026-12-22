import { fastifySwagger } from '@fastify/swagger'
import { fastifySwaggerUi } from '@fastify/swagger-ui'
import { jsonSchemaTransform } from 'fastify-type-provider-zod'

import type { FastifyTypedInstance } from '@/types/fastify'

export function setSwagger(app: FastifyTypedInstance) {
  app.register(fastifySwagger, {
    openapi: {
      info: {
        title: 'SuiteSync Invoicy',
        description: 'API de faturamento da plataforma SuiteSync.',
        version: '1.0.0',
      },
      components: {
        securitySchemes: {
          invoicy_key: { type: 'apiKey', in: 'header', name: 'x-invoicy-key' },
          invoicy_secret: {
            type: 'apiKey',
            in: 'header',
            name: 'x-invoicy-secret',
          },
        },
      },
    },
    transform: jsonSchemaTransform,
  })

  app.register(fastifySwaggerUi, {
    routePrefix: '/docs',
  })
}

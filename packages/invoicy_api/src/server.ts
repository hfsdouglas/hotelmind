import 'dotenv/config'
import '@/broker/subscriber'

import { fastify } from 'fastify'
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod'
import { HOST, PORT } from '@/config/env'
import { setCookie } from '@/plugins/cookie_plugin'
import { setCors } from '@/plugins/cors_plugin'
import { setRoutes } from '@/plugins/fastify_routes'
import { setJWT } from '@/plugins/jwt_plugin'
import { setRateLimit } from '@/plugins/rate_limit_plugin'
import { setSwagger } from '@/plugins/swagger_plugin'

const app = fastify().withTypeProvider<ZodTypeProvider>()

app.setValidatorCompiler(validatorCompiler)
app.setSerializerCompiler(serializerCompiler)

setCors(app)
setRateLimit(app)
setSwagger(app)
setCookie(app)
setJWT(app)
setRoutes(app)

const host = HOST || '0.0.0.0'

app.listen({ port: Number(PORT), host }).then(() => {
  console.log(`Invoicy server is running on host ${host} and port ${PORT}! 🚀`)
})

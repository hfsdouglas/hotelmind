import { z } from 'zod'

export const env = z.object({
  PORT: z.string(),
  HOST: z.string().optional(),
  DATABASE_URL: z.url(),
  COOKIE_SECRET: z.string(),
  JWT_SECRET: z.string(),
  ENCRYPTION_KEY: z.string().regex(/^[0-9a-f]{64}$/i),
  ADMIN_APP_URL: z.string().default('http://localhost:5174'),
  WEB_APP_URL: z.string().default('http://localhost:5173'),
  BROKER_URL: z.string().url(),
})

export const {
  DATABASE_URL,
  PORT,
  HOST,
  COOKIE_SECRET,
  JWT_SECRET,
  ENCRYPTION_KEY,
  ADMIN_APP_URL,
  WEB_APP_URL,
  BROKER_URL,
} = env.parse(process.env)

import { z } from 'zod'

export const discount_authorization_body_schema = z.object({
  master_user_id: z.string().min(1),
  password: z.string().min(1),
})

export const discount_authorization_response_schema = z.object({
  token: z.string(),
  expires_at: z.string(),
})

export type DiscountAuthorizationBodyInput = z.infer<
  typeof discount_authorization_body_schema
>

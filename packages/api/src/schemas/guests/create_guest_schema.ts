import type { z } from 'zod'
import {
  guest_body_schema,
  guest_response_schema,
} from '@/schemas/guests/guest_schema'

export const create_guest_body_schema = guest_body_schema
export const create_guest_response_schema = guest_response_schema

export type CreateGuestBodyInput = z.infer<typeof create_guest_body_schema>

import type { z } from 'zod'
import {
  guest_body_schema,
  guest_params_schema,
  guest_response_schema,
} from '@/schemas/guests/guest_schema'

export const update_guest_params_schema = guest_params_schema
export const update_guest_body_schema = guest_body_schema
export const update_guest_response_schema = guest_response_schema

export type UpdateGuestBodyInput = z.infer<typeof update_guest_body_schema>

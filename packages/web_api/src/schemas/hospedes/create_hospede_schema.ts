import type { z } from 'zod'
import {
  hospede_body_schema,
  hospede_response_schema,
} from '@/schemas/hospedes/hospede_schema'

export const create_hospede_body_schema = hospede_body_schema
export const create_hospede_response_schema = hospede_response_schema

export type CreateHospedeBodyInput = z.infer<typeof create_hospede_body_schema>

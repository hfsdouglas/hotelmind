import type { z } from 'zod'
import {
  hospede_body_schema,
  hospede_params_schema,
  hospede_response_schema,
} from '@/schemas/hospedes/hospede_schema'

export const update_hospede_params_schema = hospede_params_schema
export const update_hospede_body_schema = hospede_body_schema
export const update_hospede_response_schema = hospede_response_schema

export type UpdateHospedeBodyInput = z.infer<typeof update_hospede_body_schema>

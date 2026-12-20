import { z } from 'zod'
import {
  create_nfse_body_schema,
  error_response_schema,
  nfse_response_schema,
} from '@/schemas/nfse/create_nfse_schema'

export const update_nfse_params_schema = z.object({ id: z.uuid() })

// Ambiente e série não mudam na edição; o número da DPS muda para sair de uma duplicidade.
export const update_nfse_body_schema = create_nfse_body_schema
  .omit({ tp_amb: true, serie: true })
  .partial()
  .extend({ emitente_id: z.uuid() })

export { error_response_schema, nfse_response_schema }

export type UpdateNfseBody = z.infer<typeof update_nfse_body_schema>

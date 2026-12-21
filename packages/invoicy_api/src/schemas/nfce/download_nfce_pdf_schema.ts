import { z } from 'zod'

export const download_nfce_pdf_params_schema = z.object({ id: z.uuid() })

// A resposta 200 é o binário do PDF (application/pdf).
export const pdf_response_schema = z.any()

export const error_response_schema = z.object({ message: z.string() })

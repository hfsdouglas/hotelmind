import { z } from 'zod'

export const download_nfse_xml_preview_params_schema = z.object({
  id: z.uuid(),
})

// A resposta 200 é o arquivo XML (file/xml), sem valor fiscal.
export const xml_response_schema = z.any()

export const error_response_schema = z.object({ message: z.string() })

import { z } from 'zod'

function has_at_most_2_decimals(value: number): boolean {
  return Math.abs(Math.round(value * 100) - value * 100) < 1e-6
}

export const percentual_schema = z
  .number()
  .min(0, 'O percentual deve estar entre 0 e 100.')
  .max(100, 'O percentual deve estar entre 0 e 100.')
  .refine(has_at_most_2_decimals, 'Informe no máximo 2 casas decimais.')

export const desconto_geral_schema = z
  .object({
    tipo: z.enum(['percentual', 'valor']),
    valor: z
      .number()
      .min(0, 'O desconto não pode ser negativo.')
      .refine(has_at_most_2_decimals, 'Informe no máximo 2 casas decimais.'),
  })
  .refine(item => item.tipo !== 'percentual' || item.valor <= 100, {
    message: 'O percentual deve estar entre 0 e 100.',
    path: ['valor'],
  })

export const descontos_diarios_schema = z.array(
  z.object({
    data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve ser YYYY-MM-DD.'),
    pcdesconto: percentual_schema,
  })
)

/** Discount fields shared by quote/reservation create and update bodies. */
export const desconto_body_fields = {
  desconto_geral: desconto_geral_schema.nullable().optional(),
  descontos_diarios: descontos_diarios_schema.optional(),
  token_autorizacao_desconto: z.string().min(1).nullable().optional(),
}

export const desconto_error_response_schema = z.object({
  message: z.string(),
  code: z.string().optional(),
})

export const diaria_response_schema = z.object({
  data: z.string(),
  tarifario_id: z.string(),
  tarifario_nome: z.string(),
  valor_diaria: z.string(),
  vlbruto: z.string(),
  pcdesconto: z.number(),
  vlliquido: z.string(),
})

export const desconto_totals_response_fields = {
  valor_bruto_total: z.string(),
  desconto_tipo: z.enum(['percentual', 'valor']).nullable(),
  desconto_valor: z.number().nullable(),
  valor_desconto_total: z.string(),
  desconto_autorizado_por_id: z.string().nullable(),
}

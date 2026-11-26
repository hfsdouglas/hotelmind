import { z } from 'zod'

function has_at_most_2_decimals(value: number): boolean {
  return Math.abs(Math.round(value * 100) - value * 100) < 1e-6
}

export const percentage_schema = z
  .number()
  .min(0, 'O percentual deve estar entre 0 e 100.')
  .max(100, 'O percentual deve estar entre 0 e 100.')
  .refine(has_at_most_2_decimals, 'Informe no máximo 2 casas decimais.')

export const general_discount_schema = z
  .object({
    type: z.enum(['percentual', 'valor']),
    value: z
      .number()
      .min(0, 'O desconto não pode ser negativo.')
      .refine(has_at_most_2_decimals, 'Informe no máximo 2 casas decimais.'),
  })
  .refine(item => item.type !== 'percentual' || item.value <= 100, {
    message: 'O percentual deve estar entre 0 e 100.',
    path: ['valor'],
  })

export const daily_discounts_schema = z.array(
  z.object({
    data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve ser YYYY-MM-DD.'),
    discount_percentage: percentage_schema,
  })
)

/** Discount fields shared by quote/reservation create and update bodies. */
export const discount_body_fields = {
  general_discount: general_discount_schema.nullable().optional(),
  daily_discounts: daily_discounts_schema.optional(),
  discount_authorization_token: z.string().min(1).nullable().optional(),
}

export const discount_error_response_schema = z.object({
  message: z.string(),
  code: z.string().optional(),
})

export const daily_rate_response_schema = z.object({
  data: z.string(),
  tarifario_id: z.string(),
  tarifario_nome: z.string(),
  valor_diaria: z.string(),
  gross_value: z.string(),
  discount_percentage: z.number(),
  net_value: z.string(),
})

export const discount_totals_response_fields = {
  gross_total: z.string(),
  discount_type: z.enum(['percentual', 'valor']).nullable(),
  discount_value: z.number().nullable(),
  discount_total: z.string(),
  discount_authorized_by_id: z.string().nullable(),
}

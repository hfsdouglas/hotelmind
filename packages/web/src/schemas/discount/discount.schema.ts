import { z } from 'zod'

function up_to_2_decimals(value: number) {
  return Math.abs(Math.round(value * 100) - value * 100) < 1e-6
}

export const percentageSchema = z
  .number()
  .min(0)
  .max(100)
  .refine(up_to_2_decimals, 'Informe no máximo 2 casas decimais.')

export const generalDiscountSchema = z
  .object({
    type: z.enum(['percentual', 'valor']),
    value: z
      .number()
      .min(0)
      .refine(up_to_2_decimals, 'Máximo de 2 casas decimais.'),
  })
  .refine(item => item.type !== 'percentual' || item.value <= 100, {
    message: 'O desconto deve estar entre 0 e 100.',
    path: ['valor'],
  })

export const dailyDiscountsSchema = z.array(
  z.object({
    data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    discount_percentage: percentageSchema,
  })
)

export const discountFormFields = {
  general_discount: generalDiscountSchema.optional(),
  daily_discounts: dailyDiscountsSchema.optional(),
  discount_authorization_token: z.string().optional(),
}

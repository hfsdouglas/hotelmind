import { z } from 'zod'

function up_to_2_decimals(value: number) {
  return Math.abs(Math.round(value * 100) - value * 100) < 1e-6
}

export const percentualSchema = z
  .number()
  .min(0)
  .max(100)
  .refine(up_to_2_decimals, 'Informe no máximo 2 casas decimais.')

export const descontoGeralSchema = z
  .object({
    tipo: z.enum(['percentual', 'valor']),
    valor: z
      .number()
      .min(0)
      .refine(up_to_2_decimals, 'Máximo de 2 casas decimais.'),
  })
  .refine(item => item.tipo !== 'percentual' || item.valor <= 100, {
    message: 'O desconto deve estar entre 0 e 100.',
    path: ['valor'],
  })

export const descontosDiariosSchema = z.array(
  z.object({
    data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    pcdesconto: percentualSchema,
  })
)

export const descontoFormFields = {
  desconto_geral: descontoGeralSchema.optional(),
  descontos_diarios: descontosDiariosSchema.optional(),
  token_autorizacao_desconto: z.string().optional(),
}

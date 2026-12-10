import { z } from 'zod'

/** Percentual 0..100 with at most 2 decimals. */
export const limite_desconto_schema = z
  .number()
  .min(0)
  .max(100)
  .refine(value => Math.abs(Math.round(value * 100) - value * 100) < 1e-6, {
    message: 'Informe no máximo 2 casas decimais.',
  })

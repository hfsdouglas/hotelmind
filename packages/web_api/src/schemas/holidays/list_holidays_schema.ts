import { z } from 'zod'

export const list_holidays_params_schema = z.object({
  year: z.coerce.number().int('Ano inválido.'),
})

/** Exactly date, name and type: provider extras (fullName) are stripped. */
export const holiday_schema = z.object({
  date: z.string(),
  name: z.string(),
  type: z.string(),
})

export const holidays_response_schema = z.object({
  data: z.array(holiday_schema),
})

export const holiday_error_schema = z.object({ message: z.string() })

export type ListHolidaysParams = z.infer<typeof list_holidays_params_schema>
export type HolidaysResponseBody = z.infer<typeof holidays_response_schema>

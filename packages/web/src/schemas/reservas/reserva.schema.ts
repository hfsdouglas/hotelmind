import { z } from 'zod'
import { discountFormFields } from '@/schemas/discount/discount.schema'

const reservaFormBaseSchema = z.object({
  check_in: z.string().min(10, 'Selecione a data de check-in.'),
  check_out: z.string().min(10, 'Selecione a data de check-out.'),
  quantidade_adultos: z.coerce.number().int().min(1, 'Mínimo de 1 adulto.'),
  quantidade_criancas: z.coerce.number().int().min(0).default(0),
  quantidade_pets: z.coerce.number().int().min(0).default(0),
  cupom_desconto: z.string().trim().max(50).optional().or(z.literal('')),
  ...discountFormFields,
  parceiro_comercial_id: z.string().uuid().optional().or(z.literal('')),
  regime_alimentacao_id: z.string().uuid('Selecione um regime de alimentação.'),
  quarto_id: z.string().uuid('Selecione uma suíte disponível.'),
  titular_nome: z
    .string()
    .trim()
    .min(2, 'O nome do titular deve ter pelo menos 2 caracteres.')
    .max(150),
  titular_telefone: z.string().trim().max(30).optional().or(z.literal('')),
  titular_email: z
    .string()
    .trim()
    .email('E-mail inválido.')
    .max(150)
    .optional()
    .or(z.literal('')),
  observacoes: z.string().trim().max(2000).optional().or(z.literal('')),
})

export const novaReservaFormSchema = reservaFormBaseSchema.extend({
  // Registered guest linked to the holder (position 1). Not `uuid()` on
  // purpose: the API validates it; mocks use non-uuid ids.
  hospede_id: z.string().nullable().optional(),
})

export type NovaReservaFormData = z.infer<typeof novaReservaFormSchema>

export const editarReservaFormSchema = reservaFormBaseSchema.extend({
  status: z
    .enum([
      'a_confirmar',
      'confirmada',
      'check_in',
      'check_out',
      'no_show',
      'cancelada',
    ])
    .optional(),
})

export type EditarReservaFormData = z.infer<typeof editarReservaFormSchema>

import { z } from 'zod'
import type { UF } from '@/app/types/uf'
import { UFS } from '@/app/utils/uf'

export const create_emitente_body_schema = z.object({
  emitente_id: z.uuid(),
  cnpj: z.string().regex(/^[A-Z0-9]{12}\d{2}$/, 'CNPJ inválido.'),
  razao_social: z.string().trim().min(2).max(60),
  nome_fantasia: z.string().trim().max(60).nullish(),
  inscricao_estadual: z.string().trim().min(2).max(14),
  crt: z.literal([1, 2, 3, 4]),
  cep: z.string().regex(/^\d{8}$/, 'CEP inválido.'),
  logradouro: z.string().trim().min(2).max(60),
  numero: z.string().trim().min(1).max(60),
  complemento: z.string().trim().max(60).nullish(),
  bairro: z.string().trim().min(2).max(60),
  cmun: z.string().regex(/^\d{7}$/, 'Código do município inválido.'),
  cidade: z.string().trim().min(2).max(60),
  estado: z.enum(Object.keys(UFS) as [UF, ...UF[]]),
  telefone: z
    .string()
    .regex(/^\d{6,14}$/, 'Telefone inválido.')
    .nullish(),
  email: z.email().max(80).nullish(),
  inscricao_municipal: z.string().trim().min(1).max(15).nullish(),
  reg_ap_trib_sn: z.literal([1, 2, 3]).nullish(),
  reg_esp_trib: z.literal([0, 1, 2, 3, 4, 5, 6]).optional(),
  ambiente: z.literal([1, 2]).optional(),
  certificado: z.string().min(1).nullish(),
  certificado_password: z.string().min(1).nullish(),
  csc_id: z.string().max(6).nullish(),
  csc_token: z.string().min(1).nullish(),
})

export const emitente_response_schema = create_emitente_body_schema
  .omit({
    emitente_id: true,
    certificado: true,
    certificado_password: true,
    csc_token: true,
  })
  .extend({
    id: z.string(),
    estado: z.string(),
    nome_fantasia: z.string().nullable(),
    complemento: z.string().nullable(),
    telefone: z.string().nullable(),
    email: z.string().nullable(),
    inscricao_municipal: z.string().nullable(),
    reg_ap_trib_sn: z.literal([1, 2, 3]).nullable(),
    reg_esp_trib: z.literal([0, 1, 2, 3, 4, 5, 6]),
    ambiente: z.literal([1, 2]),
    csc_id: z.string().nullable(),
    invoicy_key: z.string(),
    created_at: z.date(),
    updated_at: z.date(),
  })

// O segredo só aparece aqui, uma vez: o banco guarda apenas o hash.
export const create_emitente_response_schema = emitente_response_schema.extend({
  invoicy_secret: z.string(),
})

export const error_response_schema = z.object({ message: z.string() })

export type CreateEmitenteBody = z.infer<typeof create_emitente_body_schema>

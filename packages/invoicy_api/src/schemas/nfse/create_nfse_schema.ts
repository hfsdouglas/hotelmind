import { z } from 'zod'

const cpf_schema = z.string().regex(/^\d{11}$/, 'CPF inválido.')
const cnpj_schema = z.string().regex(/^[A-Z0-9]{12}\d{2}$/, 'CNPJ inválido.')
const cmun_schema = z.string().regex(/^\d{7}$/, 'Código do município inválido.')

const endereco_schema = z.object({
  cmun: cmun_schema,
  cep: z.string().regex(/^\d{8}$/, 'CEP inválido.'),
  logradouro: z.string().trim().min(1).max(255),
  numero: z.string().trim().min(1).max(60),
  complemento: z.string().trim().max(156).optional(),
  bairro: z.string().trim().min(1).max(60),
})

const tomador_schema = z
  .union([z.object({ cnpj: cnpj_schema }), z.object({ cpf: cpf_schema })])
  .and(
    z.object({
      nome: z.string().trim().min(1).max(300).optional(),
      endereco: endereco_schema.optional(),
      telefone: z
        .string()
        .regex(/^\d{6,14}$/, 'Telefone inválido.')
        .optional(),
      email: z.email().max(80).optional(),
    })
  )

const tot_trib_schema = z.union([
  z.object({ ind_tot_trib: z.literal(0) }),
  z.object({ p_tot_trib_sn: z.number().min(0).max(100) }),
])

const grupo_schema = z.record(z.string(), z.unknown())

export const create_nfse_body_schema = z.object({
  emitente_id: z.uuid(),
  tp_amb: z.literal([1, 2]),
  serie: z.number().int().min(0).max(99999),
  n_dps: z.number().int().min(1).max(999_999_999_999_999),
  d_compet: z.coerce.date(),
  c_loc_prestacao: cmun_schema,
  c_trib_nac: z.string().regex(/^\d{6}$/, 'Código de tributação inválido.'),
  c_trib_mun: z.string().trim().min(1).max(3).nullish(),
  c_nbs: z
    .string()
    .regex(/^\d{9}$/, 'NBS inválido.')
    .nullish(),
  x_desc_serv: z.string().trim().min(1).max(2000),
  x_inf_comp: z.string().trim().max(2000).nullish(),
  v_serv: z.number().positive(),
  v_desc_incond: z.number().nonnegative().nullish(),
  v_desc_cond: z.number().nonnegative().nullish(),
  trib_issqn: z.literal([1, 2, 3, 4]),
  tp_ret_issqn: z.literal([1, 2, 3]),
  p_aliq: z.number().min(0).max(100).nullish(),
  toma: tomador_schema.nullish(),
  interm: grupo_schema.nullish(),
  trib_fed: grupo_schema.nullish(),
  tot_trib: tot_trib_schema,
  ibscbs: grupo_schema.nullish(),
})

export const nfse_response_schema = create_nfse_body_schema.extend({
  id: z.string(),
  status: z.enum([
    'salva',
    'pendente',
    'rejeitada',
    'autorizada',
    'cancelada',
    'substituida',
  ]),
  dh_emi: z.date(),
  d_compet: z.date(),
  c_trib_mun: z.string().nullable(),
  c_nbs: z.string().nullable(),
  x_inf_comp: z.string().nullable(),
  v_desc_incond: z.number().nullable(),
  v_desc_cond: z.number().nullable(),
  p_aliq: z.number().nullable(),
  toma: tomador_schema.nullable(),
  interm: grupo_schema.nullable(),
  trib_fed: grupo_schema.nullable(),
  ibscbs: grupo_schema.nullable(),
  chave_acesso: z.string().nullable(),
  n_nfse: z.string().nullable(),
  dh_proc: z.date().nullable(),
  v_issqn: z.number().nullable(),
  v_liq: z.number().nullable(),
  xml: z.string().nullable(),
  created_at: z.date(),
  updated_at: z.date(),
})

export const error_response_schema = z.object({ message: z.string() })

export type CreateNfseBody = z.infer<typeof create_nfse_body_schema>

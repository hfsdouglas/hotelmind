import { z } from 'zod'
import type { UF } from '@/app/types/uf'
import { UFS } from '@/app/utils/uf'

const cpf_schema = z.string().regex(/^\d{11}$/, 'CPF inválido.')
const cnpj_schema = z.string().regex(/^[A-Z0-9]{12}\d{2}$/, 'CNPJ inválido.')
const estado_schema = z.enum(Object.keys(UFS) as [UF, ...UF[]])

const endereco_schema = z.object({
  logradouro: z.string().trim().min(2).max(60),
  numero: z.string().trim().min(1).max(60),
  complemento: z.string().trim().max(60).optional(),
  bairro: z.string().trim().min(2).max(60),
  cmun: z.string().regex(/^\d{7}$/, 'Código do município inválido.'),
  cidade: z.string().trim().min(2).max(60),
  estado: estado_schema,
  cep: z
    .string()
    .regex(/^\d{8}$/, 'CEP inválido.')
    .optional(),
  telefone: z
    .string()
    .regex(/^\d{6,14}$/, 'Telefone inválido.')
    .optional(),
})

const pessoa_schema = z.object({
  nome: z.string().trim().min(2).max(60).optional(),
  endereco: endereco_schema.optional(),
})

const destinatario_schema = z.union([
  pessoa_schema.extend({ cpf: cpf_schema }),
  pessoa_schema.extend({ cnpj: cnpj_schema }),
  pessoa_schema.extend({ id_estrangeiro: z.string().trim().min(5).max(20) }),
])

const dados_transportador_schema = z.object({
  nome: z.string().trim().min(2).max(60).optional(),
  inscricao_estadual: z.string().trim().min(2).max(14).optional(),
  endereco: z.string().trim().max(60).optional(),
  cidade: z.string().trim().max(60).optional(),
  estado: estado_schema.optional(),
})

const transporte_schema = z.object({
  modalidade: z.literal([0, 1, 2, 3, 4, 9]),
  transportador: z.union([
    dados_transportador_schema.extend({ cnpj: cnpj_schema }),
    dados_transportador_schema.extend({ cpf: cpf_schema }),
  ]),
})

const intermediacao_schema = z.discriminatedUnion('indicador', [
  z.object({ indicador: z.literal(0) }),
  z.object({
    indicador: z.literal(1),
    cnpj: cnpj_schema,
    identificador: z.string().trim().min(2).max(60),
  }),
])

const pagamento_schema = z
  .object({
    indicador: z.literal([0, 1]).optional(),
    forma: z.enum([
      '01',
      '02',
      '03',
      '04',
      '05',
      '10',
      '11',
      '12',
      '13',
      '15',
      '16',
      '17',
      '18',
      '19',
      '90',
      '91',
      '99',
    ]),
    valor: z.number().nonnegative(),
    cartao: z
      .object({
        tipo_integracao: z.literal([1, 2]),
        cnpj: cnpj_schema.optional(),
        bandeira: z
          .enum(['01', '02', '03', '04', '05', '06', '07', '08', '09', '99'])
          .optional(),
        autorizacao: z.string().trim().min(1).max(128).optional(),
      })
      .optional(),
  })
  .refine(
    pagamento => !['03', '04'].includes(pagamento.forma) || pagamento.cartao,
    {
      path: ['cartao'],
      message:
        'Informe os dados do cartão para pagamento em crédito ou débito.',
    }
  )

const origem_schema = z.literal([0, 1, 2, 3, 4, 5, 6, 7, 8])
const modalidade_bc_schema = z.literal([0, 1, 2, 3])

const tributacao_schema = z.object({
  base_calculo: z.number().nonnegative(),
  aliquota: z.number().nonnegative(),
  valor: z.number().nonnegative(),
})

const icms_schema = z.union([
  // Simples Nacional (CRT 1 e 2)
  z.object({
    csosn: z.enum(['102', '103', '300', '400']),
    origem: origem_schema,
  }),
  z.object({
    csosn: z.literal('500'),
    origem: origem_schema,
    st_retido: tributacao_schema.optional(),
    efetivo: tributacao_schema
      .extend({ reducao_bc: z.number().nonnegative() })
      .optional(),
  }),
  tributacao_schema.extend({
    csosn: z.literal('900'),
    origem: origem_schema,
    modalidade_bc: modalidade_bc_schema,
  }),
  // Regime normal (CRT 3)
  tributacao_schema.extend({
    cst: z.literal('00'),
    origem: origem_schema,
    modalidade_bc: modalidade_bc_schema,
  }),
  tributacao_schema.extend({
    cst: z.literal('20'),
    origem: origem_schema,
    modalidade_bc: modalidade_bc_schema,
    reducao_bc: z.number().nonnegative(),
  }),
  z.object({ cst: z.enum(['40', '41', '60']), origem: origem_schema }),
])

const pis_cofins_schema = z.union([
  z.object({ cst: z.enum(['04', '05', '06', '07', '08', '09']) }),
  tributacao_schema.extend({
    cst: z.enum([
      '01',
      '02',
      '49',
      '50',
      '51',
      '52',
      '53',
      '54',
      '55',
      '56',
      '60',
      '61',
      '62',
      '63',
      '64',
      '65',
      '66',
      '67',
      '70',
      '71',
      '72',
      '73',
      '74',
      '75',
      '98',
      '99',
    ]),
  }),
])

const ibscbs_schema = z.object({
  cst: z.string().trim().min(1),
  classificacao: z.string().trim().min(1),
  base_calculo: z.number().nonnegative(),
  aliquota_ibs_uf: z.number().nonnegative(),
  valor_ibs_uf: z.number().nonnegative(),
  aliquota_ibs_mun: z.number().nonnegative(),
  valor_ibs_mun: z.number().nonnegative(),
  aliquota_cbs: z.number().nonnegative(),
  valor_cbs: z.number().nonnegative(),
})

const imposto_response_schema = z.record(z.string(), z.unknown())

const item_schema = z.object({
  codigo: z.string().trim().min(1).max(60),
  gtin: z.string().trim().min(1).max(14),
  descricao: z.string().trim().min(1).max(120),
  ncm: z.string().regex(/^\d{8}$/, 'NCM inválido.'),
  cest: z
    .string()
    .regex(/^\d{7}$/, 'CEST inválido.')
    .nullish(),
  codigo_beneficio: z.string().trim().max(10).nullish(),
  cfop: z.string().regex(/^\d{4}$/, 'CFOP inválido.'),
  unidade: z.string().trim().min(1).max(6),
  quantidade: z.number().positive(),
  valor_unitario: z.number().nonnegative(),
  frete: z.number().nonnegative().nullish(),
  desconto: z.number().nonnegative().nullish(),
  outras_despesas: z.number().nonnegative().nullish(),
  icms: icms_schema,
  pis: pis_cofins_schema.nullish(),
  cofins: pis_cofins_schema.nullish(),
  ibscbs: ibscbs_schema.nullish(),
})

const nfce_schema = z.object({
  emitente_id: z.uuid(),
  ambiente: z.literal([1, 2]),
  serie: z.number().int().min(0).max(999),
  numero: z.coerce.number().int().min(1).max(999_999_999),
  indicador_presenca: z.literal([1, 4]),
  destinatario: destinatario_schema.nullish(),
  transporte: transporte_schema.nullish(),
  intermediacao: intermediacao_schema.nullish(),
  itens: z.array(item_schema).min(1),
  pagamentos: z.array(pagamento_schema).min(1),
  informacoes_complementares: z.string().trim().max(5000).nullish(),
})

export const create_nfce_body_schema = nfce_schema.superRefine((body, ctx) => {
  if (body.indicador_presenca !== 4) {
    return
  }

  // Na entrega em domicílio estes dados são obrigatórios.
  if (!body.destinatario?.endereco) {
    ctx.addIssue({
      code: 'custom',
      path: ['destinatario'],
      message: 'Informe o destinatário e o endereço da entrega.',
    })
  }

  if (!body.transporte) {
    ctx.addIssue({
      code: 'custom',
      path: ['transporte'],
      message: 'Informe o transporte da entrega.',
    })
  }

  if (!body.intermediacao) {
    ctx.addIssue({
      code: 'custom',
      path: ['intermediacao'],
      message: 'Informe a intermediação da entrega.',
    })
  }
})

export const nfce_response_schema = nfce_schema.extend({
  id: z.string(),
  status: z.enum([
    'salva',
    'pendente',
    'rejeitada',
    'autorizada',
    'denegada',
    'cancelada',
    'inutilizada',
  ]),
  data_emissao: z.date(),
  itens: z.array(
    item_schema.extend({
      id: z.string(),
      numero_item: z.number(),
      cest: z.string().nullable(),
      codigo_beneficio: z.string().nullable(),
      frete: z.number().nullable(),
      desconto: z.number().nullable(),
      outras_despesas: z.number().nullable(),
      icms: imposto_response_schema,
      pis: imposto_response_schema.nullable(),
      cofins: imposto_response_schema.nullable(),
      ibscbs: imposto_response_schema.nullable(),
    })
  ),
  destinatario: destinatario_schema.nullable(),
  transporte: transporte_schema.nullable(),
  intermediacao: intermediacao_schema.nullable(),
  informacoes_complementares: z.string().nullable(),
  chave: z.string().nullable(),
  codigo_numerico: z.string(),
  protocolo: z.string().nullable(),
  data_autorizacao: z.date().nullable(),
  xml: z.string().nullable(),
  created_at: z.date(),
  updated_at: z.date(),
})

export const error_response_schema = z.object({ message: z.string() })

export type CreateNfceBody = z.infer<typeof create_nfce_body_schema>

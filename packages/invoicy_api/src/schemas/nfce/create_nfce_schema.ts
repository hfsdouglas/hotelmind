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

const pagamento_schema = z.object({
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

const nfce_schema = z.object({
  emitente_id: z.string().trim().min(1),
  ambiente: z.literal([1, 2]),
  serie: z.number().int().min(0).max(999),
  numero: z.number().int().min(1).max(999_999_999),
  data_emissao: z.coerce.date(),
  indicador_presenca: z.literal([1, 4]),
  destinatario: destinatario_schema.nullish(),
  transporte: transporte_schema.nullish(),
  intermediacao: intermediacao_schema.nullish(),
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

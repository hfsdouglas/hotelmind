import { z } from 'zod'
import type { UF } from '@/app/types/uf'
import { UFS } from '@/app/utils/uf'
import { nfce_response_schema } from '@/schemas/nfce/create_nfce_schema'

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

export const update_nfce_params_schema = z.object({ id: z.uuid() })

// Ambiente, série e itens não mudam na edição; o número muda para sair de uma duplicidade.
export const update_nfce_body_schema = z.object({
  emitente_id: z.uuid(),
  numero: z.coerce.number().int().min(1).max(999_999_999).optional(),
  indicador_presenca: z.literal([1, 4]).optional(),
  destinatario: destinatario_schema.nullish(),
  transporte: transporte_schema.nullish(),
  intermediacao: intermediacao_schema.nullish(),
  pagamentos: z.array(pagamento_schema).min(1).optional(),
  informacoes_complementares: z.string().trim().max(5000).nullish(),
})

export { nfce_response_schema }

export const error_response_schema = z.object({ message: z.string() })

export type UpdateNfceBody = z.infer<typeof update_nfce_body_schema>
